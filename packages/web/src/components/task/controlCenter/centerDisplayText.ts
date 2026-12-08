/**
 * Display-only cleanup for the control center. The source text, card
 * permissions and submitted values stay untouched; callers render the copy.
 */

import { reportVersions } from './reportVersion';

const MESSAGE_REF = /msg=(?:[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|[0-9a-f]{8})\b/gi;
const ATTACHMENT_REF = /attachment=[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/gi;
const RAFT_MESSAGE_LINK = /https?:\/\/[^\s)]+\/(?:messages\/[^\s)]+|s\/[^\s)]+[?&](?:msg|thread)=[^\s)]+)/gi;
const SCOPED_MESSAGE = /#[^\s#:]+(?::[\da-f]{8}\b|\s+msg=[\da-f-]+\b)/gi;
const ID = /\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/gi;
const MENTION = /(^|[^\w@.])@([\p{L}\p{N}_.-]{1,40})/gu;

function tidy(value: string) {
  return value
    .replace(/\[([^\]\n]+)\]\(https?:\/\/[^\s)]+\)/gi, '$1')
    .replace(RAFT_MESSAGE_LINK, ' ')
    .replace(SCOPED_MESSAGE, ' ')
    .replace(/(?:^|(?<=[\s。；;]))(?:方案|来源)\s*(?=msg=)/g,'')
    .replace(MESSAGE_REF, " ")
    .replace(ATTACHMENT_REF, " ")
    .replace(ID, ' ')
    .replace(/[（(]\s*[）)]/g, '')
    .replace(/https?:\/\/[^\s)]+\/artifacts\/[^\s)]+/gi, '方案预览')
    .replace(MENTION, "$1$2")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ *\n */g, "\n")
    .trim();
}

/** The one-line progress a person reads: no message ids, links or raw mentions. */
export function shortUpdate(text: string) {
  const first = tidy(text).split("\n").find((line) => line.trim()) ?? "";
  return first.length > 96 ? `${first.slice(0, 95).trimEnd()}…` : first;
}

export function versionLabel(text:string):string {
  const {published}=reportVersions(text);
  return published?`线上 ${published}`:'';
}

/** Copy on write: guard operation ids, form values and the original action.
 * Only human-facing text nodes in the native server-built presentation change. */
function cleanPresentation(node:unknown):unknown{
  if(!node||typeof node!=='object')return node;
  if(Array.isArray(node)){const next=node.map(cleanPresentation);return next.some((v,i)=>v!==node[i])?next:node;}
  const source=node as Record<string,unknown>;
  let result:Record<string,unknown>|undefined;
  for(const [k,value] of Object.entries(source)){
    let clean=value;
    if((k==='text'||k==='t')&&typeof value==='string'&&/(?:msg=|attachment=|https?:\/\/[^ ]+[?&]msg=)/i.test(value))clean=tidy(value)||'见本题方案';
    else if(value&&typeof value==='object')clean=cleanPresentation(value);
    if(clean!==value){result??={...source};result[k]=clean;}
  }
  return result??node;
}
export function displayCardMetadata<T>(metadata:T):T{
  if(!metadata||typeof metadata!=='object'||!('presentation' in metadata))return metadata;
  const next=cleanPresentation(metadata.presentation);
  return next===metadata.presentation?metadata:{...metadata,presentation:next};
}
