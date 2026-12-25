// How strongly a painting may light the dark page behind it. Dark and middling paintings glow in full;
// a pale one would throw a grey fog over its own caption, so its glow is held back to the same brightness.
import path from 'node:path';
import sharp from 'sharp';
export const FULL = .6, CEILING = .3;
export const glowFor = light => Number(Math.min(FULL, CEILING / Math.min(1, Math.max(.01, light) * 1.5)).toFixed(2));
export async function paintingGlow(src) {
  if (!src?.startsWith('/uploads/')) return FULL;
  try {
    // Eight bands, top to bottom: the caption sits under the lowest ones.
    const { data } = await sharp(path.join(process.cwd(), 'public', decodeURIComponent(src))).removeAlpha().toColourspace('srgb').resize(1, 8, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
    const bands = Array.from({ length: 8 }, (_, i) => (.2126 * data[i * 3] + .7152 * data[i * 3 + 1] + .0722 * data[i * 3 + 2]) / 255);
    const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
    return glowFor(Math.max(mean(bands), mean(bands.slice(4))));
  } catch { return FULL; }
}
