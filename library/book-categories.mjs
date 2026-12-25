import {isLibraryMember} from './canonical-books.mjs';

// Three-tier shelf categories (25 December 2026). The taxonomy is book-categories.json: 9 sections, 39 subsections, 199 shelves.
// Each audited book record carries only the fields below; section, subsection and shelf names are looked up by category_id.
//   audited_category_id  the book's one main shelf after the audit
//   audit_status         confirmed | corrected | not_in_bottom_20pct (confident enough that the audit did not review it)
//   category_scores      {category_id: percent} for shelves at SCORE_FLOOR or more, plus the top shelf and the audited one
// All non-zero scores are kept in private storage, not in the book record. subject and tags are separate and never touched here.
export const CATEGORY_FIELDS=['audited_category_id','audit_status','category_scores'];
export const AUDIT_STATUSES=['confirmed','corrected','not_in_bottom_20pct'];
export const SCORE_FLOOR=10;

export function compactScores(all,audited){
  const ranked=Object.entries(all).filter(([,pct])=>pct>0).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  const kept=ranked.filter(([id,pct],i)=>i===0||pct>=SCORE_FLOOR||id===audited);
  if(!kept.some(([id])=>id===audited))kept.push([audited,0]);
  return Object.fromEntries(kept);
}

// Adds the three fields to the matching records and proves nothing else moved.
export function categoriseBooks(original,assignments,taxonomy){
  const known=new Set(taxonomy.categories.map(c=>c.category_id)),by=new Map(original.map(b=>[String(b.id),b])),wanted=new Map();
  for(const a of assignments){
    const book=by.get(a.book_id);
    if(!book)throw Error('Categorised book is missing: '+a.book_id);
    if(wanted.has(a.book_id))throw Error('Book categorised twice: '+a.book_id);
    if(book.title!==a.title)throw Error('Book identity changed: '+a.book_id);
    if(!known.has(a.audited_category_id)||!Object.keys(a.category_scores).every(id=>known.has(id)))throw Error('Unknown category: '+a.book_id);
    if(!AUDIT_STATUSES.includes(a.audit_status))throw Error('Unknown audit status: '+a.book_id);
    wanted.set(a.book_id,Object.fromEntries(CATEGORY_FIELDS.map(f=>[f,a[f]])));
  }
  let changed=0;
  const books=original.map(b=>{
    const fields=wanted.get(String(b.id));if(!fields||CATEGORY_FIELDS.every(f=>JSON.stringify(b[f])===JSON.stringify(fields[f])))return b;
    changed++;return {...b,...fields};
  });
  const rest=b=>JSON.stringify(Object.fromEntries(Object.entries(b).filter(([k])=>!CATEGORY_FIELDS.includes(k))));
  original.forEach((b,i)=>{if(rest(b)!==rest(books[i]))throw Error('Unrelated field changed: '+b.id);});
  return {books,changed};
}

// What visitors may load on demand: the taxonomy, and each listed book's shelf and scores.
export function publicCategories(taxonomy,books){
  const listed=books.filter(b=>b.audited_category_id&&(isLibraryMember(b)||b.tbr_ids?.length));
  return {...taxonomy,books:Object.fromEntries(listed.map(b=>[b.id,{category_id:b.audited_category_id,scores:b.category_scores||{}}]))};
}
