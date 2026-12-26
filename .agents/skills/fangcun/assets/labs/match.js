/* C56 — reusable connections for a manuscript. Labels, explanations and conclusion are text, never HTML. */
(() => {
  'use strict';
  window.FangcunLabs.register('match',({board,find,gesture,msg,options})=>{
    const {pairs,conclusion}=options;
    const count=pairs.length;
    let order=[], serial=0, joined=[], selected=null, attempted=null;
    const ports=side=>pairs.map((_,i)=>
      `<button type="button" data-port="${side+i}"><span data-caption></span><i data-anchor aria-hidden="true"></i></button>`
    ).join('');
    board.innerHTML=`<div class="lab-surface" data-lab-zone="object">
      <div class="lab-work loom">
        <svg viewBox="0 0 1120 720" preserveAspectRatio="none" data-cables aria-hidden="true">
          <g data-knots></g><path data-preview d=""/>
        </svg>
        <div class="port-set left-set">${ports('l')}</div>
        <div class="port-set right-set">${ports('r')}</div>
      </div>
      <div class="lab-guide">从任意一侧拖出连线，或依次点两端。选错不扣分，改连再试。</div>
    </div>
    <div class="lab-rail" data-lab-zone="controls">
      <div class="lab-goal">把左右两边对应的内容连起来。每个端点只配对一次。</div>
      <div class="warp-progress"><strong data-total>00</strong><span> / 0${count} 组配对</span></div>
      <div class="lab-actions">
        <button class="main" data-act="hint">看线索</button>
        <button data-act="undo">撤回</button>
        <button data-act="reset">重置</button>
      </div>
      <div class="lab-result" role="status" aria-live="polite" aria-atomic="true"><b></b><span></span></div>
    </div>`;
    const field=find('.loom'), knots=find('[data-knots]');
    const preview=find('[data-preview]');
    const act=key=>find('[data-act='+key+']');
    const curve=(a,b)=>{
      const dx=(b.x-a.x)*.41;
      return `M${a.x},${a.y} C${a.x+dx},${a.y} ${b.x-dx},${b.y} ${b.x},${b.y}`;
    };
    const index=key=>key[0]==='l'?Number(key[1]):order[Number(key[1])];
    const name=key=>pairs[index(key)][key[0]==='l'?'left':'right'];
    const locked=key=>joined.includes(index(key));
    function join(a,b) {
      if(locked(a)||locked(b)) {
        attempted=selected=null;render();
        if(joined.length!==count)msg('这一组已配好','可以点已连好的端点回顾解释，或用撤回重新连接。','pick');
        return;
      }
      if(a===b){cancel();return;}
      if(a[0]===b[0]){
        selected=b;attempted=null;render();
        msg('换到另一边','已改选「'+name(b)+'」。现在点另一侧的对应项。','pick');return;
      }
      const [left,right]=a[0]==='l'?[a,b]:[b,a];
      selected=null;
      if(index(left)!==index(right)){
        attempted=[left,right];render();
        msg('不对应 · 再试一次',pairs[index(left)].note,'miss');return;
      }
      attempted=null;joined.push(index(left));render();
      if(joined.length===count)msg('配对完成',conclusion,'done');
      else explain(index(left));
    }
    function explain(i){msg(pairs[i].left+' · 已配对',pairs[i].note,joined.length===count?'done':'hit');}
    function choose(key) {
      if(locked(key)){attempted=selected=null;render();explain(index(key));return;}
      if(selected)return join(selected,key);
      attempted=null;selected=key;render();
      msg('已选 · '+name(key),'点另一侧的对应项，再点一次或按 Esc 取消。','pick');
    }
    const {positions,ports:buttons}=window.FangcunLabs.cables({field,gesture,join,choose,canStart:key=>!locked(key),
      preview:(a,b)=>preview.setAttribute('d',curve(a,b)),stop:()=>preview.setAttribute('d','')});
    function threads() {
      const loc=positions();
      const link=(a,b,style)=>`<g class="${style}"><path class="seam" d="${curve(loc[a],loc[b])}"/>
        <path class="fiber" d="${curve(loc[a],loc[b])}"/></g>`;
      knots.innerHTML=joined.map(i=>link('l'+i,'r'+order.indexOf(i),'knotted')).join('')+
        (attempted?link(...attempted,'mistake'):'');
    }
    function render(){
      board.dataset.matched=joined.length;
      find('[data-total]').textContent='0'+joined.length;
      for(const b of buttons) {
        const key=b.dataset.port;
        const label=name(key);
        b.querySelector('[data-caption]').textContent=label;
        b.setAttribute('aria-label',label+(locked(key)?'，已配对；查看说明':''));
        b.setAttribute('aria-pressed',String(key===selected));
        b.toggleAttribute('data-locked',locked(key));
        b.toggleAttribute('data-miss',!!attempted?.includes(key));
      }
      act('hint').textContent=joined.length===count?'再玩一轮':'看线索';
      act('undo').disabled=!(joined.length||selected||attempted);
      threads();
    }
    function intro() {
      msg(joined.length?'再连一组':'先选一端','实线表示已配对，虚线表示需要改连。点实线两端可以回看说明。');
    }
    function cancel(){if(selected||attempted){selected=attempted=null;render();intro();}}
    function reset(next) {
      if(next)serial++;
      // Derangements: no horizontal giveaway. Replay always changes the permutation.
      const shifts=count===4?[[2,0,3,1],[1,3,0,2],[3,2,1,0]]:[[1,2,0],[2,0,1]];
      order=shifts[serial%shifts.length];
      selected=attempted=null;joined=[];render();intro();
    }
    act('hint').onclick=()=>{
      if(joined.length===count){reset(true);return;}
      const slot=selected?index(selected):pairs.findIndex((_,i)=>!joined.includes(i));
      selected='l'+slot;attempted=null;render();msg('线索 · '+pairs[slot].left,pairs[slot].note,'pick');
    };
    act('undo').onclick=()=>{
      if(selected||attempted)cancel();
      else {joined.pop();render();intro();}
    };
    act('reset').onclick=()=>reset(false);
    new ResizeObserver(threads).observe(field);
    reset(false);
    return {cancel,activate:on=>{if(on)threads();}};
  });
})();
