"use server";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { uploadImage } from "@/lib/upload";

function done() {
  revalidatePath("/admin/menu");
}

function file(fd: FormData) {
  const f = fd.get("image");
  return f instanceof File && f.size > 0 ? f : null;
}

function itemFields(fd: FormData) {
  const name = String(fd.get("name") ?? "").trim();
  const price = Number(fd.get("price"));
  if (!name) throw new Error("Item name is required");
  if (!Number.isFinite(price) || price < 0 || price > 100000) throw new Error("Enter a valid price");
  return {
    name,
    price,
    description: String(fd.get("description") ?? "").trim() || null,
    category_id: String(fd.get("category_id") ?? "") || null,
    is_veg: fd.get("is_veg") === "on",
  };
}

// RLS limits every query below to the signed-in staff member's own restaurant.

export async function createCategory(fd: FormData) {
  const { restaurant } = await requireStaff();
  const name = String(fd.get("name") ?? "").trim();
  if (!name) throw new Error("Category name is required");
  const supabase = await createClient();
  const { error } = await supabase.from("categories").insert({ restaurant_id: restaurant.id, name });
  if (error) throw new Error(error.message);
  done();
}

export async function renameCategory(fd: FormData) {
  await requireStaff();
  const name = String(fd.get("name") ?? "").trim();
  if (!name) throw new Error("Category name is required");
  const supabase = await createClient();
  const { error } = await supabase.from("categories").update({ name }).eq("id", String(fd.get("id")));
  if (error) throw new Error(error.message);
  done();
}

export async function deleteCategory(fd: FormData) {
  await requireStaff();
  const supabase = await createClient();
  const { error } = await supabase.from("categories").delete().eq("id", String(fd.get("id")));
  if (error) throw new Error(error.message);
  done();
}

export async function createItem(fd: FormData) {
  const { restaurant } = await requireStaff();
  const fields = itemFields(fd);
  const f = file(fd);
  const image_url = f ? await uploadImage(f, `menu/${restaurant.id}`) : null;
  const supabase = await createClient();
  const { error } = await supabase
    .from("menu_items")
    .insert({ ...fields, restaurant_id: restaurant.id, image_url });
  if (error) throw new Error(error.message);
  done();
}

export async function updateItem(fd: FormData) {
  const { restaurant } = await requireStaff();
  const fields = itemFields(fd);
  const update: Record<string, unknown> = { ...fields };
  const f = file(fd);
  if (f) update.image_url = await uploadImage(f, `menu/${restaurant.id}`);
  else if (fd.get("remove_image")) update.image_url = null;
  const supabase = await createClient();
  const { error } = await supabase.from("menu_items").update(update).eq("id", String(fd.get("id")));
  if (error) throw new Error(error.message);
  done();
}

export async function toggleAvailability(fd: FormData) {
  await requireStaff();
  const supabase = await createClient();
  const { error } = await supabase
    .from("menu_items")
    .update({ is_available: fd.get("available") === "true" })
    .eq("id", String(fd.get("id")));
  if (error) throw new Error(error.message);
  done();
}

export async function deleteItem(fd: FormData) {
  await requireStaff();
  const supabase = await createClient();
  const { error } = await supabase.from("menu_items").delete().eq("id", String(fd.get("id")));
  if (error) throw new Error(error.message);
  done();
}
