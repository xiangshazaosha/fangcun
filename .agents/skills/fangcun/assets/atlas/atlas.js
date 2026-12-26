/* C51: the preview is the real deck. No browser storage, network fetch or transcript. */
(() => {
  'use strict';
  const { entries, recipes, labs, workshop } = window.FangcunAtlas;
  const el = id => document.getElementById(id);
  const slider = el('seek'), picker = el('recipe');
  const local = location.protocol === 'file:';
  const small = matchMedia('(max-width:740px)');
  const source = () => selected < 0 ? workshop : entries[selected];
  const page = () => source().pages[current];
  const specimen = () => labs[page().lab];
  let stage, lastStyle = 0, lastPage = 0, lastLab = 0;
  let selected = 0, current = 0, state, raf = 0, toastTimer;
  const hints = {
    plate:'可直接在画面里切换观察点，或打开单独播放看大图。',
    process:'单独播放时，空格逐步揭示说明。',
    cards:'图谱已展开全部条目。单独播放可以逐项讲解。',
    judgement:'直接在画面里试答；答错也能回看依据并重来。',
    chart:'拖动时间轴，看数据从共同的零点展开。',
  };
  function post(action, value) {
    stage.contentWindow.postMessage({ type:'fangcun:atlas', action, value }, local ? '*' : location.origin);
  }
  function clock(progress) {
    slider.value = Math.round(1000 * progress);
    slider.style.setProperty('--t', progress*100 + '%');
    const seconds = n => (n / 1000).toFixed(2);
    const time = seconds(progress * state.duration) + ' / ' + seconds(state.duration) + ' s';
    el('time').textContent = time;
    slider.setAttribute('aria-valuetext', time);
  }
  function start() {
    cancelAnimationFrame(raf);
    const duration = state.duration;
    if (!duration || state.calm || state.mode === 'none') {clock(1); return;}
    const t = performance.now();
    const tick = () => {
      const progress = Math.min((performance.now() - t) / duration, 1);
      clock(progress);
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    tick();
  }
  function updateStatus(event) {
    if (event.source !== stage.contentWindow || event.data?.type !== 'fangcun:status') return;
    if (event.origin !== location.origin && !(local && event.origin === 'null')) return;
    const s = event.data.state;
    if (!source().pages[s.page] || !Object.hasOwn(recipes,s.mode)) return;
    const arrived = !state || s.page !== current;
    const changed = arrived || state.mode !== s.mode || state.calm !== s.calm ||
      state.duration !== s.duration;
    state = s;
    current = state.page;
    el('play').disabled = slider.disabled = s.calm || !s.duration || s.mode === 'none';
    el('restore').disabled = page().preset === s.mode;
    el('full').href = source().id + '/index.html?page=' + current;
    for (const option of picker.options) {
      option.disabled = !s.choices.includes(option.value) && option.value !== page().preset;
    }
    picker.value = s.mode;
    const experiment = specimen();
    el('expand').hidden = !experiment && !page().hunt;
    el('expand').textContent = s.expanded ? '返回整页' : experiment ? '放大操作' : '找图挑战';
    el('expand').setAttribute('aria-pressed',String(s.expanded));
    document.body.toggleAttribute('data-expanded', !!(experiment || page().hunt) && s.expanded);
    document.body.toggleAttribute('data-experiment', !!experiment);
    if (arrived && experiment && !s.expanded && small.matches) post('expand',true);
    el('hint').textContent = page().hunt ? '在图里找线索，点错可继续。按住移动能查看原图细节。' : experiment?.hint || (s.calm ? '已遵循系统的减弱动效设置。' :
      (hints[page().kind] || (recipes[s.mode].aim + '。拖时间轴逐帧看，入场配方可以试换。')));
    [...el('chapters').children].forEach((button, i) => {
      if (i === current) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    });
    if (changed) {
      const active = el('chapters').children[current];
      el('chapters').scrollLeft = active.offsetLeft - el('chapters').offsetLeft -
        (el('chapters').clientWidth - active.offsetWidth)/2;
      el('chapters').scrollTop = active.offsetTop - el('chapters').offsetTop -
        (el('chapters').clientHeight - active.offsetHeight)/2;
      start();
    }
  }
  function choose(index) {
    if (stage && (index < 0) !== (selected < 0)) {
      post('park',true);
      if (selected < 0) lastLab = current;
      else {lastStyle = selected; lastPage = current;}
      current = index < 0 ? lastLab : lastPage;
    }
    state = null;
    cancelAnimationFrame(raf);
    selected = index;
    const style = source();
    if (!style.pages[current]) current = 0;
    const room = index < 0;
    stage = el(room ? 'objects' : 'stage');
    el('objects').hidden = !room;
    el('stage').hidden = room;
    document.body.toggleAttribute('data-workshop',room);
    document.body.toggleAttribute('data-experiment',!!specimen());
    document.body.removeAttribute('data-expanded');
    el('handsOn').setAttribute('aria-pressed',String(room));
    el('looks').setAttribute('aria-pressed',String(!room));
    el('expand').hidden = !specimen() && !page().hunt;
    [...el('list').children].forEach((button,i) => button.setAttribute('aria-pressed',String(i === index)));
    el('chapters').replaceChildren();
    for (const [i, p] of style.pages.entries()) {
      const button = document.createElement('button');
      if (room) {
        const number = document.createElement('span');
        number.textContent = String(i+1).padStart(2,'0');
        number.setAttribute('aria-hidden','true');
        button.append(number);
      }
      button.append(p.label);
      button.setAttribute('aria-label','第 ' + (i + 1) + ' 页，' + p.label);
      button.onclick = () => {
        if (current === i && state) start();
        post('jump', i);
      };
      el('chapters').append(button);
    }
    stage.title = style.name + ' · 互动预览';
    if (stage.dataset.loaded === style.id) post('park',false);
    else {
      stage.dataset.loaded = style.id;
      stage.src = style.id + '/index.html?atlas=1&page=' + current;
    }
    el('full').href = style.id + '/index.html?page=' + current;
    el('hint').textContent = '正在载入本地页面…';
  }
  function brief() {
    if (specimen()) {
      return '请用方寸（fangcun）做一页可以动手的「'+page().label+'」。先说明我的观众能做什么、怎样做错、怎样查明原因。不要拿转场、播放视频或选择题替代操作。\n\n' +
        specimen().prompt + '\n\n参考入口：--style '+(selected < 0 ? 'signal' : source().id)+' --lab '+page().lab+
        '（只看玩法）。正式稿请在我的 --config 里插入相符的 lab 页，不携带示例题材。先确认标志、背景与粒子开场，不上传私人素材。请测试正确路径、失败重试、键盘与触控、放大操作、减弱动效和离线运行。';
    }
    const id = state?.mode || page().preset;
    return '请使用方寸（fangcun）的「' + source().name + '」风格（--style ' + source().id + '），根据我提供的文稿重新创作互动网页演示。' +
      '不照抄示例题材、图片、品牌或数字。先确认本次 Logo、背景与粒子开场选择，未获许可不上传私人素材。\n\n' +
      '先选最值得操作的关系，写清输入、后果和怎么试错再来；能搭建或实验就不要只留判断题。再按下列视觉方向设计。\n\n' + source().brief + '\n\n' +
      (page().hunt ? '把讲图变成寻证：从我的获准原图读出 2–3 个肉眼可辨的证据位置，逐点写 target 的问题、坐标和容差。先让观众自己找，命中才揭示解释；没找到允许重试。不要沿用示例坐标。\n\n' : '') +
      '「' + page().label + '」页（' + page().kind + '）采用 ' + id + ' 入场。' + recipes[id].prompt +
      '\n\n文字和图表保持可编辑，加入与证据相符的可重玩互动。请在独立目录生成，并检查桌面、小屏、大字模式及减弱动效。';
  }
  function showPrompt(kind) {
    for (const btn of el('promptKinds').children) btn.setAttribute('aria-pressed',String(btn.dataset.kind === kind));
    el('artHint').hidden = kind === 'brief';
    el('sourceHelp').hidden = kind !== 'brief';
    el('prompt').value = kind === 'brief' ? brief() : kind === 'meter' ? source().meterPrompt :
      source().layerPrompts?.[kind] || source().prompts[kind];
    el('prompt').scrollTop = 0;
  }
  function showRecipe() {
    const id = state?.mode || page().preset;
    el('smallTitle').textContent = source().name + '　/　' + page().label + '　/　' + (specimen()?'操作机制':recipes[id].name);
    const showSample = page().lab === 'camera' && !!source().meterPrompt;
    const showPlanes = page().lab === 'layers' && !!source().layerPrompts;
    el('promptKinds').hidden = !(showSample || showPlanes || (!specimen() && source().prompts));
    for (const option of el('promptKinds').children) {
      const kind = option.dataset.kind;
      option.hidden = !(kind === 'brief' || (kind === 'meter' && showSample) ||
        (showPlanes && source().layerPrompts[kind]) || (!specimen() && source().prompts?.[kind]));
      if (kind === 'brief') option.textContent = specimen() ? '玩法设计' : '整稿设计';
    }
    showPrompt('brief');
    el('fragment').textContent = JSON.stringify({type:page().kind, lab:page().lab, motion:id},null,2);
    const ref = (specimen()||recipes[id]).reference, link = el('reference').querySelector('a');
    link.href = ref.url;
    link.textContent = ref.title + ' ↗';
    const module = 'modules/'+page().lab;
    el('js').textContent = specimen()||page().hunt?'交互脚本 ↗':'动效脚本 ↗';
    for (const [key, file] of Object.entries({
      json:'deck.json', js:specimen()?module+'.js':page().hunt?'inspect.js':'motion.js',
      css:specimen()?module+'.css':page().hunt?'inspect.css':'skin.css',
      geometry:page().lab==='camera'&&'modules/camera-model.js', meter:page().lab==='camera'&&'modules/meter.js',
      cables:['match','circuit'].includes(page().lab)&&'modules/cables.js'
    })) {
      el(key).hidden = !file;
      if (!file) {el(key).removeAttribute('href');continue;}
      el(key).href = source().id + '/' + file;
    }
    el('drawer').showModal();
  }
  async function copy(value) {
    let ok = false;
    try {
      await navigator.clipboard.writeText(value);
      ok = true;
    } catch {
      if (!el('drawer').open) showRecipe();
      el('prompt').focus();
      el('prompt').select();
      try { ok = document.execCommand('copy'); } catch { /* selection remains available */ }
    }
    const message = ok ? '提示词已复制' : '已选中文字，请手动复制';
    clearTimeout(toastTimer);
    const toast = el('toast');
    (el('drawer').open ? el('drawer') : document.body).append(toast);
    toast.textContent = message;
    toastTimer = setTimeout(() => {toast.textContent='';},2200);
  }

  el('count').textContent = String(entries.length).padStart(2,'0');
  for (const [i, theme] of entries.entries()) {
    const button = document.createElement('button'), art = document.createElement('i');
    button.className = 'style';
    button.dataset.id = theme.id;
    art.setAttribute('aria-hidden','true');
    art.style.setProperty('--swatch',theme.swatch);
    art.style.setProperty('--tone',theme.tone);
    if (theme.thumbnail) {
      const img = new Image();
      img.alt = '';
      img.src = theme.id + '/' + theme.thumbnail;
      art.append(img);
    } else art.textContent = String(i + 1).padStart(2,'0');
    const label = document.createElement('span'), title = document.createElement('strong');
    title.textContent = theme.name;
    const tag = document.createElement('small');
    tag.textContent = theme.tag;
    label.append(title,tag);
    button.append(art,label);
    button.onclick = () => choose(i);
    el('list').append(button);
  }
  for (const [id, detail] of Object.entries(recipes)) {
    picker.add(new Option(detail.name, id));
  }
  slider.addEventListener('pointerdown', () => cancelAnimationFrame(raf));
  slider.oninput = () => {
    if (!state) return;
    cancelAnimationFrame(raf);
    const v = slider.valueAsNumber / 1000;
    clock(v);
    post('seek', v);
  };
  picker.onchange = () => post('mode', picker.value);
  el('restore').onclick = () => post('mode', page().preset);
  el('play').onclick = () => { if (state) { post('replay'); start(); } };
  el('expand').onclick = () => post('expand',!state?.expanded);
  small.addEventListener('change',() => { if (specimen()) post('expand',small.matches); });
  el('openBrief').onclick = showRecipe;
  for (const btn of el('promptKinds').children) btn.onclick = () => showPrompt(btn.dataset.kind);
  el('guide').onclick = () => el('help').showModal();
  el('copy').onclick = () => copy(brief());
  el('copyPrompt').onclick = () => copy(el('prompt').value);
  el('time').setAttribute('aria-live','off');
  for (const button of document.querySelectorAll('[data-close]')) {
    button.onclick = () => button.closest('dialog').close();
  }
  addEventListener('message',updateStatus);
  el('shelves').hidden = !workshop;
  el('handsOn').onclick = () => {if (selected>=0) choose(-1);};
  el('looks').onclick = () => {if (selected<0) choose(lastStyle);};
  choose(workshop && new URLSearchParams(location.search).get('view') !== 'styles' ? -1 : 0);
})();
