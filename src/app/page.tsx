import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="text-5xl font-bold tracking-tight">Tap Tap</h1>
      <p className="max-w-md text-stone-600">
        Table ordering for restaurants. Guests scan the QR code on their table, order from the menu,
        and the kitchen sees it instantly.
      </p>
      <Link href="/login" className="btn btn-primary">Admin sign in</Link>
    </div>
  );
}
