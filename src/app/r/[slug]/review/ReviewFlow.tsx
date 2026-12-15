"use client";
import { useState, useTransition } from "react";
import { Check, Copy, Loader2, RefreshCw, Sparkles, Star } from "lucide-react";
import { foodEmoji } from "@/lib/utils";
import { generateReview } from "./actions";
import { IMPROVE, LANGS, LIKED, RATING_EMOJI, RATING_TEXT } from "./options";

type Dish = { id: string; name: string };

function toggle<T>(set: Set<T>, v: T, max = 99) {
  const n = new Set(set);
  if (n.has(v)) n.delete(v);
  else if (n.size < max) n.add(v);
  return n;
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older / restricted browsers: fall back to a hidden textarea.
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

export function ReviewFlow({ slug, restaurantName, placeId, dishes }: { slug: string; restaurantName: string; placeId: string; dishes: Dish[] }) {
  const [rating, setRating] = useState(0);
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const [improve, setImprove] = useState<Set<string>>(new Set());
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [lang, setLang] = useState("english");
  const [note, setNote] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  const reviewUrl = `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;
  const showLiked = rating >= 3;
  const showImprove = rating > 0 && rating <= 3;
  const hasChoice = liked.size + improve.size + picked.size > 0;

  function write() {
    setError("");
    start(async () => {
      const res = await generateReview({
        slug, rating, liked: [...liked], improve: [...improve], dishIds: [...picked], language: lang, note,
      });
      if ("error" in res) setError(res.error);
      else setText(res.text);
    });
  }

  async function copyAndGo() {
    await copyText(text);
    setCopied(true);
    setTimeout(() => window.location.assign(reviewUrl), 1400);
  }

  const chip = (on: boolean) =>
    `flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold transition active:scale-95 ${
      on ? "btn-brand shadow-md" : "bg-white text-stone-700 shadow-sm ring-1 ring-black/5"
    }`;
  const card = "animate-fade-up rounded-3xl bg-white p-5 shadow-[0_6px_20px_rgb(0_0_0/.06)] ring-1 ring-black/[.04]";

  // ───── Result screen ─────
  if (text) {
    return (
      <div className="mx-auto max-w-md space-y-4 px-4 pb-10 pt-8">
        <div className="animate-fade-up text-center">
          <p className="animate-pop text-5xl">🎉</p>
          <h1 className="mt-2 text-2xl font-black tracking-tight">Your review is ready</h1>
          <p className="text-sm text-stone-500">Edit it however you like. Then we&apos;ll copy it and take you to Google.</p>
        </div>

        <div className={card}>
          <div className="mb-2 flex gap-0.5" aria-label={`${rating} stars`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Star key={n} size={20} className={n <= rating ? "fill-amber-400 text-amber-400" : "text-stone-300"} />
            ))}
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            maxLength={700}
            className="w-full resize-none rounded-2xl border-0 bg-stone-50 p-3.5 text-[15px] leading-relaxed outline-none ring-1 ring-stone-200 focus:ring-2 focus:ring-[var(--brand)]"
          />
          <div className="mt-1 text-right text-xs text-stone-400">{text.length}/700</div>
        </div>

        <button onClick={copyAndGo} disabled={copied || !text.trim()} className="btn btn-brand w-full !rounded-2xl !py-4 text-base font-extrabold shadow-lg shadow-black/20">
          {copied ? <Check size={18} /> : <Copy size={18} />}
          {copied ? "Copied! Opening Google…" : "Copy & open Google"}
        </button>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={write} disabled={pending || copied} className="btn btn-ghost !rounded-2xl !py-3">
            {pending ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} Write another
          </button>
          <button onClick={() => setText("")} disabled={copied} className="btn btn-ghost !rounded-2xl !py-3">Change answers</button>
        </div>
        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-center text-sm text-red-600">{error}</p>}
        <p className="text-center text-xs text-stone-400">On Google, long-press the review box and tap Paste.</p>

        {copied && (
          <div className="animate-fade-in fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-6">
            <div className="animate-pop w-full max-w-xs rounded-3xl bg-white p-6 text-center shadow-2xl">
              <p className="text-5xl">📋</p>
              <p className="mt-2 text-lg font-black">Copied!</p>
              <p className="text-sm text-stone-500">Paste it into the review box on Google.</p>
              <Loader2 className="mx-auto mt-4 animate-spin text-stone-400" size={20} />
            </div>
          </div>
        )}
      </div>
    );
  }

  // ───── Questions ─────
  return (
    <div className="mx-auto max-w-md space-y-4 px-4 pb-32 pt-8">
      <div className="animate-fade-up text-center">
        <p className="text-4xl">{rating ? RATING_EMOJI[rating] : "🙏"}</p>
        <h1 className="mt-2 text-2xl font-black tracking-tight">How was {restaurantName}?</h1>
        <p className="text-sm text-stone-500">Takes 20 seconds. Tap a few options and we&apos;ll draft your review.</p>
      </div>

      <div className={`${card} text-center`}>
        <div className="flex justify-center gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} onClick={() => setRating(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`} className="p-1 transition active:scale-75">
              <Star
                key={n <= rating ? `on-${n}` : `off-${n}`}
                size={44}
                strokeWidth={1.5}
                className={n <= rating ? "animate-pop fill-amber-400 text-amber-400" : "text-stone-300"}
              />
            </button>
          ))}
        </div>
        <p className="mt-2 h-5 text-sm font-bold text-stone-600">{RATING_TEXT[rating]}</p>
      </div>

      {rating > 0 && (
        <>
          {showLiked && (
            <div className={card}>
              <h2 className="mb-3 font-black">What did you like?</h2>
              <div className="flex flex-wrap gap-2">
                {LIKED.map((a) => (
                  <button key={a.key} onClick={() => setLiked(toggle(liked, a.key))} className={chip(liked.has(a.key))}>
                    <span>{a.emoji}</span> {a.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {showImprove && (
            <div className={card}>
              <h2 className="mb-3 font-black">What could be better?</h2>
              <div className="flex flex-wrap gap-2">
                {IMPROVE.map((a) => (
                  <button key={a.key} onClick={() => setImprove(toggle(improve, a.key))} className={chip(improve.has(a.key))}>
                    <span>{a.emoji}</span> {a.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {dishes.length > 0 && (
            <div className={card}>
              <h2 className="font-black">What did you have?</h2>
              <p className="mb-3 text-xs text-stone-500">Optional, pick up to 3</p>
              <div className="flex flex-wrap gap-2">
                {dishes.map((d) => (
                  <button key={d.id} onClick={() => setPicked(toggle(picked, d.id, 3))} className={chip(picked.has(d.id))}>
                    <span>{foodEmoji(d.name)}</span> {d.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className={card}>
            <h2 className="mb-3 font-black">Language</h2>
            <div className="flex flex-wrap gap-2">
              {LANGS.map((l) => (
                <button key={l.key} onClick={() => setLang(l.key)} className={chip(lang === l.key)}>{l.label}</button>
              ))}
            </div>
            <label className="label mt-4">Anything else to add? (optional)</label>
            <input className="input" value={note} maxLength={140} onChange={(e) => setNote(e.target.value)} placeholder="e.g. loved the filter coffee" />
          </div>
        </>
      )}

      {rating > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[var(--brand-tint)] via-[var(--brand-tint)] to-transparent p-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-8">
          <div className="mx-auto max-w-md">
            {error && <p className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-center text-sm text-red-600">{error}</p>}
            <button onClick={write} disabled={pending || !hasChoice} className="btn btn-brand w-full !rounded-2xl !py-4 text-base font-extrabold shadow-lg shadow-black/20">
              {pending ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
              {pending ? "Writing your review…" : hasChoice ? "Write my review" : "Pick at least one option"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
