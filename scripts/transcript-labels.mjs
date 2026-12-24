// Working transcripts mark uncertain voices ("Julian [inferred]", "Hüseyin?", "Unresolved / overlapping speech").
// Those notes are for the editor. The build stops if one reaches a published post.
import {readdirSync,readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const DRAFT=/\[[^\]]*\]|\?$|\b(?:unresolved|overlapping|unidentified|unknown|provisional|inferred|non-podcast|mixed turn|speaker (?:\d+|[a-z]))\b/i;
export const draftSpeakerLabels=text=>[...new Set([...text.matchAll(/^\s*\*\*([^*\n]{1,80}?)(?::\*\*|\*\*:)(?=\s)/gm)].map(m=>m[1].trim()).filter(label=>DRAFT.test(label)))];
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const dir='src/content/posts/',found=readdirSync(dir).filter(f=>f.endsWith('.md')).flatMap(f=>draftSpeakerLabels(readFileSync(dir+f,'utf8')).map(label=>`${f}: draft speaker label "${label}"`));
  if(found.length){console.error(found.join('\n')+'\nName each speaker, or cut the line, before publishing.');process.exit(1)}
  console.log('No draft speaker labels in published posts.');
}
