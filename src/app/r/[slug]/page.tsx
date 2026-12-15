import { notFound } from "next/navigation";
import { getRestaurantBySlug } from "@/lib/restaurant";
import { createClient } from "@/lib/supabase/server";
import type { Category, MenuItem } from "@/lib/types";
import { Menu } from "./Menu";

export default async function MenuPage({ params, searchParams }: PageProps<"/r/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const r = await getRestaurantBySlug(slug);
  if (!r) notFound();

  const supabase = await createClient();
  const [{ data: cats }, { data: items }] = await Promise.all([
    supabase.from("categories").select("*").eq("restaurant_id", r.id).order("sort_order").order("name"),
    supabase.from("menu_items").select("*").eq("restaurant_id", r.id).order("sort_order").order("name"),
  ]);

  const t = Number(Array.isArray(sp.table) ? sp.table[0] : sp.table);
  const table = Number.isInteger(t) && t >= 1 && t <= r.num_tables ? t : null;

  return (
    <Menu
      slug={r.slug}
      numTables={r.num_tables}
      initialTable={table}
      categories={(cats ?? []) as Category[]}
      items={(items ?? []) as MenuItem[]}
    />
  );
}
