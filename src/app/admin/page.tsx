import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { OrdersBoard } from "./OrdersBoard";
import type { Order } from "@/lib/types";

export default async function OrdersPage() {
  const { restaurant } = await requireStaff();
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .eq("restaurant_id", restaurant.id)
    .order("created_at", { ascending: false })
    .limit(100);
  return <OrdersBoard restaurantId={restaurant.id} initial={(data ?? []) as Order[]} />;
}
