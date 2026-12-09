export interface Citation {messageId:string; attachmentId?:string}
const FULL='[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const ID=`(?:${FULL}|[0-9a-f]{8})`;
const messagePattern=()=>new RegExp(`(?:\\bmsg=|/messages/)(${ID})\\b`,'gi');
const attachmentPattern=()=>new RegExp(`\\battachment(?:=|/)(${ID})\\b`,'gi');

/** An attachment belongs only to the preceding source in the same authored field. */
export function citationsIn(text:string):Citation[] {
  const matches=[...text.matchAll(messagePattern())];
  return matches.flatMap((m,i)=>{
    const messageId=m[1].toLowerCase();
    const segment=text.slice(m.index!+m[0].length,matches[i+1]?.index);
    const attachments=[...segment.matchAll(attachmentPattern())];
    return attachments.length?attachments.map(a=>({messageId,attachmentId:a[1].toLowerCase()})):[{messageId}];
  });
}
export function parseCitation(text:string):Citation|undefined {return citationsIn(text)[0];}

type AuthoredAction={type:string;reason?:unknown;note?:unknown;questions?:readonly {text?:string;description?:string}[]};
export function decisionCitations(action:AuthoredAction):Citation[]{
  const groups=new Map<string,Map<string,Citation>>();
  const fields=[action.reason,action.note,...(action.questions??[]).flatMap(q=>[q.text,q.description])];
  for(const field of fields){
    if(typeof field!=='string')continue;
    for(const ref of citationsIn(field)){
      const group=groups.get(ref.messageId)??new Map<string,Citation>();group.set(ref.attachmentId??'',ref);groups.set(ref.messageId,group);
    }
  }
  return [...groups.values()].flatMap(group=>{if(group.size>1)group.delete('');return [...group.values()];});
}
export interface CitedAttachment{id:string;mimeType?:string;filename?:string;sizeBytes?:number}
/** With an explicit attachment, accept a single exact or unambiguous short match.
 * With a message alone, its own images are the source group, in their original order. */
export function citedImages<T extends CitedAttachment>(citation:Citation,attachments:readonly T[]|undefined):T[]{
  const images=(attachments??[]).filter(a=>a.mimeType?.startsWith('image/'));
  if(!citation.attachmentId)return images;
  const id=citation.attachmentId.toLowerCase();const matches=images.filter(a=>id.length===8?a.id.toLowerCase().startsWith(id):a.id.toLowerCase()===id);
  return matches.length===1?matches:[];
}
export function citedImage<T extends CitedAttachment>(citation:Citation,attachments:readonly T[]|undefined):T|undefined{return citedImages(citation,attachments)[0];}
