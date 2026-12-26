/* C57–C60. Real gesture and state transitions beyond scripts/qa_deck.cjs.
   Usage: node tests/lab_regression.cjs <default gallery> [snapshot directory] */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {spawn}=require('node:child_process');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(process.argv[2]);
const out=path.resolve(process.argv[3]||'.qa/interaction');
const local=pathToFileURL(root+path.sep).href;
const errors=[], evidence=[];
const measureLayout=require('../scripts/measure_layout.cjs');
fs.mkdirSync(out,{recursive:true});
async function open(browser,url,w=1280,h=720) {
  const page=await browser.newPage({viewport:{width:w,height:h},serviceWorkers:'block',hasTouch:true});
  page.setDefaultTimeout(10000);
  page.on('pageerror',e=>errors.push(e.stack||e.message));
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text());});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  const scope=url.startsWith('file:')?local:new URL(url).origin+'/';
  await page.route('**/*',r=>{
    const request=r.request().url();
    if(request.startsWith(scope)||request.startsWith('data:'))return r.continue();
    errors.push('External resource '+request);return r.abort();
  });
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{
    value:{writeText:async text=>{window.copied=text;}},configurable:true
  }));
  await page.goto(url,{waitUntil:'networkidle'});
  await page.evaluate(()=>document.fonts.ready);
  return page;
}
async function shot(page,name) {
  const filename=name+'.png';
  await page.screenshot({path:path.join(out,filename)});
  evidence.push(filename);
}
const allFrames=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))));
async function settle(p) {
  await p.waitForFunction(()=>!document.querySelector('[data-moving]'));
  await p.evaluate(async()=>{
    const fx=document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity && a.playState==='running');
    await Promise.allSettled(fx.map(a=>a.finished));
  });
  await p.evaluate(allFrames);
}
async function center(locator,u=.5,v=.5){
  const r=await locator.boundingBox();
  assert(r,'Missing pointer target');
  return [r.x+r.width*u,r.y+r.height*v];
}
async function drag(p,from,to,cancel=false,steps=5){
  await p.mouse.move(...from);await p.mouse.down();
  await p.mouse.move(...to,{steps});
  if(cancel)await p.keyboard.press('Escape');
  await p.mouse.up();
}
const boardAt=p=>p.locator('.slide.active .lab-board,#reader[open] .lab-board');
const action=(root,name)=>root.locator('[data-act="'+name+'"]');
const socket=(root,id)=>root.locator('[data-port="'+id+'"]');
const wire=async(page,root,a,b,cancel=false)=>drag(page,await center(socket(root,a)),await center(socket(root,b)),cancel);

async function mechanics(browser,base,kind){
  const gpu=kind==='3d';
  const p=await open(browser,base+'workshop/index.html');
  const b=boardAt(p),canvas=b.locator('canvas');
  const read=key=>b.getAttribute('data-'+key);
  const act=n=>action(b,n).click();
  const dial=n=>b.locator('[data-dial="'+n+'"]');
  const go=n=>p.evaluate(n=>YanDeck.goTo(n),n);
  assert.equal(await read('renderer'),gpu?'webgl':'diagram');
  await settle(p);
  await shot(p,kind+'-assembled');
  const initial=await canvas.screenshot();
  await drag(p,await center(canvas,.76,.47),await center(canvas,.6,.63));
  assert(!initial.equals(await canvas.screenshot()),'camera did not turn');
  await act('reset');
  if(gpu) {
    const shutter=await center(canvas,.296,.133);
    await p.mouse.move(...shutter);
    assert.equal(await action(b,'shoot').getAttribute('data-hover'),'');
    await p.mouse.click(...shutter);
    assert.equal(await read('stage'),'meter','real shutter did not fire');
    await act('split');
  }
  await act('split');
  assert.equal(await read('moving'),'');
  await act('split');await act('split');
  await settle(p);
  assert.equal(await dial('spread').inputValue(),'100');
  assert.equal(await p.evaluate(()=>YanDeck.state().page),0);
  await shot(p,kind+'-split');
  await act('shoot');assert.equal(await read('phase'),'miss');
  assert.equal(await read('stage'),'free');
  await dial('aperture').press('End');
  assert.equal(await b.locator('[data-light]').textContent(),'6.25%');
  await dial('aperture').press('Home');
  await dial('spread').fill('46');
  assert.equal(await b.locator('[data-value=spread]').textContent(),'46%');
  await act('assemble');await settle(p);
  assert.equal(await read('stage'),'fit');
  if(gpu){
    // Direct raycast into the exploded geometry. Wrong and partial pulls cannot fit.
    const pull=async (u,v,d)=>drag(p,await center(canvas,u,v),await center(canvas,u+d,v-.025),false,4);
    await pull(.094,.661,.118);await settle(p);
    assert.equal(await read('phase'),'miss');
    assert.equal(await read('fitted'),'0');
    await pull(.605,.58,.023);await settle(p);
    assert.equal(await read('phase'),'fit');
    assert.equal(await read('fitted'),'0');
    await pull(.605,.58,.15);await settle(p);
    assert.equal(await read('fitted'),'1','3D part did not seat');
    await shot(p,'3d-snapped');
  } else {
    await b.locator('[data-part="1"]').click();
  }
  for(const n of [2,3,4]) await b.locator('[data-part="'+n+'"]').press('Enter');
  await settle(p);assert.equal(await read('stage'),'expose');
  await dial('aperture').press('ArrowRight');await dial('aperture').press('ArrowRight');
  assert.equal(await read('phase'),'done');
  await go(2);await go(0);
  assert.equal(await read('phase'),'done');
  await action(b,'shoot').press('Enter');
  assert.equal(await read('exposure'),'0.25');
  assert.equal(await b.locator('.meter-a img').getAttribute('src'),await b.locator('.meter-b img').getAttribute('src'));
  const wipe=b.locator('[data-wipe]');
  await drag(p,await center(wipe),await center(wipe,.34));
  assert(Math.abs(Number(await wipe.inputValue())-34)<=1);
  await wipe.press('ArrowRight');
  await b.locator('.meter-a img').evaluate(img=>img.decode());
  const comparison=await b.locator('.meter-compare').screenshot();
  await settle(p);await shot(p,kind+'-exposure');
  await dial('time').fill('2');
  assert.equal(await read('phase'),'done');
  assert.equal(await read('exposure'),'1');
  assert(!comparison.equals(await b.locator('.meter-compare').screenshot()),'meter changed the label only');
  for(let stop=0;stop<5;++stop) {
    await dial('aperture').fill(String(stop));
    for(let speed=0;speed<5;++speed){
      await dial('time').fill(String(speed));
      assert.equal(Number(await read('exposure')),2**(speed-stop));
      assert.equal(await read('phase'),speed!==stop?'tune':stop?'done':'aim');
    }
  }
  await act('assemble');
  assert.equal(await read('phase'),'aim');
  await act('split');
  assert.equal(await read('exposure'),null);
  await act('reset');await act('split');await go(1);
  assert.equal(await p.locator('[data-moving]').count(),0);
  await go(0);
  await p.click('#calm');
  await act('reset');await act('split');
  assert.equal(await read('moving'),null);
  await p.click('#calm');
  await p.emulateMedia({reducedMotion:'reduce'});
  await act('split');
  assert.equal(await read('moving'),null);
  if(!gpu){await p.close();return;}
  await p.emulateMedia({reducedMotion:'no-preference'});
  await go(1);
  await wire(p,b,'p','n',true);
  assert.equal(await read('wires'),'0','Escape during a drag must abort it');
  await wire(p,b,'p','n');
  assert.equal(await read('circuit'),'trip');
  await socket(b,'n').click();assert.equal(await read('wires'),'0');
  await wire(p,b,'b','p');await wire(p,b,'n','a');
  assert.equal(await read('circuit'),'bypass');
  await act('lever');assert.equal(await read('circuit'),'bypass');
  await act('reset');
  await wire(p,b,'a','p');await wire(p,b,'b','d');await wire(p,b,'n','c');
  assert.equal(await read('phase'),'armed');
  await act('lever');await dial('supply').fill('6');
  assert.equal(await read('phase'),'done');
  await settle(p);await shot(p,'wired');
  await act('diagram');await settle(p);
  assert.equal(await read('wires'),'3');
  assert.equal(await b.locator('.energized').count(),3);
  assert.equal(await b.locator('[data-power]').textContent(),'3.00 W');
  await shot(p,'schematic');
  await dial('supply').press('End');assert.equal(await read('phase'),'tune');
  await p.mouse.move(...await center(b));await p.mouse.wheel(0,450);
  await p.mouse.click(...await center(p.locator('#deckStage'),.97,.04));
  await p.evaluate(allFrames);assert.equal(await read('lab'),'circuit');
  await p.click('#calm');await settle(p);
  assert.equal(await p.evaluate(()=>document.getAnimations().length),0);
  await p.click('#calm');
  await go(2);
  assert.equal(await p.locator('.energized').first().evaluate(e=>e.getAnimations().length),0);
  // Drag the brass handle along its real screen-space circle.
  const tip=angle=>b.locator('.optic').evaluate((svg,a)=>{
    const z=a*Math.PI/180;
    const pt=new DOMPoint(560+200*Math.cos(z)+12*Math.sin(z),468-200*Math.sin(z)+12*Math.cos(z));
    const r=pt.matrixTransform(svg.getScreenCTM());return [r.x,r.y];
  },angle);
  await drag(p,await tip(38),await tip(27));
  assert.equal(await read('heading'),'54');await act('capture');
  await dial('angle').press('End');assert.equal(await read('heading'),'164');
  await dial('angle').press('Home');assert.equal(await read('heading'),'16');
  await dial('angle').fill('61');await act('capture');
  await dial('angle').fill('44');await act('capture');
  assert.equal(await read('phase'),'done');
  await settle(p);await shot(p,'reflection');
  await act('undo');assert.equal(await read('captured'),'2');
  await go(3);
  await wire(p,b,'r0','l1');assert.equal(await read('phase'),'miss');
  await wire(p,b,'r0','l2');assert.equal(await read('matched'),'1');
  await act('undo');assert.equal(await read('matched'),'0');
  await act('hint');assert.equal(await read('phase'),'pick');
  await p.keyboard.press('Escape');
  for(const [i,j] of [[1,3],[2,0],[3,2],[0,1]])await wire(p,b,'l'+i,'r'+j);
  assert.equal(await read('matched'),'4');
  await settle(p);await shot(p,'connections');
  const right=()=>b.locator('.right-set [data-caption]').allTextContents();
  const order=await right();await act('hint');
  assert.notDeepEqual(await right(),order);
  await go(4);await settle(p);
  const field=b.locator('[data-sheets]');
  await b.locator('.light-print img').evaluateAll(images=>Promise.all(images.map(im=>im.decode())));
  await shot(p,'prints');
  await drag(p,await center(field,.39),await center(field,.8),true);
  assert.equal(await read('eye'),'0','Escape should restore viewpoint');
  await drag(p,await center(field,.39),await center(field,.84));
  assert(Number(await read('eye'))>70);
  const distances=await b.locator('[data-plane]').evaluateAll(arr=>arr.map(e=>Math.abs(parseFloat(e.style.getPropertyValue('--shift')))));
  assert(distances[2]>distances[1]&&distances[1]>distances[0]);
  await act('reset');await act('fan');await settle(p);await shot(p,'planes');
  await act('mix');await settle(p);assert.equal(await read('order'),'201');
  await act('fan');await settle(p);assert.equal(await read('phase'),'miss');
  await act('fan');await settle(p);
  const put=async(a,c,abort=false)=>{
    await drag(p,await center(field,.2+.30*a),await center(field,.2+.30*c),abort);
    await settle(p);
  };
  await put(0,1,true);assert.equal(await read('order'),'201');
  await put(0,1);assert.equal(await read('order'),'021');
  await act('undo');await settle(p);assert.equal(await read('order'),'201');
  await put(0,1);await put(1,2);
  await act('fan');await settle(p);assert.equal(await read('phase'),'done');
  await act('mix');assert.notEqual(await read('order'),'201');
  await p.setViewportSize({width:320,height:700});
  for(const i of [0,1,2,3,4]) {
    await go(i);
    await p.locator('#readPage').tap();
    await p.locator('#reader[open]').waitFor();
    assert(await p.locator('#reader').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'320 overflow on '+i);
    assert(await b.evaluate(el=>[...el.querySelectorAll('button')].every(btn=>btn.offsetWidth>=44&&btn.offsetHeight>=44)));
    if(i===0){
      await action(b,'reset').tap();await action(b,'shoot').tap();
      await wipe.tap({position:{x:60,y:36}});
      assert(Number(await wipe.inputValue())<30);
      await dial('aperture').fill('3');await dial('time').fill('3');
      assert.equal(await read('phase'),'done');
      assert(await p.locator('#reader').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'mobile meter overflow');
      await action(b,'split').tap();
    }
    if(i===1) {
      await action(b,'reset').tap();
      for(const id of ['p','a','b','d','c','n'])await socket(b,id).tap();
      await action(b,'switch').tap();
      assert.equal(await read('circuit'),'series');
    }
    await p.keyboard.press('Escape');
    assert.deepEqual(await p.evaluate(measureLayout),[]);
  }
  await go(0);await act('reset');await act('assemble');await settle(p);
  await b.locator('[data-part="1"]').click();
  await canvas.evaluate(c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
  await p.waitForFunction(()=>document.querySelector('.slide.active [data-renderer="diagram"]'));
  assert.equal(await read('fitted'),'1','context loss reset the student');
  await b.locator('[data-part="2"]').click();
  assert.equal(await read('fitted'),'2');
  await go(3);
  // A negative control must show up as a failing field, never silently pass.
  await p.evaluate(()=>document.querySelector('.slide.active .lab-rail').style.left='260px');
  const problems=await p.evaluate(measureLayout);
  assert(problems.some(x=>x.kind==='overlap'&&x.field==='lab.controls'));
  await p.close();
}
async function atlas(browser,base,protocol){
  const p=await open(browser,base+'index.html',1440,900);
  const child=await (await p.locator('#objects').elementHandle()).contentFrame();
  const b=boardAt(child);
  const room=async n=>{
    await p.locator('#chapters button').nth(n).click();
    await child.waitForFunction(n=>YanDeck.state().page===n,n);
    await p.waitForFunction(n=>document.querySelector('#full').getAttribute('href')==='workshop/index.html?page='+n,n);
  };
  await child.waitForFunction(()=>window.FangcunMotion);
  assert(await p.locator('#handsOn').getAttribute('aria-pressed')==='true');
  assert(await p.locator('#seek').isHidden());
  await p.click('#openBrief');
  assert.equal(await p.locator('#meter').getAttribute('href'),'workshop/modules/meter.js');
  await p.click('[data-kind=meter]');
  assert((await p.locator('#prompt').inputValue()).includes('mandarin'));
  await p.keyboard.press('Escape');
  await action(b,'split').click();await settle(child);
  if(protocol==='file')await shot(p,'interactive-gallery');
  await room(1);
  await wire(p,b,'p','a');assert.equal(await b.getAttribute('data-wires'),'1');
  await p.click('#copy');assert((await p.evaluate(()=>window.copied)).includes('--lab circuit'));
  await p.click('#openBrief');
  assert.equal(await p.locator('#js').getAttribute('href'),'workshop/modules/circuit.js');
  assert(await p.locator('#meter').isHidden());
  assert.equal(await p.locator('#cables').getAttribute('href'),'workshop/modules/cables.js');
  await p.keyboard.press('Escape');
  await room(2);await room(3);await room(1);
  assert.equal(await b.getAttribute('data-wires'),'1');
  await p.click('#looks');
  await p.frameLocator('#stage').locator('.cover.active').waitFor();
  await p.locator('#chapters button').nth(3).click();
  await p.waitForFunction(()=>document.querySelector('#expand').textContent==='找图挑战');
  await p.click('#expand');
  const slide=p.frameLocator('#stage');
  const inspect=slide.locator('.inspection[open]');
  await inspect.waitFor();
  await inspect.locator('.hunt-image').evaluate(el=>el.decode());
  const region=inspect.locator('.hunt-map');
  await drag(p,await center(region,.15,.83),await center(region,.59,.37));
  assert.equal(await inspect.getAttribute('data-found'),'1');
  await p.keyboard.press('Escape');
  await p.click('#handsOn');
  assert.equal(await b.getAttribute('data-wires'),'1','tab change lost live experiment');
  await p.setViewportSize({width:390,height:844});
  await child.locator('#reader[open]').waitFor();
  await socket(b,'b').tap();await socket(b,'d').tap();
  assert.equal(await b.getAttribute('data-wires'),'2');
  await room(0);await child.locator('#reader[open] .lab-board').waitFor();
  await settle(child);
  if(protocol==='file')await shot(p,'gallery-phone');
  assert.equal(await b.locator('[data-dial=spread]').inputValue(),'100');
  await p.click('#expand');
  await child.locator('#reader').waitFor({state:'hidden'});
  await room(4);await child.locator('#reader[open] .lab-board').waitFor();
  await p.click('#openBrief');
  await p.locator('[data-kind=fox]').tap();
  assert((await p.locator('#prompt').inputValue()).includes('fox'));
  assert(await p.locator('#drawer').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await p.keyboard.press('Escape');
  await p.setViewportSize({width:1280,height:780});
  await p.click('#looks');await p.locator('#expand').click();
  await inspect.waitFor();assert.equal(await inspect.getAttribute('data-found'),'1');
  await p.keyboard.press('Escape');
  await p.close();
}
async function main(){
  const launch=extra=>chromium.launch({headless:true,
    ...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{}),args:extra});
  const browser=await launch(['--use-angle=swiftshader','--enable-unsafe-swiftshader']);
  let child;
  try {
    await mechanics(browser,local,'3d');
    await atlas(browser,local,'file');
    child=spawn(process.env.PYTHON||'python',[path.join(root,'serve.py'),'--no-open'],{windowsHide:true});
    child.stderr.resume();
    const url=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Server timeout')),12000);
      child.once('error',reject);
      child.stdout.once('data',chunk=>{clearTimeout(timer);resolve(chunk.toString().trim());});
    });
    await atlas(browser,new URL('./',url).href,'http');
  } finally {child?.kill();await browser.close();}
  const fallback=await launch(['--disable-webgl']);
  try {await mechanics(fallback,local,'fallback');}finally{await fallback.close();}
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({passed:true,evidence,errors},null,2));
  console.log('PASS: 3D picking, drag-fit, shutter, 25 exposure pairs, context loss + WebGL-off, circuits, reflection, matching, parallax drag and order, image search, tabs, mobile and reduced motion. Offline file + loopback.');
}
main().catch(err=>{console.error(err,errors);process.exitCode=1;});
