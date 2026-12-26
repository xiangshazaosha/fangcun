/* C60. Three independent local prints. Stacking changes actual occlusion;
   the order, not the file name or image content, determines motion parallax. */
(() => {
  'use strict';
  window.FangcunLabs.register('layers',({board,find,gesture,range,options,clamp,msg,point})=>{
    const {planes,goal,conclusion}=options;
    const slots=['底层','中层','表层'];
    board.innerHTML=`<div class="lab-surface" data-lab-zone="object">
      <div class="lab-work lightbox" data-sheets>
        <div class="light-stage"></div>
      </div>
      <div class="lab-guide"></div>
      <div class="sheet-buttons" role="group" aria-label="从底层到表层，选两片交换">
        ${slots.map((s,i)=>'<button data-slot="'+i+'"><span>'+s+'</span><b></b></button>').join('')}
      </div>
    </div>
    <div class="lab-rail" data-lab-zone="controls">
      <div class="lab-goal"></div>
      <div class="lab-actions">
        <button class="main" data-act="fan">拆开画面</button>
        <button data-act="mix">打乱</button><button data-act="undo">撤回</button>
        <button data-act="reset">重置</button>
      </div>
      <label class="lab-range"><span class="lab-key">水平视点<output data-value="eye"></output></span>
        <input data-dial="eye" type="range" min="-100" max="100" step="1" aria-label="水平视点"></label>
      <div class="rulers">
        ${slots.map((s,i)=>'<div><span>'+s+'</span><i><u></u></i><b></b></div>').join('')}
        <small>画片位移 · 占画幅宽度</small>
      </div>
      <div class="lab-result" role="status" aria-live="polite" aria-atomic="true"><b></b><span></span></div>
    </div>`;
    const act=k=>find('[data-act='+k+']');
    const field=find('.lightbox'),stage=find('.light-stage'),dial=find('[data-dial=eye]');
    const buttons=[...board.querySelectorAll('[data-slot]')];
    const rulers=[...board.querySelectorAll('.rulers>div')];
    const cards=planes.map(({src,alt,box},i)=>{
      const panel=document.createElement('div'),sheet=document.createElement('div');
      panel.className='light-plane';panel.dataset.plane=i;
      sheet.className='light-print';
      const img=new Image();
      img.src=src;img.alt=alt;img.draggable=false;
      const [x,y,w,h]=box;
      Object.assign(img.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});
      sheet.append(img);panel.append(sheet);stage.append(panel);
      return panel;
    });
    find('.lab-goal').textContent=goal;
    const history=[];
    let order=[0,1,2],opened=false,selected=-1,eye=0,challenged=false,round=0;
    let start,held=-1,over=-1,initial=0;
    const correct=()=>order.every((value,i)=>i===value);
    const plane=slot=>planes[order[slot]];
    // A horizontal change of viewpoint shifts nearby sheets farther, in the opposite direction.
    function pan(value) {
      eye=clamp(Math.round(value),-100,100);
      range('eye',eye,!eye?'居中':(eye>0?'向右 ':'向左 ')+Math.abs(eye)+'%');
      board.dataset.eye=eye;
      for(let i=0;i<3;i++) {
        const dx=-eye*[1,4,8][i]/100;
        const panel=cards[order[i]];
        panel.style.setProperty('--shift',dx+'%');
        rulers[i].querySelector('u').style.left=(50+dx*5.8)+'%';
        rulers[i].querySelector('b').textContent=(dx>0?'+':'')+dx.toFixed(1)+'%';
      }
    }
    function draw() {
      board.dataset.order=order.join('');
      board.dataset.separated=String(opened);
      act('fan').textContent=opened?'合上检查':challenged&&!correct()?'继续调整':'拆开画面';
      act('undo').disabled=!history.length&&selected<0;
      act('mix').textContent=challenged&&correct()&&!opened?'重玩':'打乱';
      find('.lab-guide').textContent=opened?'拖动或点两片互换。左边在底，右边在上。':
        '左右拖动画面看视差，或用视点滑杆。';
      for(const [i,button] of buttons.entries()) {
        button.setAttribute('aria-pressed',String(i===selected));
        button.querySelector('b').textContent=plane(i).name;
        const card=cards[order[i]];
        card.style.zIndex=i+1;
        card.style.setProperty('--slot-x',(i-1)*39+'%');
        card.style.setProperty('--slot-y',(i-1)*10+'%');
        card.toggleAttribute('data-selected',i===selected);
        rulers[i].querySelector('span').textContent=plane(i).name;
      }
      pan(eye);
    }
    function feedback() {
      if(!opened && challenged) {
        if(correct())return msg('层次还原',conclusion,'done');
        const inversion=order.findIndex((value,i)=>value>order[i+1]);
        const back=plane(inversion),front=plane(inversion+1);
        return msg(front.name+'盖在'+back.name+'前面',back.note,'miss');
      }
      if(selected>=0)return msg('已选 · '+plane(selected).name,plane(selected).note,'pick');
      if(opened)return msg(challenged?'哪张应该在前？':'拆开看 · 三张画片',
        '选两片互换，再合起来检验。看不清时，先想一想谁挡住了谁。','sort');
      msg('遮挡与远近','先左右移动视点，比较三层的位移。再点「打乱」，试着还原画面。');
    }
    function expand(value){
      selected=-1;opened=value;draw();feedback();
    }
    function swap(a,b) {
      selected=-1;
      if(a!==b){
        history.push(order.slice());if(history.length>32)history.shift();
        [order[a],order[b]]=[order[b],order[a]];
        challenged=true;
      }
      draw();feedback();
    }
    function choose(i) {
      if(!opened){opened=true;selected=i;}
      else if(selected<0)selected=i;
      else return swap(selected,i);
      draw();feedback();
    }
    function cancel(){
      if(selected>=0){selected=-1;draw();feedback();}
    }
    function reset(mix) {
      order=mix?[[2,0,1],[1,2,0],[2,1,0],[0,2,1]][round++%4].slice():[0,1,2];
      challenged=mix;eye=0;history.length=0;expand(mix);
    }
    function slot(e) {
      const [x,y]=point(e,field);
      if(x<0||x>1||y<0||y>1)return -1;
      return clamp(Math.floor(x*3),0,2);
    }
    function release() {
      for(const card of cards) {
        card.removeAttribute('data-moving-sheet');card.removeAttribute('data-drop');
        card.style.removeProperty('--pull-x');card.style.removeProperty('--pull-y');
      }
      held=over=-1;
    }
    gesture(field,{
      down(e) {
        start=point(e,stage);initial=eye;
        if(opened) {
          const sheet=e.target.closest('[data-plane]');
          held=sheet?order.indexOf(Number(sheet.dataset.plane)):slot(e);
          if(held<0)return false;
        }
      },
      move(e) {
        const [x,y]=point(e,stage);
        if(!opened)return pan(initial+(x-start[0])*210);
        if(held<0)return;
        const card=cards[order[held]];
        card.setAttribute('data-moving-sheet','');
        card.style.setProperty('--pull-x',(x-start[0])*100+'%');
        card.style.setProperty('--pull-y',clamp((y-start[1])*100,-24,24)+'%');
        over=slot(e);
        order.forEach((v,i)=>cards[v].toggleAttribute('data-drop',i===over&&over!==held));
      },
      up(e,moved) {
        const from=held,to=slot(e);
        release();
        if(!opened||from<0)return;
        if(!moved)choose(from);
        else if(to>=0&&from!==to)swap(from,to);
      },
      cancel(){release();pan(initial);}
    });
    buttons.forEach((b,i)=>b.onclick=()=>choose(i));
    act('fan').onclick=()=>expand(!opened);
    act('mix').onclick=()=>reset(true);
    act('undo').onclick=()=>{
      if(selected>=0)return cancel();
      if(history.length){order=history.pop();expand(true);}
    };
    act('reset').onclick=()=>reset(false);
    dial.oninput=()=>pan(dial.valueAsNumber);
    reset(false);
    return {cancel};
  });
})();
