import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Restaurant } from "@/lib/types";

/** Active restaurant by slug (RLS hides inactive ones from the public). */
export const getRestaurantBySlug = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data } = await supabase.from("restaurants").select("*").eq("slug", slug).maybeSingle();
  return data as Restaurant | null;
});
