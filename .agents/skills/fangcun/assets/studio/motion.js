/* C49: one interruptible entrance per slide. The resting pose lives in CSS, not in JS. */
(() => {
  'use strict';
  const engine = window.YanDeck;
  const slides = [...document.querySelectorAll('.slide')];
  const select = id => document.getElementById(id);
  const active = () => slides[engine.state().page];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const params = new URLSearchParams(location.search);
  const atlas = params.get('atlas') === '1' && window.parent !== window;
  const local = location.protocol === 'file:';
  const ease = 'cubic-bezier(.18,.77,.21,1)';
  const rules = {
    ink: { delay: 185, y: 20 },
    iris: { delay: 100, y: 8 },
    sprint: { delay: 75, y: 0 },
    dolly: { delay: 235, y: 7 },
    contour: { delay: 160, y: 16 },
    bridge: { delay: 255, y: 10 },
    shutter: { delay: 125, y: 12 },
    line: { delay: 45, y: 12 },
    relay: { delay: 0, y: 8 },
    scale: { delay: 0, y: 9 },
    settle: { delay: 0, y: 4 },
  };
  let manual = false, prior, step = -1, duration = 0, paused = false;
  const running = [];
  const calm = () => manual || reduce.matches || !Element.prototype.animate;
  const disabled = () => calm() || !rules[active().dataset.motion];
  const intro = (x, y) => [
    { opacity: 0, translate: x + 'px ' + y + 'px' }, { opacity: 1, translate: '0 0' }
  ];
  function play(target, keys, ms, delay = 0, easing = ease) {
    if (!target || disabled()) return;
    const tempo = Number(active().dataset.tempo);
    ms /= tempo;
    delay /= tempo;
    running.push(target.animate(keys, { duration: ms, delay, easing, fill: 'backwards' }));
    duration = Math.max(duration, ms + delay);
  }
  function finish() {
    // Cancel rather than commitStyles: removing an effect reveals its authored final style.
    for (const effect of running) effect.cancel();
    running.length = 0;
    paused = false;
  }
  function draw(slide) {
    slide.querySelectorAll('[data-trace]').forEach((path, n) => {
      play(path, [{ strokeDasharray:'1', strokeDashoffset:'1' }, { strokeDasharray:'1', strokeDashoffset:'0' }],
        890, Math.min(n * 22, 330));
    });
  }
  function bridge(slide, art) {
    // Both boxes are direct children of identical fixed slides. Work in authored
    // pixels so an outer scale/letterbox never contaminates the FLIP calculation.
    const from = slides[engine.state().page-1]?.querySelector('.visual.drawing,.specimen');
    if (!from || !art.querySelector('.motif')) {
      draw(slide);
      return;
    }
    const dx = from.offsetLeft - art.offsetLeft + (from.offsetWidth - art.offsetWidth) / 2;
    const dy = from.offsetTop - art.offsetTop + (from.offsetHeight - art.offsetHeight) / 2;
    const ratio = Math.min(from.offsetWidth, from.offsetHeight) / Math.min(art.offsetWidth, art.offsetHeight);
    play(art, [
      { translate:dx+'px '+dy+'px', scale:String(ratio), color:getComputedStyle(from).color },
      { translate:'0 0', scale:'1', color:getComputedStyle(art).color }
    ], 835, 0, 'cubic-bezier(.35,0,.12,1)');
  }
  function shutters(art) {
    // One polygon, not eight image clones. Keep the same vertex count at every time.
    const frames = Array.from({length:19}, (_, n) => {
      const points = [];
      for (let strip = 0; strip < 8; strip++) {
        const t = Math.min(1, Math.max(0, (n-strip)/11));
        const h = 100 * t*t * (3-2*t), x = strip*12.5;
        points.push(x+'% 0%', x+'% '+h+'%', (x+12.5)+'% '+h+'%', (x+12.5)+'% 0%');
      }
      return { clipPath:'polygon('+points.join(',')+')' };
    });
    play(art, frames, 990, 0, 'linear');
  }
  function artEntrance(slide, mode) {
    const art = slide.querySelector('[data-move=art]');
    if (!art) return;
    const photo = art.querySelector('.subject');
    if (mode === 'shutter') {
      shutters(art);
    } else if (mode === 'bridge' && !photo) {
      bridge(slide, art);
    } else if (mode === 'ink') {
      play(art, [
        { clipPath: 'polygon(0 0,0 0,0 100%,0 100%)', opacity: .05 },
        { clipPath: 'polygon(0 0,56% 0,39% 100%,0 100%)', opacity: 1, offset: .46 },
        { clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%)', opacity: 1 }
      ], 1120, 0, 'cubic-bezier(.34,.04,.16,1)');
    } else if (mode === 'iris') {
      const origin = photo ? [photo.style.getPropertyValue('--fx'), photo.style.getPropertyValue('--fy')].join(' ') : '50% 50%';
      const [cx,cy] = origin.split(' ').map(s => Math.abs(parseFloat(s)/100 - .5) + .5);
      const r = Math.ceil(Math.hypot(art.offsetWidth * cx,art.offsetHeight * cy));
      play(art, [{ clipPath: 'circle(1px at ' + origin + ')' }, { clipPath: 'circle(' + r + 'px at ' + origin + ')' }],
        960, 0, 'cubic-bezier(.46,.04,.27,1)');
    } else if (mode === 'sprint') {
      play(art, [{ translate:'-180px 12px', opacity:0 }, { translate:'15px -2px', opacity:1, offset:.62 },
        { translate:'0 0', opacity:1 }], 680, 0, 'cubic-bezier(.16,.66,.36,1)');
    } else if (mode === 'dolly' && photo) {
      play(photo, [{ scale:'1.095' }, { scale:'1' }], 1680, 0, 'cubic-bezier(.24,.63,.18,1)');
    } else if (mode !== 'contour') {
      play(art, intro(0, 9), 480);
    }
    if (photo && mode === 'contour') play(art, intro(0, 5), 520);
    if (!photo && (mode === 'contour' || mode === 'ink' || mode === 'line')) draw(slide);
  }
  function reveal(items, mode, stagger, offset = 0) {
    items.forEach((el, i) => play(el, intro(mode === 'relay' ? -28 : 0, mode === 'relay' ? 0 : 12),
      360, stagger ? offset + 135 + i * 63 : 0));
  }
  function replay() {
    finish();
    duration = 0;
    if (disabled()) return;
    const slide = active(), mode = slide.dataset.motion;
    for (const a of slide.querySelector('.subject')?.getAnimations() || []) a.finish();
    const {delay, y} = rules[mode];
    const fast = mode === 'sprint';
    const find = selector => slide.querySelector(selector);
    if (mode !== 'settle') {
      play(find('.rule'), [{ clipPath:'inset(0 100% 0 0)' },{ clipPath:'inset(0 0% 0 0)' }], 540);
    }
    const wait = mode === 'bridge' ? 450 : 0;
    if (mode !== 'settle') artEntrance(slide, mode);
    play(find('[data-move=display]'), intro(fast ? -90 : 0, y), 500, 65);
    play(find('[data-move=title],.judgement .page-title'), intro(fast ? -75 : 0, y),
      mode === 'settle' ? 245 : 600, delay);
    slide.querySelectorAll('[data-move=copy]').forEach((el, i) => play(el, intro(0, y), 470, delay + 158 + i * 65));
    slide.querySelectorAll('.content-card h3,.content-card .ordinal').forEach((el, i) =>
      play(el, intro(mode === 'relay' ? -46 : 0, y), 430, wait + 110 + Math.floor(i / 2) * 88));
    slide.querySelectorAll('[data-move=bar]').forEach(el => {
      const direction = getComputedStyle(el).getPropertyValue('--axis').trim() === 'y' ? 'scaleY' : 'scaleX';
      play(el, [{ transform:direction+'(0)' }, { transform:direction+'(1)' }], 790, 135);
    });
    slide.querySelectorAll('.shot').forEach((el, i) =>
      play(el, [{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 0 0% 0)'}], 615, i * 115));
    play(find('[data-move=metric]'), intro(0, 18), 550, 185);
    reveal(slide.querySelectorAll('[data-build].shown'), mode, true, wait);
  }
  function seek(fraction) {
    if (disabled() || !Number.isFinite(fraction)) return;
    if (!running.length) replay();
    const time = duration * Math.min(1, Math.max(0, fraction));
    for (const effect of running) {
      effect.pause();
      effect.currentTime = time;
    }
    paused = true;
  }
  function status() {
    const s = active();
    const choices = new Set(['settle','none',s.dataset.motion]);
    if (s.querySelector('[data-move=art]')) {
      for (const id of ['ink','iris','sprint','shutter']) choices.add(id);
    }
    if (s.querySelector('.subject')) choices.add('dolly');
    if (s.querySelector('.motif')) choices.add('contour');
    if (s.querySelector('.specimen') && s.previousElementSibling?.querySelector('.visual.drawing,.specimen')) {
      choices.add('bridge');
    }
    if (s.querySelector('.sequence')) { choices.add('line'); choices.add('relay'); }
    if (s.querySelector('.bars')) choices.add('scale');
    return { ...engine.state(), mode:s.dataset.motion, choices:[...choices], calm:calm(), duration, paused,
      expanded:select('reader').open || !!document.querySelector('.inspection[open]') };
  }
  function inform() {
    if (atlas) parent.postMessage({ type:'fangcun:status', state:status() }, local ? '*' : location.origin);
  }
  function update() {
    const slide = active(), n = engine.state().step;
    if (slide !== prior) {
      prior = slide;
      replay();
    } else if (step !== n) {
      finish();
      if (n > step) reveal(slide.querySelectorAll('[data-build].current'), slide.dataset.motion, false);
    }
    step = n;
    document.documentElement.toggleAttribute('data-calm', calm() || slide.dataset.motion === 'none');
    select('replay').disabled = disabled();
    select('calm').disabled = reduce.matches || !Element.prototype.animate || slide.classList.contains('prologue');
    select('calm').setAttribute('aria-pressed', String(calm()));
    select('calm').textContent = reduce.matches ? '系统已减弱' : manual ? '开启动效' : '减弱动效';
    const video = document.querySelector('.global-video');
    if (video && (calm() || slide.dataset.motion === 'none')) video.pause();
    inform();
  }
  function motionPreference() {
    finish();
    duration = 0;
    update();
    if (!disabled()) {
      active().querySelector('video')?.play().catch(() => {});
      replay();
    }
    inform();
  }
  select('calm').onclick = () => { manual = !manual; motionPreference(); };
  select('replay').onclick = () => { replay(); inform(); };
  reduce.addEventListener('change', motionPreference);
  document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); });
  addEventListener('beforeprint', finish);
  const observer = new MutationObserver(update);
  for (const s of slides) observer.observe(s, { attributes:true, attributeFilter:['class','data-step'] });

  for (const button of document.querySelectorAll('.focus-switch')) {
    button.onclick = () => {
      finish();
      const zoom = active().classList.toggle('zoomed');
      button.setAttribute('aria-pressed', String(zoom));
      button.firstChild.data = zoom ? '返回全图 ' : '放大细节 ';
      button.querySelector('span').textContent = zoom ? '−' : '＋';
    };
  }
  // C50. Natural-image coordinates, not viewport pixels. Keep both the full view
  // and a zoomed detail reachable without patching the source bitmap.
  function aim(img, option) {
    if (!img.naturalWidth) return;
    const w = img.parentElement.clientWidth, h = img.parentElement.clientHeight;
    const fit = getComputedStyle(img).objectFit === 'cover' ? Math.max : Math.min;
    const s = fit(w / img.naturalWidth, h / img.naturalHeight);
    const iw = img.naturalWidth*s, ih = img.naturalHeight*s;
    // Clip at .window, not at the img itself. Otherwise a camera pan into a
    // previously cropped margin reveals the paper rather than the original photo.
    Object.assign(img.style, {
      width:iw+'px', height:ih+'px', maxWidth:'none', maxHeight:'none',
      top:(h-ih)/2+'px', left:(w-iw)/2+'px'
    });
    if (!option?.dataset.zoom) {
      img.style.removeProperty('transform');
      return;
    }
    const {x, y, zoom} = option.dataset, k = Number(zoom);
    function pan(size, extent, coord) {
      const offset = (.5 - Number(coord) / 100) * extent * k;
      const edge = Math.max(0, (extent * k - size) / 2);
      return Math.max(-edge, Math.min(edge, offset));
    }
    img.style.transform = 'translate(' + pan(w, iw, x) + 'px,' +
      pan(h, ih, y) + 'px) scale(' + k + ')';
  }
  for (const tour of document.querySelectorAll('.tour')) {
    const slide = tour.closest('.slide'), img = slide.querySelector('.subject');
    const caption = slide.querySelector('[data-check=caption]');
    const redraw = () => aim(img, tour.querySelector('[aria-pressed=true]'));
    img.addEventListener('load', redraw);
    redraw();
    for (const option of tour.children) option.onclick = () => {
      finish();
      for (const b of tour.children) b.setAttribute('aria-pressed', String(b === option));
      caption.textContent = option.dataset.note;
      redraw();
    };
  }
  // The small-screen reading dialog also has a full-width photo with native controls.
  const reader = select('reader');
  new MutationObserver(() => {
    if (reader.open) select('readerTitle').focus({preventScroll:true});
    const source = active().querySelector('.tour');
    if (!reader.open || !source || reader.querySelector('.tour')) return;
    const choices = source.cloneNode(true);
    const view = document.createElement('div');
    view.className = 'window enlarged';
    const img = active().querySelector('.subject').cloneNode();
    view.append(img);
    const note = document.createElement('p');
    note.setAttribute('aria-live','polite');
    const refresh = () => {
      const selected = choices.querySelector('[aria-pressed=true]');
      note.textContent = selected.dataset.note;
      aim(img, selected);
    };
    for (const [i, button] of [...choices.children].entries()) button.onclick = () => {
      source.children[i].click();
      for (const b of choices.children) b.setAttribute('aria-pressed',String(b === button));
      refresh();
    };
    const body = select('readerBody');
    // readText has emitted the current note at the end; replace it with a live region.
    if (active().querySelector('[data-check=caption]').textContent.trim()) body.lastElementChild?.remove();
    body.prepend(view);
    body.append(choices, note);
    img.addEventListener('load', refresh);
    const size = new ResizeObserver(refresh);
    size.observe(view);
    reader.addEventListener('close', () => size.disconnect(), {once:true});
    refresh();
  }).observe(reader, { attributes:true, attributeFilter:['open'] });
  const menu = select('menu');
  function closeMenu() {
    menu.close();
    select('contents').focus({preventScroll:true});
  }
  select('dismiss').onclick = closeMenu;
  menu.oncancel = e => { e.preventDefault(); closeMenu(); };
  select('contents').onclick = () => {
    const chapters = select('chapters');
    chapters.replaceChildren();
    slides.forEach((s, i) => {
      const button = document.createElement('button'), n = document.createElement('span');
      n.textContent = String(i+1).padStart(2, '0');
      button.append(n, s.getAttribute('aria-label').replaceAll('\n', ' '));
      if (active() === s) button.setAttribute('aria-current', 'page');
      button.onclick = () => { closeMenu(); engine.goTo(i); active().focus({preventScroll:true}); };
      chapters.append(button);
    });
    menu.showModal();
    chapters.querySelector('[aria-current]').focus();
  };
  if (atlas) {
    document.documentElement.setAttribute('data-atlas', '');
    new MutationObserver(inform).observe(reader, {attributes:true, attributeFilter:['open']});
    document.addEventListener('fangcun:inspection',inform);
    addEventListener('message', e => {
      if (e.source !== window.parent || e.data?.type !== 'fangcun:atlas') return;
      if (e.origin !== location.origin && !(local && e.origin === 'null')) return;
      const { action, value } = e.data;
      if (action === 'park') {
        document.documentElement.toggleAttribute('data-parked', !!value);
        if (value) {finish();return;}
        dispatchEvent(new Event('resize'));
      }
      if (action === 'expand' && active().matches('.lab') && reader.open !== !!value) {
        select(reader.open?'closeReader':'readPage').click();
      }
      if (action === 'expand' && active().matches('.plate')) {
        if (value) active().querySelector('[data-hunt]')?.click();
        else document.querySelector('.inspection[open]')?.close();
      }
      if (action === 'mode' && (value === 'none' || Object.hasOwn(rules, value))) {
        active().dataset.motion = value;
        motionPreference();
        return;
      }
      if (action === 'jump' && Number.isInteger(value) && slides[value]) {
        document.querySelector('.inspection[open]')?.close();
        const expanded=reader.open;
        if (menu.open) closeMenu();
        engine.goTo(value, true);
        if (expanded && active().matches('.lab')) select('readPage').click();
        prior = null;
        update();
      }
      if (action === 'seek') seek(value);
      if (action === 'replay') replay();
      if (action === 'finish') finish();
      inform();
    });
    engine.goTo(engine.state().page, true);
  }
  window.FangcunMotion = Object.freeze({ replay, seek, finish, status });
  update();
})();
