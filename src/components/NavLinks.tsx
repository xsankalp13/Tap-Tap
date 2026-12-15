"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLinks({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  // The shortest href (the section root) only matches exactly.
  const root = items.reduce((a, b) => (a.href.length <= b.href.length ? a : b)).href;
  return (
    <nav className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 sm:pb-0">
      {items.map((n) => {
        const active = n.href === root ? path === n.href : path.startsWith(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
              active ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}
