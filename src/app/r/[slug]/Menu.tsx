"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Leaf, Loader2, Minus, Plus, Receipt, Search, ShoppingBag, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { readSession, recordOrder } from "@/lib/guest-session";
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
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<string>("");
  const [open, setOpen] = useState(false);
  const [table, setTable] = useState<string>(initialTable ? String(initialTable) : "");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [orderCount, setOrderCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const chipsRef = useRef<HTMLDivElement>(null);

  // Restore cart + name from this device (localStorage is only readable after mount).
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(cartKey) ?? "{}") as Cart;
      const valid = new Set(items.filter((i) => i.is_available).map((i) => i.id));
      setCart(Object.fromEntries(Object.entries(saved).filter(([id]) => valid.has(id))));
      const sess = readSession(slug);
      setName(sess?.name ?? "");
      setOrderCount(sess?.orderIds.length ?? 0);
    } catch {}
    setLoaded(true);
  }, [cartKey, slug, items]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (loaded) localStorage.setItem(cartKey, JSON.stringify(cart));
  }, [cart, cartKey, loaded]);

  // Lock page scroll behind the cart sheet.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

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

  const q = query.trim().toLowerCase();
  const visible = (list: MenuItem[]) =>
    list.filter((i) => (!vegOnly || i.is_veg) && (!q || `${i.name} ${i.description ?? ""}`.toLowerCase().includes(q)));
  const sections = [
    ...categories.map((c) => ({ key: c.id, name: c.name, items: visible(items.filter((i) => i.category_id === c.id)) })),
    { key: "other", name: "More", items: visible(items.filter((i) => !i.category_id)) },
  ].filter((s) => s.items.length > 0);

  // Highlight the category chip for the section currently in view.
  useEffect(() => {
    const els = sections.map((s) => document.getElementById(`cat-${s.key}`)).filter(Boolean) as HTMLElement[];
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setActive(hit.target.id.replace("cat-", ""));
      },
      { rootMargin: "-140px 0px -65% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections.map((s) => s.key).join()]);

  // Keep the active chip visible in the horizontal scroller.
  useEffect(() => {
    chipsRef.current?.querySelector<HTMLElement>(`[data-key="${active}"]`)?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [active]);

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
    recordOrder(slug, name.trim(), data as string);
    localStorage.removeItem(cartKey);
    router.push(`/r/${slug}/order/${data}`); // stays "busy" until the next page shows
  }

  return (
    <div className="mx-auto max-w-2xl pb-32">
      {/* Sticky toolbar: search, veg toggle, category chips */}
      <div className="sticky top-0 z-20 space-y-2.5 bg-[#faf9f7]/95 px-4 pb-3 pt-4 backdrop-blur">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dishes"
              className="input !rounded-full !py-2 !pl-10 !pr-9 shadow-sm"
            />
            {query && (
              <button onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400">
                <X size={16} />
              </button>
            )}
          </div>
          <button
            onClick={() => setVegOnly((v) => !v)}
            aria-pressed={vegOnly}
            className={`chip flex items-center gap-1.5 !py-2 ${vegOnly ? "!border-green-600 !bg-green-50 !text-green-700" : ""}`}
          >
            <Leaf size={14} /> Veg
          </button>
          {orderCount > 0 && (
            <Link href={`/r/${slug}/orders`} className="chip relative flex items-center gap-1.5 !py-2" aria-label="My orders and bill">
              <Receipt size={14} /> Bill
              <span className="animate-pop absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold btn-brand">{orderCount}</span>
            </Link>
          )}
        </div>
        {sections.length > 1 && (
          <div ref={chipsRef} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
            {sections.map((s) => (
              <button
                key={s.key}
                data-key={s.key}
                onClick={() => document.getElementById(`cat-${s.key}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
                className={`chip ${active === s.key || (!active && s === sections[0]) ? "chip-active" : ""}`}
              >
                {s.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="px-4">
        {initialTable && (
          <p className="mb-4 mt-1 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-stone-600 shadow-sm ring-1 ring-stone-200">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500" /> Ordering for Table {initialTable}
          </p>
        )}

        {sections.length === 0 && (
          <div className="py-20 text-center text-stone-500">
            <p className="text-4xl">🍽️</p>
            <p className="mt-3 font-medium">{q || vegOnly ? "No dishes match" : "The menu is empty right now"}</p>
            {(q || vegOnly) && (
              <button className="btn btn-ghost mt-4" onClick={() => { setQuery(""); setVegOnly(false); }}>Clear filters</button>
            )}
          </div>
        )}

        {sections.map((s) => (
          <section key={s.key} id={`cat-${s.key}`} className="mb-8 scroll-mt-36">
            <h2 className="mb-3 text-lg font-bold tracking-tight">
              {s.name} <span className="text-sm font-normal text-stone-400">{s.items.length}</span>
            </h2>
            <div className="space-y-3">
              {s.items.map((item, idx) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  qty={cart[item.id] ?? 0}
                  onChange={(d) => change(item.id, d)}
                  delay={Math.min(idx, 6) * 40}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Floating cart bar */}
      {count > 0 && !open && (
        <div className="fixed inset-x-0 bottom-0 z-20 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            onClick={() => setOpen(true)}
            className="btn btn-brand animate-slide-up mx-auto flex w-full max-w-2xl !justify-between !rounded-2xl !px-5 !py-4 text-base shadow-xl shadow-black/20"
          >
            <span className="flex items-center gap-2.5">
              <span className="relative">
                <ShoppingBag size={20} />
                <span key={count} className="animate-pop absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-stone-900">{count}</span>
              </span>
              View cart
            </span>
            <span>{formatINR(total)}</span>
          </button>
        </div>
      )}

      {/* Cart sheet */}
      {open && (
        <div className="animate-fade-in fixed inset-0 z-30 flex items-end justify-center bg-black/50" onClick={() => !busy && setOpen(false)}>
          <div
            className="animate-slide-up flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-[1.75rem] bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-stone-300" />
            <div className="flex items-center justify-between px-5 pb-2 pt-3">
              <h2 className="text-lg font-bold">Your order</h2>
              <button className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100" onClick={() => setOpen(false)} aria-label="Close"><X size={20} /></button>
            </div>

            {lines.length === 0 ? (
              <p className="px-5 py-12 text-center text-stone-500">Your cart is empty.</p>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-5">
                  <div className="divide-y divide-stone-100">
                    {lines.map(({ item, qty }) => (
                      <div key={item.id} className="flex items-center gap-3 py-3">
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-medium">{item.name}</div>
                          <div className="text-sm text-stone-500">{formatINR(item.price)}</div>
                        </div>
                        <Stepper qty={qty} onChange={(d) => change(item.id, d)} />
                        <div className="w-[4.5rem] text-right font-semibold">{formatINR(item.price * qty)}</div>
                      </div>
                    ))}
                  </div>

                  <div className="mb-4 mt-2 grid grid-cols-3 gap-3">
                    <div>
                      <label className="label">Table no.</label>
                      <input className="input" inputMode="numeric" value={table} onChange={(e) => setTable(e.target.value.replace(/\D/g, ""))} readOnly={!!initialTable} />
                    </div>
                    <div className="col-span-2">
                      <label className="label">Your name</label>
                      <input className="input" value={name} maxLength={80} autoComplete="given-name" onChange={(e) => setName(e.target.value)} />
                    </div>
                    <div className="col-span-3">
                      <label className="label">Note for the kitchen (optional)</label>
                      <input className="input" value={note} maxLength={300} placeholder="Less spicy, no onion…" onChange={(e) => setNote(e.target.value)} />
                    </div>
                  </div>
                </div>

                <div className="border-t border-stone-100 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
                  {error && <p className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
                  <div className="mb-3 flex items-baseline justify-between">
                    <span className="text-stone-500">Total <span className="text-xs">(pay at the restaurant)</span></span>
                    <span className="text-xl font-bold">{formatINR(total)}</span>
                  </div>
                  <button onClick={placeOrder} disabled={busy} className="btn btn-brand w-full !rounded-2xl !py-3.5 text-base">
                    {busy && <Loader2 size={18} className="animate-spin" />}
                    {busy ? "Placing your order…" : "Place order"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ItemCard({ item, qty, onChange, delay }: { item: MenuItem; qty: number; onChange: (d: number) => void; delay: number }) {
  const [imgLoaded, setImgLoaded] = useState(false);
  return (
    <div
      className={`animate-fade-up flex gap-3 rounded-2xl border border-stone-200/80 bg-white p-3 shadow-[0_1px_2px_rgb(0_0_0/.04)] transition ${item.is_available ? "" : "opacity-55 grayscale"}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="min-w-0 flex-1 py-0.5">
        <span className={`mb-1.5 flex h-4 w-4 items-center justify-center rounded-[3px] border-[1.5px] ${item.is_veg ? "border-green-600" : "border-red-600"}`} title={item.is_veg ? "Vegetarian" : "Non-vegetarian"}>
          <span className={`h-2 w-2 rounded-full ${item.is_veg ? "bg-green-600" : "bg-red-600"}`} />
        </span>
        <h3 className="font-semibold leading-snug">{item.name}</h3>
        <p className="mt-0.5 font-medium">{formatINR(item.price)}</p>
        {item.description && <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-stone-500">{item.description}</p>}
      </div>

      <div className="flex w-28 shrink-0 flex-col items-center">
        {item.image_url ? (
          <div className="skeleton relative h-24 w-28 !rounded-xl">
            <img
              src={item.image_url}
              alt=""
              loading="lazy"
              decoding="async"
              onLoad={() => setImgLoaded(true)}
              className={`absolute inset-0 h-full w-full rounded-xl object-cover transition-opacity duration-500 ${imgLoaded ? "opacity-100" : "opacity-0"}`}
            />
          </div>
        ) : (
          <div className="flex h-24 w-28 items-center justify-center rounded-xl bg-stone-100 text-3xl">🍴</div>
        )}
        <div className={`-mt-4 relative`}>
          {!item.is_available ? (
            <span className="inline-block rounded-lg bg-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-600">Sold out</span>
          ) : qty === 0 ? (
            <button onClick={() => onChange(1)} className="btn btn-brand !rounded-xl !px-6 !py-1.5 shadow-md shadow-black/15">
              Add
            </button>
          ) : (
            <Stepper qty={qty} onChange={onChange} raised />
          )}
        </div>
      </div>
    </div>
  );
}

function Stepper({ qty, onChange, raised }: { qty: number; onChange: (d: number) => void; raised?: boolean }) {
  return (
    <div className={`btn-brand flex items-center rounded-xl ${raised ? "shadow-md shadow-black/15" : ""}`}>
      <button className="p-2.5 active:scale-90" onClick={() => onChange(-1)} aria-label="Remove one"><Minus size={14} /></button>
      <span key={qty} className="animate-pop w-5 text-center text-sm font-bold">{qty}</span>
      <button className="p-2.5 active:scale-90" onClick={() => onChange(1)} aria-label="Add one"><Plus size={14} /></button>
    </div>
  );
}
