"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Clock, Volume2, VolumeX } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatINR, minutesSince, timeAgo, STATUS_LABEL } from "@/lib/utils";
import type { Order, OrderStatus } from "@/lib/types";

const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  new: { to: "preparing", label: "Start preparing" },
  preparing: { to: "ready", label: "Mark ready" },
  ready: { to: "completed", label: "Mark served" },
};

const COLUMNS: OrderStatus[] = ["new", "preparing", "ready"];
const COL_EMOJI: Record<string, string> = { new: "🔔", preparing: "🍳", ready: "✅" };

export function OrdersBoard({ restaurantId, initial }: { restaurantId: string; initial: Order[] }) {
  const [supabase] = useState(() => createClient());
  const [orders, setOrders] = useState<Order[]>(initial);
  const [sound, setSound] = useState(false);
  const [tab, setTab] = useState<OrderStatus>("new");
  const soundRef = useRef(false);
  const [, tick] = useState(0);

  const refetch = useCallback(async () => {
    const { data } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("restaurant_id", restaurantId)
      .order("created_at", { ascending: false })
      .limit(100);
    if (data) setOrders(data as Order[]);
  }, [supabase, restaurantId]);

  useEffect(() => { soundRef.current = sound; }, [sound]);

  useEffect(() => {
    const beep = () => {
      try {
        const ctx = new AudioContext();
        const o = ctx.createOscillator();
        o.frequency.value = 880;
        o.connect(ctx.destination);
        o.start();
        o.stop(ctx.currentTime + 0.25);
      } catch {}
    };
    const channel = supabase
      .channel(`orders-${restaurantId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders", filter: `restaurant_id=eq.${restaurantId}` },
        (payload) => {
          if (payload.eventType === "INSERT" && soundRef.current) beep();
          refetch();
        },
      )
      .subscribe();
    const poll = setInterval(refetch, 30000); // safety net if the socket drops
    const clock = setInterval(() => tick((n) => n + 1), 30000); // refresh "x min ago"
    return () => {
      supabase.removeChannel(channel);
      clearInterval(poll);
      clearInterval(clock);
    };
  }, [supabase, restaurantId, refetch]);

  async function setStatus(id: string, status: OrderStatus) {
    setOrders((os) => os.map((o) => (o.id === id ? { ...o, status } : o))); // optimistic
    const { error } = await supabase.from("orders").update({ status }).eq("id", id);
    if (error) alert(error.message);
    refetch();
  }

  const done = orders.filter((o) => o.status === "completed" || o.status === "cancelled");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black tracking-tight">Live orders</h1>
        <button className="btn btn-ghost" onClick={() => setSound((s) => !s)}>
          {sound ? <Volume2 size={16} /> : <VolumeX size={16} />} Sound {sound ? "on" : "off"}
        </button>
      </div>

      {/* Mobile: one column at a time via tabs. Desktop: all three side by side. */}
      <div className="sticky top-[88px] z-10 -mx-4 grid grid-cols-3 gap-1.5 px-4 py-2 backdrop-blur-md sm:top-[60px] lg:hidden">
        {COLUMNS.map((col) => {
          const n = orders.filter((o) => o.status === col).length;
          return (
            <button
              key={col}
              onClick={() => setTab(col)}
              className={`rounded-xl px-2 py-2.5 text-sm font-semibold transition ${tab === col ? "btn-brand shadow-sm" : "bg-white text-stone-600 ring-1 ring-stone-200"}`}
            >
              {COL_EMOJI[col]} {STATUS_LABEL[col]}
              <span className={`ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 text-xs ${tab === col ? "bg-white/25" : col === "new" && n > 0 ? "animate-pulse bg-red-500 text-white" : "bg-stone-100"}`}>{n}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const list = orders.filter((o) => o.status === col).reverse(); // oldest first
          return (
            <section key={col} className={`space-y-3 ${tab === col ? "" : "hidden"} lg:block`}>
              <h2 className="hidden items-center gap-2 text-sm font-semibold uppercase tracking-wide text-stone-500 lg:flex">
                {COL_EMOJI[col]} {STATUS_LABEL[col]}
                <span className="rounded-full bg-white shadow-sm px-2 py-0.5 text-xs text-stone-700">{list.length}</span>
              </h2>
              {list.length === 0 && <p className="rounded-3xl border-2 border-dashed border-stone-300/70 bg-white/50 p-10 text-center text-sm text-stone-400"><span className="mb-1 block text-3xl">😴</span>Nothing here yet</p>}
              {list.map((o) => (
                <OrderCard key={o.id} order={o} onStatus={setStatus} />
              ))}
            </section>
          );
        })}
      </div>

      {done.length > 0 && (
        <details className="card">
          <summary className="cursor-pointer text-sm font-medium">Recent completed / cancelled ({done.length})</summary>
          <div className="mt-3 divide-y divide-stone-100 text-sm">
            {done.slice(0, 30).map((o) => (
              <div key={o.id} className="flex items-center justify-between py-2">
                <span>#{o.order_no} · Table {o.table_number} · {o.customer_name}</span>
                <span className="text-stone-500">
                  {STATUS_LABEL[o.status]} · {formatINR(o.total)} · {timeAgo(o.created_at)}
                </span>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

function OrderCard({ order, onStatus }: { order: Order; onStatus: (id: string, s: OrderStatus) => void }) {
  const next = NEXT[order.status];
  const mins = minutesSince(order.created_at);
  const late = order.status !== "ready" && mins >= 15;
  const accent = order.status === "new" ? "border-l-red-500" : order.status === "preparing" ? "border-l-amber-500" : "border-l-green-500";
  return (
    <article className={`card animate-fade-up space-y-3 border-l-4 ${accent}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xl font-extrabold leading-tight">Table {order.table_number}</div>
          <div className="text-xs text-stone-500">#{order.order_no} · {order.customer_name}</div>
        </div>
        <div className="text-right">
          <div className="font-bold">{formatINR(order.total)}</div>
          <div className={`mt-0.5 flex items-center justify-end gap-1 text-xs ${late ? "font-semibold text-red-600" : "text-stone-500"}`}>
            <Clock size={12} /> {timeAgo(order.created_at)}
          </div>
        </div>
      </div>
      <ul className="space-y-1 rounded-xl bg-stone-50 p-3 text-[15px]">
        {order.order_items.map((i) => (
          <li key={i.id}><b className="mr-1.5">{i.quantity}×</b>{i.name}</li>
        ))}
      </ul>
      {order.note && <p className="rounded-xl bg-amber-50 p-2.5 text-sm text-amber-900">📝 {order.note}</p>}
      <div className="flex gap-2">
        {next && <button className="btn btn-brand flex-1 !py-3" onClick={() => onStatus(order.id, next.to)}>{next.label}</button>}
        <button
          className="btn btn-danger !py-3"
          onClick={() => { if (confirm(`Cancel order #${order.order_no}?`)) onStatus(order.id, "cancelled"); }}
        >
          Cancel
        </button>
      </div>
    </article>
  );
}
