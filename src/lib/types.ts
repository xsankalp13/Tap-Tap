export type Restaurant = {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  logo_url: string | null;
  primary_color: string;
  num_tables: number;
  google_place_id: string | null;
  is_active: boolean;
  created_at: string;
};

export type Profile = {
  id: string;
  email: string | null;
  role: "superadmin" | "restaurant_admin";
  restaurant_id: string | null;
};

export type Category = { id: string; restaurant_id: string; name: string; sort_order: number };

export type MenuItem = {
  id: string;
  restaurant_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_veg: boolean;
  is_available: boolean;
  sort_order: number;
};

export type OrderStatus = "new" | "preparing" | "ready" | "completed" | "cancelled";

export type OrderItem = { id: string; order_id: string; name: string; price: number; quantity: number };

export type Order = {
  id: string;
  order_no: number;
  restaurant_id: string;
  table_number: number;
  customer_name: string;
  note: string | null;
  status: OrderStatus;
  total: number;
  is_paid: boolean;
  paid_at: string | null;
  created_at: string;
  order_items: OrderItem[];
};

/** Shape returned by the get_order() SQL function (customer order tracking). */
export type TrackedOrder = {
  id: string;
  order_no: number;
  status: OrderStatus;
  total: number;
  is_paid: boolean;
  table_number: number;
  customer_name: string;
  created_at: string;
  restaurant_name: string;
  items: { name: string; price: number; quantity: number }[];
};
