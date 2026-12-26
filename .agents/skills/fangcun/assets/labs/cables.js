/* C54 — one gesture contract for patch cords and conceptual links. Endpoints are
   live element centers in SVG units, not coordinates copied from screenshots. */
(() => {
  'use strict';
  window.FangcunLabs.cables = ({field,gesture,choose,join,canStart,preview,stop}) => {
    const ports=[...field.querySelectorAll('[data-port]')];
    const id=button=>button.dataset.port;
    const svg=field.querySelector('[data-cables]');
    const locate=(x,y)=>new DOMPoint(x,y).matrixTransform(svg.getScreenCTM().inverse());
    function anchor(button) {
      const r=(button.querySelector('[data-anchor]')||button).getBoundingClientRect();
      return locate(r.left+r.width/2,r.top+r.height/2);
    }
    const positions=()=>Object.fromEntries(ports.map(el=>[id(el),anchor(el)]));
    let hover, held;
    function end() {
      if(held) held.removeAttribute('data-pulling');
      if(hover) hover.removeAttribute('data-snap');
      held=hover=null;
      stop();
    }
    for (const button of ports) {
      let dragged=false;
      const from=id(button);
      function candidate(e) {
        const entry=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-port]');
        if(ports.includes(entry))return entry;
        let nearest, distance=30;
        for (const port of ports) {
          const r=(port.querySelector('[data-anchor]')||port).getBoundingClientRect();
          const d=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
          if (d<distance) {distance=d;nearest=port;}
        }
        return nearest;
      }
      gesture(button,{
        down() {
          dragged=false;
          if(held || !canStart(from)) return false;
          held=button;
        },
        move(e) {
          dragged=true;
          button.setAttribute('data-pulling','');
          const to=candidate(e);
          if(hover!==to) {
            hover?.removeAttribute('data-snap');
            hover=to;
            if(hover&&hover!==button)hover.setAttribute('data-snap','');
          }
          preview(anchor(button),hover&&hover!==button ? anchor(hover) : locate(e.clientX,e.clientY));
        },
        up(e,moved) {
          const to=candidate(e);
          end();
          if(moved && to && to!==button)join(from,id(to));
        },
        cancel:end
      });
      // A drag also generates a click on its captured source. Never treat it as a second tap.
      button.addEventListener('click', e=>{
        if(!dragged||!e.detail)choose(from);
        dragged=false;
      });
    }
    return {positions,ports};
  };
})();
