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
    <div style={{ ...brandStyle(r.primary_color), background: "var(--brand-tint)" }} className="min-h-screen">
      <header
        className="relative overflow-hidden pb-9 pt-5"
        style={{
          background: "linear-gradient(155deg, var(--brand) 20%, var(--brand-deep))",
          color: "var(--brand-fg)",
        }}
      >
        {/* decorations */}
        <div className="pointer-events-none absolute -right-10 -top-14 h-52 w-52 rounded-full bg-white/20" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-black/10" />
        <div className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-full max-w-2xl">
        {[["🍕", "right-6 top-4", "-12deg", "0s"], ["🍔", "right-24 top-14", "10deg", "1.2s"], ["🥗", "right-3 top-20", "6deg", "2.1s"]].map(([e, pos, r2, d]) => (
          <span key={e} aria-hidden className={`animate-float pointer-events-none absolute text-3xl opacity-60 ${pos}`} style={{ ["--r" as string]: r2, animationDelay: d }}>{e}</span>
        ))}
        </div>

        <Link href={`/r/${r.slug}`} className="relative mx-auto flex max-w-2xl items-center gap-3.5 px-5">
          {r.logo_url ? (
            <img src={r.logo_url} alt="" className="h-16 w-16 shrink-0 rounded-2xl bg-white object-cover shadow-lg ring-[3px] ring-white/80" />
          ) : (
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white text-3xl font-black text-stone-900 shadow-lg">
              {r.name[0]}
            </span>
          )}
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-black leading-tight tracking-tight">{r.name}</h1>
            {r.tagline && <p className="truncate text-sm font-medium opacity-90">{r.tagline}</p>}
          </div>
        </Link>
      </header>
      {/* rounded "sheet" that overlaps the hero */}
      <div className="relative -mt-5 rounded-t-[1.75rem]" style={{ background: "var(--brand-tint)" }}>{children}</div>
    </div>
  );
}
