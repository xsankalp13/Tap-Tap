import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Restaurant } from "@/lib/types";

/** Logged-in user's profile (or null). */
export async function getProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, role, restaurant_id")
    .eq("id", data.user.id)
    .maybeSingle();
  return profile as Profile | null;
}

export async function requireSuperadmin() {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (profile.role !== "superadmin") redirect("/admin");
  return profile;
}

/** Restaurant staff only. Superadmins are sent to their own panel. */
export async function requireStaff() {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (profile.role === "superadmin") redirect("/superadmin");
  const supabase = await createClient();
  const { data: restaurant } = await supabase
    .from("restaurants")
    .select("*")
    .eq("id", profile.restaurant_id!)
    .maybeSingle();
  if (!restaurant || !restaurant.is_active) redirect("/disabled");
  return { profile, restaurant: restaurant as Restaurant };
}
