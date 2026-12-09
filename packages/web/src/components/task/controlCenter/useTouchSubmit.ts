import { useRef, type TouchEvent } from 'react';

/** Chromium can suppress the compatibility click on the first tap after a swipe.
 * Accept one deliberate tap on the confirm button through the form's usual submit path. */
export function useTouchSubmit() {
  const touch=useRef<{id:number;x:number;y:number;at:number}|null>(null);
  return {
    onTouchStart(event:TouchEvent<HTMLButtonElement>){
      const point=event.touches[0];
      touch.current=event.touches.length===1 && !event.currentTarget.disabled ? {id:point.identifier,x:point.clientX,y:point.clientY,at:event.timeStamp} : null;
    },
    onTouchMove(event:TouchEvent<HTMLButtonElement>){
      const point=event.touches[0],start=touch.current;
      if(!point||!start||event.touches.length!==1||point.identifier!==start.id||Math.hypot(point.clientX-start.x,point.clientY-start.y)>10)touch.current=null;
    },
    onTouchCancel(){touch.current=null;},
    onTouchEnd(event:TouchEvent<HTMLButtonElement>){
      const start=touch.current,point=event.changedTouches[0],button=event.currentTarget;
      touch.current=null;
      if(!start||!point||point.identifier!==start.id||event.touches.length||button.disabled||!event.cancelable||event.defaultPrevented)return;
      // Prevent any synthetic click from hitting the Undo control that replaces this button.
      event.preventDefault();
      if(event.timeStamp-start.at>750||Math.hypot(point.clientX-start.x,point.clientY-start.y)>10)return;
      if(button.contains(button.ownerDocument.elementFromPoint(point.clientX,point.clientY)))button.form?.requestSubmit(button);
    },
  };
}
