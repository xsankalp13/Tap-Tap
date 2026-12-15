// A guest's "table session": their name and the orders they placed, remembered on this device
// for 4 hours so they can see what they ordered and their bill. Browser-only.
const TTL = 4 * 60 * 60 * 1000;

type Stored = { name: string; ts: number; orders: { id: string; ts: number }[] };
export type GuestSession = { name: string; orderIds: string[] };

const key = (slug: string) => `taptap-session-${slug}`;

export function readSession(slug: string): GuestSession | null {
  try {
    const raw = localStorage.getItem(key(slug));
    if (!raw) return null;
    const s = JSON.parse(raw) as Stored;
    const now = Date.now();
    if (now - s.ts > TTL) {
      localStorage.removeItem(key(slug));
      return null;
    }
    const orders = s.orders.filter((o) => now - o.ts <= TTL);
    return { name: s.name, orderIds: orders.map((o) => o.id) };
  } catch {
    return null;
  }
}

/** Call after placing an order: refreshes the 4-hour window and remembers the order. */
export function recordOrder(slug: string, name: string, orderId: string) {
  const now = Date.now();
  let orders: Stored["orders"] = [];
  try {
    const prev = JSON.parse(localStorage.getItem(key(slug)) ?? "null") as Stored | null;
    if (prev && now - prev.ts <= TTL) orders = prev.orders.filter((o) => now - o.ts <= TTL);
  } catch {}
  orders.push({ id: orderId, ts: now });
  localStorage.setItem(key(slug), JSON.stringify({ name, ts: now, orders } satisfies Stored));
}
