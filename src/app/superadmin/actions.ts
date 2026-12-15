"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireSuperadmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { uploadImage } from "@/lib/upload";
import { isHexColor, slugify } from "@/lib/utils";

type State = { error?: string; ok?: string } | undefined;

function parseBranding(fd: FormData) {
  const name = String(fd.get("name") ?? "").trim();
  const slug = slugify(String(fd.get("slug") ?? "") || name);
  const tagline = String(fd.get("tagline") ?? "").trim() || null;
  const primary_color = String(fd.get("primary_color") ?? "");
  const num_tables = Number(fd.get("num_tables"));
  const google_place_id = String(fd.get("google_place_id") ?? "").trim() || null;
  if (!name) return { error: "Restaurant name is required" } as const;
  if (!slug) return { error: "Slug is required" } as const;
  if (!isHexColor(primary_color)) return { error: "Pick a valid brand colour" } as const;
  if (!Number.isInteger(num_tables) || num_tables < 1 || num_tables > 500)
    return { error: "Tables must be between 1 and 500" } as const;
  if (google_place_id && !/^[A-Za-z0-9_-]{10,200}$/.test(google_place_id))
    return { error: "That doesn't look like a Google Place ID (e.g. ChIJN1t_tDeuEmsRUsoyG83frY4)" } as const;
  return { values: { name, slug, tagline, primary_color, num_tables, google_place_id } } as const;
}

function logoFile(fd: FormData) {
  const f = fd.get("logo");
  return f instanceof File && f.size > 0 ? f : null;
}

export async function createRestaurant(_prev: State, fd: FormData): Promise<State> {
  await requireSuperadmin();
  const parsed = parseBranding(fd);
  if ("error" in parsed) return { error: parsed.error };

  const email = String(fd.get("owner_email") ?? "").trim().toLowerCase();
  const password = String(fd.get("owner_password") ?? "");
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter a valid owner email" };
  if (password.length < 8) return { error: "Owner password must be at least 8 characters" };

  const admin = createAdminClient();
  let logo_url: string | null = null;
  try {
    const f = logoFile(fd);
    if (f) logo_url = await uploadImage(f, "logos");
  } catch (e) {
    return { error: (e as Error).message };
  }

  const { data: restaurant, error: rErr } = await admin
    .from("restaurants")
    .insert({ ...parsed.values, logo_url })
    .select("id")
    .single();
  if (rErr) {
    return { error: rErr.code === "23505" ? "That slug is already taken" : rErr.message };
  }

  const { data: created, error: uErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (uErr || !created.user) {
    await admin.from("restaurants").delete().eq("id", restaurant.id);
    return { error: uErr?.message ?? "Could not create the owner login" };
  }

  const { error: pErr } = await admin
    .from("profiles")
    .insert({ id: created.user.id, email, role: "restaurant_admin", restaurant_id: restaurant.id });
  if (pErr) {
    await admin.auth.admin.deleteUser(created.user.id);
    await admin.from("restaurants").delete().eq("id", restaurant.id);
    return { error: pErr.message };
  }

  revalidatePath("/superadmin");
  redirect(`/superadmin/${restaurant.id}`);
}

export async function updateRestaurant(_prev: State, fd: FormData): Promise<State> {
  await requireSuperadmin();
  const id = String(fd.get("id"));
  const parsed = parseBranding(fd);
  if ("error" in parsed) return { error: parsed.error };

  const admin = createAdminClient();
  const update: Record<string, unknown> = { ...parsed.values };
  try {
    const f = logoFile(fd);
    if (f) update.logo_url = await uploadImage(f, "logos");
    else if (fd.get("remove_logo")) update.logo_url = null;
  } catch (e) {
    return { error: (e as Error).message };
  }

  const { error } = await admin.from("restaurants").update(update).eq("id", id);
  if (error) return { error: error.code === "23505" ? "That slug is already taken" : error.message };
  revalidatePath("/superadmin");
  revalidatePath(`/superadmin/${id}`);
  return { ok: "Saved" };
}

export async function setRestaurantActive(fd: FormData) {
  await requireSuperadmin();
  const id = String(fd.get("id"));
  const active = fd.get("active") === "true";
  const admin = createAdminClient();
  const { error } = await admin.from("restaurants").update({ is_active: active }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/superadmin");
  revalidatePath(`/superadmin/${id}`);
}

export async function resetOwnerPassword(_prev: State, fd: FormData): Promise<State> {
  await requireSuperadmin();
  const userId = String(fd.get("user_id"));
  const password = String(fd.get("password") ?? "");
  if (password.length < 8) return { error: "Password must be at least 8 characters" };
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.updateUserById(userId, { password });
  if (error) return { error: error.message };
  return { ok: "Password updated" };
}

export async function deleteRestaurant(fd: FormData) {
  await requireSuperadmin();
  const id = String(fd.get("id"));
  const admin = createAdminClient();
  // Remove staff logins first (profiles cascade from auth.users), then the restaurant itself.
  const { data: staff } = await admin.from("profiles").select("id").eq("restaurant_id", id);
  for (const s of staff ?? []) await admin.auth.admin.deleteUser(s.id);
  const { error } = await admin.from("restaurants").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/superadmin");
  redirect("/superadmin");
}
