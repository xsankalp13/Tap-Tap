"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Re-runs the server component every few seconds (while visible) so the page stays live. */
export function AutoRefresh({ active, every = 4000 }: { active: boolean; every?: number }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const tick = () => { if (document.visibilityState === "visible") router.refresh(); };
    const t = setInterval(tick, every);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", tick); };
  }, [active, every, router]);

  if (!active) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-stone-500 shadow-sm ring-1 ring-stone-200">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
      </span>
      Live
    </span>
  );
}
