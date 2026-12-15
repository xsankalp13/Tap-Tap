import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { RestaurantForm } from "../RestaurantForm";
import { updateRestaurant, setRestaurantActive, deleteRestaurant } from "../actions";
import { ConfirmButton } from "@/components/ConfirmButton";
import { PasswordForm } from "./PasswordForm";
import type { Restaurant } from "@/lib/types";

export default async function EditRestaurantPage({ params }: PageProps<"/superadmin/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("restaurants").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const restaurant = data as Restaurant;

  const { data: owners } = await supabase.from("profiles").select("id, email").eq("restaurant_id", id);
  const { count: orderCount } = await supabase
    .from("orders").select("id", { count: "exact", head: true }).eq("restaurant_id", id);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/superadmin" className="text-sm text-stone-500 hover:underline">← All restaurants</Link>
          <h1 className="text-xl font-semibold">{restaurant.name}</h1>
          <p className="text-sm text-stone-500">{orderCount ?? 0} orders so far</p>
        </div>
        <Link href={`/r/${restaurant.slug}`} target="_blank" className="btn btn-ghost">Open customer menu ↗</Link>
      </div>

      <RestaurantForm action={updateRestaurant} restaurant={restaurant} />

      <section className="card space-y-3">
        <h2 className="font-medium">Restaurant login</h2>
        {(owners ?? []).map((o) => (
          <div key={o.id} className="space-y-3">
            <p className="text-sm text-stone-600">{o.email}</p>
            <PasswordForm userId={o.id} />
          </div>
        ))}
        {(owners ?? []).length === 0 && <p className="text-sm text-stone-500">No login linked to this restaurant.</p>}
      </section>

      <section className="card space-y-4">
        <h2 className="font-medium">Status</h2>
        <form action={setRestaurantActive} className="flex items-center justify-between gap-3">
          <input type="hidden" name="id" value={restaurant.id} />
          <input type="hidden" name="active" value={String(!restaurant.is_active)} />
          <p className="text-sm text-stone-600">
            {restaurant.is_active
              ? "Active: customers can order and staff can sign in."
              : "Disabled: the menu is hidden and staff are locked out."}
          </p>
          <button className="btn btn-ghost shrink-0">{restaurant.is_active ? "Disable" : "Enable"}</button>
        </form>
        <form action={deleteRestaurant} className="flex items-center justify-between gap-3 border-t border-stone-200 pt-4">
          <input type="hidden" name="id" value={restaurant.id} />
          <p className="text-sm text-stone-600">Permanently delete this restaurant, its menu, orders and logins.</p>
          <ConfirmButton message="Delete this restaurant and ALL its data? This cannot be undone.">Delete</ConfirmButton>
        </form>
      </section>
    </div>
  );
}
