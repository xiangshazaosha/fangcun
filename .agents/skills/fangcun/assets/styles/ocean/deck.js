// C31/C33: host-owned navigation; scene messages cannot consume ordinary slide clicks.
import {installCarrier} from './modules/carrier.js';
const stage=document.getElementById('deckStage'),slides=[...document.querySelectorAll('.slide')];
let current=0;
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const bar=document.querySelector('.deck-controls');
const byId=id=>document.getElementById(id);
const back=byId('back'),advance=byId('advance'),readPage=byId('readPage');
const reader=byId('reader'),readerBody=byId('readerBody'),showMore=byId('showMore');
function fit(){
  const height=Math.max(0,innerHeight-bar.offsetHeight);
  const s=Math.min(innerWidth/1920,height/1080);
  stage.style.transform=`translate(${(innerWidth-1920*s)/2}px,${(height-1080*s)/2}px) scale(${s})`;
}
fit();addEventListener('resize',fit,{passive:true});
new ResizeObserver(fit).observe(bar);
const getSlide=()=>slides[current];
for(const root of stage.querySelectorAll('[data-judgement]')){
  const {questions,randomize}=JSON.parse(root.dataset.judgement);
  window.FangcunJudgementGame.create({root,questions,randomize,roundCount:questions.length});
}
const carrier=slides.some(s=>s.classList.contains('carrier-slide'))?installCarrier(slides,getSlide):null;
const particle=document.querySelector('.particle-frame'),globalOcean=document.getElementById('globalOcean');
const closingOcean=document.querySelector('.closing-ocean'),frames=[particle,globalOcean,closingOcean].filter(Boolean);
const controls='a,button,input,textarea,select,label,[contenteditable],[data-interactive],[data-light-interaction],.deck-controls';
const waterContent=controls+',.glass,[data-build],.brand,.folio,.build-progress,.statement,h1,h2,h3,p,span,b,strong,em,small,li,table,svg,img,canvas,video';
function post(frame,action,coords={}){if(frame?.hasAttribute('src'))frame.contentWindow?.postMessage({type:frame===particle?'yandeck-particle':'ocean-background',action,...coords},location.origin)}
function live(frame,on){if(!frame)return;if(on&&!frame.hasAttribute('src'))frame.src=frame.dataset.src;else post(frame,on?(frame===particle?'reset':'resume'):'pause')}
function sync(){const s=getSlide();live(particle,s.classList.contains('prologue'));live(globalOcean,s.dataset.background==='ocean');live(closingOcean,s.classList.contains('closing'));const v=document.querySelector('.global-video');if(v){if(s.dataset.background==='video'&&!reduced)v.play().catch(()=>{});else v.pause()}}
frames.forEach(f=>f.addEventListener('load',sync));
function isolate(el,hidden){
  el.inert=hidden;
  el.setAttribute('aria-hidden',String(hidden));
}
function buildStep(step){
  const s=getSlide(),items=[...s.querySelectorAll('[data-build]')];
  step=Math.max(0,Math.min(step,items.length));
  s.dataset.step=step;
  items.forEach((el,i)=>{
    isolate(el,i>=step);
    el.classList.toggle('shown',i<step);
    el.classList.toggle('current',i===step-1);
  });
  const more=step<items.length,opening=s.classList.contains('prologue');
  s.querySelector('.build-progress').textContent=items.length?
    (more?`单击继续  ${step} / ${items.length}`:'本页讲解完成'):'';
  back.disabled=current===0;
  advance.disabled=!more && current===slides.length-1;
  advance.textContent=opening?'跳过开场':more?'下一项':advance.disabled?'已到末页':'下一页';
  readPage.hidden=opening;
  readPage.textContent=s.classList.contains('judgement')?'放大答题':'本页大字';
  byId('locationLabel').textContent=`${current+1} / ${slides.length}`;
}
back.onclick=()=>goTo(current-1,true);
advance.onclick=()=>getSlide().classList.contains('prologue')?goTo(current+1):forward();

// A separate, scrollable reading aid. Never clone a game's listeners or score.
function readText(){
  const s=getSlide();
  readerBody.replaceChildren();
  for(const el of s.querySelectorAll('h3,p,small,b')){
    if(el.closest('[inert]')||!el.textContent.trim())continue;
    const line=document.createElement(el.matches('h3,b')?'h3':'p');
    line.textContent=el.textContent;
    readerBody.append(line);
  }
  showMore.hidden=!s.querySelector('[data-build]:not(.shown)');
}
readPage.onclick=()=>{
  const s=getSlide(),board=s.querySelector('.judge-board');
  byId('readerTitle').textContent=s.getAttribute('aria-label');
  if(board){
    readerBody.replaceChildren(board);
    showMore.hidden=true;
  }else readText();
  reader.showModal();
  reader.scrollTop=0;
};
showMore.onclick=()=>{
  buildStep(Number(getSlide().dataset.step)+1);
  readText();
  const last=readerBody.lastElementChild;
  if(last){last.tabIndex=-1;last.focus();}
};
function closeReader(){
  const board=readerBody.querySelector('.judge-board');
  if(board)getSlide().querySelector('.page-title').after(board);
  readerBody.replaceChildren();
  reader.close();
  readPage.focus({preventScroll:true});
}
byId('closeReader').onclick=closeReader;
reader.oncancel=e=>{e.preventDefault();closeReader()};
let hoverFrame=null;
function clearHover(){post(hoverFrame,'hover',{x:null,y:null});hoverFrame=null}
function goTo(index,complete=false){
  if(reader.open)closeReader();
  clearHover();
  const old=getSlide(),moveFocus=old.contains(document.activeElement);
  if(moveFocus)document.activeElement.blur();
  current=Math.max(0,Math.min(slides.length-1,index));
  slides.forEach((s,i)=>{
    isolate(s,i!==current);
    s.classList.toggle('active',i===current);
    s.classList.toggle('visible',i===current);
  });
  buildStep(complete?999:0);
  if(moveFocus)getSlide().focus({preventScroll:true});
  carrier?.activate();
  sync();
}
function forward(){const s=getSlide();if(s.classList.contains('prologue')){post(particle,'disperse');return}const step=Number(s.dataset.step||0),max=s.querySelectorAll('[data-build]').length;if(step<max)buildStep(step+1);else if(current<slides.length-1)goTo(current+1)}
function waterHit(e){const s=getSlide();let frame=s.dataset.background==='ocean'?globalOcean:(s.classList.contains('closing')?closingOcean:null);if(!frame||!s.contains(e.target)||e.target.closest(waterContent))return null;for(let n=e.target;n&&n!==s;n=n.parentElement)if([...n.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return null;const r=frame.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;if(x<0||x>1||y<0||y>1||(frame===closingOcean&&x<.18*(1-y)))return null;let u=x,v=1-y;const a=r.width/r.height,t=1.779;if(a<t)u=(u-.5)*(a/t)+.5;else v=(v-.5)*(t/a)+.5;const shore=.266+.078*v+.006*Math.sin(v*12.8+.7)+.003*Math.sin(v*31);return u>=shore+.008?{frame,x,y}:null}
stage.addEventListener('pointermove',e=>{const hit=e.pointerType==='touch'?null:waterHit(e);if(hit){if(hoverFrame!==hit.frame)clearHover();hoverFrame=hit.frame;post(hit.frame,'hover',{x:hit.x,y:hit.y})}else clearHover();const card=e.target.closest('.glass');if(card){const r=card.getBoundingClientRect();card.style.setProperty('--gx',`${(e.clientX-r.left)*card.offsetWidth/r.width}px`);card.style.setProperty('--gy',`${(e.clientY-r.top)*card.offsetHeight/r.height}px`)}},{passive:true});
stage.addEventListener('pointerleave',clearHover);stage.addEventListener('pointercancel',clearHover);
document.addEventListener('click',e=>{
  if(e.button!==0||reader.open||getSlide().classList.contains('judgement'))return;
  if(e.target.closest('[data-skip]')){goTo(current+1);return}
  if(e.target.closest('[data-next]')){forward();return}
  if(e.target.closest(controls))return;
  const hit=waterHit(e);
  if(hit)post(hit.frame,'ripple',{x:hit.x,y:hit.y});
  if(!getSlide().classList.contains('cover'))forward();
});
document.addEventListener('keydown',e=>{
  if(reader.open||e.defaultPrevented||e.isComposing||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return;
  if(e.key==='Escape'&&e.target.closest('.judge-board,.deck-controls')){
    getSlide().focus({preventScroll:true});return;
  }
  if(e.target.closest(controls))return;
  if([' ','PageDown'].includes(e.key)){e.preventDefault();forward()}
  else if(['ArrowRight','ArrowDown'].includes(e.key)){e.preventDefault();getSlide().classList.contains('prologue')?forward():goTo(current+1,true)}
  else if(['ArrowLeft','ArrowUp','PageUp'].includes(e.key)){e.preventDefault();goTo(current-1,true)}
  else if(e.key==='Home'){e.preventDefault();goTo(0)}
  else if(e.key==='End'){e.preventDefault();goTo(slides.length-1,true)}
});
let wheel=0,locked=false,timer;
document.addEventListener('wheel',e=>{if(e.ctrlKey||e.target.closest(controls))return;e.preventDefault();if(locked)return;wheel+=Math.abs(e.deltaY)>=Math.abs(e.deltaX)?e.deltaY:e.deltaX;clearTimeout(timer);timer=setTimeout(()=>wheel=0,180);if(Math.abs(wheel)<46)return;wheel>0?forward():goTo(current-1,true);wheel=0;locked=true;setTimeout(()=>locked=false,520)},{passive:false});
addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==particle?.contentWindow||e.data?.type!=='yandeck-particle'||e.data.action!=='reassembled'||!getSlide().classList.contains('prologue'))return;goTo(current+1)});
const page=Number(new URLSearchParams(location.search).get('page')||0);goTo(Number.isFinite(page)&&page>=0&&page<slides.length?Math.floor(page):0);
window.YanDeck={goTo,state:()=>({page:current,step:Number(getSlide().dataset.step||0),count:slides.length,model:carrier?.state()||null})};
