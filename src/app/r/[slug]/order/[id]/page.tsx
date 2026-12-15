import Link from "next/link";
import { OrderTracker } from "./OrderTracker";

export default async function OrderPage({ params }: PageProps<"/r/[slug]/order/[id]">) {
  const { slug, id } = await params;
  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <OrderTracker id={id} />
      <Link href={`/r/${slug}`} className="btn btn-ghost mt-6 w-full">Order something else</Link>
    </div>
  );
}
