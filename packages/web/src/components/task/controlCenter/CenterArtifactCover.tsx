import { useEffect, useMemo, useRef, useState } from 'react';
import type { ArtifactCard } from '@botiverse/raft-shared';
import { objectRefKey } from '../../../objects/objectSummaryLoader';
import { artifactObjectRefOf } from '../../../apps/artifacts/apiArtifactSource';
import { artifactLinkTarget, useArtifactAppHosts } from '../../../apps/artifacts/artifactLinks';
import { useArtifactLinkSummaries } from '../../../apps/artifacts/artifactSource';
import { useArtifactCardPicture } from '../../../apps/artifacts/artifactCardPicture';

/** Never substitute a newer revision of a deliverable for the one being reviewed. */
export function CenterArtifactCover({text}:{text:string}) {
  const hosts=useArtifactAppHosts();
  const targets=useMemo(()=>{
    for(const match of text.matchAll(/https?:\/\/[^\s)\]）<>，。；]+/gi)) {
      const target=artifactLinkTarget(match[0],hosts);
      if(target?.version && target.version>0)return [target];
    }
    return [];
  },[text,hosts]);
  const probe=useRef<HTMLSpanElement>(null);
  const [visible,setVisible]=useState(false);
  useEffect(()=>{
    if(!probe.current||!targets.length)return;
    if(typeof IntersectionObserver==='undefined'){setVisible(true);return;}
    const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setVisible(true);observer.disconnect();}},{rootMargin:'96px'});
    observer.observe(probe.current);return()=>observer.disconnect();
  },[targets]);
  const results=useArtifactLinkSummaries(targets,visible);
  const target=targets[0]; if(!target)return null;
  const result=results?.get(objectRefKey(artifactObjectRefOf(target)));
  return <span className="cc-thumb-probe cc-artifact-cover" ref={probe}>{result?.status==='ok' && result.summary.version===target.version && <Cover card={result.summary}/>}</span>;
}
function Cover({card}:{card:ArtifactCard}) {
  const [picture,ref]=useArtifactCardPicture(card);
  return <span ref={ref} className="cc-native-cover-probe">{picture?.src&&<img src={picture.src} alt="" data-testid="center-thumbnail"/>}</span>;
}
