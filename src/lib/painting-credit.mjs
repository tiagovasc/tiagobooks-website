// The line under an opening painting: "Title by Artist (year)". The post keeps the museum's full record; only the line is simple.
export function paintingCredit({title,artist='',year=''}){
  const unbracketed=text=>text.replace(/(?:\s*\((?:[^()]|\([^()]*\))*\))+\s*$/,'').trim();
  const by=unbracketed(String(artist).replace(/^(?:associated with|attributed to)\s+/i,'').split(';')[0]);
  const when=String(year??'').split(';')[0].replace(/^ca\.?\s+/i,'c. ').replace(/^(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+(?=\d{4})/,'')
    .replace(/-century\b.*$/,' century').replace(/^(.*\d)\/(\d+)$/,'$1–$2').trim();
  return {title:unbracketed(String(title).split(/\s+[—–]\s+|:\s+/)[0]),artist:/^unknown\b/i.test(by)?'':by,year:when};
}
