/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRestaurantBySlug } from "@/lib/restaurant";
import { brandStyle } from "@/lib/utils";

export async function generateMetadata({ params }: LayoutProps<"/r/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const r = await getRestaurantBySlug(slug);
  return { title: r ? `${r.name} — Menu` : "Menu" };
}

export default async function RestaurantLayout({ children, params }: LayoutProps<"/r/[slug]">) {
  const { slug } = await params;
  const r = await getRestaurantBySlug(slug);
  if (!r) notFound();

  return (
    <div style={brandStyle(r.primary_color)} className="min-h-screen bg-stone-50">
      <header className="btn-brand">
        <Link href={`/r/${r.slug}`} className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-4">
          {r.logo_url && <img src={r.logo_url} alt="" className="h-12 w-12 rounded-xl bg-white object-cover" />}
          <div>
            <div className="text-lg font-semibold leading-tight">{r.name}</div>
            {r.tagline && <div className="text-sm opacity-80">{r.tagline}</div>}
          </div>
        </Link>
      </header>
      {children}
    </div>
  );
}
