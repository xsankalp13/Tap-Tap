"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatINR } from "@/lib/utils";
import type { Category, MenuItem } from "@/lib/types";

type Cart = Record<string, number>;

export function Menu({
  slug, numTables, initialTable, categories, items,
}: {
  slug: string;
  numTables: number;
  initialTable: number | null;
  categories: Category[];
  items: MenuItem[];
}) {
  const router = useRouter();
  const cartKey = `taptap-cart-${slug}`;
  const [cart, setCart] = useState<Cart>({});
  const [loaded, setLoaded] = useState(false);
  const [vegOnly, setVegOnly] = useState(false);
  const [open, setOpen] = useState(false);
  const [table, setTable] = useState<string>(initialTable ? String(initialTable) : "");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Restore cart + name from this device (localStorage is only readable after mount).
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(cartKey) ?? "{}") as Cart;
      const valid = new Set(items.filter((i) => i.is_available).map((i) => i.id));
      setCart(Object.fromEntries(Object.entries(saved).filter(([id]) => valid.has(id))));
      setName(localStorage.getItem("taptap-name") ?? "");
    } catch {}
    setLoaded(true);
  }, [cartKey, items]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (loaded) localStorage.setItem(cartKey, JSON.stringify(cart));
  }, [cart, cartKey, loaded]);

  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const lines = Object.entries(cart)
    .map(([id, qty]) => ({ item: byId.get(id)!, qty }))
    .filter((l) => l.item);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const total = lines.reduce((s, l) => s + l.qty * l.item.price, 0);

  const change = (id: string, d: number) =>
    setCart((c) => {
      const q = Math.max(0, Math.min(20, (c[id] ?? 0) + d));
      const next = { ...c };
      if (q === 0) delete next[id];
      else next[id] = q;
      return next;
    });

  const visible = (list: MenuItem[]) => list.filter((i) => !vegOnly || i.is_veg);
  const sections = [
    ...categories.map((c) => ({ key: c.id, name: c.name, items: visible(items.filter((i) => i.category_id === c.id)) })),
    { key: "other", name: "More", items: visible(items.filter((i) => !i.category_id)) },
  ].filter((s) => s.items.length > 0);

  async function placeOrder() {
    setError("");
    const t = Number(table);
    if (!Number.isInteger(t) || t < 1 || t > numTables) return setError(`Enter a table number between 1 and ${numTables}`);
    if (!name.trim()) return setError("Please enter your name");
    setBusy(true);
    const supabase = createClient();
    const { data, error } = await supabase.rpc("place_order", {
      p_slug: slug,
      p_table: t,
      p_name: name.trim(),
      p_note: note.trim() || null,
      p_items: lines.map((l) => ({ id: l.item.id, quantity: l.qty })),
    });
    if (error || !data) {
      setBusy(false);
      return setError(error?.message ?? "Could not place the order. Please try again.");
    }
    localStorage.setItem("taptap-name", name.trim());
    localStorage.removeItem(cartKey);
    setCart({});
    router.push(`/r/${slug}/order/${data}`);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pb-28 pt-4">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-stone-600">
          {initialTable ? <>Table <b>{initialTable}</b></> : "Browse the menu"}
        </p>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} /> Veg only
        </label>
      </div>

      {sections.length === 0 && <p className="py-16 text-center text-stone-500">The menu is empty right now.</p>}

      {sections.map((s) => (
        <section key={s.key} className="mb-8">
          <h2 className="mb-3 text-lg font-semibold">{s.name}</h2>
          <div className="space-y-3">
            {s.items.map((item) => {
              const qty = cart[item.id] ?? 0;
              return (
                <div key={item.id} className={`flex gap-3 rounded-2xl border border-stone-200 bg-white p-3 ${item.is_available ? "" : "opacity-50"}`}>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`inline-block h-3.5 w-3.5 shrink-0 rounded-sm border-2 ${item.is_veg ? "border-green-600" : "border-red-600"}`} />
                      <span className="font-medium">{item.name}</span>
                    </div>
                    <div className="mt-0.5 text-sm font-medium">{formatINR(item.price)}</div>
                    {item.description && <p className="mt-1 text-sm text-stone-500">{item.description}</p>}
                  </div>
                  <div className="flex shrink-0 flex-col items-center gap-2">
                    {item.image_url && <img src={item.image_url} alt="" className="h-20 w-20 rounded-xl object-cover" />}
                    {!item.is_available ? (
                      <span className="text-xs font-medium text-stone-500">Sold out</span>
                    ) : qty === 0 ? (
                      <button onClick={() => change(item.id, 1)} className="btn btn-brand !px-6 !py-1.5">Add</button>
                    ) : (
                      <Stepper qty={qty} onChange={(d) => change(item.id, d)} />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      {count > 0 && !open && (
        <div className="fixed inset-x-0 bottom-0 p-4">
          <button onClick={() => setOpen(true)} className="btn btn-brand mx-auto flex w-full max-w-2xl !justify-between !py-3 shadow-lg">
            <span className="flex items-center gap-2"><ShoppingBag size={18} /> {count} item{count > 1 ? "s" : ""}</span>
            <span>View cart · {formatINR(total)}</span>
          </button>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/40" onClick={() => setOpen(false)}>
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Your order</h2>
              <button className="text-sm text-stone-500" onClick={() => setOpen(false)}>Close</button>
            </div>
            {lines.length === 0 ? (
              <p className="py-8 text-center text-stone-500">Your cart is empty.</p>
            ) : (
              <>
                <div className="divide-y divide-stone-100">
                  {lines.map(({ item, qty }) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <div className="truncate font-medium">{item.name}</div>
                        <div className="text-sm text-stone-500">{formatINR(item.price)}</div>
                      </div>
                      <Stepper qty={qty} onChange={(d) => change(item.id, d)} />
                      <div className="w-20 text-right font-medium">{formatINR(item.price * qty)}</div>
                    </div>
                  ))}
                </div>
                <div className="my-3 flex justify-between border-t border-stone-200 pt-3 text-lg font-semibold">
                  <span>Total</span><span>{formatINR(total)}</span>
                </div>
                <p className="mb-3 text-xs text-stone-500">Pay at the restaurant after your meal.</p>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="label">Table no.</label>
                    <input className="input" inputMode="numeric" value={table} onChange={(e) => setTable(e.target.value.replace(/\D/g, ""))} readOnly={!!initialTable} />
                  </div>
                  <div className="col-span-2">
                    <label className="label">Your name</label>
                    <input className="input" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div className="col-span-3">
                    <label className="label">Note for the kitchen (optional)</label>
                    <input className="input" value={note} maxLength={300} placeholder="Less spicy, no onion…" onChange={(e) => setNote(e.target.value)} />
                  </div>
                </div>
                {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
                <button onClick={placeOrder} disabled={busy} className="btn btn-brand mt-4 w-full !py-3">
                  {busy ? "Placing order…" : `Place order · ${formatINR(total)}`}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Stepper({ qty, onChange }: { qty: number; onChange: (d: number) => void }) {
  return (
    <div className="btn-brand flex items-center rounded-lg">
      <button className="p-2" onClick={() => onChange(-1)} aria-label="Remove one"><Minus size={14} /></button>
      <span className="w-6 text-center text-sm font-semibold">{qty}</span>
      <button className="p-2" onClick={() => onChange(1)} aria-label="Add one"><Plus size={14} /></button>
    </div>
  );
}
