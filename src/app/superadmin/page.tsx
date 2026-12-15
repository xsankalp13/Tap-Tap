import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Restaurant } from "@/lib/types";

export default async function RestaurantsPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("restaurants").select("*").order("created_at", { ascending: false });
  const restaurants = (data ?? []) as Restaurant[];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Restaurants <span className="text-stone-400">({restaurants.length})</span></h1>
        <Link href="/superadmin/new" className="btn btn-primary">+ Add restaurant</Link>
      </div>

      {restaurants.length === 0 ? (
        <div className="card text-center text-sm text-stone-500">No restaurants yet. Add your first one.</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {restaurants.map((r) => (
            <Link key={r.id} href={`/superadmin/${r.id}`} className="card flex items-center gap-4 transition hover:border-stone-400">
              {r.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={r.logo_url} alt="" className="h-14 w-14 rounded-xl object-cover" />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-xl text-lg font-bold text-white" style={{ background: r.primary_color }}>
                  {r.name[0]}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{r.name}</div>
                <div className="truncate text-xs text-stone-500">/r/{r.slug} · {r.num_tables} tables</div>
                <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] ${r.is_active ? "bg-green-100 text-green-700" : "bg-stone-200 text-stone-600"}`}>
                  {r.is_active ? "Active" : "Disabled"}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
