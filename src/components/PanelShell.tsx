import { LogOut } from "lucide-react";
import { signOut } from "@/app/login/actions";
import { NavLinks } from "./NavLinks";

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
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/90 backdrop-blur print:hidden">
        <div className="mx-auto max-w-6xl px-4 pt-3 sm:flex sm:items-center sm:gap-6 sm:py-3">
          <div className="mb-2 flex items-center justify-between gap-3 sm:mb-0">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold" style={{ background: "var(--brand, #1c1917)", color: "var(--brand-fg, #fff)" }}>
                {title.replace("Tap Tap · ", "")[0]}
              </span>
              <div>
                <div className="text-sm font-semibold leading-tight">{title}</div>
                {subtitle && <div className="max-w-[16rem] truncate text-xs text-stone-500">{subtitle}</div>}
              </div>
            </div>
            <form action={signOut} className="sm:order-last">
              <button className="btn btn-ghost !rounded-full !px-3 !py-1.5" aria-label="Sign out">
                <LogOut size={14} /> <span className="hidden sm:inline">Sign out</span>
              </button>
            </form>
          </div>
          <div className="sm:flex-1"><NavLinks items={nav} /></div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-5 sm:py-6">{children}</main>
    </div>
  );
}
