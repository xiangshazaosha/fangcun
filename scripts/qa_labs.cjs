/* C57–60. Exercise real controls on each authored board, not just sample text.
   Checks are input-driven, not proof of the source material or the target semantics. */
const assert = require('node:assert/strict');

async function lab({page,active,state,report,inspect,screenshot}) {
  const src=active.locator('.lab-board');
  const kind=await src.getAttribute('data-lab');
  const cfg=JSON.parse(await src.getAttribute('data-options'));
  const mobile=state.viewport==='390x844';
  const prefix=`lab-${kind}-${state.page}-${state.viewport}`;
  const board=mobile?page.locator('#reader[open] .lab-board'):src;
  if(mobile) {
    await page.locator('#readPage').tap();
    await board.waitFor();
    assert.equal(await src.count(),0);
    const tiny=await board.evaluate(el=>[...el.querySelectorAll('button')].filter(b=>{
      const r=b.getBoundingClientRect();return r.width<43.9||r.height<43.9;
    }).map(b=>b.getAttribute('data-act')||b.className));
    assert.deepEqual(tiny,[],kind+' small targets: '+tiny);
  }
  assert.equal(await board.getAttribute('data-ready'),'true');
  const press=locator=>mobile?locator.tap():locator.press('Enter');
  const act=name=>press(board.locator('[data-act="'+name+'"]'));
  const port=id=>press(board.locator('[data-port="'+id+'"]'));
  const dial=(name,v)=>board.locator('[data-dial="'+name+'"]').fill(String(v));
  const phase=async value=>assert.equal(await board.getAttribute('data-phase'),value,kind+' '+state.viewport);
  async function capture(name) {
    if (kind==='camera') await page.waitForFunction(()=>!document.querySelector('.lab-board[data-moving]'));
    await board.evaluate(async e=>{
      const transitions=e.getAnimations({subtree:true}).filter(a=>a instanceof CSSTransition && a.playState==='running');
      await Promise.allSettled(transitions.map(a=>a.finished));
    });
    assert.equal(await page.evaluate(()=>YanDeck.state().page),state.page);
    if(mobile) {
      assert(await page.locator('#reader').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'reader overflow: '+kind);
      await screenshot(prefix+'-'+name+'.png');
    } else {
      await inspect({...state,phase:'lab-'+name},prefix+'-'+name+'.png');
      if(state.viewport==='1280x720')await screenshot(prefix+'-'+name+'.png');
    }
  }

  await act('reset');
  if(kind==='camera') {
    const part=i=>press(board.locator('[data-part="'+i+'"]'));
    await act('assemble');
    await part(4);
    await phase('miss');
    await capture('misfit');
    for(let i=1;i<=4;i++)await part(i);
    await dial('aperture',[4,5.6,8,11,16].indexOf(cfg.targetStop));
    report.checks.cameraRenderer=await board.getAttribute('data-renderer');
    await phase('done');
    await capture('assembled');
    await act('shoot');
    if(cfg.sample)await board.locator('.meter-a img').evaluate(img=>img.decode());
    await dial('aperture',2);
    assert.equal(await board.getAttribute('data-exposure'),'0.25');
    await board.locator('[data-wipe]').fill('42');
    await capture('compare');
    await dial('time',2);
    assert.equal(await board.getAttribute('data-exposure'),'1');
    report.checks.meterPairs=(report.checks.meterPairs||0)+1;
  } else if(kind==='circuit') {
    await port('p');await port('n');await phase('miss');
    assert.equal(await board.getAttribute('data-circuit'),'trip');
    await act('undo');
    for(const id of ['p','a','b','d','c','n'])await port(id);
    await phase('armed');await act('switch');
    await dial('supply',cfg.targetVolts);
    await phase('done');
    assert.equal(await board.locator('[data-current]').textContent(),(cfg.targetVolts/cfg.resistance).toFixed(2)+' A');
    await capture('lit');
    await act('diagram');
  } else if(kind==='mirror') {
    await act('capture');await phase('miss');
    for(const a of cfg.targets) {
      await dial('angle',a/2);await phase('hit');await act('capture');
    }
  } else if(kind==='match') {
    await port('l0');await port('r0');await phase('miss');
    await capture('mistake');
    const right=await board.locator('.right-set [data-caption]').allTextContents();
    for(const [i,pair] of cfg.pairs.entries()) {
      await port('l'+i);await port('r'+right.indexOf(pair.right));
    }
    assert.equal(await board.locator('.lab-result span').textContent(),cfg.conclusion);
  } else if(kind==='layers') {
    await board.locator('.light-print img').evaluateAll(images=>Promise.all(images.map(im=>im.decode())));
    await dial('eye',100);
    assert.equal(await board.getAttribute('data-eye'),'100');
    await act('mix');
    await act('fan');await phase('miss');
    await capture('occluded');
    await act('fan');await capture('split');
    const slot=i=>press(board.locator('[data-slot="'+i+'"]'));
    for(let i=0;i<2;i++){
      const names=await board.locator('.sheet-buttons b').allTextContents();
      const j=names.indexOf(cfg.planes[i].name);
      if(i!==j){await slot(i);await slot(j);}
    }
    await act('fan');
    assert.equal(await board.getAttribute('data-order'),'012');
    assert.equal(await board.locator('.lab-result span').textContent(),cfg.conclusion);
    report.checks.composites=(report.checks.composites||0)+1;
  } else assert.fail('Unhandled lab: '+kind);
  await phase('done');await capture('done');
  if(mobile) {
    await page.keyboard.press('Escape');
    assert.equal(await src.getAttribute('data-phase'),'done');
    assert(await page.locator('#readPage').evaluate(el=>el===document.activeElement));
    report.checks.readerLabs=(report.checks.readerLabs||0)+1;
  }
  await src.locator('[data-act=reset]').press('Enter');
  assert.notEqual(await src.getAttribute('data-phase'),'done');
  report.checks.labRounds=(report.checks.labRounds||0)+1;
}

async function hunt({page,active,state,report,screenshot}) {
  const trigger=active.locator('[data-hunt]');
  const tasks=JSON.parse(await trigger.getAttribute('data-hunt'));
  const mobile=state.viewport==='390x844';
  if(mobile) {
    await page.locator('#readPage').tap();
    await page.locator('#reader .hunt-open').tap();
  } else await trigger.press('Enter');
  const dialog=page.locator('.inspection[open]'),field=dialog.locator('.hunt-map');
  await field.waitFor();
  await field.locator('.hunt-image').evaluate(el=>el.decode());
  const aim=async (x,y)=>{
    const r=await field.boundingBox(),position={
      x:Math.max(1,Math.min(r.width-1,r.width*x/100)),
      y:Math.max(1,Math.min(r.height-1,r.height*y/100))
    };
    if(mobile)await field.tap({position});else await field.click({position});
  };
  await aim(...tasks[0].center.map(n=>n<50?97:3));
  assert.equal(await dialog.getAttribute('data-phase'),'miss');
  for(const [i,task] of tasks.entries()) {
    if(i)await dialog.locator('[data-seek=step]').press('Enter');
    await aim(...task.center);
    assert.equal(await dialog.getAttribute('data-found'),String(i+1));
    assert.equal(await dialog.locator('.hunt-message span').textContent(),task.note);
    assert(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'inspection overflow');
    if(state.viewport==='1280x720'||(mobile&&i===0))await screenshot(`hunt-${state.page}-${state.viewport}-${i}.png`);
    report.checks.huntTargets=(report.checks.huntTargets||0)+1;
  }
  assert.equal(await dialog.getAttribute('data-phase'),'done');
  await dialog.locator('[data-seek=step]').press('Enter');
  assert.equal(await dialog.getAttribute('data-found'),'0');
  await page.keyboard.press('Escape');
  if(mobile)await page.keyboard.press('Escape');
  assert.equal(await page.locator('dialog[open]').count(),0);
  assert.equal(await page.evaluate(()=>YanDeck.state().page),state.page);
}
module.exports={lab,hunt};
