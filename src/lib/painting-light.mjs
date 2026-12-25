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

// The light around a card, already blurred, as a picture of about a hundred pixels. A live CSS blur this wide is worked out again
// for every frame while the card travels between pages; stretching a small soft picture costs almost nothing.
// `width` and `height` are the lit box on screen, `blur` its softness and `margin` how far the light reaches past the box.
export const LIGHTS = {
  wide: { width: 1239, height: 326, blur: 70, margin: 175 },
  phone: { width: 358, height: 440, blur: 40, margin: 100 },
};
const SHRINK = 14;
export async function softLight(src, { width, height, blur, margin }) {
  if (!src?.startsWith('/uploads/')) return null;
  try {
    const px = v => Math.max(1, Math.round(v / SHRINK)), w = px(width), h = px(height), m = px(margin), W = w + 2 * m, H = h + 2 * m, sigma = blur / SHRINK;
    const inner = await sharp(path.join(process.cwd(), 'public', decodeURIComponent(src))).removeAlpha().toColourspace('srgb').resize(w, h, { fit: 'cover' }).raw().toBuffer();
    // Colour is weighted by coverage while blurring, so the edges fade without darkening.
    let from = new Float32Array(W * H * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const to = ((y + m) * W + x + m) * 4, at = (y * w + x) * 3;
      for (let c = 0; c < 3; c++) from[to + c] = inner[at + c];
      from[to + 3] = 255;
    }
    const reach = Math.ceil(sigma * 3), weights = Array.from({ length: 2 * reach + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * sigma * sigma))), total = weights.reduce((a, b) => a + b, 0);
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const to = new Float32Array(from.length);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let i = -reach; i <= reach; i++) {
        const sx = x + i * dx, sy = y + i * dy;
        if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
        for (let c = 0; c < 4; c++) to[(y * W + x) * 4 + c] += from[(sy * W + sx) * 4 + c] * weights[i + reach] / total;
      }
      from = to;
    }
    const out = Buffer.alloc(from.length);
    for (let i = 0; i < from.length; i += 4) {
      const cover = from[i + 3] / 255;
      for (let c = 0; c < 3; c++) out[i + c] = cover > .002 ? Math.min(255, Math.round(from[i + c] / cover)) : 0;
      out[i + 3] = Math.round(from[i + 3]);
    }
    const small = await sharp(out, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 88, alphaQuality: 95, smartSubsample: true }).toBuffer();
    return `data:image/webp;base64,${small.toString('base64')}`;
  } catch { return null; }
}
