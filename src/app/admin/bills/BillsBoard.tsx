"use client";
import { useCallback, useEffect, useState } from "react";
import { Loader2, Receipt } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatINR, STATUS_LABEL, timeAgo } from "@/lib/utils";
import type { Order } from "@/lib/types";

export function BillsBoard({ restaurantId, numTables, initial }: { restaurantId: string; numTables: number; initial: Order[] }) {
  const [supabase] = useState(() => createClient());
  const [orders, setOrders] = useState<Order[]>(initial);
  const [today, setToday] = useState<number | null>(null);
  const [settling, setSettling] = useState<number | null>(null);

  const refetch = useCallback(async () => {
    const { data } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("restaurant_id", restaurantId)
      .eq("is_paid", false)
      .neq("status", "cancelled")
      .order("created_at", { ascending: true });
    if (data) setOrders(data as Order[]);

    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const { data: paid } = await supabase
      .from("orders")
      .select("total")
      .eq("restaurant_id", restaurantId)
      .eq("is_paid", true)
      .gte("paid_at", start.toISOString());
    setToday((paid ?? []).reduce((s, o) => s + Number(o.total), 0));
  }, [supabase, restaurantId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refetch();
    const channel = supabase
      .channel(`bills-${restaurantId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: `restaurant_id=eq.${restaurantId}` }, refetch)
      .subscribe();
    const poll = setInterval(refetch, 30000);
    return () => { supabase.removeChannel(channel); clearInterval(poll); };
  }, [supabase, restaurantId, refetch]);

  const byTable = new Map<number, Order[]>();
  for (const o of orders) byTable.set(o.table_number, [...(byTable.get(o.table_number) ?? []), o]);
  const open = [...byTable.entries()].sort((a, b) => a[0] - b[0]);
  const outstanding = orders.reduce((s, o) => s + o.total, 0);
  const free = Array.from({ length: numTables }, (_, i) => i + 1).filter((n) => !byTable.has(n));

  async function settle(table: number, total: number) {
    if (!confirm(`Mark Table ${table} as paid? Collected: ${formatINR(total)}`)) return;
    setSettling(table);
    const { error } = await supabase
      .from("orders")
      .update({ is_paid: true, paid_at: new Date().toISOString() })
      .eq("restaurant_id", restaurantId)
      .eq("table_number", table)
      .eq("is_paid", false)
      .neq("status", "cancelled");
    setSettling(null);
    if (error) alert(error.message);
    refetch();
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black tracking-tight">Table bills</h1>

      <div className="grid grid-cols-2 gap-3">
        <div className="card !rounded-3xl !p-4">
          <div className="text-xs text-stone-500">⏳ Outstanding now</div>
          <div className="mt-0.5 text-2xl font-extrabold tracking-tight">{formatINR(outstanding)}</div>
          <div className="text-xs text-stone-400">{open.length} table{open.length === 1 ? "" : "s"} open</div>
        </div>
        <div className="card !rounded-3xl !p-4">
          <div className="text-xs text-stone-500">💰 Collected today</div>
          <div className="mt-0.5 text-2xl font-extrabold tracking-tight text-green-700">{today === null ? "…" : formatINR(today)}</div>
          <div className="text-xs text-stone-400">Marked as paid</div>
        </div>
      </div>

      {open.length === 0 ? (
        <div className="card py-14 text-center text-stone-500">
          <Receipt className="mx-auto mb-2 text-stone-300" size={36} />
          <p className="font-medium">No open bills</p>
          <p className="text-sm">Tables with unpaid orders will show up here.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {open.map(([table, list]) => {
            const total = list.reduce((s, o) => s + o.total, 0);
            const inKitchen = list.filter((o) => o.status === "new" || o.status === "preparing").length;
            const names = [...new Set(list.map((o) => o.customer_name))].join(", ");
            return (
              <article key={table} className="card animate-fade-up flex flex-col !rounded-3xl !p-0">
                <div className="flex items-start justify-between gap-3 border-b border-stone-100 p-4">
                  <div>
                    <div className="text-xl font-black leading-tight">🍽️ Table {table}</div>
                    <div className="max-w-[12rem] truncate text-xs text-stone-500">{names}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-extrabold tracking-tight">{formatINR(total)}</div>
                    <div className="text-xs text-stone-500">{list.length} order{list.length === 1 ? "" : "s"}</div>
                  </div>
                </div>

                <div className="flex-1 space-y-3 p-4">
                  {list.map((o) => (
                    <div key={o.id} className="text-sm">
                      <div className="mb-1 flex items-center justify-between text-xs text-stone-500">
                        <span>#{o.order_no} · {o.customer_name} · {timeAgo(o.created_at)}</span>
                        <span className="rounded-full bg-stone-100 px-2 py-0.5">{STATUS_LABEL[o.status]}</span>
                      </div>
                      <ul className="space-y-0.5">
                        {o.order_items.map((i) => (
                          <li key={i.id} className="flex justify-between gap-3">
                            <span><b className="mr-1 text-stone-400">{i.quantity}×</b>{i.name}</span>
                            <span className="text-stone-600">{formatINR(i.price * i.quantity)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                <div className="border-t border-stone-100 p-4">
                  {inKitchen > 0 && <p className="mb-2 text-xs text-amber-700">{inKitchen} order{inKitchen === 1 ? " is" : "s are"} still in the kitchen</p>}
                  <button onClick={() => settle(table, total)} disabled={settling === table} className="btn btn-brand w-full !py-3">
                    {settling === table && <Loader2 size={16} className="animate-spin" />}
                    Mark paid · {formatINR(total)}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {free.length > 0 && open.length > 0 && (
        <p className="text-xs text-stone-400">Free tables: {free.join(", ")}</p>
      )}
    </div>
  );
}
