import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BillsBoard } from "./BillsBoard";
import type { Order } from "@/lib/types";

export default async function BillsPage() {
  const { restaurant } = await requireStaff();
  const supabase = await createClient();
  // Unpaid, non-cancelled orders = each table's running bill.
  const { data } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .eq("restaurant_id", restaurant.id)
    .eq("is_paid", false)
    .neq("status", "cancelled")
    .order("created_at", { ascending: true });
  return <BillsBoard restaurantId={restaurant.id} numTables={restaurant.num_tables} initial={(data ?? []) as Order[]} />;
}
