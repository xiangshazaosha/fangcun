/* C58. The learner examines the original, uncut image. Only after a successful
   choice do we reveal the note; an author supplies every question and target. */
(() => {
  'use strict';
  const ready=()=>{
    const reader=document.getElementById('reader');
    const announce=()=>document.dispatchEvent(new Event('fangcun:inspection'));
    document.querySelectorAll('[data-hunt]').forEach((open,i)=>{
      const slide=open.closest('.slide'), source=slide.querySelector('.subject');
      const tasks=JSON.parse(open.dataset.hunt);
      const dialog=document.createElement('dialog');
      dialog.className='inspection';dialog.setAttribute('data-interactive','');
      dialog.setAttribute('aria-labelledby','inspection-'+i);
      dialog.innerHTML=`<div class="hunt-head">
        <h2 id="inspection-${i}">图中寻证</h2><span class="hunt-progress"></span>
        <button data-seek="close">关闭</button></div>
        <div class="hunt-layout">
          <div class="hunt-frame">
            <button class="hunt-map" aria-label="用方向键移动取景圈，按回车核对" aria-describedby="hunt-help-${i}">
              <img class="hunt-image" draggable="false">
              <span class="hunt-glass" aria-hidden="true"><img alt="" draggable="false"></span>
              <span class="hunt-pin" aria-hidden="true"></span>
            </button>
          </div>
          <div class="hunt-panel">
            <h3 class="hunt-question"></h3>
            <div id="hunt-help-${i}" class="hunt-help">点图核对，或按住移动放大、松开确认。方向键微调，回车核对。</div>
            <div class="hunt-message" role="status" aria-live="polite" aria-atomic="true"><b></b><span></span></div>
            <div class="hunt-actions"><button data-seek="step">核对位置</button>
              <button data-seek="hint">线索</button><button data-seek="reset">重来</button></div>
          </div>
        </div>`;
      document.body.append(dialog);
      const find=q=>dialog.querySelector(q);
      const action=k=>find('[data-seek='+k+']');
      const img=find('.hunt-image'),zoom=find('.hunt-glass img'), field=find('.hunt-map');
      const text=(selector,s)=>find(selector).textContent=s;
      const clamp=n=>Math.min(100,Math.max(0,n));
      let x=50,y=50,index=0,hit=false,drag=null;
      function message(mode,header,body){
        dialog.dataset.phase=mode;text('.hunt-message b',header);text('.hunt-message span',body);
      }
      function aim(){
        field.style.setProperty('--x',x+'%');
        field.style.setProperty('--y',y+'%');
        zoom.style.width=(field.clientWidth*2.35)+'px';
        zoom.style.height=(field.clientHeight*2.35)+'px';
        zoom.style.transform='translate('+(-x)+'%,'+(-y)+'%)';
        field.setAttribute('aria-label','取景圈横向 '+Math.round(x)+'%，纵向 '+Math.round(y)+'%。方向键移动，按回车核对。');
      }
      function show() {
        text('.hunt-progress', (index+1)+' / '+tasks.length);
        text('.hunt-question',tasks[index].question);
        action('step').textContent=hit?(index===tasks.length-1?'再来一轮':'找下一处'):'核对位置';
        action('hint').disabled=hit;
        field.setAttribute('aria-disabled',String(hit));
        dialog.dataset.found=index+Number(hit);
        aim();
      }
      function locate(e){
        const r=field.getBoundingClientRect();
        x=clamp((e.clientX-r.left)/r.width*100);
        y=clamp((e.clientY-r.top)/r.height*100);
        aim();
      }
      function start(n) {
        drag=null;
        index=n;hit=false;
        x=y=50;
        message('aim','寻找第 '+(index+1)+' 处','对准线索提到的细节。点错可以继续找。');
        show();
        if(dialog.open) field.focus({preventScroll:true});
      }
      function verify(){
        if(hit)return;
        const {center:[cx,cy],radius:[rx,ry],label,note}=tasks[index];
        const dx=(cx-x)/rx,dy=(cy-y)/ry;
        hit=dx*dx+dy*dy<=1;
        if(!hit) {
          const to=(Math.abs(dx)>.66?(dx>0?'右':'左'):'')+(Math.abs(dy)>.66?(dy>0?'下':'上'):'');
          message('miss','再观察一下','相对于取景圈，往'+to+'找。'+tasks[index].question);
          return;
        }
        // Mark the verified position. Never display a heat map of unchosen answers.
        const done=index===tasks.length-1;
        message(done?'done':'hit',(done?'全部找到 · ':'找到了 · ')+label,note);
        show();
        action('step').focus({preventScroll:true});
      }
      field.addEventListener('pointerdown',e=>{
        if(e.button!==0||!e.isPrimary||hit)return;
        drag=e.pointerId;field.setPointerCapture(drag);locate(e);
      });
      field.addEventListener('pointermove',e=>{
        if(!hit&&(e.pointerId===drag||(!e.buttons&&e.pointerType==='mouse')))locate(e);
      });
      field.addEventListener('pointerup',e=>{
        if(e.pointerId!==drag)return;
        drag=null;locate(e);verify();
      });
      const release=()=>{drag=null;};
      field.addEventListener('pointercancel',release);
      field.addEventListener('lostpointercapture',release);
      field.addEventListener('click',e=>{if(!e.detail)verify();});
      field.addEventListener('keydown',e=>{
        if(hit||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
        e.preventDefault();
        const step=e.shiftKey?6:2;
        if (e.key==='ArrowLeft')x=clamp(x-step);
        if (e.key==='ArrowRight')x=clamp(x+step);
        if (e.key==='ArrowUp')y=clamp(y-step);
        if (e.key==='ArrowDown')y=clamp(y+step);
        aim();
      });
      action('step').onclick=()=>hit?start((index+1)%tasks.length):verify();
      action('reset').onclick=()=>start(0);
      action('hint').onclick=()=>{
        const [cx,cy]=tasks[index].center;
        const area=(cx<37?'左':cx>63?'右':'中')+(cy<37?'上':cy>63?'下':'部');
        message('hint','线索 · '+tasks[index].label,'先看画面的'+area+'区域，再移动取景圈。');
      };
      function launch(){
        if(!slide.classList.contains('active')||dialog.open||!source.naturalWidth)return;
        window.FangcunMotion?.finish();
        const style=getComputedStyle(slide);
        for (const key of ['--paper','--fg','--accent'])dialog.style.setProperty(key,style.getPropertyValue(key));
        dialog.style.setProperty('--aspect',source.naturalWidth/source.naturalHeight);
        if(!img.hasAttribute('src')) {
          img.alt=source.alt;
          img.src=zoom.src=source.getAttribute('src');
          start(0);
        }
        dialog.showModal();
        dialog.scrollTop=0;
        (hit?action('step'):field).focus({preventScroll:true});
        aim();announce();
      }
      action('close').onclick=()=>dialog.close();
      dialog.addEventListener('close',()=>{release();announce();});
      new ResizeObserver(()=>{if(dialog.open)aim();}).observe(field);
      new MutationObserver(()=>{
        if(!slide.classList.contains('active')){if(dialog.open)dialog.close();return;}
        if(!reader.open||reader.querySelector('.hunt-open'))return;
        const link=open.cloneNode(true);
        link.removeAttribute('data-hunt');link.removeAttribute('data-check');
        link.onclick=launch;
        document.getElementById('readerBody').append(link);
      }).observe(reader,{attributes:true,attributeFilter:['open']});
      open.onclick=launch;
    });
  };
  document.addEventListener('DOMContentLoaded',ready,{once:true});
})();
