import Link from "next/link";
import { LogOut } from "lucide-react";
import { signOut } from "@/app/login/actions";

export function PanelShell({
  title,
  subtitle,
  nav,
  children,
}: {
  title: string;
  subtitle?: string;
  nav: { href: string; label: string }[];
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-stone-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <div className="mr-2">
            <div className="text-sm font-semibold leading-tight">{title}</div>
            {subtitle && <div className="text-xs text-stone-500">{subtitle}</div>}
          </div>
          <nav className="flex flex-1 gap-1 text-sm">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-md px-3 py-1.5 text-stone-600 hover:bg-stone-100 hover:text-stone-900">
                {n.label}
              </Link>
            ))}
          </nav>
          <form action={signOut}>
            <button className="btn btn-ghost !px-3 !py-1.5"><LogOut size={14} /> Sign out</button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
