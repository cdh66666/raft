import { useRef, type MouseEvent, type TouchEvent } from 'react';

/** A tap on the image still zooms. A horizontal drag changes the selection once. */
export function useHorizontalBrowse(move:(by:number)=>void){
  const start=useRef<{x:number;y:number}|null>(null);
  const suppressClickUntil=useRef(0);
  return {
    onTouchStart(e:TouchEvent){
      const el=e.target as HTMLElement;
      const dialog=el.closest('dialog,[role=dialog]');
      const nestedDialog=dialog&&!dialog.contains(e.currentTarget);
      if(e.touches.length!==1||nestedDialog||el.closest('input,textarea,select,form')||(el.closest('button,a')&&!el.closest('.cc-hero-image'))){start.current=null;return;}
      start.current={x:e.touches[0].clientX,y:e.touches[0].clientY};
    },
    onTouchCancel(){start.current=null;},
    onTouchEnd(e:TouchEvent){
      const p=start.current;start.current=null;if(!p||!e.changedTouches.length)return;
      const dx=e.changedTouches[0].clientX-p.x,dy=e.changedTouches[0].clientY-p.y;
      if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5){suppressClickUntil.current=Date.now()+350;move(dx<0?1:-1);}
    },
    onClickCapture(e:MouseEvent){if(Date.now()<suppressClickUntil.current){e.preventDefault();e.stopPropagation();suppressClickUntil.current=0;}}
  };
}
