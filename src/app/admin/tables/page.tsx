import { headers } from "next/headers";
import QRCode from "qrcode";
import { requireStaff } from "@/lib/auth";
import { PrintButton } from "./PrintButton";
import { CopyLink } from "./CopyLink";

export default async function TablesPage() {
  const { restaurant } = await requireStaff();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const base = `${proto}://${host}/r/${restaurant.slug}`;

  const reviewUrl = `${proto}://${host}/r/${restaurant.slug}/review`;
  const reviewQr = await QRCode.toDataURL(reviewUrl, { margin: 1, width: 200 });

  const tables = await Promise.all(
    Array.from({ length: restaurant.num_tables }, async (_, i) => {
      const n = i + 1;
      const url = `${base}?table=${n}`;
      return { n, url, qr: await QRCode.toDataURL(url, { margin: 1, width: 240 }) };
    }),
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <div>
          <h1 className="text-xl font-semibold">Table QR codes</h1>
          <p className="text-sm text-stone-500">Print these and place one on each table. Scanning opens the menu with the table number filled in.</p>
        </div>
        <PrintButton />
      </div>
      <div className="card flex flex-wrap items-center gap-4 !rounded-3xl print:hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={reviewQr} alt="Review page QR" className="h-24 w-24 rounded-xl" />
        <div className="min-w-0 flex-1">
          <div className="font-black">⭐ Google review NFC card</div>
          <p className="text-sm text-stone-500">
            Write this link onto the NFC card (or print the QR). Guests pick a few options, get an AI-drafted review and are sent to Google.
          </p>
          <code className="mt-1 block truncate text-xs text-stone-600">{reviewUrl}</code>
          {!restaurant.google_place_id && (
            <p className="mt-1 text-sm font-medium text-amber-700">⚠️ No Google Place ID yet. Ask the platform admin to add it so guests can be sent to Google.</p>
          )}
        </div>
        <CopyLink value={reviewUrl} />
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 print:grid-cols-3">
        {tables.map((t) => (
          <div key={t.n} className="card break-inside-avoid text-center !p-4">
            <div className="text-xs text-stone-500">{restaurant.name}</div>
            <div className="text-lg font-semibold">Table {t.n}</div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={t.qr} alt={`QR for table ${t.n}`} className="mx-auto my-2 h-40 w-40" />
            <div className="text-[11px] text-stone-500">Scan to order</div>
          </div>
        ))}
      </div>
    </div>
  );
}
