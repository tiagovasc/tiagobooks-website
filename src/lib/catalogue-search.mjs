// Accents never decide a match: "Uzdavinys" finds Uždavinys and "Soren" finds Søren.
const PLAIN={ø:'o',Ø:'o',æ:'ae',Æ:'ae',œ:'oe',Œ:'oe',ß:'ss',ł:'l',Ł:'l',đ:'d',ð:'d',þ:'th',ı:'i'};
export const plainLetters=text=>text.normalize('NFD').replace(/\p{M}/gu,'').replace(/[øØæÆœŒßłŁđðþı]/g,c=>PLAIN[c]).toLowerCase();
export function searchCatalogue(books, query){
  const terms=plainLetters(query).trim().split(/\s+/).filter(Boolean);
  if(!terms.length)return [];
  return books.filter(b=>{const text=plainLetters([b.title,b.subtitle,b.author,b.source_title,b.source_author,b.additional_authors,b.subject,b.description,b.notes,...(b.tags||[]),...(b.sightings||[]).flatMap(s=>[s.city,s.bookshop])].join(' '));return terms.every(t=>text.includes(t))});
}

// Spelling help. Words are compared without accents, case or punctuation.
export const foldWord=word=>plainLetters(word).replace(/[\u2018\u2019]/g,"'").replace(/'s$/,'').replace(/[^\p{L}\p{N}]+/gu,'');
const wordsOf=text=>String(text??'').split(/[^\p{L}\p{M}\p{N}'\u2019]+/u).map(foldWord).filter(w=>w.length>2);
export const titleWords=books=>[...new Set(books.flatMap(b=>wordsOf([b.title,b.subtitle,b.author,b.additional_authors].filter(Boolean).join(' '))))];
// Commonest first, so an equally close correction prefers the word readers are likelier to mean.
export function vocabulary(texts){const counts=new Map();for(const text of texts)for(const w of wordsOf(text))counts.set(w,(counts.get(w)||0)+1);return [...counts].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1)).map(x=>x[0])}
const stem=w=>w.replace(/(?:ically|ations?|ingly|ings?|edly|ed|ies|ily|ly|es|s|y|e)$/,'');
// A word counts as known when the list has it, a longer word beginning with it (it is still being typed), or another form of it.
export function isKnownWord(word,list){const parts=word.split(/[^\p{L}\p{M}\p{N}'\u2019]+/u).filter(Boolean);if(parts.length>1)return parts.every(p=>isKnownWord(p,list));const w=foldWord(word);if(w.length<3)return true;const s=stem(w);return list.some(x=>x.startsWith(w)||(s.length>3&&stem(x)===s))}
// Letters added, dropped, changed or swapped between two words; stops counting past the limit.
export function wordDistance(a,b,limit){
  if(Math.abs(a.length-b.length)>limit)return limit+1;
  let older=[],prev=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const row=[i];let best=i;
    for(let j=1;j<=b.length;j++){let n=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])n=Math.min(n,older[j-2]+1);row.push(n);if(n<best)best=n}
    if(best>limit)return limit+1;older=prev;prev=row}
  return prev[b.length];
}
// Replace only words found nowhere, and only with a close word that shares the first letter. Otherwise the search stands as typed.
export function correctQuery(query,siteWords,libraryWords=[],inLibrary=()=>false){
  const list=[...new Set([...siteWords,...libraryWords])];
  return query.split(/([^\p{L}\p{M}\p{N}'\u2019]+)/u).map((raw,i)=>{if(i%2)return raw;const w=foldWord(raw);if(w.length<4||isKnownWord(raw,list)||inLibrary(raw))return raw;
    const limit=w.length<8?1:2;let best='',least=limit+1;for(const x of list){if(x[0]!==w[0]||x.length<4)continue;const n=wordDistance(w,x,limit);if(n<least){least=n;best=x;if(n===1)break}}
    return best||raw}).join('');
}

// A shared discovery has one search result. Keep its physical bookshop version preferred.
export function tbrSource(book){return book.sources?.includes('bookshops')||book.sightings?.length?'bookshops':book.sources?.includes('online')?'online':'instagram'}
export function tbrHref(book){return book.library_id&&book.canonical_ready?'/library?collection=tbr&source='+tbrSource(book)+'#book/'+encodeURIComponent(book.library_id):'/library?collection=tbr&source='+tbrSource(book)+'&q='+encodeURIComponent(book.title||'')}
export function tbrLabel(book){return tbrSource(book)==='bookshops'?[book.sightings?.[0]?.bookshop,book.sightings?.[0]?.city].filter(Boolean).join(', '):tbrSource(book)==='online'?'Online':'Instagram'}
