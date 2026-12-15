"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Clock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { readSession } from "@/lib/guest-session";
import { foodEmoji, formatINR, STATUS_LABEL, timeAgo } from "@/lib/utils";
import type { TrackedOrder } from "@/lib/types";
import { Skeleton } from "@/components/Skeleton";

const PILL: Record<string, string> = {
  new: "bg-red-100 text-red-700",
  preparing: "bg-amber-100 text-amber-800",
  ready: "bg-green-100 text-green-700",
  completed: "bg-stone-100 text-stone-600",
  cancelled: "bg-stone-100 text-stone-400 line-through",
};

export function MyOrders({ slug }: { slug: string }) {
  const [supabase] = useState(() => createClient());
  const [state, setState] = useState<{ name: string; orders: TrackedOrder[] } | null>(null);

  const load = useCallback(async () => {
    const sess = readSession(slug);
    if (!sess || sess.orderIds.length === 0) return setState({ name: sess?.name ?? "", orders: [] });
    const { data } = await supabase.rpc("get_my_orders", { p_slug: slug, p_ids: sess.orderIds });
    setState({ name: sess.name, orders: (data ?? []) as TrackedOrder[] });
  }, [slug, supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    const t = setInterval(() => { if (document.visibilityState === "visible") load(); }, 5000);
    return () => clearInterval(t);
  }, [load]);

  if (!state) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-6" aria-busy>
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-28 w-full !rounded-2xl" />
        <Skeleton className="h-36 w-full !rounded-2xl" />
      </div>
    );
  }

  const live = state.orders.filter((o) => o.status !== "cancelled");
  const unpaid = live.filter((o) => !o.is_paid).reduce((s, o) => s + o.total, 0);
  const paid = live.filter((o) => o.is_paid).reduce((s, o) => s + o.total, 0);
  const tables = [...new Set(state.orders.map((o) => o.table_number))];

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-6">
      <div className="animate-fade-up">
        <Link href={`/r/${slug}${tables[0] ? `?table=${tables[0]}` : ""}`} className="mb-3 inline-flex items-center gap-1 text-sm text-stone-500">
          <ArrowLeft size={14} /> Back to menu
        </Link>
        <h1 className="text-[26px] font-black tracking-tight">{state.name ? `${state.name}'s orders` : "My orders"}</h1>
        {tables.length > 0 && <p className="text-sm text-stone-500">Table {tables.join(", ")}</p>}
      </div>

      {state.orders.length === 0 ? (
        <div className="animate-fade-up rounded-3xl bg-white py-12 text-center text-stone-500 shadow-sm ring-1 ring-black/5">
          <p className="animate-bounce-y text-5xl">🧾</p>
          <p className="mt-3 font-medium">No orders in the last 4 hours</p>
          <Link href={`/r/${slug}`} className="btn btn-brand mt-5">Browse the menu</Link>
        </div>
      ) : (
        <>
          <div
            className="animate-fade-up relative overflow-hidden rounded-3xl p-5 shadow-lg shadow-black/15"
            style={{ background: "linear-gradient(145deg, var(--brand), var(--brand-deep))", color: "var(--brand-fg)" }}
          >
            <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/20" />
            <span aria-hidden className="animate-float pointer-events-none absolute right-5 top-4 text-4xl opacity-70">{unpaid > 0 ? "🧾" : "🎉"}</span>
            <div className="relative text-sm font-semibold opacity-90">{unpaid > 0 ? "Amount to pay" : "All settled"}</div>
            <div className="relative mt-0.5 text-4xl font-black tracking-tight">{formatINR(unpaid > 0 ? unpaid : paid)}</div>
            <p className="relative mt-1 text-xs font-medium opacity-90">
              {unpaid > 0
                ? `Please pay at the counter${paid > 0 ? ` · ${formatINR(paid)} already paid` : ""}`
                : "Thanks for dining with us!"}
            </p>
          </div>

          {state.orders.map((o, i) => (
            <Link
              key={o.id}
              href={`/r/${slug}/order/${o.id}`}
              className="animate-fade-up block rounded-3xl bg-white p-4 shadow-[0_6px_20px_rgb(0_0_0/.06)] ring-1 ring-black/[.04] transition active:scale-[.99]"
              style={{ animationDelay: `${Math.min(i, 5) * 50}ms` }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">Order #{o.order_no}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${PILL[o.status]}`}>{STATUS_LABEL[o.status]}</span>
                  {o.is_paid && o.status !== "cancelled" && <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">Paid</span>}
                </div>
                <span className="flex items-center gap-1 text-xs text-stone-500"><Clock size={12} /> {timeAgo(o.created_at)}</span>
              </div>
              <ul className="mt-2 space-y-0.5 text-sm text-stone-600">
                {o.items.map((it, idx) => (
                  <li key={idx} className="flex justify-between gap-3">
                    <span><b className="mr-1 text-stone-400">{it.quantity}×</b>{foodEmoji(it.name, "")} {it.name}</span>
                    <span>{formatINR(it.price * it.quantity)}</span>
                  </li>
                ))}
              </ul>
              <div className={`mt-2 flex justify-between border-t border-stone-100 pt-2 font-semibold ${o.status === "cancelled" ? "text-stone-400 line-through" : ""}`}>
                <span>Total</span><span>{formatINR(o.total)}</span>
              </div>
            </Link>
          ))}
          <p className="text-center text-xs text-stone-400">Orders are kept on this device for 4 hours.</p>
        </>
      )}
    </div>
  );
}
