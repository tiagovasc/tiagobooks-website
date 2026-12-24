// Word list for the search page's spelling help: every word in public posts, episodes and pages, commonest first.
import type { APIRoute } from 'astro';
import { getListedPosts, getAllPages } from '../lib/content';
import { vocabulary } from '../lib/catalogue-search.mjs';
import { plainText } from '../lib/post-presentation.mjs';

export const GET: APIRoute = async () => {
  const pages = (await getAllPages()).filter((p) => !p.data.protected && !p.data.unlisted);
  const texts = [...(await getListedPosts()), ...pages]
    .map((p) => `${p.data.title} ${p.data.subtitle ?? ''} ${plainText((p.body ?? '').replace(/https?:\/\/[^\s)>"]+/g, ' '))}`);
  return new Response(JSON.stringify(vocabulary(texts)), { headers: { 'Content-Type': 'application/json' } });
};
