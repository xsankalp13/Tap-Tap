import { notFound } from "next/navigation";
import { getRestaurantBySlug } from "@/lib/restaurant";
import { createClient } from "@/lib/supabase/server";
import { ReviewFlow } from "./ReviewFlow";

export const metadata = { title: "Share your experience" };

export default async function ReviewPage({ params }: PageProps<"/r/[slug]/review">) {
  const { slug } = await params;
  const r = await getRestaurantBySlug(slug);
  if (!r) notFound();

  if (!r.google_place_id) {
    return (
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <p className="text-5xl">⭐</p>
        <h1 className="mt-4 text-xl font-black">Reviews aren&apos;t set up yet</h1>
        <p className="mt-1 text-stone-500">Thanks for stopping by! Please ask the staff to share your feedback.</p>
      </div>
    );
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("menu_items")
    .select("id, name")
    .eq("restaurant_id", r.id)
    .eq("is_available", true)
    .order("name")
    .limit(40);

  return <ReviewFlow slug={r.slug} restaurantName={r.name} placeId={r.google_place_id} dishes={data ?? []} />;
}
