/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { getRestaurantBySlug } from "@/lib/restaurant";
import { brandStyle } from "@/lib/utils";

export async function generateMetadata({ params }: LayoutProps<"/r/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const r = await getRestaurantBySlug(slug);
  return { title: r ? `${r.name} — Menu` : "Menu" };
}

export async function generateViewport({ params }: LayoutProps<"/r/[slug]">): Promise<Viewport> {
  const { slug } = await params;
  const r = await getRestaurantBySlug(slug);
  return { themeColor: r?.primary_color ?? "#ffffff" };
}

export default async function RestaurantLayout({ children, params }: LayoutProps<"/r/[slug]">) {
  const { slug } = await params;
  const r = await getRestaurantBySlug(slug);
  if (!r) notFound();

  return (
    <div style={brandStyle(r.primary_color)} className="min-h-screen bg-[#faf9f7]">
      <header
        className="relative overflow-hidden rounded-b-[2rem] shadow-sm"
        style={{
          background: `radial-gradient(120% 140% at 100% 0%, rgb(255 255 255 / .28), transparent 55%), var(--brand)`,
          color: "var(--brand-fg)",
        }}
      >
        <Link href={`/r/${r.slug}`} className="mx-auto flex max-w-2xl items-center gap-3.5 px-5 pb-7 pt-6">
          {r.logo_url ? (
            <img src={r.logo_url} alt="" className="h-14 w-14 shrink-0 rounded-2xl bg-white object-cover shadow-md ring-2 ring-white/70" />
          ) : (
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/90 text-2xl font-black text-stone-900 shadow-md">
              {r.name[0]}
            </span>
          )}
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-extrabold leading-tight tracking-tight">{r.name}</h1>
            {r.tagline && <p className="truncate text-sm opacity-85">{r.tagline}</p>}
          </div>
        </Link>
      </header>
      {children}
    </div>
  );
}
