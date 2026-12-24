import type { APIRoute } from 'astro';
import site from '../lib/site-config.mjs';

// 24 Dec 2026: AI assistants and AI search may read and cite the site (they were blocked only because this file
// copied a default of the old host, Pika). Crawlers that collect text to train models, or to resell it, stay out.
const TRAINING_BOTS = [
  'GPTBot', 'ClaudeBot', 'anthropic-ai', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'Bytespider',
  'meta-externalagent', 'FacebookBot', 'cohere-ai', 'Diffbot', 'ImagesiftBot', 'Omgilibot', 'Timpibot',
  'AI2Bot', 'Ai2Bot-Dolma', 'Scrapy',
];

export const GET: APIRoute = () => {
  const body = [
    `Sitemap: ${site.url}/sitemap-index.xml`,
    '',
    ...TRAINING_BOTS.flatMap((b) => [`User-agent: ${b}`, 'Disallow: /', '']),
    'User-agent: *',
    'Allow: /',
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=us-ascii' } });
};
