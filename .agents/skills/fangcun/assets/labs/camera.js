/* C53 — zero-cost at rest; all scene changes are consequences of a control. */
(() => {
  'use strict';
  const parts = [
    ['机身','镜头取下后，可以看到感光元件。它将接收到的光转换为电信号。'],
    ['后镜组','后镜组靠近感光元件，与前镜组共同参与成像。'],
    ['光圈','开口由叶片围成。试着改变光圈值，观察开口和进光量。'],
    ['调节环','横拖镜筒上的刻度环，或使用光圈滑杆，观察整档变化。'],
    ['前镜组','前镜组朝向被摄物。合拢后，透过前镜可以看到里面的光圈。']
  ];
  const stops = [4,5.6,8,11,16];
  const light = stop => (100 / 2 ** stop) + '%';
  const pose = () => ({yaw:-.59,pitch:.255,stop:0,focus:-1,gaps:[0,0,0,0,0]});
  const spaced = (t, count=0) => parts.map((_,i) => Math.max(0,i-count)*t*1.72);

  // Axial cutaway shares assembly and exposure state with the 3D view, even after context loss.
  function schematic(canvas) {
    const c = canvas.getContext('2d');
    let items;
    const oval=(x,rx,ry,fill,stroke) => {
      c.beginPath();c.ellipse(x,0,rx,ry,0,0,Math.PI*2);
      c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.stroke();}
    };
    function draw(s) {
      canvas.width=1500;canvas.height=890;
      const open=s.gaps[4]/6.88,scale=1-.4*open;
      c.translate(750,445);c.scale(scale,scale);
      c.rotate(-.13*s.pitch);
      const base=392+460*open;
      const tilt=.36+.32*Math.abs(Math.cos(s.yaw));
      c.lineWidth=3;
      c.strokeStyle='#8598ab';c.setLineDash([10,15]);
      c.beginPath();c.moveTo(-1100,0);c.lineTo(1000,0);c.stroke();c.setLineDash([]);
      const grad=(...colors) => {
        const g=c.createLinearGradient(0,-300,0,300);
        colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
      };
      const metal=grad('#d8e1ea','#383b40','#17191c','#42464c','#111213','#646367');
      const silver=grad('#f0ebdf','#c3beb6','#757474','#313335');
      const highlight=part=>s.focus===part?'#ff7837':'#9e9ea2';
      items=[];
      c.fillStyle=silver;c.beginPath();c.roundRect(base-364,-302,619,583,54);c.fill();c.strokeStyle=highlight(0);c.stroke();
      c.fillStyle=metal;c.beginPath();c.roundRect(base-358,-177,610,435,26);c.fill();
      c.fillStyle='#292e31';c.fillRect(base-231,-358,146,55);
      c.fillStyle='#fd762a';c.fillRect(base+92,-338,61,36);
      c.fillStyle='#15181e';c.font='bold 40px sans-serif';c.fillText('FC   /   01',base-298,-212);
      c.fillStyle='#15181e';c.fillRect(base+69,-267,125,53);
      oval(base-229,156,228,silver,highlight(0));
      oval(base-229,128,198,metal);
      c.fillStyle='#354d7e';c.fillRect(base-312,-80,166,160);
      items.push([base-40,303,300]);
      for(let i=1;i<5;i++) {
        const x=base-260-i*106-s.gaps[i]*184,w=[0,75,46,192,66][i],h=[0,206,212,248,218][i];
        const rx=h*tilt;
        oval(x+w,rx,h,metal,'#bbb');c.fillStyle=metal;c.fillRect(x,-h,w,h*2);
        if(i===3) for(let n=5;n<w-8;n+=9) {c.fillStyle='#010511a3';c.fillRect(x+n,-h,4,h*2);}
        oval(x,rx,h,metal,highlight(i));oval(x,rx*.88,h*.88,'#080a0d','#919398');
        if(i===2) {
          for(let n=0;n<10;n++){
            const a=n*Math.PI/5,inside=.76/Math.sqrt(2**s.stop);
            c.beginPath();c.moveTo(x+Math.cos(a)*rx*inside,Math.sin(a)*h*inside);
            c.lineTo(x+Math.cos(a+.6)*rx*.86,Math.sin(a+.6)*h*.86);c.strokeStyle='#8e9299';c.stroke();
          }
          oval(x,rx*.76/Math.sqrt(2**s.stop),h*.76/Math.sqrt(2**s.stop),'#edb780');
        } else if(i!==3) {
          const g=c.createRadialGradient(x-50,-83,0,x,0,h*.82);
          ['#809cbd','#263957','#171c32','#0b0f1c','#18636e'].forEach((col,j)=>g.addColorStop(j/4,col));
          oval(x,rx*.8,h*.8,g);
          oval(x,rx*.37/Math.sqrt(2**s.stop),h*.37/Math.sqrt(2**s.stop),'#04060c');
        }
        items.push([x,rx+w*.6,h]);
      }
      const inv=c.getTransform().inverse();
      return (u,v)=>{
        const p=new DOMPoint(u*1500,v*890).matrixTransform(inv);
        if(Math.abs(p.x-base-122)<53 && Math.abs(p.y+320)<34)return 5;
        return items.reduce((hit,[x,r,h],i)=>Math.abs(p.x-x)<=r&&Math.abs(p.y)<h?i:hit,-1);
      };
    }
    let hit;
    return { draw:s=>{hit=draw(s);}, pick:(u,v)=>hit?.(u,v)??-1,
      toMount:d=>[canvas.getBoundingClientRect().width*d*.078,0] };
  }

  window.FangcunLabs.register('camera',({board,find,gesture,point,clamp,calm,visible,msg,range,options})=>{
    board.innerHTML=`<div class="lab-surface" data-lab-zone="object">
      <div class="lab-work camera-space">
        <canvas aria-label="相机模型。拖动旋转，点选零件，橙色快门可试拍。下方也有等效选项。"></canvas>
        <div class="cam-view"><button data-act="shoot" aria-label="按快门试拍">试拍</button>
          <button data-turn="-1" aria-label="向左转动">左转</button>
          <button data-tilt="1">俯看</button><button data-turn="0">正视</button>
          <button data-tilt="-1">仰看</button><button data-turn="1" aria-label="向右转动">右转</button></div>
        <span class="diagram-note" hidden>结构图 · 2D</span>
      </div>
      <div class="lab-guide"></div>
      <div class="cam-parts" role="group" aria-label="点选部件">
        ${[0,2,4,1,3].map(i=>'<button data-part="'+i+'">'+parts[i][0]+'</button>').join('')}
      </div>
    </div>
    <div class="lab-rail" data-lab-zone="controls">
      <div class="lab-actions">
        <button data-act="split" class="main">一键拆解</button>
        <button data-act="assemble">装回挑战</button>
        <button data-act="reset">重置</button>
      </div>
      <label class="lab-range"><span class="lab-key">拆分程度<output data-value="spread"></output></span>
        <input data-dial="spread" type="range" min="0" max="100" aria-label="拆分程度"></label>
      <div class="cam-light">
        <svg class="cam-iris" viewBox="-52 -52 104 104" aria-hidden="true">
          <circle r="50"/><circle r="43"/><g></g><polygon/>
        </svg>
        <div class="lab-readout"><strong data-f></strong>
          <span><span data-relative>相对进光量</span><br><b data-light></b></span></div>
      </div>
      <label class="lab-range"><span class="lab-key">光圈 · 整档示意<output data-value="aperture"></output></span>
        <input data-dial="aperture" type="range" min="0" max="4" aria-label="光圈值"></label>
      <div class="lab-result" role="status" aria-live="polite" aria-atomic="true"><b></b><span></span></div>
    </div>`;
    const act=key=>find('[data-act='+key+']');
    const spread=find('[data-dial=spread]'),dial=find('[data-dial=aperture]');
    const choices=[...board.querySelectorAll('[data-part]')];
    const target=stops.indexOf(options.targetStop);
    const meter=window.FangcunLabs.meter({board,find,range,msg,options,stops});
    let s=pose(), magnitude=0, assembled=0, stage='free', animation=0, end=null;
    let canvas=find('canvas'), scene, base, selected=-1, grip=null, needScene=true;
    const draw=()=>{ if(scene && stage!=='meter') scene.draw(s); };
    function finish() {
      cancelAnimationFrame(animation);
      if (end) {Object.assign(s,end);end=null;draw();}
      board.removeAttribute('data-moving');
    }
    function move(next,ms=680) {
      cancelAnimationFrame(animation);
      end=next;
      if (calm()||!visible()||!ms) return finish();
      const from={...s}, start=performance.now();
      board.setAttribute('data-moving','');
      const tick=now=>{
        const t=clamp((now-start)/ms,0,1);
        if (t===1 || calm() || !visible()) return finish();
        const ease=t=>t*t*(3-2*t);
        for(const k of ['yaw','pitch']) if(k in next) s[k]=from[k]+(next[k]-from[k])*ease(t);
        if(next.gaps) s.gaps=next.gaps.map((value,i)=>{
          const n=next.gaps[4]>from.gaps[4]?4-i:i;
          const w=ease(clamp((t-.036*n)/.856,0,1));
          return from.gaps[i]+(value-from.gaps[i])*w;
        });
        draw();animation=requestAnimationFrame(tick);
      };
      animation=requestAnimationFrame(tick);
    }
    function buttons() {
      board.dataset.stage=stage;
      board.dataset.fitted=assembled;
      if(stage==='meter') {
        act('split').textContent='返回相机';
        act('assemble').textContent='再试一次';
        find('.lab-guide').textContent='拖动分界线对照。固定 ISO 和场景，亮度按整档近似示意。';
        return;
      }
      const lockedControls=stage==='fit'||stage==='expose';
      act('split').textContent=magnitude>=.5?'一键合拢':'一键拆解';
      act('split').disabled=lockedControls;
      act('assemble').textContent=lockedControls?'退出挑战':stage==='done'?'再来一次':'装回挑战';
      spread.disabled=lockedControls;
      find('.lab-guide').textContent=stage==='fit'?'向机身拖动零件，或按顺序点名称装回。':'拖动转向，点零件或名称查看。';
      range('spread',Math.round(100*magnitude),Math.round(100*magnitude)+'%');
      for(const button of choices) {
        const i=Number(button.dataset.part);
        const locked=stage==='fit'&&i<=assembled;
        button.setAttribute('aria-pressed',String(i===s.focus));
        button.toggleAttribute('data-in',locked);
        button.setAttribute('aria-label',parts[i][0]+(locked?'，已就位':''));
      }
    }
    function aperture(stop) {
      s.stop=clamp(stop,0,4);
      const f='f/'+stops[s.stop];
      range('aperture',s.stop,f);
      find('[data-f]').textContent=f;
      find('[data-light]').textContent=light(s.stop);
      const polar=(r,i)=>[Math.cos(i*Math.PI/5)*r,Math.sin(i*Math.PI/5)*r].join(',');
      const dots=Array.from({length:10},(_,i)=>polar(33/Math.sqrt(2**s.stop),i+s.stop*.21));
      find('.cam-iris polygon').setAttribute('points',dots.join(' '));
      find('.cam-iris g').innerHTML=dots.map((p,i)=>`<path d="M${p}L${polar(43,i+.72+s.stop*.21)}"/>`).join('');
      if(stage==='meter')return meter.update(s.stop);
      if (stage==='expose' || stage==='done') {
        stage=s.stop===target?'done':'expose';
        if(stage==='done') msg('装配与测光完成','相对 f/4，进光量为 '+light(target)+'。按橙色快门试拍，再用快门时间补回亮度。','done');
        else msg('最后一步 · 调至 '+light(target),'保持其他条件不变，'+(s.stop<target?'再收小一些光圈，增大 f 值。':'再打开一些光圈，减小 f 值。'),'tune');
        buttons();
      } else if(stage==='free') {
        msg('光圈叶片 · '+f,'以 f/4 为基准，固定焦距和快门。每收小一整档，进光量约减半。');
      }
      draw();
    }
    function choose(i) {
      finish();
      if(i===5)return shoot();
      if(stage==='fit') {
        if(i<=assembled) return msg('这件已经就位','从机身向外，把尚未归位的零件依次接上。','fit');
        if(i!==assembled+1) {
          s.focus=i;
          buttons();draw();
          msg('这里还缺一层',parts[i][0]+'还不能就位。'+['先找最靠近感光元件的一组镜片。','先装能改变通光孔径的叶片。','接着装带刻度的外环。'][assembled],'miss');
          return;
        }
        s.focus=i;assembled++;
        if(assembled===4) {
          stage='expose';magnitude=0;s.focus=-1;
          move({gaps:spaced(0),yaw:-.29,pitch:.145},550);
          aperture(s.stop);
        } else {
          move({gaps:spaced(1,assembled)},420);
          msg(parts[i][0]+'就位 · '+assembled+' / 4',parts[i][1],'fit');
        }
      } else {
        s.focus=i;
        if(stage==='free') {
          if (!magnitude&&i>0&&i<4) split(1,true,i);
          msg(parts[i][0],parts[i][1]);
        }
      }
      buttons();draw();
    }
    function split(value,animate=true,focus=-1) {
      if(stage==='fit') return;
      magnitude=value;s.focus=focus;
      stage='free';assembled=0;
      // A single linear driver preserves group order if interrupted or scrubbed backwards.
      move({gaps:spaced(value),yaw:-.59-.56*value,pitch:.255-.04*value},animate?800:0);
      if(value===0) msg('整机 · 五个模块','点「一键拆解」看内部，或按机顶的橙色快门试拍。结构与装配顺序仅用于本概念机。');
      else msg('沿光轴分开','点选镜组或光圈，看它们在机身和前镜之间的位置。准备好后试试装回挑战。');
      buttons();
    }
    function reset() {
      if(stage==='meter')meter.close();
      finish();s=pose();stage='free';magnitude=assembled=0;
      aperture(0);split(0,false);
    }
    function shoot(){
      finish();
      if(magnitude || stage==='fit') {
        msg('镜头尚未装好',stage==='fit'?'先装好所有零件，再按快门。':'先「一键合拢」或把拆分程度归零，再按快门。','miss');
        return;
      }
      if(stage==='expose') {
        msg('还差一步','先调节光圈，让进光量为 f/4 时的 '+light(target)+'，再按快门。','tune');
        return;
      }
      stage='meter';buttons();meter.open(s.stop);
    }
    act('shoot').onclick=shoot;
    act('split').onclick=()=>{
      if(stage!=='meter')return split(magnitude>=.5?0:1);
      meter.close();
      stage=assembled===4&&s.stop===target?'done':'free';
      if(stage==='free')assembled=0;
      buttons();aperture(s.stop);
      act('shoot').focus({preventScroll:true});
    };
    act('assemble').onclick=()=>{
      if(stage==='meter'){aperture(0);meter.open(0);return;}
      if(stage==='fit'||stage==='expose'){stage='free';split(0);return;}
      finish();
      s.focus=-1;assembled=0;magnitude=1;stage='fit';aperture(target===0?3:0);
      move({gaps:spaced(1),yaw:-1.15,pitch:.215});
      buttons();
      msg('从机身向外 · 0 / 4','按空间顺序点装四个部件。先找紧贴机身的那一件，再调节光圈。','fit');
    };
    act('reset').onclick=reset;
    spread.oninput=()=>split(spread.valueAsNumber/100,false);
    dial.oninput=()=>aperture(dial.valueAsNumber);
    choices.forEach(btn=>btn.onclick=()=>choose(Number(btn.dataset.part)));
    for (const b of board.querySelectorAll('[data-turn],[data-tilt]')) b.onclick=()=>{
      const sign=Number(b.dataset.turn);
      const yaw=end?.yaw??s.yaw;
      const next=b.dataset.tilt?{pitch:clamp((end?.pitch??s.pitch)+Number(b.dataset.tilt)*.27,-1.05,1.05),yaw}:
        {yaw:sign?yaw+sign*.44:0,pitch:sign?s.pitch:0};
      move({...next,gaps:end?.gaps||s.gaps},280);
    };
    function release(aborted=false) {
      delete canvas.dataset.holding;
      if(grip) {
        const {value}=grip;
        grip=null;
        if(stage==='fit') {
          const valid=selected===assembled+1;
          if(!aborted&&valid&&value>=.62) choose(selected);
          else {
            if(!aborted&&!valid) choose(selected);
            else if(!aborted) msg('还没到卡口','顺着光轴再往机身方向拖一点，或者直接点一下部件。','fit');
            move({gaps:base.gaps},205);
          }
          buttons();
        }
      }
      selected=-1;
    }
    function connect() {
      let hovered=-1;
      const preview=i=>{
        if(i===hovered)return;
        hovered=i;
        for(const b of choices)b.toggleAttribute('data-hover',Number(b.dataset.part)===i);
        act('shoot').toggleAttribute('data-hover',i===5);
        canvas.style.cursor=i===5?'pointer':i===3&&stage!=='fit'?'ew-resize':'';
      };
      canvas.addEventListener('pointermove',e=>{
        if(e.pointerType==='mouse'&&!e.buttons&&!end&&visible()&&stage!=='meter'){
          preview(scene.pick(...point(e,canvas)));
        }
      });
      canvas.addEventListener('pointerleave',()=>preview(-1));
      gesture(canvas,{
        down(e) {
          preview(-1);finish();base={...s};
          selected=scene.pick(...point(e,canvas));canvas.dataset.holding='true';
          grip=null;
        },
        move(e,dx,dy) {
          const w=canvas.getBoundingClientRect().width;
          if(stage==='fit' && selected>assembled && selected<parts.length) {
            // Project the actual optical axis into pixels. Moving across it doesn't
            // detach the part; wrong-order parts resist and spring back on release.
            grip ||= {axis:scene.toMount(1.72)};
            let [ax,ay]=grip.axis;
            if(Math.hypot(ax,ay)<.06*w) [ax,ay]=[.13*w,0];
            const progress=clamp((dx*ax+dy*ay)/(ax*ax+ay*ay),0,1);
            const valid=selected===assembled+1;
            grip.value=progress;
            s.focus=selected;
            s.gaps=base.gaps.slice();
            s.gaps[selected]-=1.72*progress*(valid?1:.1);
            find('.lab-guide').textContent=!valid?'这里还有别的部件，先装靠内的一层。':
              progress>=.62?'已对准，松开吸附。':'向机身拖动 · '+Math.round(100*progress)+'%';
            draw();
          } else if (selected===3 && stage!=='fit' && Math.abs(dx)>Math.abs(dy)*1.25) {
            aperture(base.stop+Math.round(dx/w*10));
          } else {
            s.yaw=base.yaw+dx/w*4.7;
            s.pitch=clamp(base.pitch+dy/w*3.2,-1.05,1.05);
            draw();
          }
        },
        up(e,moved) {
          if(!moved&&selected>=0)choose(selected);
          release();
        },
        cancel(){release(true);}
      });
    }
    function fallback() {
      finish();
      grip=null;selected=-1;
      const next=canvas.cloneNode(false);
      delete next.dataset.holding;
      canvas.replaceWith(next);canvas=next;
      scene=schematic(canvas);
      board.dataset.renderer='diagram';
      find('.diagram-note').hidden=false;
      connect();draw();
    }
    function render() {
      if(needScene) {
        needScene=false;
        const gl=window.FangcunThree && canvas.getContext('webgl2',{alpha:true,antialias:true});
        if(!gl) return fallback();
        try {
          scene=window.FangcunCameraModel(canvas,gl);
          board.dataset.renderer='webgl';
          canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();},{once:true});
          connect();
          draw();
        } catch(error) {
          console.warn('Camera renderer unavailable; using the interactive cutaway.',error);
          fallback();
        }
      } else draw();
    }
    new ResizeObserver(()=>{if(visible())render();}).observe(find('.camera-space'));
    window.addEventListener('resize',()=>{if(visible())render();},{passive:true});
    reset();
    return {
      activate(on){if(on)render();else finish();},
      preference(){if(calm())finish();},
      print(){finish();render();}
    };
  });
})();
