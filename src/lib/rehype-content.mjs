import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import sharp from 'sharp';
import { normalizeSiteLink, unavailableReason } from './link-policy.mjs';

const imageSizes = new Map();
export const internalLink = normalizeSiteLink;

const wordsOf = node => node.type === 'text' ? node.value : (node.children || []).map(wordsOf).join('');
const plain = value => value.replace(/\s+/g, ' ').trim();
// Repeat the post's chosen sentence large, between two ordinary paragraphs after the one it comes from.
// It is a visual echo: hidden from screen readers, search and the feed. A sentence no longer in the text shows nothing.
function placePullQuote(tree, quote) {
  if (typeof quote !== 'string' || !quote.trim()) return;
  const blocks = tree.children, solid = blocks.map((n, i) => i).filter(i => blocks[i].type === 'element');
  const isText = i => blocks[i]?.tagName === 'p' && plain(wordsOf(blocks[i])).length > 60;
  const from = solid.findIndex(i => blocks[i].tagName === 'p' && plain(wordsOf(blocks[i])).includes(plain(quote)));
  if (from < 0) return;
  let at = -1;
  for (let k = from + 1; k < solid.length - 1 && at < 0; k++) if (isText(solid[k]) && isText(solid[k + 1])) at = solid[k + 1];
  if (at < 0) return;
  blocks.splice(at, 0, { type: 'element', tagName: 'aside', properties: { className: ['pull-quote'], ariaHidden: 'true', 'data-pagefind-ignore': '' }, children: [{ type: 'element', tagName: 'p', properties: {}, children: [{ type: 'text', value: plain(quote) }] }] });
}

// Keep content portable and reserve local image dimensions before downloads finish.
export default function rehypeContent() {
  return async (tree, file) => {
    const jobs = [];
    function walk(node) {
      if (node.type === 'element' && node.tagName === 'a' && node.properties?.href) {
        node.properties.href = internalLink(node.properties.href);
        const reason = unavailableReason(node.properties.href);
        if (reason) {
          node.tagName = 'span'; node.properties = { className: ['unavailable-link'], title: reason };
          node.children.push({type:'text',value:' (not yet available)'});
        }
      }
      if (node.type === 'element' && node.tagName === 'img') {
        const p = node.properties;
        p.loading ??= 'lazy'; p.decoding ??= 'async';
        if (typeof p.src === 'string' && p.src.startsWith('/uploads/')) {
          let file;
          try { file = resolve('public', '.' + decodeURIComponent(p.src.split('?')[0])); } catch { return; }
          const root = resolve('public/uploads') + sep;
          if (file.startsWith(root) && existsSync(file)) {
            if (!imageSizes.has(file)) imageSizes.set(file, sharp(file).metadata());
            jobs.push(imageSizes.get(file).then(size => {
              const swap = size.orientation >= 5;
              p.width ??= swap ? size.height : size.width;
              p.height ??= swap ? size.width : size.height;
              // Article images are capped in height (unified.css); the ratio lets the width follow without distortion.
              const ratio = Number(p.width) / Number(p.height);
              if (ratio > 0 && Number.isFinite(ratio)) p.style = `--ratio:${ratio.toFixed(4)}${p.style ? ';' + p.style : ''}`;
            }));
          }
        }
      }
      for (const child of node.children || []) walk(child);
    }
    walk(tree); placePullQuote(tree, file?.data?.astro?.frontmatter?.pullQuote); await Promise.all(jobs);
  };
}
