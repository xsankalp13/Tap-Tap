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
      <section className="relative overflow-hidden bg-stone-900 px-6 pb-16 pt-20 text-center text-white">
        <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-rose-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="relative mx-auto max-w-xl animate-fade-up">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-2xl font-black text-stone-900">T</div>
          <h1 className="text-5xl font-black tracking-tight">Tap Tap</h1>
          <p className="mx-auto mt-4 max-w-md text-lg text-stone-300">
            Table ordering for restaurants. Scan, order, enjoy.
          </p>
          <Link href="/login" className="btn mt-8 !px-7 !py-3 bg-white text-stone-900 hover:bg-stone-200">Admin sign in</Link>
        </div>
      </section>
      <section className="mx-auto grid w-full max-w-4xl gap-4 px-4 py-10 sm:grid-cols-3">
        {features.map((f, i) => (
          <div key={f.title} className="card animate-fade-up" style={{ animationDelay: `${i * 80}ms` }}>
            <f.icon className="mb-3 text-stone-900" size={24} />
            <h2 className="font-semibold">{f.title}</h2>
            <p className="mt-1 text-sm text-stone-500">{f.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
