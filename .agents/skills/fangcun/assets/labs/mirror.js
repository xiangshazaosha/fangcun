/* C55 — one reflecting surface, not a scripted beam tween. Angles are in degrees.
   Incoming direction = +x. A mirror tilted by a sends the ray to heading 2a. */
(() => {
  'use strict';
  const rad = Math.PI/180, x=560, y=468, radius=365;
  const at=(deg,r)=>[x+Math.cos(deg*rad)*r,y-Math.sin(deg*rad)*r];
  const pt=(a,r)=>at(a,r).map(n=>n.toFixed(3)).join(',');
  const ray=(a,r)=>'M'+x+','+y+'L'+pt(a,r);
  const arc=(start,finish,r)=>'M'+pt(start,r)+'A'+r+' '+r+' 0 0 0 '+pt(finish,r);
  function figure(targets,prefix) {
    const ticks=Array.from({length:91},(_,i)=>{
      const n=i*2;
      const label=n%30===0?
        `<text x="${at(n,radius+58)[0]}" y="${at(n,radius+58)[1]+(n%180?9:54)}" text-anchor="middle">${n}°</text>`:'';
      return `<path d="M${pt(n,radius+4)}L${pt(n,radius+(n%10===0?23:11))}" stroke-width="${n%10===0?3:1.5}"/>${label}`;
    }).join('');
    const rings=targets.map((t,i)=>`<g transform="translate(${pt(t,radius)})" data-goal="${i}">
      <circle r="29"/><circle class="bull" r="24"/>
      <text text-anchor="middle" y="10">${i+1}</text>
    </g>`).join('');
    return `<svg viewBox="0 0 1120 750" class="optic" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <linearGradient id="beam" x2="0" y2="468" gradientUnits="userSpaceOnUse">
          <stop stop-color="#fff8b4" /><stop offset="1" stop-color="#de9446" />
        </linearGradient>
        <linearGradient id="rim" x2=".02" y2="1"><stop stop-color="#f9ffff"/><stop offset=".13" stop-color="#dae8ef"/>
          <stop offset=".38" stop-color="#537e86"/><stop offset=".72" stop-color="#204967"/><stop offset="1" stop-color="#82b0be"/></linearGradient>
        <radialGradient id="hub"><stop stop-color="#fffadd"/><stop offset=".22" stop-color="#ffe49b"/><stop offset="1" stop-color="#ed9446" stop-opacity="0"/></radialGradient>
        <linearGradient id="source" x2="0" y2="1"><stop stop-color="#c2a784"/><stop offset=".2" stop-color="#ffedc7"/>
          <stop offset=".52" stop-color="#987039"/><stop offset=".9" stop-color="#503c1f"/><stop offset="1" stop-color="#bea678"/></linearGradient>
      </defs>
      <g class="machine-grid" fill="none">
        <path d="M29 468H1091M560 18V730" stroke-dasharray="4 9"/>
        <path d="${arc(0,180,radius)}" stroke-width="2"/>
        <circle cx="560" cy="468" r="221"/>
        <circle cx="560" cy="468" r="166" stroke-dasharray="3 12"/>
        <circle cx="560" cy="468" r="94"/>
      </g>
      <g class="optic-scale">${ticks}</g>
      <g class="saved-rays"></g>
      <g class="pointer-key">
        <rect x="40" y="448" width="71" height="40" rx="10" fill="url(#source)"/>
        <rect x="101" y="455" width="15" height="26" rx="2" fill="#ffdd88"/>
        <path d="M53 449v38M59 449v38M65 449v38M71 449v38" stroke="#252e30" stroke-width="4"/>
      </g>
      <g class="normal">
        <path data-normal/><path data-arc-left/><path data-arc-right/>
      </g>
      <g data-mirror>
        <rect x="337" y="469" width="446" height="25" rx="5" fill="url(#rim)" stroke="#c5edef" stroke-width="2"/>
        <path d="M337 468H783" stroke="#effaf7" stroke-width="5"/>
        <path d="M341 488H779" stroke="#bbdfec" stroke-opacity=".58" stroke-width="9" stroke-dasharray="2 18"/>
        <circle cx="760" cy="480" r="42" fill="none" stroke="#f5cc76" stroke-width="2"/>
        <circle cx="760" cy="480" r="29" fill="url(#source)" stroke="#292827" stroke-width="3"/>
        <path d="M750 466v28M760 466v28M770 466v28" stroke="#4c432b" stroke-width="3" stroke-linecap="round"/>
      </g>
      <g class="ray-live">
        <path d="M114 468H560" stroke="#ffe7ac"/>
        <path data-out stroke="url(#beam)"/>
        <path d="M252 456l20 12-20 12" stroke="#ffeabe" stroke-linejoin="round"/>
        <path data-arrow d="M744 456l20 12-20 12" stroke="#fff1c7" stroke-linejoin="round"/>
      </g>
      <circle cx="560" cy="468" r="49" fill="url(#hub)"/>
      <circle data-spot r="33" fill="url(#hub)"/>
      <g>${rings}</g>
      <circle cx="560" cy="468" r="8" fill="#fff9ec"/>
    </svg>`.replaceAll(/id="(\w+)"/g,`id="${prefix}-$1"`).replaceAll('url(#','url(#'+prefix+'-');
  }
  window.FangcunLabs.register('mirror',({board,find,options,gesture,clamp,msg,range})=>{
    const goals=options.targets;
    board.innerHTML=`<div class="lab-surface" data-lab-zone="object">
      <div class="lab-work mirror-field">${figure(goals,'o'+board.closest('.slide').dataset.page)}</div>
      <div class="lab-guide">拖动金色旋钮转镜面，或轻点、微调滑杆。虚线为法线。</div>
    </div>
    <div class="lab-rail" data-lab-zone="controls">
      <div class="lab-goal">依次照亮 ${goals.length} 个靶心。光线对准后，记录这条光路。</div>
      <div class="lab-readout"><strong data-heading></strong><span>出射方向<br><b data-target></b></span></div>
      <label class="lab-range"><span class="lab-key">镜面倾角<output data-value="angle"></output></span>
        <input type="range" data-dial="angle" min="8" max="82" step="1" aria-label="镜面倾角"></label>
      <div class="lab-key mirror-pair"><span data-incidence></span><span data-reflection></span></div>
      <div class="lab-actions">
        <button class="main" data-act="capture">记录光路</button>
        <button data-act="undo">撤回</button><button data-act="reset">重置</button>
      </div>
      <div class="lab-result" role="status" aria-live="polite" aria-atomic="true"><b></b><span></span></div>
    </div>`;
    const field=find('.optic'),dial=find('[data-dial=angle]');
    const act=key=>find('[data-act='+key+']');
    const start=Math.abs(goals[0]-76)<10?26:38;
    const trace=[], row=find('.saved-rays');
    let angle=start;
    const aimed=()=>Math.abs(goals[trace.length]-2*angle)<=2;
    const render=(action='move')=>{
      const normal=angle+90, heading=angle*2, n=trace.length, done=n===goals.length;
      board.dataset.captured=n;
      board.dataset.heading=heading;
      const transform=`rotate(${-angle} 560 468)`;
      find('[data-mirror]').setAttribute('transform',transform);
      find('[data-out]').setAttribute('d',ray(heading,radius));
      find('[data-arrow]').setAttribute('transform',`rotate(${-heading} 560 468)`);
      find('[data-spot]').setAttribute('transform','translate('+pt(heading,radius)+')');
      find('[data-normal]').setAttribute('d','M'+pt(normal,310)+'L'+pt(normal,-221));
      find('[data-arc-left]').setAttribute('d',arc(normal,180,109));
      find('[data-arc-right]').setAttribute('d',arc(heading,normal,109));
      row.innerHTML=trace.map(value=>'<path d="'+ray(value,radius)+'"/>').join('');
      [...field.querySelectorAll('[data-goal]')].forEach((node,i)=>{
        node.dataset.state=n>i?'done':n===i?(aimed()?'hit':'now'):'waiting';
      });
      range('angle',angle,angle+'°');
      find('[data-heading]').textContent=heading+'°';
      find('[data-target]').textContent=done?'全部已记录':'目标 '+(n+1)+' · '+goals[n]+'°';
      find('[data-incidence]').textContent='入射角 '+(90-angle)+'°';
      find('[data-reflection]').textContent='反射角 '+(90-angle)+'°';
      act('undo').disabled=!n;
      act('capture').textContent=done?'再试一次':'记录光路';
      if(done)return msg('完成 · '+n+' 条光路','以法线为基准，入射角等于反射角。保持入射方向不变，镜面转 1°，反射光转 2°。','done');
      if(aimed())return msg('已对准 · '+(n+1)+' / '+goals.length,'误差不超过 2°。现在可以记录，再去找下一个靶心。','hit');
      const delta=goals[n]-heading;
      msg(action==='miss'?'还没对准':(n?'已记录 '+n+' 条 · ':'')+'目标 '+(n+1)+' / '+goals.length,
        '出射方向还差 '+Math.abs(delta)+'°。试着'+(delta>0?'增大':'减小')+'镜面倾角，看光线转过多少度。',action==='miss'?'miss':'aim');
    };
    const steer=e=>{
      const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(field.getScreenCTM().inverse());
      const dx=point.x-x,dy=y-point.y;
      if(Math.hypot(dx,dy)<40)return;
      const n=Math.atan2(dy,dx)/rad;
      const a=clamp(Math.round((n< -90?n+180:n)+Math.asin(12/Math.hypot(dx,dy))/rad),8,82);
      if(a!==angle) {angle=a;render();}
    };
    gesture(field,{down:steer,move:steer,up:steer});
    dial.oninput=()=>{angle=dial.valueAsNumber;render();};
    act('capture').onclick=()=>{
      if(trace.length===goals.length){act('reset').click();return;}
      if(!aimed())return render('miss');
      trace.push(angle*2);render('capture');
    };
    act('reset').onclick=()=>{trace.length=0;angle=start;render();};
    act('undo').onclick=()=>{trace.pop();render();};
    render();
    return {};
  });
})();
