/* C54. A constrained DC network: six one-socket posts, one ideal supply,
   one resistive bulb and one switch. Never grade a specific set of endpoint IDs. */
((host) => {
  'use strict';
  function solve(edges,closed,volts,ohms) {
    const connections=new Map();
    const attach=(a,b,wire)=>{
      if(!connections.has(a)) connections.set(a,[]);
      connections.get(a).push({node:b,wire});
    };
    const both=(a,b,wire)=>{attach(a,b,wire);attach(b,a,wire);};
    edges.forEach(([a,b],i)=>both(a,b,i));
    both('a','b','load');
    if(closed)both('c','d','switch');
    const queue=[['p',[]]], seen=new Set(['p']);
    while(queue.length) {
      const [port,route]=queue.shift();
      if(port==='n') {
        const load=route.some(e=>e.wire==='load');
        const switched=route.some(e=>e.wire==='switch');
        // A zero-resistance path trips the virtual supply rather than dividing by zero.
        if(!load)return {state:'trip',amps:0,watts:0,route:[]};
        const amps=volts/ohms;
        return {state:switched?'series':'bypass',amps,watts:volts*amps,route};
      }
      for(const step of connections.get(port)||[]) {
        if(seen.has(step.node))continue;
        seen.add(step.node);
        queue.push([step.node,[...route,{...step,from:port}]]);
      }
    }
    return {state:'open',amps:0,watts:0,route:[]};
  }
  if(typeof module==='object' && module.exports){module.exports={solve};return;}
  const pins={
    p:[133,555,'+','电源正极'], n:[417,555,'−','电源负极'],
    a:[334,276,'A','灯左端 A'], b:[786,276,'B','灯右端 B'],
    c:[703,555,'C','开关左端 C'], d:[987,555,'D','开关右端 D']
  };

  // Procedural glass, ceramic, brass and enamel. No product photo is used as a click map.
  function bench(prefix,ohms) {
    return `<svg class="circuit-base" viewBox="0 0 1120 700" aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <linearGradient id="enamel" x2=".12" y2="1"><stop stop-color="#535856"/><stop offset=".42" stop-color="#333733"/><stop offset="1" stop-color="#1f2222"/></linearGradient>
        <linearGradient id="copper" x2="0" y2="1"><stop stop-color="#85512f"/><stop offset=".13" stop-color="#fbda99"/><stop offset=".27" stop-color="#d99c56"/><stop offset=".63" stop-color="#91502b"/><stop offset="1" stop-color="#c89259"/></linearGradient>
        <linearGradient id="porcelain" x2=".1" y2="1"><stop stop-color="#fffdfa"/><stop offset=".76" stop-color="#efe9d8"/><stop offset="1" stop-color="#b7ae9e"/></linearGradient>
        <linearGradient id="thread" x2="1" y2="0"><stop stop-color="#302722"/><stop offset=".2" stop-color="#93775d"/><stop offset=".4" stop-color="#e6dfc6"/><stop offset=".69" stop-color="#8e7963"/><stop offset=".92" stop-color="#322b24"/><stop offset="1" stop-color="#8e7561"/></linearGradient>
        <radialGradient id="glass" cx=".4" cy=".38" r=".65"><stop stop-color="#fff" stop-opacity=".13"/><stop offset=".5" stop-color="#d5dfcf" stop-opacity=".14"/><stop offset=".79" stop-color="#a5a697" stop-opacity=".31"/><stop offset="1" stop-color="#fffcf7"/></radialGradient>
        <radialGradient id="aura"><stop stop-color="#fff9be"/><stop offset=".24" stop-color="#ffd35a"/><stop offset=".57" stop-color="#ffa614" stop-opacity=".48"/><stop offset="1" stop-color="#ff8612" stop-opacity="0"/></radialGradient>
        <pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse"><circle r="1.65" cx="14" cy="14" fill="#957a5a" opacity=".35"/></pattern>
        <filter id="shadow" x="-25%" y="-30%" width="160%" height="180%"><feDropShadow dx="2" dy="8" stdDeviation="8" flood-color="#342510" flood-opacity=".23"/></filter>
      </defs>
      <rect fill="url(#dots)" x="5" y="12" width="1110" height="675"/>
      <g class="physical">
        <g filter="url(#shadow)">
          <rect x="258" y="218" width="604" height="133" rx="36" fill="#aaa293"/>
          <rect x="258" y="211" width="604" height="131" rx="36" fill="url(#porcelain)" stroke="#cfc9b9"/>
          <rect x="53" y="462" width="444" height="191" rx="31" fill="#181b19"/>
          <rect x="53" y="454" width="444" height="187" rx="30" fill="url(#enamel)" stroke="#625e58" stroke-width="3"/>
          <rect x="626" y="475" width="438" height="174" rx="31" fill="#a49c8c"/>
          <rect x="626" y="467" width="438" height="170" rx="31" fill="url(#porcelain)" stroke="#cfc9b9"/>
        </g>
        <rect x="196" y="495" width="158" height="91" rx="11" fill="#171a18" stroke="#1a1a1a" stroke-width="3"/>
        <path d="M196 505H354" stroke="#505148" stroke-width="2"/>
        <text x="275" y="560" text-anchor="middle" data-voltage font-family="Display,sans-serif" font-weight="800" font-size="57" fill="#ffc27c"></text>
        <text x="275" y="620" text-anchor="middle" font-size="20" letter-spacing="4" font-weight="700" fill="#ccd2c8">DC</text>
        <g stroke="#554b40" stroke-width="2.5" fill="#dfd7c9">
          <circle cx="657" cy="499" r="8"/><path d="M653 503l8-8"/>
          <circle cx="1033" cy="606" r="8"/><path d="M1029 602l8 8"/>
        </g>
        <rect x="678" y="530" width="125" height="50" rx="12" fill="url(#copper)"/>
        <rect x="917" y="527" width="94" height="56" rx="10" fill="url(#copper)"/>
        <g class="knife">
          <rect x="695" y="535" width="292" height="44" rx="13" fill="#4a2c19" opacity=".4"/>
          <rect x="695" y="531" width="292" height="44" rx="12" fill="url(#copper)" stroke="#754b26" stroke-width="2"/>
          <rect x="799" y="512" width="132" height="82" rx="20" fill="url(#enamel)" stroke="#352e26" stroke-width="3"/>
          <path d="M818 524H908" stroke="#fef5d6" opacity=".36" stroke-width="3" stroke-linecap="round"/>
          <path d="M845 536v36m10-36v36m10-36v36m10-36v36m10-36v36" stroke="#777569" stroke-width="4" stroke-linecap="round"/>
        </g>
        <circle cx="560" cy="277" r="88" fill="url(#thread)"/>
        <circle cx="560" cy="277" r="79" fill="url(#porcelain)" stroke="#faf5ed" stroke-width="4"/>
        <circle cx="560" cy="277" r="62" fill="#3b3732"/>
        <circle cx="560" cy="138" r="209" class="glow" fill="url(#aura)"/>
        <path d="M513 240C507 210 452 188 452 120A108 108 0 1 1 668 120C668 188 613 210 607 240Z"
          fill="url(#glass)" stroke="#746c5f" stroke-width="3"/>
        <path d="M523 40Q483 54 475 103" stroke="white" opacity=".92" stroke-linecap="round" fill="none" stroke-width="11"/>
        <path d="M639 164Q624 195 603 208" stroke="#fff" opacity=".8" stroke-linecap="round" fill="none" stroke-width="5"/>
        <path d="M547 248L536 168L516 133M573 248L584 168L604 133" stroke="#625347" stroke-width="4" fill="none"/>
        <path d="M560 241V166" stroke="#b2a992" stroke-width="12" opacity=".55"/>
        <path class="filament" d="M516 133l7-16 9 19 9-19 9 19 10-19 10 19 9-19 9 19 9-19 7 16" fill="none" stroke-width="5" stroke-linejoin="round"/>
        <rect x="507" y="230" width="106" height="74" rx="18" fill="url(#thread)" stroke="#484236" stroke-width="3"/>
        <path d="M506 245H614M506 261H614M506 277H614M511 292H609" stroke="#362f20" opacity=".64" stroke-width="6"/>
      </g>
      <g class="symbols" fill="none" stroke="#353d36" stroke-width="9" stroke-linecap="round">
        <path d="M334 276H452M668 276H786M133 555H254M294 555H417M703 555H760M935 555H987M254 437V673"/>
        <path d="M294 491V619" stroke-width="19"/>
        <path class="knife" d="M703 555H987"/>
        <circle class="glow" cx="560" cy="276" r="175" stroke="none" fill="url(#aura)"/>
        <circle cx="560" cy="276" r="108"/><path d="M484 200l152 152M484 352l152-152"/>
        <text x="560" y="117" fill="#393d37" stroke="none" font-size="42" text-anchor="middle">${ohms} Ω</text>
      </g>
    </svg>`.replaceAll(/id="(\w+)"/g,`id="${prefix}-$1"`).replaceAll('url(#','url(#'+prefix+'-');
  }

  host.register('circuit',({board,find,gesture,options,range,msg})=>{
    const ohms=options.resistance;
    const goal=options.targetVolts/ohms;
    const amp=n=>n.toFixed(2)+' A';
    board.innerHTML=`<div class="lab-surface" data-lab-zone="object">
      <div class="lab-work bench">
        ${bench('c'+board.closest('.slide').dataset.page,ohms)}
        <button data-act="lever" aria-label="拨动开关"></button>
        <svg viewBox="0 0 1120 700" data-cables preserveAspectRatio="none" aria-hidden="true">
          <g data-patches></g><path data-preview d=""/>
        </svg>
        ${Object.entries(pins).map(([id,[x,y,label,name]])=>
          `<button style="left:${x/11.2}%;top:${y/7}%" data-port="${id}" aria-label="${name}"><span>${label}</span></button>`).join('')}
      </div>
      <div class="lab-guide">拖线或依次点两个接线柱。点已连接的端点可拔线。</div>
    </div>
    <div class="lab-rail" data-lab-zone="controls">
      <div class="lab-goal">接出由开关控制的回路，再把电流调到 <b>${amp(goal)}</b>。</div>
      <div class="lab-readout"><strong data-current></strong><span>灯泡功率<br><b data-power></b></span></div>
      <label class="lab-range"><span class="lab-key">电压 · 定阻灯泡 ${ohms} Ω<output data-value="supply"></output></span>
        <input type="range" data-dial="supply" min="1" max="9" step="1" aria-label="电源电压"></label>
      <div class="lab-actions">
        <button class="main" data-act="switch">合闸</button>
        <button data-act="diagram">电路图</button>
        <button data-act="undo">撤回</button>
        <button data-act="reset">重置</button>
      </div>
      <div class="lab-result" role="status" aria-live="polite" aria-atomic="true"><b></b><span></span></div>
    </div>`;
    const field=find('.bench'), patches=find('[data-patches]');
    const act=key=>find('[data-act='+key+']');
    let edges=[], closed=false, volts=options.startVolts, selected=null, symbolic=false;
    const history=[];
    const preview=find('[data-preview]');
    const path=(a,b)=>{
      const dx=b.x-a.x,dy=b.y-a.y;
      if(Math.abs(dy)<112) {
        const bend=a.y<390?126:111;
        return `M${a.x},${a.y}C${a.x+dx*.15},${a.y+bend} ${b.x-dx*.15},${b.y+bend} ${b.x},${b.y}`;
      }
      const side=(a.x+b.x)/2<560?-1:1;
      const turn=side*Math.min(142,Math.hypot(dx,dy)*.44);
      return `M${a.x},${a.y}C${a.x+turn},${a.y+dy*.13} ${b.x+turn},${b.y-dy*.13} ${b.x},${b.y}`;
    };
    const linked=id=>edges.find(pair=>pair.includes(id));
    const names=id=>pins[id][3];
    function save(){history.push(edges);if(history.length>32) history.shift();}
    function join(a,b) {
      if(a===b){selected=null;render();return;}
      save();edges=edges.filter(pair=>!pair.includes(a)&&!pair.includes(b));
      edges.push([a,b]);selected=null;render();
    }
    function choose(id) {
      if(selected) return join(selected,id);
      if(linked(id)){
        save();edges=edges.filter(pair=>!pair.includes(id));
      } else selected=id;
      render();
    }
    const {positions,ports}=host.cables({field,gesture,join,choose,canStart:()=>true,
      preview:(a,b)=>preview.setAttribute('d',path(a,b)),stop:()=>preview.setAttribute('d','')});
    function wires({route,state,amps}) {
      if (!edges.length) {patches.replaceChildren();return;}
      const pos=positions();
      patches.innerHTML=edges.map(([a,b],i)=>{
        const active=route.find(t=>t.wire===i);
        if(active&&active.from===b)[a,b]=[b,a];
        const d=path(pos[a],pos[b]);
        const shade=[a,b].includes('p')?'hot':[a,b].includes('n')?'return':'link';
        return `<g class="cord ${shade}">
          <path class="casing" d="${d}"/><path class="lead" d="${d}"/><path class="shine" d="${d}"/>
          ${active?`<path class="energized" d="${d}" style="--pace:${.72/(amps*3+.25)}s"/>`:''}
        </g>`;
      }).join('');
      patches.setAttribute('data-state',state);
    }
    function render(){
      const circuit=solve(edges,closed,volts,ohms);
      const {state,amps,watts}=circuit;
      board.dataset.circuit=state;
      board.dataset.closed=String(closed);
      board.dataset.view=symbolic?'diagram':'bench';
      board.dataset.wires=edges.length;
      field.style.setProperty('--glow',amps?String(.26+.74*Math.sqrt(watts/(81/ohms))):'0');
      field.toggleAttribute('data-lit',amps>0);
      for (const p of ports) {
        const pin=p.dataset.port, pair=linked(pin);
        p.setAttribute('aria-pressed',String(selected===pin));
        p.toggleAttribute('data-linked',!!pair);
        p.setAttribute('aria-label',names(pin)+(pair?'，已接'+names(pair.find(id=>id!==pin))+'，点按拔线':'，空闲'));
      }
      act('switch').textContent=closed?'断开':'合闸';
      act('lever').setAttribute('aria-pressed',String(closed));
      act('diagram').textContent=symbolic?'实物图':'电路图';
      act('diagram').setAttribute('aria-pressed',String(symbolic));
      act('undo').disabled=!history.length&&!selected;
      range('supply',volts,volts+' V');
      find('[data-voltage]').textContent=volts+' V';
      find('[data-current]').textContent=amp(amps);
      find('[data-power]').textContent=watts.toFixed(2)+' W';
      wires(circuit);
      if(selected)return msg('已选 · '+names(selected),'再点一个接线柱接通。点回原处或按 Esc 取消。','pick');
      if(state==='trip')return msg('短路 · 虚拟电源已保护','电源两极之间有一条绕过灯泡的通路。拔掉那条线再试。','miss');
      if(state==='bypass')return msg('灯亮了，开关却没用','灯泡直接跨在电源两端。试着切换开关，观察读数是否改变。','miss');
      if(state==='open') {
        if(!closed&&solve(edges,true,volts,ohms).state==='series')return msg('已串联 · 开关断开','闭合开关后电流才会流过灯泡。试着合闸，再调电压。','armed');
        if(edges.length===3)return msg('仍有断路','每个元件都应在同一条回路里。试着拔掉跨接同一个元件的线。','miss');
        return msg('未接通 · '+edges.length+' / 3 根线','把电源、灯泡和开关串成一圈。每个接线柱只接一根线。');
      }
      if(volts===options.targetVolts)return msg('目标达成 · I = U / R',volts+' V ÷ '+ohms+' Ω ≈ '+amp(amps)+'。再断开开关，看看灯光与功率。','done');
      msg('通电 · '+(amps<goal?'电流还小':'电流偏大'),'灯泡电阻固定。试着'+(amps<goal?'升高':'降低')+'电压，观察电流和功率的变化。','tune');
    }
    function cancel(){ if(selected){selected=null;render();} }
    act('switch').onclick=act('lever').onclick=()=>{closed=!closed;selected=null;render();};
    act('diagram').onclick=()=>{symbolic=!symbolic;render();};
    act('undo').onclick=()=>{if(selected)cancel();else if(history.length){edges=history.pop();render();}};
    act('reset').onclick=()=>{
      edges=[];selected=null;history.length=0;
      closed=symbolic=false;volts=options.startVolts;render();
    };
    find('[data-dial=supply]').oninput=e=>{volts=e.target.valueAsNumber;render();};
    new ResizeObserver(()=>wires(solve(edges,closed,volts,ohms))).observe(field);
    render();
    return {cancel};
  });
})(typeof window==='undefined'?null:window.FangcunLabs);
