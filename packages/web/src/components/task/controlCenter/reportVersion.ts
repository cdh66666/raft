const VERSION = String.raw`v\d+(?:\.\d+)*`;
const REVIEW = '(?:待审(?:核|阅)?|待评审|待复核|等待评审|待验收)';
const RELEASED = '(?:已发布|已上线)';
const WITHDRAWN = '(?:已撤回|已作废|已取消评审|取消送审)';
const token = String.raw`(?<![a-z\d])(${VERSION})(?![a-z\d]|\.\d)`;
const separator = String.raw`[\s·:：-]*(?:版本[\s·:：-]*)?`;
function statusPattern(status:string){return new RegExp(`${token}${separator}${status}|${status}${separator}${token}`,'gi');}
const patterns={pending:statusPattern(REVIEW),published:statusPattern(RELEASED),withdrawn:statusPattern(WITHDRAWN)};

/** A review or release needs an explicit affirmative statement. Two candidate
 * versions are ambiguous; a later release or withdrawal resolves that version. */
export function reportVersions(text:string){
  const pending=new Set<string>(), published=new Set<string>();
  for(const sentence of text.split(/[。；;！!\n]/)){
    if(/如果|假如|是否|若是|假设|并非|不是|不能确认|不确定|可能|[？?]/u.test(sentence))continue;
    for(const clause of sentence.split(/[，,]/)){
      if(/尚未|没有|未曾|不要|从未|并未|计划|预计|准备|否认/u.test(clause))continue;
      for(const match of clause.matchAll(patterns.pending))pending.add((match[1]??match[2]).toLowerCase());
      for(const match of clause.matchAll(patterns.published)){const v=(match[1]??match[2]).toLowerCase();published.add(v);pending.delete(v);}
      for(const match of clause.matchAll(patterns.withdrawn)){const v=(match[1]??match[2]).toLowerCase();pending.delete(v);published.delete(v);}
    }
  }
  return {pending:pending.size===1?[...pending][0]:null,published:published.size===1?[...published][0]:null,ambiguousReview:pending.size>1};
}

type Attachment={id:string;filename?:string;mimeType?:string;rasterPreviewUrl?:string|null;thumbnailUrl?:string|null};
export function hasPreview(a:Attachment){return Boolean(a.mimeType?.startsWith('image/')||a.rasterPreviewUrl||a.thumbnailUrl);}
function onlyVersion(filename:string,expected:string){
  const tags=[...filename.matchAll(new RegExp(token,'gi'))].map(m=>m[1].toLowerCase());
  return tags.length>0&&tags.every(v=>v===expected);
}
/** Apply version matching only to attachments on the already-authorized report. */
export function selectReportPhoto<T extends Attachment>(text:string,attachments:readonly T[]){
  const versions=reportVersions(text), images=attachments.filter(hasPreview);
  const matching=(version:string)=>images.find(a=>onlyVersion(a.filename??'',version));
  const image=versions.ambiguousReview?undefined:versions.pending?matching(versions.pending):images[0];
  const reference=versions.pending && !image && versions.published?matching(versions.published):undefined;
  return {...versions,image,reference};
}
