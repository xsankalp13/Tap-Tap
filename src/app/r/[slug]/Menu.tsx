"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Leaf, Loader2, Minus, Plus, Receipt, Search, ShoppingBag, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { readSession, recordOrder } from "@/lib/guest-session";
import { foodEmoji, formatINR } from "@/lib/utils";
import type { Category, MenuItem } from "@/lib/types";

type Cart = Record<string, number>;

function greeting() {
  const h = new Date().getHours();
  return h < 11 ? "Good morning" : h < 16 ? "Good afternoon" : h < 20 ? "Good evening" : "Hungry tonight";
}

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

  // Restore cart + guest session from this device (localStorage is only readable after mount).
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
    { key: "other", name: "More to love", items: visible(items.filter((i) => !i.category_id)) },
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
      { rootMargin: "-150px 0px -65% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections.map((s) => s.key).join()]);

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

  const firstName = name.trim().split(" ")[0];

  return (
    <div className="mx-auto max-w-2xl pb-36">
      {/* Greeting */}
      <div className="animate-fade-up px-5 pb-3 pt-6">
        <div className="flex items-center gap-2">
          {initialTable && (
            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: "var(--brand-soft)", color: "var(--brand-ink)" }}>
              📍 Table {initialTable}
            </span>
          )}
          {orderCount > 0 && (
            <Link href={`/r/${slug}/orders`} className="relative inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-bold shadow-sm ring-1 ring-black/5 active:scale-95">
              <Receipt size={12} /> My bill
              <span className="animate-pop ml-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] btn-brand">{orderCount}</span>
            </Link>
          )}
        </div>
        <h2 className="mt-2 text-[26px] font-black leading-tight tracking-tight">
          {greeting()}{firstName ? `, ${firstName}` : ""} <span className="inline-block animate-wiggle">👋</span>
        </h2>
        <p className="text-stone-500">What are you craving today?</p>
      </div>

      {/* Sticky toolbar: search, veg toggle, category chips */}
      <div className="sticky top-0 z-20 space-y-2.5 px-4 pb-3 pt-2 backdrop-blur-md" style={{ background: "color-mix(in srgb, var(--brand-tint) 88%, transparent)" }}>
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for dishes…"
              className="w-full rounded-2xl border-0 bg-white py-3 pl-11 pr-10 text-[15px] shadow-[0_4px_14px_rgb(0_0_0/.07)] outline-none ring-1 ring-black/5 transition placeholder:text-stone-400 focus:ring-2 focus:ring-[var(--brand)]"
            />
            {query && (
              <button onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full bg-stone-100 p-0.5 text-stone-500">
                <X size={14} />
              </button>
            )}
          </div>
          <button
            onClick={() => setVegOnly((v) => !v)}
            aria-pressed={vegOnly}
            className={`flex h-[46px] shrink-0 items-center gap-1.5 rounded-2xl px-3.5 text-sm font-bold shadow-[0_4px_14px_rgb(0_0_0/.07)] ring-1 transition active:scale-95 ${vegOnly ? "bg-green-600 text-white ring-green-600" : "bg-white text-stone-700 ring-black/5"}`}
          >
            <Leaf size={15} /> Veg
          </button>
        </div>
        {sections.length > 1 && (
          <div ref={chipsRef} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {sections.map((s) => {
              const on = active === s.key || (!active && s === sections[0]);
              return (
                <button
                  key={s.key}
                  data-key={s.key}
                  onClick={() => document.getElementById(`cat-${s.key}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold transition active:scale-95 ${
                    on ? "btn-brand shadow-md" : "bg-white text-stone-700 shadow-sm ring-1 ring-black/5"
                  }`}
                >
                  <span className="text-base leading-none">{foodEmoji(s.name)}</span> {s.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="px-4">
        {sections.length === 0 && (
          <div className="py-20 text-center text-stone-500">
            <p className="animate-bounce-y text-6xl">🍽️</p>
            <p className="mt-4 text-lg font-bold text-stone-700">{q || vegOnly ? "Nothing matches that" : "The kitchen is warming up"}</p>
            <p className="text-sm">{q || vegOnly ? "Try a different search" : "The menu will be here soon"}</p>
            {(q || vegOnly) && (
              <button className="btn btn-ghost mt-5" onClick={() => { setQuery(""); setVegOnly(false); }}>Clear filters</button>
            )}
          </div>
        )}

        {sections.map((s) => (
          <section key={s.key} id={`cat-${s.key}`} className="mb-9 scroll-mt-44">
            <h2 className="mb-3.5 mt-2 flex items-center gap-2.5 text-xl font-black tracking-tight">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl text-xl" style={{ background: "var(--brand-soft)" }}>{foodEmoji(s.name)}</span>
              {s.name}
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-stone-400 ring-1 ring-black/5">{s.items.length}</span>
            </h2>
            <div className="space-y-3.5">
              {s.items.map((item, idx) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  categoryName={s.name}
                  qty={cart[item.id] ?? 0}
                  onChange={(d) => change(item.id, d)}
                  delay={Math.min(idx, 6) * 45}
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
            key={count}
            onClick={() => setOpen(true)}
            className="btn btn-brand animate-slide-up mx-auto flex w-full max-w-2xl !justify-between !rounded-2xl !px-5 !py-4 text-base shadow-2xl shadow-black/30"
          >
            <span className="flex items-center gap-3">
              <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-black/15">
                <ShoppingBag size={19} />
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-black text-stone-900">{count}</span>
              </span>
              <span className="text-left leading-tight">
                <span className="block text-[11px] font-semibold uppercase tracking-wider opacity-80">{count} item{count > 1 ? "s" : ""} added</span>
                <span className="block text-lg font-black">{formatINR(total)}</span>
              </span>
            </span>
            <span className="flex items-center gap-1 font-extrabold">View cart <span aria-hidden>→</span></span>
          </button>
        </div>
      )}

      {/* Cart sheet */}
      {open && (
        <div className="animate-fade-in fixed inset-0 z-30 flex items-end justify-center bg-black/55 backdrop-blur-[2px]" onClick={() => !busy && setOpen(false)}>
          <div
            className="animate-slide-up flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-[2rem]"
            style={{ background: "var(--brand-tint)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-stone-300" />
            <div className="flex items-center justify-between px-5 pb-2 pt-3">
              <h2 className="text-xl font-black">🛒 Your order</h2>
              <button className="rounded-full bg-white p-2 text-stone-500 shadow-sm" onClick={() => setOpen(false)} aria-label="Close"><X size={18} /></button>
            </div>

            {lines.length === 0 ? (
              <p className="px-5 py-12 text-center text-stone-500">Your cart is empty.</p>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-4">
                  <div className="space-y-2 rounded-3xl bg-white p-3 shadow-sm ring-1 ring-black/5">
                    {lines.map(({ item, qty }) => (
                      <div key={item.id} className="flex items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-2xl" style={{ background: "var(--brand-soft)" }}>
                          {item.image_url ? <img src={item.image_url} alt="" className="h-11 w-11 rounded-xl object-cover" /> : foodEmoji(item.name)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-bold">{item.name}</div>
                          <div className="text-sm text-stone-500">{formatINR(item.price)}</div>
                        </div>
                        <Stepper qty={qty} onChange={(d) => change(item.id, d)} />
                        <div className="w-[4.25rem] text-right font-extrabold">{formatINR(item.price * qty)}</div>
                      </div>
                    ))}
                  </div>

                  <div className="mb-4 mt-3 grid grid-cols-3 gap-3 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-black/5">
                    <div>
                      <label className="label">📍 Table</label>
                      <input className="input" inputMode="numeric" value={table} onChange={(e) => setTable(e.target.value.replace(/\D/g, ""))} readOnly={!!initialTable} />
                    </div>
                    <div className="col-span-2">
                      <label className="label">🙋 Your name</label>
                      <input className="input" value={name} maxLength={80} autoComplete="given-name" onChange={(e) => setName(e.target.value)} />
                    </div>
                    <div className="col-span-3">
                      <label className="label">📝 Note for the kitchen (optional)</label>
                      <input className="input" value={note} maxLength={300} placeholder="Less spicy, no onion…" onChange={(e) => setNote(e.target.value)} />
                    </div>
                  </div>
                </div>

                <div className="rounded-t-3xl bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 shadow-[0_-8px_24px_rgb(0_0_0/.08)]">
                  {error && <p className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-600">{error}</p>}
                  <div className="mb-3 flex items-baseline justify-between">
                    <span className="text-stone-500">Total <span className="text-xs">· pay at the restaurant</span></span>
                    <span className="text-2xl font-black">{formatINR(total)}</span>
                  </div>
                  <button onClick={placeOrder} disabled={busy} className="btn btn-brand w-full !rounded-2xl !py-4 text-base font-extrabold shadow-lg shadow-black/20">
                    {busy && <Loader2 size={18} className="animate-spin" />}
                    {busy ? "Sending to the kitchen…" : "Place order 🎉"}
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

function ItemCard({ item, categoryName, qty, onChange, delay }: { item: MenuItem; categoryName: string; qty: number; onChange: (d: number) => void; delay: number }) {
  const [imgLoaded, setImgLoaded] = useState(false);
  return (
    <div
      className={`animate-fade-up flex gap-3 rounded-3xl bg-white p-3.5 shadow-[0_6px_20px_rgb(0_0_0/.06)] ring-1 ring-black/[.04] ${item.is_available ? "" : "opacity-60 grayscale"}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="min-w-0 flex-1 py-0.5">
        <span className={`mb-2 flex h-[18px] w-[18px] items-center justify-center rounded-[4px] border-2 ${item.is_veg ? "border-green-600" : "border-red-600"}`} title={item.is_veg ? "Vegetarian" : "Non-vegetarian"}>
          <span className={`h-2 w-2 rounded-full ${item.is_veg ? "bg-green-600" : "bg-red-600"}`} />
        </span>
        <h3 className="text-[17px] font-extrabold leading-snug">{item.name}</h3>
        <p className="mt-0.5 text-[15px] font-bold" style={{ color: "var(--brand-ink)" }}>{formatINR(item.price)}</p>
        {item.description && <p className="mt-1.5 line-clamp-2 text-[13px] leading-snug text-stone-500">{item.description}</p>}
      </div>

      <div className="flex w-[8.5rem] shrink-0 flex-col items-center">
        {item.image_url ? (
          <div className="skeleton relative h-[7.5rem] w-full !rounded-2xl">
            <img
              src={item.image_url}
              alt=""
              loading="lazy"
              decoding="async"
              onLoad={() => setImgLoaded(true)}
              className={`absolute inset-0 h-full w-full rounded-2xl object-cover transition-all duration-500 ${imgLoaded ? "scale-100 opacity-100" : "scale-105 opacity-0"}`}
            />
          </div>
        ) : (
          <div className="flex h-[7.5rem] w-full items-center justify-center rounded-2xl text-5xl" style={{ background: "linear-gradient(135deg, var(--brand-soft), white)" }}>
            {foodEmoji(`${item.name} ${categoryName}`)}
          </div>
        )}
        <div className="relative -mt-5">
          {!item.is_available ? (
            <span className="inline-block rounded-xl bg-stone-800 px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-white shadow-lg">Sold out</span>
          ) : qty === 0 ? (
            <button
              onClick={() => onChange(1)}
              className="flex items-center gap-1 rounded-xl border-2 bg-white px-6 py-2 text-[15px] font-black uppercase tracking-wide shadow-lg shadow-black/15 transition active:scale-90"
              style={{ borderColor: "var(--brand)", color: "var(--brand-ink)" }}
            >
              Add <Plus size={14} strokeWidth={3} />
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
    <div className={`btn-brand flex items-center rounded-xl ${raised ? "shadow-lg shadow-black/20" : ""}`}>
      <button className="px-2.5 py-2.5 active:scale-75" onClick={() => onChange(-1)} aria-label="Remove one"><Minus size={15} strokeWidth={3} /></button>
      <span key={qty} className="animate-pop w-6 text-center text-[15px] font-black">{qty}</span>
      <button className="px-2.5 py-2.5 active:scale-75" onClick={() => onChange(1)} aria-label="Add one"><Plus size={15} strokeWidth={3} /></button>
    </div>
  );
}
