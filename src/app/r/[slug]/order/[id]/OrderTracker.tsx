"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatINR } from "@/lib/utils";
import type { TrackedOrder } from "@/lib/types";

const STEPS = [
  { key: "new", label: "Order received" },
  { key: "preparing", label: "Being prepared" },
  { key: "ready", label: "Ready" },
  { key: "completed", label: "Served" },
] as const;

export function OrderTracker({ id }: { id: string }) {
  const [supabase] = useState(() => createClient());
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let stop = false;
    async function load() {
      const { data } = await supabase.rpc("get_order", { p_id: id });
      if (stop) return;
      if (data) setOrder(data as TrackedOrder);
      else setMissing(true);
    }
    load();
    const t = setInterval(load, 5000);
    return () => { stop = true; clearInterval(t); };
  }, [supabase, id]);

  if (missing) return <p className="py-16 text-center text-stone-500">We couldn&apos;t find this order.</p>;
  if (!order) return <p className="py-16 text-center text-stone-500">Loading your order…</p>;

  const cancelled = order.status === "cancelled";
  const current = STEPS.findIndex((s) => s.key === order.status);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold">Thanks, {order.customer_name}!</h1>
        <p className="text-sm text-stone-500">Order #{order.order_no} · Table {order.table_number}</p>
      </div>

      {cancelled ? (
        <div className="card border-red-200 bg-red-50 text-sm text-red-700">This order was cancelled. Please speak to the staff.</div>
      ) : (
        <ol className="card space-y-3">
          {STEPS.map((s, i) => (
            <li key={s.key} className="flex items-center gap-3">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${i <= current ? "btn-brand" : "bg-stone-200 text-stone-500"}`}
              >
                {i < current || order.status === "completed" ? "✓" : i + 1}
              </span>
              <span className={i === current ? "font-semibold" : i < current ? "text-stone-700" : "text-stone-400"}>{s.label}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="card">
        <ul className="divide-y divide-stone-100 text-sm">
          {order.items.map((i, idx) => (
            <li key={idx} className="flex justify-between py-2">
              <span>{i.quantity} × {i.name}</span>
              <span>{formatINR(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex justify-between border-t border-stone-200 pt-3 font-semibold">
          <span>Total (pay at the restaurant)</span><span>{formatINR(order.total)}</span>
        </div>
      </div>
    </div>
  );
}
