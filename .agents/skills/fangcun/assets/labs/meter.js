/* C59 — in-camera exposure experiment. Both halves use the SAME local frame;
   no user camera, permission, upload, file write or second synthesized "after". */
(() => {
  'use strict';
  window.FangcunLabs.meter = ({board,find,range,msg,options,stops}) => {
    const speeds=[2000,1000,500,250,125];
    const time=i=>'1/'+speeds[i]+' s';
    const scope=find('.camera-space');
    const frame=document.createElement('div');
    frame.className='meter-frame';
    frame.hidden=true;
    frame.innerHTML=`<div class="meter-compare">
      <div class="meter-view meter-a" role="img"></div>
      <div class="meter-view meter-b" aria-hidden="true"></div>
      <span class="meter-mark" aria-hidden="true"></span>
      <span class="meter-tag" aria-hidden="true">A</span><span class="meter-tag" aria-hidden="true">B</span>
      <input aria-label="左右对比曝光" type="range" min="0" max="100" value="50" data-wipe>
    </div>`;
    scope.append(frame);
    const sample=options.sample;
    const ref=find('.meter-a'),trial=find('.meter-b');
    if(sample) {
      ref.setAttribute('aria-label',sample.alt);
      const photo=new Image();
      photo.alt='';photo.draggable=false;
      photo.src=sample.src;
      ref.append(photo);trial.append(photo.cloneNode());
    } else ref.setAttribute('aria-label','由黑白灰阶、色块和同心圆组成的曝光测试图');
    const wipe=find('[data-wipe]');
    const caption=document.createElement('div');
    caption.className='meter-labels';
    caption.hidden=true;
    caption.innerHTML=`<span><b>A</b> f/4　1/2000 s</span><span><b>B</b> <span data-capture></span></span>`;
    find('.lab-surface').append(caption);

    const shutter=document.createElement('label');
    shutter.className='lab-range';
    shutter.hidden=true;
    shutter.innerHTML=`<span class="lab-key">快门时间<output data-value="time"></output></span>
      <input data-dial="time" type="range" min="0" max="4" aria-label="快门时间">`;
    const spread=find('[data-dial=spread]').closest('label');
    spread.after(shutter);
    const speed=find('[data-dial=time]');
    const cover=[find('canvas'),find('.cam-view'),find('.cam-parts'),spread];
    let current=0, goal=0, delay=0;
    wipe.oninput=()=>{
      frame.style.setProperty('--divide',wipe.value+'%');
      wipe.setAttribute('aria-valuetext','左侧基准占 '+wipe.value+'%，右侧试拍占 '+(100-wipe.valueAsNumber)+'%');
    };
    wipe.oninput();
    function update(stop) {
      current=stop;
      const delta=delay-stop;
      const ratio=2**delta;
      board.dataset.exposure=String(ratio);
      // Approximate sRGB mid-tones. Stops apply to light, not to display RGB values.
      trial.style.filter='brightness('+Math.pow(ratio,1/2.2)+')';
      range('time',delay,time(delay));
      find('[data-capture]').textContent='f/'+stops[stop]+'　'+time(delay);
      find('[data-light]').textContent=(ratio*100)+'%';
      if(!delta&&stop>0) {
        msg('等曝光 · '+stop+' 档补偿','右侧光圈收小 '+stop+' 档，快门时间延长到原来的 '+(2**stop)+' 倍。亮度相当，景深与运动模糊未模拟。','done');
      } else if(!delta) {
        msg('拍出相同的亮度','先将右侧光圈调到 f/'+stops[goal]+'，再调快门时间，把右侧亮度补回来。','aim');
      } else {
        const brighter=delta>0;
        msg('试拍 · 比左侧'+(brighter?'多 ':'少 ')+Math.abs(delta)+' 档',
          '固定光圈，'+(brighter?'缩短':'延长')+'快门时间。每'+(brighter?'减半':'加倍')+'一次，曝光量就'+(brighter?'减半':'加倍')+'。','tune');
      }
    }
    speed.oninput=()=>{delay=speed.valueAsNumber;update(current);};
    function show(on) {
      board.toggleAttribute('data-meter',on);
      if(!on)delete board.dataset.exposure;
      // After a WebGL context loss the live 2D canvas replaces the original element.
      cover[0]=find('canvas');
      for(const el of cover) el.hidden=on;
      for(const el of [shutter,frame,caption]) el.hidden=!on;
      find('[data-relative]').textContent=on?'曝光量 B / A':'相对进光量';
    }
    function open(stop) {
      show(true);
      goal=stop||stops.indexOf(options.targetStop)||2;
      delay=0;
      wipe.value='50';wipe.oninput();
      update(stop);
      wipe.focus({preventScroll:true});
    }
    return {open, update, close:()=>show(false)};
  };
})();
