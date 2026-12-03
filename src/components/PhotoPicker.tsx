"use client";

import { ImagePlus } from "lucide-react";
import { useId, useState } from "react";
import { photoToDataUrl } from "@/lib/photo";
import type { MenuItem } from "@/lib/types";
import { DishImage } from "./DishArt";

/** Thumbnail of a dish with a button to add or replace its photo. */
export function PhotoPicker({ item, onChange }: { item: MenuItem; onChange: (photo: string | undefined) => void }) {
  const id = useId();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <div className="flex items-center gap-2">
      <DishImage item={item} className="h-11 w-11 shrink-0 rounded-lg" />
      <div className="min-w-0">
        <label htmlFor={id} className="inline-flex cursor-pointer items-center gap-1 text-[13px] font-semibold text-[#1f6f8b] hover:underline">
          <ImagePlus size={14} aria-hidden />
          {busy ? "Resizing…" : item.photo ? "Change photo" : "Add photo"}
        </label>
        <input
          id={id}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setBusy(true);
            setError(null);
            try {
              onChange(await photoToDataUrl(file));
            } catch (err) {
              setError(err instanceof Error ? err.message : "That photo couldn't be read. Try another one.");
            } finally {
              setBusy(false);
            }
          }}
        />
        {item.photo && (
          <button onClick={() => onChange(undefined)} className="ml-2 text-[12.5px] text-slate hover:text-chilli">
            Remove
          </button>
        )}
        {error && <div role="alert" className="text-[12px] text-chilli">{error}</div>}
      </div>
    </div>
  );
}
