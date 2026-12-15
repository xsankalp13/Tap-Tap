"use client";
import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/SubmitButton";
import { slugify } from "@/lib/utils";
import type { Restaurant } from "@/lib/types";

type Action = (prev: { error?: string; ok?: string } | undefined, fd: FormData) => Promise<{ error?: string; ok?: string } | undefined>;

export function RestaurantForm({
  action,
  restaurant,
  withOwner,
}: {
  action: Action;
  restaurant?: Restaurant;
  withOwner?: boolean;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const [name, setName] = useState(restaurant?.name ?? "");
  const [slug, setSlug] = useState(restaurant?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!restaurant);
  const [color, setColor] = useState(restaurant?.primary_color ?? "#e11d48");

  return (
    <form action={formAction} className="card space-y-4">
      {restaurant && <input type="hidden" name="id" value={restaurant.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Restaurant name</label>
          <input
            name="name" required className="input" value={name}
            onChange={(e) => { setName(e.target.value); if (!slugTouched) setSlug(slugify(e.target.value)); }}
          />
        </div>
        <div>
          <label className="label">URL slug</label>
          <div className="flex items-center gap-1 text-sm text-stone-500">
            <span>/r/</span>
            <input
              name="slug" required className="input" value={slug}
              onChange={(e) => { setSlugTouched(true); setSlug(slugify(e.target.value)); }}
            />
          </div>
        </div>
        <div className="sm:col-span-2">
          <label className="label">Tagline (optional)</label>
          <input name="tagline" className="input" defaultValue={restaurant?.tagline ?? ""} maxLength={120} />
        </div>
        <div>
          <label className="label">Brand colour</label>
          <div className="flex items-center gap-3">
            <input type="color" name="primary_color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-14 cursor-pointer rounded border border-stone-300" />
            <code className="text-sm text-stone-600">{color}</code>
          </div>
        </div>
        <div>
          <label className="label">Number of tables</label>
          <input name="num_tables" type="number" min={1} max={500} required className="input" defaultValue={restaurant?.num_tables ?? 10} />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Google Place ID (for the review NFC card, optional)</label>
          <input name="google_place_id" className="input font-mono text-sm" placeholder="ChIJN1t_tDeuEmsRUsoyG83frY4" defaultValue={restaurant?.google_place_id ?? ""} />
          <p className="mt-1 text-xs text-stone-500">
            Find it with Google&apos;s{" "}
            <a className="underline" target="_blank" rel="noreferrer" href="https://developers.google.com/maps/documentation/places/web-service/place-id">Place ID finder</a>.
            Guests who tap the NFC card get an AI-drafted review and are sent to this business&apos;s Google review page.
          </p>
        </div>
        <div className="sm:col-span-2">
          <label className="label">Logo (JPG / PNG / WebP, max 3 MB)</label>
          {restaurant?.logo_url && (
            <div className="mb-2 flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={restaurant.logo_url} alt="" className="h-14 w-14 rounded-xl object-cover" />
              <label className="flex items-center gap-2 text-sm text-stone-600">
                <input type="checkbox" name="remove_logo" /> Remove current logo
              </label>
            </div>
          )}
          <input type="file" name="logo" accept="image/jpeg,image/png,image/webp" className="input" />
        </div>
      </div>

      {withOwner && (
        <fieldset className="space-y-4 border-t border-stone-200 pt-4">
          <legend className="text-sm font-medium">Restaurant login</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Owner email</label>
              <input name="owner_email" type="email" required className="input" />
            </div>
            <div>
              <label className="label">Temporary password (min 8)</label>
              <input name="owner_password" type="text" required minLength={8} className="input" autoComplete="off" />
            </div>
          </div>
        </fieldset>
      )}

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state?.ok && <p className="text-sm text-green-700">{state.ok}</p>}
      <SubmitButton>{restaurant ? "Save changes" : "Create restaurant"}</SubmitButton>
    </form>
  );
}
