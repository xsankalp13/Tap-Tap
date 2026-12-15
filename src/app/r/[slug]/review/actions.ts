"use server";
import { headers } from "next/headers";
import { getRestaurantBySlug } from "@/lib/restaurant";
import { createClient } from "@/lib/supabase/server";
import { buildMessages, cleanReview, type ReviewInput } from "@/lib/review-prompt";
import { LIKED, IMPROVE, LANGS } from "./options";

type Result = { text: string } | { error: string };

// Best-effort per-IP limit (per server instance) to stop strangers burning API credit.
const hits = new Map<string, { n: number; reset: number }>();
function limited(ip: string) {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now > h.reset) {
    hits.set(ip, { n: 1, reset: now + 10 * 60_000 });
    return false;
  }
  h.n += 1;
  return h.n > 8;
}

async function callGroq(messages: unknown[], withReasoning: boolean) {
  return fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
      messages,
      temperature: 1,
      top_p: 0.95,
      max_completion_tokens: 1024, // gpt-oss "thinks" first; leave room so the answer isn't cut off
      ...(withReasoning ? { reasoning_effort: "low" } : {}),
    }),
    signal: AbortSignal.timeout(25_000),
  });
}

export async function generateReview(input: {
  slug: string;
  rating: number;
  liked: string[];
  improve: string[];
  dishIds: string[];
  language: string;
  note: string;
}): Promise<Result> {
  if (!process.env.GROQ_API_KEY) return { error: "The review writer isn't set up yet." };

  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  if (limited(ip)) return { error: "Too many tries. Please wait a few minutes and try again." };

  const restaurant = await getRestaurantBySlug(input.slug);
  if (!restaurant) return { error: "Restaurant not found." };

  const rating = Math.round(input.rating);
  if (!(rating >= 1 && rating <= 5)) return { error: "Pick a star rating first." };
  const language = LANGS.find((l) => l.key === input.language)?.key ?? "english";

  // Only whitelisted aspects and dishes that really belong to this restaurant reach the prompt.
  const liked = LIKED.filter((a) => input.liked.includes(a.key)).map((a) => a.prompt);
  const improve = IMPROVE.filter((a) => input.improve.includes(a.key)).map((a) => a.prompt);
  let dishes: string[] = [];
  if (input.dishIds.length) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("menu_items")
      .select("name")
      .eq("restaurant_id", restaurant.id)
      .in("id", input.dishIds.slice(0, 3));
    dishes = (data ?? []).map((d) => d.name);
  }

  const review: ReviewInput = {
    restaurant: restaurant.name,
    rating,
    liked,
    improve,
    dishes,
    language: language as ReviewInput["language"],
    note: input.note.replace(/\s+/g, " ").trim().slice(0, 140),
  };
  const messages = buildMessages(review);

  try {
    let res = await callGroq(messages, true);
    if (res.status === 400) res = await callGroq(messages, false); // model doesn't accept reasoning_effort
    if (!res.ok) return { error: "Couldn't write the review right now. Please try again." };
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = cleanReview(json.choices?.[0]?.message?.content ?? "");
    if (text.length < 10) return { error: "Couldn't write the review right now. Please try again." };
    return { text };
  } catch {
    return { error: "That took too long. Please try again." };
  }
}
