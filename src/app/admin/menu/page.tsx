/* eslint-disable @next/next/no-img-element */
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ConfirmButton } from "@/components/ConfirmButton";
import { SubmitButton } from "@/components/SubmitButton";
import { formatINR } from "@/lib/utils";
import type { Category, MenuItem } from "@/lib/types";
import {
  createCategory, renameCategory, deleteCategory,
  createItem, updateItem, toggleAvailability, deleteItem,
} from "./actions";
import { ItemForm } from "./ItemForm";

export default async function MenuPage() {
  const { restaurant } = await requireStaff();
  const supabase = await createClient();
  const [{ data: cats }, { data: its }] = await Promise.all([
    supabase.from("categories").select("*").eq("restaurant_id", restaurant.id).order("sort_order").order("name"),
    supabase.from("menu_items").select("*").eq("restaurant_id", restaurant.id).order("sort_order").order("name"),
  ]);
  const categories = (cats ?? []) as Category[];
  const items = (its ?? []) as MenuItem[];

  const groups: { id: string | null; name: string; items: MenuItem[] }[] = [
    ...categories.map((c) => ({ id: c.id, name: c.name, items: items.filter((i) => i.category_id === c.id) })),
    { id: null, name: "Uncategorised", items: items.filter((i) => !i.category_id) },
  ].filter((g) => g.id || g.items.length > 0);

  return (
    <div className="space-y-8">
      <h1 className="text-xl font-semibold">Menu</h1>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card space-y-3">
          <h2 className="font-medium">Add category</h2>
          <form action={createCategory} className="flex gap-2">
            <input name="name" required placeholder="e.g. Starters" className="input" />
            <SubmitButton>Add</SubmitButton>
          </form>
        </section>
        <details className="card">
          <summary className="cursor-pointer font-medium">Add menu item</summary>
          <div className="mt-4"><ItemForm action={createItem} categories={categories} /></div>
        </details>
      </div>

      {groups.map((g) => (
        <section key={g.id ?? "none"} className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            {g.id ? (
              <>
                <form action={renameCategory} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={g.id} />
                  <input name="name" defaultValue={g.name} className="input !w-48 !font-semibold" />
                  <SubmitButton className="btn btn-ghost !py-1.5">Rename</SubmitButton>
                </form>
                <form action={deleteCategory}>
                  <input type="hidden" name="id" value={g.id} />
                  <ConfirmButton message="Delete this category? Its items stay on the menu as uncategorised." className="btn btn-danger !py-1.5">Delete category</ConfirmButton>
                </form>
              </>
            ) : (
              <h2 className="font-semibold">{g.name}</h2>
            )}
          </div>

          {g.items.length === 0 && <p className="text-sm text-stone-400">No items yet.</p>}
          <div className="grid gap-3 md:grid-cols-2">
            {g.items.map((item) => (
              <div key={item.id} className={`card !p-4 ${item.is_available ? "" : "opacity-60"}`}>
                <div className="flex items-start gap-3">
                  {item.image_url ? (
                    <img src={item.image_url} alt="" className="h-16 w-16 rounded-lg object-cover" />
                  ) : (
                    <div className="h-16 w-16 rounded-lg bg-stone-100" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`inline-block h-3 w-3 rounded-sm border-2 ${item.is_veg ? "border-green-600" : "border-red-600"}`} title={item.is_veg ? "Veg" : "Non-veg"} />
                      <span className="truncate font-medium">{item.name}</span>
                    </div>
                    <div className="text-sm text-stone-500">{formatINR(item.price)}</div>
                    {item.description && <div className="truncate text-xs text-stone-400">{item.description}</div>}
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <form action={toggleAvailability}>
                    <input type="hidden" name="id" value={item.id} />
                    <input type="hidden" name="available" value={String(!item.is_available)} />
                    <button className="btn btn-ghost !py-1.5">{item.is_available ? "Mark sold out" : "Mark available"}</button>
                  </form>
                  <form action={deleteItem}>
                    <input type="hidden" name="id" value={item.id} />
                    <ConfirmButton message={`Delete "${item.name}"?`} className="btn btn-danger !py-1.5">Delete</ConfirmButton>
                  </form>
                </div>
                <details className="mt-3">
                  <summary className="cursor-pointer text-sm text-stone-600">Edit</summary>
                  <div className="mt-3"><ItemForm action={updateItem} categories={categories} item={item} /></div>
                </details>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
