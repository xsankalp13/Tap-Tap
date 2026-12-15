"use client";
import { useEffect, useState } from "react";

const COLORS = ["var(--brand)", "#fbbf24", "#34d399", "#60a5fa", "#f472b6", "#a78bfa"];

/** One-time celebration the first time a fresh order page is opened on this device. */
export function Confetti({ id, fire }: { id: string; fire: boolean }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!fire) return;
    const k = `confetti-${id}`;
    if (sessionStorage.getItem(k)) return;
    sessionStorage.setItem(k, "1");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShow(true);
    setTimeout(() => setShow(false), 4000); // intentionally not cleared: StrictMode re-runs effects
  }, [id, fire]);

  if (!show) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {Array.from({ length: 36 }, (_, i) => (
        <span
          key={i}
          className="absolute top-0 block rounded-[2px]"
          style={{
            left: `${(i * 29) % 100}%`,
            width: 6 + (i % 4) * 2,
            height: 10 + (i % 3) * 3,
            background: COLORS[i % COLORS.length],
            ["--dx" as string]: `${((i * 13) % 80) - 40}px`,
            animation: `confetti ${2.2 + (i % 5) * 0.35}s ${(i % 9) * 0.12}s cubic-bezier(.3,.6,.4,1) both`,
          }}
        />
      ))}
    </div>
  );
}
