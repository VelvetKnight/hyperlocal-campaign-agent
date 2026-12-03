"use client";

/**
 * Turns a dish photo from the owner's phone into a small square JPEG data URL
 * (about 40–80 KB), so it fits in browser storage and the Supabase row.
 */
export async function photoToDataUrl(file: File, size = 560, quality = 0.78): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file, such as a JPG or PNG.");
  if (file.size > 15 * 1024 * 1024) throw new Error("That photo is over 15 MB. Choose a smaller one.");

  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - side) / 2;
  const sy = (bitmap.height - side) / 2;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't resize photos. Try another browser.");
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", quality);
}
