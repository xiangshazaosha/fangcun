# 方寸代码参考

本文件集中保存 `SKILL.md` 和其他文档引用的通用实现。代码从当前成品中抽象而来，删除 CSSC 与具体业务耦合。正式项目应把必要代码内联进最终 HTML，或由生成脚本写入最终 HTML。

## C01｜固定 1920×1080 舞台

**验证来源：** `references/viewport-base.css`、`presentation/build_deck.py`。

```css
html,body{width:100%;height:100%;margin:0;overflow:hidden;background:var(--stage-bg,#000)}
.deck-viewport{position:fixed;inset:0;overflow:hidden}
.deck-stage{position:absolute;left:0;top:0;width:1920px;height:1080px;overflow:hidden;transform-origin:0 0}
.slide{position:absolute;inset:0;width:1920px;height:1080px;overflow:hidden}
```

```js
const stage = document.querySelector('.deck-stage');
function fitStage(){
  const scale = Math.min(innerWidth / 1920, innerHeight / 1080);
  const x = (innerWidth - 1920 * scale) / 2;
  const y = (innerHeight - 1080 * scale) / 2;
  stage.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();
```

必须复制 `references/viewport-base.css` 的完整版本，不用本节缩略代码替代正式基础样式。

## C02｜页面可见状态

**验证来源：** `viewport-base.css` 与当前成品 `showSlide()`。

```css
.slide{visibility:hidden;opacity:0;pointer-events:none}
.slide.active,.slide.visible{visibility:visible;opacity:1;pointer-events:auto;z-index:1}
```

```js
function showSlide(index){
  current = Math.max(0, Math.min(slides.length - 1, index));
  slides.forEach((slide, i) => {
    const on = i === current;
    slide.classList.toggle('active', on);
    slide.classList.toggle('visible', on);
  });
}
```

## C03｜翻页、滚轮锁与推进优先级

**验证来源：** `design-system/navigation.js` 与当前成品 `goForward()`。

```js
function goForward(){
  if (!advanceBuild()) showSlide(current + 1);
}

document.addEventListener('keydown', e => {
  if (e.target.closest('input,textarea,select,button,[contenteditable="true"],[data-interactive]')) return;
  if (['PageDown',' '].includes(e.key)) { e.preventDefault(); goForward(); }
  else if (['ArrowRight','ArrowDown'].includes(e.key)) showSlide(current + 1);
  else if (['ArrowLeft','ArrowUp','PageUp'].includes(e.key)) showSlide(current - 1);
  else if (e.key === 'Home') showSlide(0);
  else if (e.key === 'End') showSlide(slides.length - 1);
});

let wheelTotal = 0, wheelLocked = false, wheelReset = 0;
document.addEventListener('wheel', e => {
  if (e.ctrlKey || e.target.closest('[data-interactive],input,textarea,select')) return;
  e.preventDefault();
  if (wheelLocked) return;
  wheelTotal += Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
  clearTimeout(wheelReset);
  wheelReset = setTimeout(() => wheelTotal = 0, 180);
  if (Math.abs(wheelTotal) < 46) return;
  Math.sign(wheelTotal) > 0 ? goForward() : showSlide(current - 1);
  wheelTotal = 0;
  wheelLocked = true;
  setTimeout(() => wheelLocked = false, 520);
},{passive:false});
```

## C04｜动态背景与后备图

**可选私有素材：** 仓库根 `.private-assets/waves/background.mp4` 与 `poster.png`，Git 排除；启动器显式选择后复制到独立稿件。缺失时清楚报错，不从旧工作区取资源。

```html
<video class="ambient-bg" muted autoplay loop playsinline preload="auto"
       poster="assets/media/background-poster.webp">
  <source src="assets/media/background.mp4" type="video/mp4">
</video>
<div class="ambient-scrim" aria-hidden="true"></div>
```

```css
.ambient-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ambient-scrim{position:absolute;inset:0;background:linear-gradient(90deg,rgba(247,251,252,.96),rgba(247,251,252,.35) 58%,rgba(8,40,52,.12))}
```

## C05｜可选 Logo，不造品牌

Logo 项明确询问保留/更换/不放。更换可用用户准确文字，由制作 agent 设计本地 SVG 或 HTML 字标，图片并非必需。只维护一份品牌源，序章/封面/正文引用相同字样与资产；没给文字时记 pending，不猜品牌名、不假称已替换。检查字形、留白、对比度与不同视口显示。

**验证来源：** 当前成品的左上品牌位；通用化后不保留 CSSC 文件或文字。

```html
<!-- 用户自有 Logo 优先；否则使用方寸默认 Logo；明确无 Logo 才省略节点 -->
<div class="brand-mark">
  <img src="assets/logo/brand.svg" alt="品牌 Logo">
  <span>用户提供的品牌名称</span>
</div>
```

```css
.brand-mark{position:absolute;left:76px;top:54px;display:flex;align-items:center;gap:18px;z-index:30}
.brand-mark img{display:block;max-width:210px;max-height:58px;object-fit:contain}
```

## C06｜本地字体与媒体边界

```css
@font-face{
  font-family:"Deck Sans";
  src:url("assets/fonts/deck-sans.woff2") format("woff2");
  font-style:normal;font-weight:100 900;font-display:swap;
}
img,video,canvas,svg{max-width:100%;max-height:100%}
```

离线演示不得使用 `https://` 字体、图片或脚本。字体子集可参考当前 `assets/fonts/NotoSansSC-Deck.woff2`，但新文案需重新核对字形覆盖。

## C07｜动态主体：视频、帧序列或精灵图

**验证来源：** `presentation/build_deck.py` 的航母帧加载、Canvas 绘制和指针映射。通用化后主体不限于航母。

普通视频可直接循环：

```html
<video class="hero-model" muted autoplay loop playsinline poster="assets/media/model-poster.webp">
  <source src="assets/media/model.webm" type="video/webm">
  <source src="assets/media/model.mp4" type="video/mp4">
</video>
```

需要鼠标控制时，将水平位置映射到帧号或视频时间：

```js
const scrub = document.querySelector('[data-model-scrub]');
const video = scrub.querySelector('video');
scrub.addEventListener('pointermove', e => {
  if (!Number.isFinite(video.duration)) return;
  const r = scrub.getBoundingClientRect();
  const t = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  video.currentTime = t * Math.max(0, video.duration - 0.04);
});
```

透明视频兼容性不足或逐帧拖动不稳时，预处理为 WebP 帧或精灵图，并按需加载相邻帧。可选资源在仓库根 `.private-assets/carrier/`，公开再分发权未确认，Git 排除；只有用户主动选择时复制。

高质量逐帧主体应继续复用当前成品的三项工程优化：

1. **相邻精灵图预取**：当前帧所在 sheet 的前一张、当前张和后一张进入缓存，避免一次加载全部大图。
2. **透明区域命中**：生成时从每帧 Alpha 通道得到包围框；运行时先测包围框，再少量采样 Canvas Alpha。只有鼠标真正进入主体才启用拖动，不让透明空白抢走翻页操作。
3. **惯性收敛**：指针只更新目标帧，`requestAnimationFrame` 让当前帧逐步逼近目标帧，减少抖动。

```python
from PIL import Image
boxes=[]
for frame in sorted(frame_dir.glob('frame-*.webp')):
    with Image.open(frame).convert('RGBA') as image:
        boxes.append(image.getchannel('A').getbbox() or (0,0,0,0))
```

```js
function maintain(frame){
  const sheet = Math.floor(frame / FRAMES_PER_SHEET);
  [sheet-1,sheet,sheet+1].filter(i => i >= 0 && i < SHEET_COUNT).forEach(loadSheet);
}
function renderModel(){
  const d = targetFrame - currentFrame;
  currentFrame = Math.abs(d) > .02 ? currentFrame + Math.sign(d) * Math.min(1,Math.abs(d)) : targetFrame;
  drawFrame(Math.round(currentFrame));
  requestAnimationFrame(renderModel);
}
```

## C08｜逐项呈现与当前项高亮

**验证来源：** 当前成品 `prepareBuilds()`、`setBuildStep()` 与动态描边。

```css
.build-item{opacity:0;transform:translateY(18px) scale(.985);pointer-events:none;transition:.42s var(--ease)}
.build-item.build-shown{opacity:1;transform:none;pointer-events:auto}
.build-item.build-current{box-shadow:0 0 0 2px color-mix(in srgb,var(--brand-1) 35%,transparent),0 22px 54px color-mix(in srgb,var(--brand-1) 18%,transparent)}
```

```js
function setBuildStep(slide, step){
  const items = [...slide.querySelectorAll('[data-build-step]')];
  const max = Math.max(0, ...items.map(x => Number(x.dataset.buildStep)));
  step = Math.max(0, Math.min(max, step));
  slide.dataset.buildCurrent = step;
  items.forEach(item => {
    const n = Number(item.dataset.buildStep);
    item.classList.toggle('build-shown', n <= step);
    item.classList.toggle('build-current', n === step);
  });
}
```

## C09｜交互事件隔离、清理与重置

**验证来源：** 当前成品的 `[data-interactive]`、`pageCleanups` 和每页 reset 函数。

```js
const pageCleanups = [];

function registerInteractive(root, setup){
  root.dataset.interactive = '';
  root.addEventListener('click', e => e.stopPropagation());
  const cleanup = setup(root) || (() => {});
  pageCleanups.push(cleanup);
}

function leaveCurrentSlide(){
  pageCleanups.splice(0).forEach(fn => fn());
}
```

交互必须同时提供状态文字、重置函数和边界限制；循环动画和计时器必须在切页时取消。

## C10｜关系映射

```js
function renderRelation(key){
  const active = new Set(mapping[key] ?? []);
  nodes.forEach(n => n.classList.toggle('active', active.has(n.dataset.node)));
  edges.forEach(e => {
    const ends = e.dataset.edge.split(',');
    e.classList.toggle('active', ends.every(x => active.has(x)));
  });
  explanation.textContent = copy[key] ?? copy.overview;
}
```

卡片支持 `pointerenter`、`focus` 和 `click` 锁定；Escape 或空白点击恢复总览。

## C11｜流程推进器

```js
function setProgress(p){
  p = Math.max(0, Math.min(1, p));
  token.style.left = `${p * 100}%`;
  progress.style.width = `${p * 100}%`;
  const index = Math.round(p * (stages.length - 1));
  nodes.forEach((n,i) => n.classList.toggle('active', i === index));
  status.textContent = stages[index].status;
  result.textContent = stages[index].result;
}
```

使用 Pointer Events 实现拖动，`pointerup` 时吸附到最近阶段；节点本身也可以点击。

## C12｜变量探索器

```js
function calculate(state){
  // 这里替换为本主题已经确认的业务公式。
  return deriveResults(state);
}
function render(){
  const result = calculate(state);
  outputs.forEach(out => out.textContent = format(result[out.dataset.value]));
  drawing.setAttribute('transform', `translate(${state.x} ${state.y})`);
}
```

拖动坐标必须从浏览器像素换算到 SVG `viewBox` 坐标，并将状态限制在业务允许范围内。不得把示例公式复制到新主题。

## C13｜有限状态机与过程模拟

```js
const transitions = {
  idle:   { start:'running' },
  running:{ success:'done', fail:'error', cancel:'idle' },
  error:  { retry:'running', reset:'idle' },
  done:   { reset:'idle' }
};
let state = 'idle';
function dispatch(event){
  state = transitions[state]?.[event] ?? state;
  root.dataset.state = state;
  stateLabel.textContent = labels[state];
  log.prepend(Object.assign(document.createElement('span'), {textContent: eventCopy[event]}));
}
```

检查纠错、模式切换、操作回退和日志演示都可以用同一状态机骨架，区别只是状态、事件和反馈内容。

## C14｜中性主题变量与组件

**验证来源：** `design-system/tokens.css`、`components.css` 和当前成品视觉规范。变量已去 CSSC 化。

```css
:root{
  --stage-bg:#061a21;
  --slide-bg:#f7fbfc;
  --ink-1:#103e4b;
  --ink-2:#4f6e78;
  --brand-1:#08a8c1;
  --brand-1-soft:#7adceb;
  --brand-2:#25c8a0;
  --brand-2-soft:#9ae8c9;
  --surface-glass:rgba(255,255,255,.08);
  --surface-border:rgba(255,255,255,.48);
  --surface-shadow:0 20px 44px rgba(12,62,76,.13);
  --radius-card:40px;
  --radius-pill:999px;
  --ease:cubic-bezier(.22,1,.36,1);
}
.glass{
  border:1px solid var(--surface-border);
  background:var(--surface-glass);
  backdrop-filter:blur(8px) saturate(135%);
  box-shadow:var(--surface-shadow);
  border-radius:var(--radius-card);
}
.accent-pill{background:linear-gradient(135deg,var(--brand-1),var(--brand-1-soft));border-radius:var(--radius-pill)}
```

## C15｜本地 HTTP 启动与离线包

```bat
@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "PYTHON_CMD="
where python >nul 2>nul && set "PYTHON_CMD=python"
if not defined PYTHON_CMD where py >nul 2>nul && set "PYTHON_CMD=py -3"
if not defined PYTHON_CMD echo 未检测到 Python 3。& pause & exit /b 1
start "" "http://127.0.0.1:4173/index.html"
%PYTHON_CMD% -m http.server 4173 --bind 127.0.0.1
```

含视频、Canvas、字体或 `fetch()` 时不要让用户直接双击 `index.html`。

## C16｜减弱动效与无障碍

```css
@media(prefers-reduced-motion:reduce){
  *,*::before,*::after{animation-duration:.01ms!important;transition-duration:.2s!important}
}
:focus-visible{outline:3px solid var(--brand-1);outline-offset:4px}
```

可拖动对象使用 `role="slider"`、`tabindex="0"`、`aria-valuemin/max/now`；状态文本使用 `aria-live="polite"`。

## C17｜生成脚本是唯一源文件

**验证来源：** `presentation/build_deck.py` 生成 `presentation/index.html`。

```python
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "index.html"

def slide(page, classes, aria, body):
    return f'<section class="slide {classes}" data-slide="{page}" aria-label="{aria}">{body}</section>'

html = TEMPLATE.replace("__SLIDES__", "\n".join(slides))
OUT.write_text(html, encoding="utf-8")
```

生成后检查页数并测试生成结果；不要在 `index.html` 中做无法回写到脚本的长期修改。

## C18｜结构与截图检查

用本地 HTTP 服务加载演示，至少检查以下 DOM 条件：

```js
const report = await page.evaluate(() => ({
  slides: document.querySelectorAll('.slide').length,
  active: document.querySelectorAll('.slide.active').length,
  overflow: [...document.querySelectorAll('.slide')]
    .filter(s => s.scrollWidth > 1920 || s.scrollHeight > 1080)
    .map(s => s.dataset.slide),
  missingMedia: [...document.images].filter(i => !i.complete || !i.naturalWidth).map(i => i.src)
}));
```

DOM 检查不能代替截图。至少在 `1920×1080`、`1280×720` 和一个手机视口截图检查封面、最密集页、最复杂交互页和结束页。

## C19｜可编辑封面信息与本地记忆

**验证来源：** 当前成品的月份、日期下拉框与 `localStorage`。

```js
function bindSavedField(control, storageKey){
  const saved = localStorage.getItem(storageKey);
  if (saved !== null) control.value = saved;
  control.addEventListener('change', () => localStorage.setItem(storageKey, control.value));
}
```

日期、讲者、场次或版本号需要现场修改时可使用；不要让可编辑控件触发翻页。[代码 C03]

## C20｜指针跟随的局部材质高光

**验证来源：** 当前成品目标卡片的 `--gx/--gy` 聚光效果。

```css
.material-card::before{
  content:"";position:absolute;inset:-1px;border-radius:inherit;pointer-events:none;
  background:radial-gradient(260px circle at var(--gx,50%) var(--gy,50%),rgba(255,255,255,.62),rgba(122,220,235,.18) 32%,transparent 68%);
  opacity:0;transition:opacity .28s ease;
}
.material-card:hover::before,.material-card:focus-visible::before{opacity:.72}
```

```js
grid.addEventListener('pointermove', e => {
  const card = e.target.closest('.material-card');
  if (!card) return;
  const r = card.getBoundingClientRect();
  card.style.setProperty('--gx', `${(e.clientX-r.left)/r.width*100}%`);
  card.style.setProperty('--gy', `${(e.clientY-r.top)/r.height*100}%`);
});
```

这只是轻反馈，不能取代主要交互；触屏和减弱动效环境没有它也必须完整可用。[代码 C16]

## C21｜页码深链

**验证来源：** 当前成品的 `?page=` 启动参数。

```js
const requested = Number(new URLSearchParams(location.search).get('page')) || 1;
showSlide(Math.max(0, Math.min(slides.length - 1, requested - 1)));
```

需要分享具体页时，可在切页后使用 `history.replaceState` 同步页码；离线演示不强制修改地址栏。

## C22｜打印与 PDF 静态状态

**验证来源：** `viewport-base.css` 的 `@media print`。

```css
@media print{
  html,body{width:1920px;height:auto;overflow:visible;background:#fff}
  .deck-viewport,.deck-stage{position:static;overflow:visible;transform:none!important}
  .deck-stage{width:auto;height:auto}
  .slide{position:relative;display:block!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important;width:1920px;height:1080px;break-after:page}
  .slide:last-child{break-after:auto}
  .deck-controls{display:none!important}
}
```

导出前把逐项内容切到最终状态，交互动画停在最能表达结论的静态状态；PDF 不承诺保留交互。

## C23｜双色风主题状态与颜色纪律

**权威来源：** 用户提供的 Remotion 双色类风格归档与六张 `1920×1080` 实拍画面。

```css
:root{
  --duo-warm:#EEEAE1;
  --duo-black:#050505;
  --duo-ink:#171813;
  --duo-muted:#6F7069;
  --duo-yellow:#D8C94B;
  --duo-card:#E5E0D6;
  --duo-dark-ink:#EEEAE1;
  --duo-dark-muted:#85867F;
}
.slide.duo{
  --duo-bg:var(--duo-warm);
  --duo-fg:var(--duo-ink);
  --duo-subtle:var(--duo-muted);
  --duo-surface:var(--duo-card);
  --duo-border:rgba(23,24,19,.16);
  background:var(--duo-bg);color:var(--duo-fg);
}
.slide.duo.duo-dark{
  --duo-bg:var(--duo-black);
  --duo-fg:var(--duo-dark-ink);
  --duo-subtle:var(--duo-dark-muted);
  --duo-surface:#0B0B0A;
  --duo-border:rgba(238,234,225,.18);
}
.duo-card{background:var(--duo-surface);border:1px solid var(--duo-border);box-shadow:none}
.duo-accent{color:var(--duo-yellow)}
```

软件身份色只设置在对应节点自身，不能写进全局主题变量：

```css
.identity-node[data-app="excel"]{--identity:#107C41}
.identity-node[data-app="word"]{--identity:#185ABD}
.identity-node{border-color:var(--identity,var(--duo-border));color:var(--identity,var(--duo-fg))}
```

## C24｜单一几何真源的动态连线

路径、移动点和箭头共享同一个 SVG `<path>` 和同一个 `progress`，避免三套公式逐帧分离。

```html
<svg class="semantic-route" viewBox="0 0 900 420" aria-hidden="true">
  <path id="routePath" d="M 40 210 C 250 210 350 90 520 90 S 720 210 850 210"/>
  <circle id="routeDot" r="7"/>
  <path id="routeArrow" d="M -12 -7 L 0 0 L -12 7"/>
</svg>
```

```js
const path = document.querySelector('#routePath');
const dot = document.querySelector('#routeDot');
const arrow = document.querySelector('#routeArrow');
const length = path.getTotalLength();
path.style.strokeDasharray = length;

function renderRoute(progress){
  const p = Math.max(0, Math.min(1, progress));
  const at = path.getPointAtLength(length * p);
  const before = path.getPointAtLength(Math.max(0, length * p - 1));
  const angle = Math.atan2(at.y-before.y, at.x-before.x) * 180 / Math.PI;
  path.style.strokeDashoffset = length * (1-p);
  dot.setAttribute('transform', `translate(${at.x} ${at.y})`);
  arrow.setAttribute('transform', `translate(${at.x} ${at.y}) rotate(${angle})`);
}
```

```css
.semantic-route path:first-child{fill:none;stroke:var(--duo-yellow);stroke-width:3}
.semantic-route circle,.semantic-route #routeArrow{fill:none;stroke:var(--duo-yellow);stroke-width:3}
```

SVG 的起点和终点必须在布局阶段计算或人工放到节点边界，而不是中心。内容发生变化时重算路径，不允许删字避线。

## C25｜头像与字幕安全层

```css
.duo-slide{
  --caption-safe:128px;
  --avatar-size:240px;
}
.duo-avatar{
  position:absolute;left:56px;bottom:72px;
  width:var(--avatar-size);height:var(--avatar-size);
  border:3px solid var(--duo-yellow);border-radius:50%;
  overflow:hidden;background:var(--duo-bg);box-shadow:none;z-index:20;
}
.duo-avatar video,.duo-avatar img{width:100%;height:100%;object-fit:cover}
.duo-caption-layer{
  position:absolute;left:360px;right:170px;bottom:22px;
  min-height:84px;display:grid;place-items:center;
  color:var(--duo-fg);font-size:34px;font-weight:850;
  text-align:center;z-index:30;pointer-events:none;
}
.duo-main.has-captions{bottom:var(--caption-safe)}
```

```js
function setAvatarVisible(visible){
  avatar.animate(
    visible
      ? [{opacity:0,transform:'translateY(48px)'},{opacity:1,transform:'translateY(0)'}]
      : [{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(48px)'}],
    {duration:420,easing:'cubic-bezier(.22,1,.36,1)',fill:'forwards'}
  );
}
```

没有头像或字幕需求时不要生成对应 DOM；不能用默认人物替代用户素材。

## C26｜双色风确定性动效

将 Remotion 的 8–16 帧节奏转为网页中的约 `280–540ms`。进入只执行一次，不循环躁动。

```css
.duo-enter{
  opacity:0;
  clip-path:inset(0 100% 0 0);
  transform:translateX(32px) skewX(-.8deg);
  transition:
    opacity .34s ease,
    clip-path .48s cubic-bezier(.22,1,.36,1),
    transform .48s cubic-bezier(.22,1,.36,1);
}
.slide.active .duo-enter.is-visible{
  opacity:1;clip-path:inset(0 0 0 0);transform:none;
}
.duo-card-enter{transform:perspective(1000px) translateX(38px) rotateY(-2deg) rotate(-.8deg)}
.duo-card-enter.is-visible{transform:none}
```

语义顺序用数据控制，不用随机延迟：

```js
const sequence = [nodes, routes, conclusion];
sequence.forEach((group, step) => {
  group.forEach((el, i) => setTimeout(() => el.classList.add('is-visible'), step*320 + i*80));
});
```

粒子只用于传递/汇聚等明确语义，并在结束后移除。禁止随机白点背景、连续弹跳和无限缩放。

## C27｜双色风整帧明暗切换

暖白与近黑使用同一 DOM 与布局变量，只切模式类；禁止半透明暖白层长期压住黑底。

```js
function setDuoMode(slide, mode){
  const dark = mode === 'dark';
  slide.classList.toggle('duo-dark', dark);
  slide.dataset.colorMode = dark ? 'dark' : 'warm';
  slide.querySelectorAll('[data-mode-copy]').forEach(el => {
    el.textContent = el.dataset[dark ? 'darkCopy' : 'warmCopy'] || el.textContent;
  });
}
```

```css
.slide.duo{transition:background-color .01s linear,color .01s linear}
.duo-rule,.duo-progress i{background:var(--duo-border)}
.duo-progress i.done{background:var(--duo-yellow)}
```

模式切换应发生在操作完成、结果出现或段落收束等语义完成点。

## C28｜双色风 1920×1080 构图骨架

```css
.duo-chapter-mark{
  position:absolute;left:70px;top:48px;display:flex;align-items:center;gap:24px;
  font-size:25px;font-weight:900;letter-spacing:.04em;
}
.duo-chapter-mark::after{content:"";width:210px;height:2px;background:var(--duo-yellow)}
.duo-progress{position:absolute;right:72px;top:64px;display:flex;gap:10px}
.duo-progress i{display:block;width:30px;height:3px;background:var(--duo-border)}
.duo-progress i.done{background:var(--duo-yellow)}
.duo-main{
  position:absolute;left:370px;right:170px;top:165px;bottom:110px;
  display:grid;grid-template-columns:560px minmax(0,1fr);gap:120px;
}
.duo-eyebrow{font-size:22px;letter-spacing:.24em;color:var(--duo-subtle);font-weight:760}
.duo-title{margin:24px 0 0;font-size:64px;line-height:1.08;letter-spacing:-.045em;font-weight:950}
.duo-judgement{margin-top:26px;font-size:32px;line-height:1.3;color:var(--duo-yellow);font-weight:880}
.duo-evidence{align-self:center;min-width:0}
```

有字幕时 `.duo-main` 的底部不得低于字幕安全区；无头像和字幕时也应保持大留白，而不是自动填满。

## C29｜海洋风令牌、页面语法与数据生成

唯一可执行源：`assets/styles/ocean/theme.css`、`template.html`、`build_deck.py`、`deck.json`（路径相对 YanDeck 技能目录）。文档只登记接口，不重复维护模块源码。固定 1920×1080；六种类型 prologue/cover/chapter/cards/process/closing；文字、Logo、背景、模型和粒子词从数据读入，HTML 文本统一转义。本实现不继承工程主题内容。

## C30｜实时海洋、稳定玻璃与局部收束场景

唯一可执行源：`assets/styles/ocean/media/ocean/main.js`、`media/ocean/index.html`、`media/ocean/style.css`、`theme.css`。

接口：同源父页面发 `{type:'ocean-background', action:'pause'|'resume'|'hover'|'ripple', x, y}`；x/y 为 iframe 内 0–1 坐标，hover 的 null 表示离开。只接收同源 parent。`OceanBackground.state()/rippleState()` 提供只读核验。3 鱼、24 波纹槽、岸线判断、轻悬停/重点击保留。隐藏 scene 停止绘制，宿主按需加载 iframe；卡片不动画 backdrop-filter；背景的本地海岸图是静态后备。

封面海洋 iframe 是独立文档，父演示页的 cursor CSS 不会继承进去。其画布与文档须单独声明同款指针；通用海洋风使用 `brand/pointer.svg` 相对路径，旧 CSSC 成品使用同图形的内联 SVG 数据 URI，不依赖站点根路径。

## C31｜海洋与正文事件分工

唯一可执行源：`assets/styles/ocean/deck.js`。顺序：控件优先 → 判断裸露水域并投递波纹 → 普通页推进步骤/翻页。水域分支不得提前 return 截断普通翻页。封面例外使用进入按钮，粒子例外等完成握手。背景 iframe pointer-events:none，保持宿主键盘/滚轮。标题、正文、卡片、SVG 和交互区域不穿透。斜线收束框使用对应坐标与裁切命中，不能向被左侧遮住的水面投波。

## C32｜可注入的章节船模浏览

唯一可执行源：`assets/styles/ocean/modules/carrier.js`。`installCarrier(slides,getSlide)` 返回 activate/state；宿主切页调用 activate。150 帧、15 张 5×2 精灵图、1120×630 帧尺寸、alpha 真正命中、邻近图预取与逐帧缓动；本地 poster 在加载失败时仍可见。章节 right=145/top=250/scale=1.28。没有 hover 抬起、整体漂浮或新点击动作。

## C33｜参数化粒子与成型瞬间交接

唯一可执行源：`assets/styles/ocean/media/particles/index.html`。`?text=FANGCUN&logo=0&embed=1`；文字 1–12 字符，按测量结果适配字宽。父协议 type 为 yandeck-particle，action reset/pause/resume/disperse；子在完整组装画面被提交后才发 reassembled，宿主同时验证 origin/source/当前页。普通 intro 成型不自动翻页，点击完整散开后重组才切。保留真实透视连续弯曲与独立弹道，不使用整字同比缩放。`YanDeckParticles.state()` 用于验证。

## C34｜源证据与提炼重放

方法真源：`references/style-extraction.md`。本项目来源与迁移指纹：`references/provenance.json`；不携带旧单位成品归档或依赖旧 D 盘抽取脚本。新风格保存自己的输入/变换记录，不在创建新稿时重跑历史抽取。保留双色等既有主题，新增唯一 id。

## C35｜注册表驱动的开箱启动器

唯一实现：`scripts/new_deck.py`，注册表 `references/styles/registry.json`。根据 style 找 runtime，复制为独立目录，写 deck.json 并运行本地 build_deck.py；已有目录一律拒绝覆盖。默认 background=none/model=none，显式选择后启用；默认方寸 Logo，空 logo 为无标志。只含文档的风格仍可按其规范制作，CLI 清楚提示没有预制启动包，不假装可运行。新 runtime 须提供 deck.json/build_deck.py，并将所有依赖相对化。

## C36｜成品冻结、独立服务和验证

独立服务真源：`scripts/serve.py`（复制进稿件，默认绑定本机/空闲端口）。项目校验：仓库根 `scripts/check_project.py`；实际浏览器核验：`scripts/qa_deck.cjs`。冻结确认后的稿件时复制其生成源和完整依赖到 `成品/<演示名称>/<版本>/`，不覆盖、不移动工作区；建立 SHA-256 清单。只复制本次稿件，不使用旧单位专用 include 配置。其它 origin 阻断后验证本地 HTTP、全部页和截图；hash 不能代替行为 QA。

## C37｜自然减密的双层常态粒子场

唯一可执行源仍是 `assets/styles/ocean/media/particles/index.html`，不另存重复着色器。对应确认源修订 `gentle-fringe-v20`，本快照来源指纹见 `references/provenance.json`。

字形采样阶段保存边缘强度和向外法线；着色阶段将主体磁流与外围漂移分开。主体维持连续细微流动，边缘粒子按距离、低频空间场和确定性随机值逐渐外扩、减小、降透明并稀疏化，使密度从正文自然过渡到不规则缺失的最外缘。外围只在原锚点附近缓慢独立微移，幅度不高于主体，禁止固定轮廓、全字同步呼吸、闪烁跳变和长距离沿边奔跑。爆炸、聚拢、鼠标透视弯曲和 `reassembled` 交接沿用 C33。

## C38｜首页三态与需求落地

实现真源：`assets/styles/ocean/build_deck.py`、`deck.js` 和 `scripts/new_deck.py`。`homepage=particles/cover/none` 分别保留全部页面、过滤 prologue、过滤 prologue+cover；不自动补造不存在的页面，过滤后至少一页。完整标题与 1–12 字符粒子词分开。序章右下 `data-skip` 按钮能键盘/触控跳过；选择非粒子形式不生成 iframe。用户需求与待确认建议按 intake.md 记录。

## C39｜本地 Git 与资源发布边界

规则真源：仓库根 `.gitignore`、`docs/assets-and-rights.md`、`docs/github-ready.md`。检查真源：`scripts/check_project.py`。用户稿件、成品、私有海浪/船模、凭据、QA 与依赖缓存不进入 Git。准备上传不是实际发布授权；确认归属、名字、可见性后才创建/推送。开源许可证不自动授予。

## C40｜背景独立资源交付

唯一导出器：`scripts/export_background.py`。游鱼场景真源仍是 C30 的 media/ocean，避免维护两份代码。输出只含背景所需场景、纹理、库、指针、许可证及入口/启动器/说明/hash 清单，没有演示封面、正文、逐项呈现或翻页。文档真源：`references/backgrounds.md`。目标存在即拒绝覆盖；锦鲤场景不假称有钓鱼玩法；默认海浪仍是私有可选资源。

## C41｜内容判断挑战游戏

唯一通用模块：`assets/modules/judgement-game.js`。接口 `FangcunJudgementGame.create({root, questions, roundCount, randomize})`。每题包含 id/topic/prompt/options（三项）/answer（零起点）/explanation；只用 textContent 写数据。root 内 `data-game` 指定 status/topic/prompt/feedback-title/feedback/next/reset，三个按钮 `data-choice` 各含 `data-choice-text`。

返回 choose/next/reset/getState/destroy。状态 question→answered→下一题或finished；每题只计一次，未作答禁止下一关，结果解释错因，重玩重新抽题并清空分数。无模型/API 调用、后台计时或伪能力评分。具体题库维护在用户稿件生成源，不将用户内容放进模块。

## C42｜可见控制栏与固定舞台分区

播放和风格选择使用有显式文字标签的常驻栏，选择器有对应 label，控件不误翻页。控制栏占据独立视口空间：将其实际高度从可用舞台高度减去，在剩余区域均匀缩放 1920×1080；不要用巨大底部浮层遮正文。截图捕获如隐藏控制栏，必须同时还原完整可用视口。舞台仍保持 16:9，不做手机内容重排。界面布局可因用户成品需求调整，但必须实际核验内嵌浏览器和手机视口中的可见性。

## C43｜非商业许可的可移植交付

许可及范围维护源为仓库根 LICENSE/NOTICE，skill 中两文件为逐字相同的发行副本，由 scripts/check_project.py 检查一致性。new_deck.py 与 export_background.py 复制两文件进导出包并在 README 标明条件；背景 manifest 包含两者指纹。自有受保护部分采用统一许可 2.0，对外分发/联网提供须保留同许可并公开匹配版本的对应源码，提供期间及结束后三年可获取；私下改版不强制公开。客户独立内容、秘密和日志排除。字体 OFL、Three.js MIT、frontend-slides 原有 MIT 继续独立保留，旧版有效授权不撤回。商用需另行书面授权；不声称思想、独立实现或 AI 图片均具有独占版权。

## C44｜原文核对与判断页

海洋风运行源：`scripts/new_deck.py` 复制 C41 的单一模块，`assets/styles/ocean/build_deck.py` 校验和编译，`deck.js` 按页独立挂载。既有六类页和 C41 的手工接口仍可用；默认骨架不含替用户编造的练习。按现有 `--config` 写 `slides`：

- `cards` 或 `process` 的一项可加全稿唯一的 `evidenceId`，如 `hours`。将该项 `body` 写成可展示的短原句。正文每页 1–4 项，`closing` 最多 3 项；超出须拆页，不静默丢弃。
- 后页 `type: "judgement"`，给出 `title`、非空 `questions`，可设布尔 `randomize`（默认 false；此页每轮走完全部题）。每题需页内唯一字符串 `id`、知识点 `topic`、问题 `prompt`、三个互异的文本 `options`、正确项下标 `answer`（整数 0–2）和非空解析 `explanation`。题目用 `evidenceId` 指向前述项；作答后带出原句和过滤首页后的实际页码。无引用的独立练习也能运行。
- 有可核验原文时，在创建或重建命令上加 `--manuscript <文件>`。只读本地 UTF-8（可带 BOM）纯文本/Markdown 原文；要求至少一张判断页、每题都有引用、每个带标识的卡片正文能连续匹配原稿。只归一化空白，不解析 Markdown 或 OCR；数字相邻时不截取局部数字。失败时改正引用或拆分原句，不用删除校验参数来掩盖问题。**不验证推理、单位含义或题目正确性**，仍须核对前后文与原图。
- 原稿不会作为输入文件复制到新目录；`deck.json`、题目答案和卡片原句均随包可读，不是保密考试。普通重建只校验结构与引用；每次需校对原文都显式传参。不要在服务目录放私人材料。新建失败不会占用输出路径，不覆盖旧稿。仓库合成样例：`tests/fixtures/reading-room.json`、同名 `.md`。

## C45｜舞台外的阅读与答题

运行源：`assets/styles/ocean/template.html`、`deck.js`、`theme.css`。C42 底栏据实占高，不缩小触控按钮；页脚从 1 计数，`?page=` 仍从 0 开始。只对短标题等渐进使用均衡换行，不改变字号和固定舞台。非当前页与待揭示项同步 inert 和 aria-hidden；普通演示键不拦截组合键、输入法和控件。

底栏可打开原生对话框查看本页大字（粒子开场提供跳过），只取已揭示文案，可继续逐项。判断页把同一个答题区域移入对话框，用完归位，不复制监听器或答案状态。关闭/Esc 还焦点；控件区 Esc 返回舞台。题目提交锁定，文字解释并可重玩；切页保留，重玩或刷新清空。业务自定义组件应另做可读版和键盘路径。

## C46｜实测排版与修订循环

仓库根 `scripts/qa_deck.cjs` 调用 `scripts/measure_layout.cjs`，验证 C18/C36。字体就绪、逐项动画稳定后在三个视口逐页检查；用文字范围、滚动尺寸和已知内容区域矩形交叉核对。失败退出非零，`.qa/<稿名>/report.json` 中 `layout` 指出原配置 `slide` 下标、实际 `page` 下标（均从 0 开始）、视口、阶段、字段、必要时题号及截图文件。例：`slide: 3` 配 `items[1].body` 表示改 `slides[3].items[1].body`。

先看截图，再改配置/模板或拆页、重建、重跑。题目有溢出就缩短或拆开场景，保持证据原意。检测只覆盖已知内容容器，不推断素材语义、动景对比度、任意自定义布局或真实读屏体验。完整回归入口：`python tests/browser_regression.py`；仅在本地处理 QA 截图和报告。

## C47｜同一文稿、多种可运行构图

[new_deck.py](../scripts/new_deck.py) 从 registry 取运行目录，只为 `engine: "studio"` 路由至 [studio_pack.py](../scripts/studio_pack.py)。无配置且无 `--lab` 时读该风格自带的八页示例。有配置时只用本次文稿、显式引用的本地图片、所选品牌与媒体；不回退样图。给定 `--art none` 连同观察点和分镜图一并移除（光箱例外，见 C60）。Logo 空字符串留白，默认沿用方寸。默认简洁封面；粒子需在导出时选择，按需打入模块和 Three.js；相机的独立依赖见 C53。视频只占一个封面，须有海报。专属海洋/船模仍走旧入口。

打包器先核对旧舞台的四个输入指纹，再取证据编译器、控制区和导航，移除船模加载、增加目录和动效入口；旧海洋运行源不改。图稿用自己的生成器重建。非粒子模板支持本地文件播放；正式验收仍按 C18、C36 独立 HTTP 断外网测试。完整流程见[视觉工作台](studio-workflow.md)。

## C48｜图版、实拍分镜与同尺图表

编译源 [assets/studio/build_deck.py](../assets/studio/build_deck.py)；[基础版式](../assets/studio/base.css) + [参数图形](../assets/studio/motifs.py) + 各风格的 `profile.json` / `skin.css`。固定舞台中只换排版语法，不按手机宽度改字号。标题、说明、来源与数值始终为文本，图片不得整页代替 HTML。

- `cover / chapter / cards / process / judgement / closing` 延续 C44 数据；Studio 的提纲和步骤需有标题及正文，先显示名称，再逐项显示解释。可选 `eyebrow` 是短页眉，`display` 仅用于封面、讲图、收束的短外文大字。实际布局先看截图。
- `images` 以小写英文开头的 ID 为键（最多 48 位，再允许数字、下划线、短横线），值为本地 `src`、非空 `alt` 和可选 `focus`。只收本目录内 PNG/JPEG/WebP，复制时去掉原文件名；不取远程图。已使用图像的像素及元数据仍随包，应先清理敏感信息。`cover / plate / closing` 可用 `image` 引用 ID；步骤页每项全配图才启用连续分镜，各项可独立定义取景 `focus`。
- `plate` 要有 `title / body`，可加短 `caption`、`image`、`points`（C50）。无图时绘制本风格矢量图案而不是空白框。
- `chart` 要有 `title / unit / source / rows`，每行 `label / value`。2–5 个有限非负数，共同从零开始。`max` 默认取最大值、必须正且覆盖全组；全零时显式给正上限。`highlight` 为零基行号，默认第一个最大项。相同数据既生成条长也生成文字；负数、双轴、混合单位应另做图，不能取绝对值硬套。

验图时 C46 的 `baseline` 表示条或柱的零点被挤开，先查标签换行与绘图区是否独立。`proportion` 表示实际长度与 CSS 申明比例不符；检查绘图轴向、单位和最小尺寸。两者均不能替代原始数字与出处核对。

## C49｜可打断、可定位的动效

[motion.js](../assets/studio/motion.js) 为实现真源，[recipes.json](../assets/studio/recipes.json) 给出每个 ID 的意图与可复用指令。单页 `motion` 优先于整稿，再回退到风格页型映射；`tempo` 是 0.5–2 的倍速，默认 1。兼容性和适用对象见[动效手册](motion-cookbook.md)。没有匹配的对象就不播放对应特效，不能把动效名称当生成模型或平台 API。

监听已有舞台激活与步数，不接管翻页键；只对已出现的内容播放。静态样式始终是终点。切页取消上次 WAAPI 效果，非活动页不留镜头过渡。底栏重播不重置题目或显示隐藏答案。程序可调用 `window.FangcunMotion.replay()`、`seek(0…1)`、`finish()`、`status()`，只针对当前舞台入场，不控制外部视频或粒子。无 WAAPI、系统减弱或手动减弱时直接显示终态；独立粒子序章仍可跳过。

## C50｜讲图观察点与大字读图

图片坐标按**原图**左上为 [0,0]、右下为 [100,100]，不是浏览器像素。无点时按图的 `focus` 单次放大；多点用 1–3 个 `{label,focus,zoom,note}`。每个 `focus` 两个 0–100 的数，`zoom` 为 1.2–3.5（默认 2）。先按原始比例建立完整画幅，平移限制到可见窗边缘，不能只放大已裁切的缩略图。放大、选点、回全图都不触发翻页。

同一脚本在大字对话框呈现未裁切全图与观察点，保持选择同步。观察点是讲解辅助，不代替游戏。定稿后重新在目标图上读位置；不得沿用参考图坐标或仅凭生成提示词写出没出现的物件。

## C51｜离线动效图谱

[create_gallery.py](../scripts/create_gallery.py) 将所选 Studio 目录导出到新路径并写本地目录数据。`--styles` 可挑选和排序，`--config` 用同稿比较，图谱不播放可选粒子；`--manuscript` 需配合配置。无配置的图谱提供原始示意图提示词，有配置或禁图时不加入这些词。图谱内[控制脚本](../assets/atlas/atlas.js)与子页只交换页号、配方与时间状态，限定消息来源和窗口；不读取文件系统或连接模型。本地文件模式校验父子窗口，正式验收仍用本机 HTTP。

动效选择只改预览页，不自动改文件。可复制设计指令，由已有 Agent 将所选数据写入本题配置并单独重建。每个子文件夹均可移出独立使用。按 C43 保留许可及对应源；严禁把个人对照图谱当公共样例。回归见 `tests/test_studio.py`、`tests/atlas_regression.cjs` 和 C46。

## C52｜按需互动板与生命周期

入口沿用 C47。正式 `--config` 的可见页设 `type: "lab"`，`lab` 从 camera / circuit / mirror / match / layers 选，`title` 一行不超过 7 个全角字，可加短 `eyebrow`。允许同种多页。只想独立试用时用 `--lab` 后接一个或多个不重复的名字，顺序即页序，与 `--config` 互斥。默认从实验开始，非实验题材不自动带样板。示例真源：[collection.json](../assets/labs/collection.json)，创作指令：[recipes.json](../assets/labs/recipes.json)。

[lab_pack.py](../scripts/lab_pack.py) 复制所选机制到独立包；[lab_pages.py](../assets/labs/lab_pages.py) 校验并编译允许的运行参数；[lab.js](../assets/labs/lab.js) 与 [lab.css](../assets/labs/lab.css) 管测量、输入、状态播报和活动生命周期。自定义标签、反馈作为文本插入。完整配置随包，白名单不是替用户过滤私人稿件。已导出的包可改本页参数后重建；增加未带的机制须从入口重新导出。

实验区域标记 `data-interactive`，拖动采用指针捕获；失焦、切页、取消时放开。放大操作移动原节点，不克隆，也不按手机宽度重排演示舞台。控件操作不推进页面。已完成的步骤留在当前浏览器页，临时选择可取消，刷新不持久化。隐藏页停止绘制；减弱动效跳过装饰过渡，不取消状态变化。

## C53｜概念机的拆、装和光圈

[camera-model.js](../assets/labs/camera-model.js) 从几何、程序纹理和灯光建机身、后镜组、光圈、调节环、前镜组。用同一姿态做绘制与拾取。[camera.js](../assets/labs/camera.js) 支持可逆拆分、拖转、点选、沿实际投影光轴拖回及按名装配。内层未就位时外件受阻；放开后只有正确部件且进度达到 62% 才吸附。整机的橙色快门通往 C59。装配顺序是本概念机的讲解约定，不得作真实拆机指导。

`targetStop` 为 4 / 5.6 / 8（默认）/ 11 / 16。整档近似，固定光照、焦距与快门，光圈每收一档进光减半。镜片和叶片作示意，不是光学追迹。C52 打包器核对现有 Three.js 两个模块的指纹，仅适配导入导出为本地经典脚本，附 MIT 原文。无 WebGL2 或丢失上下文时同状态切到可操作的 Canvas 结构图，不把后备等同于三维渲染。

## C54｜接线、吸附与定阻回路

[cables.js](../assets/labs/cables.js) 按真实端点与 SVG 逆变换定位，拖到近处吸附，点两端同样成立。[circuit.js](../assets/labs/circuit.js) 六个单插端口，用导线、灯泡和开关实际构图，从正极搜至负极。无通路即断路；绕过负载则虚拟保护；经灯不经开关可亮但不达标；受开关控制并达到目标电压才成功。接反线头或调整连接次序不影响判定。亮度、电流方向、实物图与符号图共享状态；保留最近 32 次接线变化。

`resistance` 为 10–100 的整数 Ω（默认 12）；`startVolts`、`targetVolts` 为 1–9 的整数 V（默认 3、6）。目标电流由目标电压与电阻导出；按 I=U/R、P=UI 计算后显示两位小数。灯泡作定阻近似，保护模拟切断电源。不是多支路求解器、真实灯丝温度模型或实物接线教程。

## C55｜镜面测角与光路记录

[mirror.js](../assets/labs/mirror.js) 水平入射，镜面倾角 θ 在 8°–82°；出射方向相对水平为 2θ，入射角和反射角相对法线均为 90°−θ。转金色旋钮或移动滑杆，偏差不超过 2° 时允许记录，保留实际光路，可撤回。可选 `targets` 是 1–4 个按命中顺序排列的出射方向：20–160 内的偶整数，两两至少相差 16°。

## C56｜可换题的双向连线

[match.js](../assets/labs/match.js) 的 `pairs` 必须是 3–4 组一一对应的 `left / right / note`，分别最多 7、8、38 个全角字。左右列各自不重名。另给不超过 38 字的 `conclusion`。从任意一侧拖连或点选；错线与正确线用虚实区分，说明来自相应关系。连好后可回看、撤回或重玩换位；不是字符串相似性判分。配对依据由作者核实，C44 原文校对仍只核对其规定的文字证据。

## C57｜工坊、放大操作与回归

默认 C51 图谱含 signal 且未传内容配置时先开工坊。加 `--no-labs` 仅跳过独立示例，或以 `?view=styles` 先看版式。`--config` 不注入无关样板、图片和生图词。真实页面仍可使用配置中声明的机制。工坊和版式预览分用两个子窗口；暂停隐藏视图，不把关卡内容作为消息发给父页。回到同一工坊保留进度；切换不同风格或单独播放是重新加载。

标准 QA 调用 `scripts/qa_labs.cjs` 做实际操作和布局复核；完整样例另跑 `tests/lab_regression.cjs`。回路可用 `tests/test_lab_network.cjs` 做独立枚举。导出、异常输入、依赖和隐私边界见 `tests/test_labs.py`。全流程见[工坊](interactive-studio.md)与[验收](qa-checklist.md)。

## C58｜从讲图切换到图中寻证

在 C50 的 2–3 个观察点上添加 `target`，含非空 `question`、两项百分比 `radius`（每项 4–26），可选 `center`（默认该点的 focus）及 `feedback`（默认该点的 note）。[inspect.js](../assets/studio/inspect.js) 在未裁切原图上检验椭圆内命中，按压拖动放大、松开核对，或用方向键 / Shift 加速和回车。错位只给相对方向，成功才给解释，可重来。普通观察点不自动变题。禁用图像时观察点与题一并移除。范围必须由人确认，不能声称坐标验证就证明事实。

## C59｜快门试拍与等曝光

[meter.js](../assets/labs/meter.js) 用同一张本地图片对照 A、B。C53 页面可用 C48 的 `image` 指向一张授权样片，无图退回色阶测试图。基准 f/4、1/2000 s。固定场景和 ISO，B 快门从 1/2000 s 每档加倍至 1/125 s；相对曝光量为 2 的「快门延长档数减光圈收小档数」次方。不同档位同曝光才算达成。分界线可拖、点、键盘微调。亮度仅作中间调近似，不模拟景深、动态模糊、噪声或相机的色调映射；不申请摄像头、不保存文件。

## C60｜透明画片、错序遮挡与视差

[layers.js](../assets/labs/layers.js) 与 [layers.css](../assets/labs/layers.css) 将三张本地图作为独立薄片。给 `goal`（最多 36 字）、`conclusion`（最多 38 字）、`planes`（底→中→表，恰好三项）。每项给唯一 `name`（最多 5 字）、唯一 `image` ID、`note`（最多 38 字）。3:2 画幅；可选 `box` 为左、上、宽、高的百分比，默认满幅，每边至少 10%，不得越界。底片满幅，中片和表片需带 alpha 通道的灰度或 RGBA PNG。按框尺寸铺图，注意保持图像比例、外缘出血和真实交叠。导出只检查通道，不保证透明内容或遮挡正确。

拆开后拖换或点两片互换，合上按用户当前次序叠图，找第一对逆序提示。视点左右移动时，按所处位置应用相反方向的 1%、4%、8% 最大位移，供比较视差，不是实测深度或自动三维重建。默认图谱禁图会跳过光箱，正式光箱稿禁图会报错，不悄悄丢玩法。
