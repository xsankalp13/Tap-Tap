import Link from "next/link";
import { QrCode, ChefHat, Smartphone } from "lucide-react";

const features = [
  { icon: QrCode, title: "Scan at the table", text: "Guests scan a QR code. No app, no sign-up." },
  { icon: Smartphone, title: "Order in seconds", text: "A fast, mobile-first menu with photos and a simple cart." },
  { icon: ChefHat, title: "Kitchen sees it live", text: "Orders pop onto the admin board the moment they're placed." },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <section className="relative overflow-hidden bg-gradient-to-br from-rose-500 via-orange-500 to-amber-400 px-6 pb-20 pt-20 text-center text-white">
        <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-white/20" />
        <div className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-black/10" />
        {[["🍕", "left-[8%] top-[18%]", "-10deg", "0s"], ["🍔", "right-[9%] top-[14%]", "12deg", "1s"], ["🥗", "left-[16%] bottom-[14%]", "8deg", "2s"], ["🍜", "right-[15%] bottom-[18%]", "-8deg", "1.4s"]].map(([e, pos, r, d]) => (
          <span key={e} aria-hidden className={`animate-float pointer-events-none absolute text-5xl opacity-80 ${pos}`} style={{ ["--r" as string]: r, animationDelay: d }}>{e}</span>
        ))}
        <div className="relative mx-auto max-w-xl animate-fade-up">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-3xl font-black text-rose-500 shadow-xl">T</div>
          <h1 className="text-5xl font-black tracking-tight">Tap Tap</h1>
          <p className="mx-auto mt-4 max-w-md text-lg text-white/90">
            Table ordering for restaurants. Scan, order, enjoy.
          </p>
          <Link href="/login" className="btn mt-8 !px-7 !py-3 bg-white text-stone-900 shadow-xl hover:bg-stone-100">Admin sign in</Link>
        </div>
      </section>
      <section className="mx-auto grid w-full max-w-4xl gap-4 px-4 py-10 sm:grid-cols-3">
        {features.map((f, i) => (
          <div key={f.title} className="card animate-fade-up !rounded-3xl" style={{ animationDelay: `${i * 80}ms` }}>
            <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-100 text-rose-600"><f.icon size={22} /></span>
            <h2 className="font-semibold">{f.title}</h2>
            <p className="mt-1 text-sm text-stone-500">{f.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
