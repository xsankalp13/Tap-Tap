import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, X } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatINR } from "@/lib/utils";
import type { TrackedOrder } from "@/lib/types";
import { AutoRefresh } from "./AutoRefresh";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STEPS = [
  { key: "new", label: "Order received", hint: "The kitchen has your order" },
  { key: "preparing", label: "Being prepared", hint: "Your food is being made" },
  { key: "ready", label: "Ready", hint: "On its way to your table" },
  { key: "completed", label: "Served", hint: "Enjoy your meal!" },
] as const;

const HEADLINE: Record<string, string> = {
  new: "Order placed!",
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

  const cancelled = order.status === "cancelled";
  const current = STEPS.findIndex((s) => s.key === order.status);
  const finished = cancelled || order.status === "completed";

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-6">
      <div className="animate-fade-up text-center">
        <div
          className={`animate-pop mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full ${cancelled ? "bg-red-100 text-red-600" : "btn-brand"}`}
        >
          {cancelled ? <X size={32} strokeWidth={3} /> : (
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path className="animate-draw" d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          )}
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight">{HEADLINE[order.status]}</h1>
        <p className="mt-1 text-sm text-stone-500">
          Thanks, {order.customer_name} · Order #{order.order_no} · Table {order.table_number}
        </p>
        <div className="mt-3 flex justify-center"><AutoRefresh active={!finished} /></div>
      </div>

      {cancelled ? (
        <div className="card border-red-200 bg-red-50 text-sm text-red-700">
          This order was cancelled. Please speak to the staff if this is unexpected.
        </div>
      ) : (
        <ol className="card animate-fade-up !p-5" style={{ animationDelay: "80ms" }}>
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
                  {done ? <Check size={16} strokeWidth={3} /> : i + 1}
                </span>
                <div className="pt-1">
                  <div className={`font-semibold leading-tight ${done || isCurrent ? "" : "text-stone-400"}`}>{s.label}</div>
                  {(isCurrent || (done && i === current)) && <div className="mt-0.5 text-sm text-stone-500">{s.hint}</div>}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <div className="card animate-fade-up" style={{ animationDelay: "140ms" }}>
        <h2 className="mb-2 text-sm font-semibold text-stone-500">Your order</h2>
        <ul className="divide-y divide-stone-100 text-[15px]">
          {order.items.map((i, idx) => (
            <li key={idx} className="flex justify-between gap-3 py-2.5">
              <span><b className="mr-1.5 text-stone-500">{i.quantity}×</b>{i.name}</span>
              <span className="font-medium">{formatINR(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-1 flex items-baseline justify-between border-t border-stone-200 pt-3">
          <span className="text-sm text-stone-500">{order.is_paid ? "Paid ✓" : "Total · pay at the restaurant"}</span>
          <span className="text-xl font-bold">{formatINR(order.total)}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Link href={`/r/${slug}?table=${order.table_number}`} className="btn btn-ghost !py-3">Order more</Link>
        <Link href={`/r/${slug}/orders`} className="btn btn-brand !py-3">My bill</Link>
      </div>
    </div>
  );
}
