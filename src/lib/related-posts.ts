// Three closest reviews or essays for the end of a post, chosen at build time by the subjects the texts share
// (TF-IDF cosine similarity). Podcast episodes, series chapters and posts published elsewhere are not offered.
import { getListedPosts, type Post } from './content';
import { displayTitle, plainText } from './post-presentation.mjs';

const SERIES = 'In Search of the Infinite';
export interface RelatedPost { href: string; title: string; image: string | null; crop: string }
type Vector = Map<string, number>;
let index: Promise<{ posts: Post[]; vectors: Map<string, Vector>; hub: Map<string, number> }> | undefined;

function count(post: Post): Vector {
  const text = plainText(`${`${post.data.title} `.repeat(4)}${(post.body ?? '').replace(/https?:\/\/\S+/g, ' ')}`).toLowerCase().split(/\s+/).slice(0, 1500).join(' '); // the opening sets the subject; whole long essays would match everything
  const out: Vector = new Map();
  for (const w of text.match(/\p{L}{4,}/gu) ?? []) { const k = w.replace(/(?:ies|es|s)$/, ''); out.set(k, (out.get(k) ?? 0) + 1); }
  return out;
}
async function build() {
  const posts = (await getListedPosts()).filter((p) => !p.data.externalUrl && !p.data.tags.includes('Podcast') && !p.data.tags.includes(SERIES));
  const counts = posts.map(count), df = new Map<string, number>();
  for (const c of counts) for (const w of c.keys()) df.set(w, (df.get(w) ?? 0) + 1);
  const vectors = new Map(posts.map((p, i) => {
    const v: Vector = new Map(); let norm = 0;
    for (const [w, n] of counts[i]) {
      const d = df.get(w)!; if (d < 2 || d > posts.length / 3) continue; // unique to one post, or common to most
      const x = (1 + Math.log(n)) * Math.log(posts.length / d); v.set(w, x); norm += x * x;
    }
    for (const [w, x] of v) v.set(w, x / Math.sqrt(norm || 1));
    return [p.id, v] as const;
  }));
  // How close each post sits to its nearest five: long, wide-ranging essays are near everything, and this evens that out.
  const hub = new Map(posts.map((p) => [p.id, posts.filter((o) => o !== p).map((o) => similarity(vectors.get(p.id)!, vectors.get(o.id)!)).sort((a, b) => b - a).slice(0, 5).reduce((a, b) => a + b / 5, 0)]));
  return { posts, vectors, hub };
}
function similarity(a: Vector, b: Vector): number { let n = 0; for (const [w, x] of a) n += x * (b.get(w) ?? 0); return n; }
export async function relatedPosts(entry: { id: string }, limit = 3): Promise<RelatedPost[]> {
  const { posts, vectors, hub } = await (index ??= build()), own = vectors.get(entry.id);
  if (!own) return [];
  return posts.filter((p) => p.id !== entry.id).map((p) => {
    const close = similarity(own, vectors.get(p.id)!);
    return { p, score: close > 0 ? 2 * close - hub.get(p.id)! : -Infinity };
  }).filter((r) => Number.isFinite(r.score)).sort((a, b) => b.score - a.score).slice(0, limit).map(({ p }) => ({
    href: `/posts/${p.id}`, title: displayTitle(p.data.title),
    image: p.data.thumbnail || p.data.artwork?.thumbnail || p.data.image || null,
    crop: `object-position:${p.data.thumbnailCrop?.x ?? 50}% ${p.data.thumbnailCrop?.y ?? 50}%`,
  }));
}
