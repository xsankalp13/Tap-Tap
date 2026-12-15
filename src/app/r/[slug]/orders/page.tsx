import { MyOrders } from "./MyOrders";

export const metadata = { title: "My orders & bill" };

export default async function MyOrdersPage({ params }: PageProps<"/r/[slug]/orders">) {
  const { slug } = await params;
  return <MyOrders slug={slug} />;
}
