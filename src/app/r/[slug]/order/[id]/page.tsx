import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { foodEmoji, formatINR } from "@/lib/utils";
import type { TrackedOrder } from "@/lib/types";
import { getRestaurantBySlug } from "@/lib/restaurant";
import { AutoRefresh } from "./AutoRefresh";
import { Confetti } from "./Confetti";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STEPS = [
  { key: "new", label: "Order received", hint: "The kitchen has your order", emoji: "🧾" },
  { key: "preparing", label: "Being prepared", hint: "Your food is being made with love", emoji: "👨‍🍳" },
  { key: "ready", label: "Ready", hint: "On its way to your table", emoji: "🔔" },
  { key: "completed", label: "Served", hint: "Enjoy your meal!", emoji: "😋" },
] as const;

const HERO: Record<string, { emoji: string; anim: string }> = {
  new: { emoji: "🧾", anim: "animate-wiggle" },
  preparing: { emoji: "👨‍🍳", anim: "animate-bounce-y" },
  ready: { emoji: "🔔", anim: "animate-bell" },
  completed: { emoji: "😋", anim: "animate-pop" },
  cancelled: { emoji: "😕", anim: "" },
};

const HEADLINE: Record<string, string> = {
  new: "Order placed! 🎉",
  preparing: "Cooking up your order",
  ready: "Your order is ready!",
  completed: "Enjoy your meal!",
  cancelled: "Order cancelled",
};

// Rendered on the server on every request; <AutoRefresh> re-runs it to keep the trail live.
export default async function OrderPage({ params }: PageProps<"/r/[slug]/order/[id]">) {
  const { slug, id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const { data } = await supabase.rpc("get_order", { p_id: id });
  if (!data) notFound();
  const order = data as TrackedOrder;
  const restaurant = await getRestaurantBySlug(slug);

  const cancelled = order.status === "cancelled";
  const current = STEPS.findIndex((s) => s.key === order.status);
  const finished = cancelled || order.status === "completed";

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 pb-10 pt-8">
      <Confetti id={order.id} fire={order.status === "new"} />
      <div className="animate-fade-up text-center">
        <div
          className={`animate-pop relative mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full text-5xl ${cancelled ? "bg-stone-200" : finished ? "" : "animate-ring"}`}
          style={cancelled ? undefined : { background: "var(--brand-soft)" }}
        >
          <span className={`inline-block ${HERO[order.status].anim}`}>{HERO[order.status].emoji}</span>
        </div>
        <h1 className="text-[26px] font-black tracking-tight">{HEADLINE[order.status]}</h1>
        <p className="mt-1 text-sm text-stone-500">
          Thanks, {order.customer_name} · Order #{order.order_no} · Table {order.table_number}
        </p>
        <div className="mt-3 flex justify-center"><AutoRefresh active={!finished} /></div>
      </div>

      {cancelled ? (
        <div className="rounded-3xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          This order was cancelled. Please speak to the staff if this is unexpected.
        </div>
      ) : (
        <ol className="animate-fade-up rounded-3xl bg-white p-5 shadow-[0_6px_20px_rgb(0_0_0/.06)] ring-1 ring-black/[.04]" style={{ animationDelay: "80ms" }}>
          {STEPS.map((s, i) => {
            const done = i < current || order.status === "completed";
            const isCurrent = i === current && order.status !== "completed";
            return (
              <li key={s.key} className="relative flex gap-4 pb-6 last:pb-0">
                {i < STEPS.length - 1 && (
                  <span className="absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 bg-stone-200">
                    <span
                      className="absolute inset-x-0 top-0 bg-[var(--brand)] transition-all duration-700"
                      style={{ height: done ? "100%" : "0%" }}
                    />
                  </span>
                )}
                <span
                  className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors duration-500 ${
                    done || isCurrent ? "btn-brand" : "bg-stone-200 text-stone-500"
                  } ${isCurrent ? "animate-ring" : ""}`}
                >
                  {done ? <Check size={16} strokeWidth={3} /> : <span className="text-sm">{s.emoji}</span>}
                </span>
                <div className="pt-1">
                  <div className={`font-bold leading-tight ${done || isCurrent ? "" : "text-stone-400"}`}>{s.emoji} {s.label}</div>
                  {(isCurrent || (done && i === current)) && <div className="mt-0.5 text-sm text-stone-500">{s.hint}</div>}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <div className="animate-fade-up rounded-3xl bg-white p-5 shadow-[0_6px_20px_rgb(0_0_0/.06)] ring-1 ring-black/[.04]" style={{ animationDelay: "140ms" }}>
        <h2 className="mb-2 text-sm font-semibold text-stone-500">Your order</h2>
        <ul className="divide-y divide-stone-100 text-[15px]">
          {order.items.map((i, idx) => (
            <li key={idx} className="flex justify-between gap-3 py-2.5">
              <span><span className="mr-1.5">{foodEmoji(i.name)}</span><b className="mr-1.5 text-stone-400">{i.quantity}×</b>{i.name}</span>
              <span className="font-medium">{formatINR(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-1 flex items-baseline justify-between border-t border-stone-200 pt-3">
          <span className="text-sm text-stone-500">{order.is_paid ? "Paid ✓" : "Total · pay at the restaurant"}</span>
          <span className="text-2xl font-black">{formatINR(order.total)}</span>
        </div>
      </div>

      {restaurant?.google_place_id && (order.status === "ready" || order.status === "completed") && (
        <Link
          href={`/r/${slug}/review`}
          className="animate-fade-up flex items-center gap-3 rounded-3xl p-4 shadow-lg shadow-black/10 transition active:scale-[.98]"
          style={{ background: "linear-gradient(135deg, var(--brand), var(--brand-deep))", color: "var(--brand-fg)" }}
        >
          <span className="text-3xl">⭐</span>
          <span className="flex-1 leading-tight">
            <span className="block font-black">Enjoyed it?</span>
            <span className="block text-sm opacity-90">Leave a quick Google review in 20 seconds</span>
          </span>
          <span aria-hidden className="text-xl font-black">→</span>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Link href={`/r/${slug}?table=${order.table_number}`} className="btn btn-ghost !rounded-2xl !py-3.5">➕ Order more</Link>
        <Link href={`/r/${slug}/orders`} className="btn btn-brand !rounded-2xl !py-3.5 shadow-lg shadow-black/15">🧾 My bill</Link>
      </div>
    </div>
  );
}
