// Pass directly to page.evaluate after fonts load and the active build settles.
// Compare transformed rectangles in viewport pixels, scroll sizes in stage pixels.
module.exports = function measureLayout() {
  const slide = document.querySelector('.slide.active');
  if (!slide) return [{ kind: 'missing', field: 'slide' }];
  const stage = slide.getBoundingClientRect();
  if (!stage.width || !stage.height) return [{ kind: 'hidden', field: 'slide' }];
  const epsilon = 2 * stage.width / slide.offsetWidth;
  const issues = [], top = [], range = document.createRange();
  const outside = (r, box) => r.left < box.left - epsilon || r.right > box.right + epsilon ||
    r.top < box.top - epsilon || r.bottom > box.bottom + epsilon;

  function check(el, field, peers = top, bounds = stage) {
    if (!el || (!el.matches('img') && !el.textContent.trim())) return;
    const r = el.getBoundingClientRect(), style = getComputedStyle(el);
    if (!r.width || !r.height || style.visibility === 'hidden' || style.opacity === '0') return;
    if (outside(r, bounds)) issues.push({ kind: 'outside', field });
    for (const other of peers) {
      const dx = Math.min(r.right, other.r.right) - Math.max(r.left, other.r.left);
      const dy = Math.min(r.bottom, other.r.bottom) - Math.max(r.top, other.r.top);
      if (dx > epsilon && dy > epsilon) issues.push({ kind: 'overlap', field, with: other.field });
    }
    peers.push({ r, field });

    // A grid may fit while text inside it is clipped. Attribute a bad text run
    // to the input field, without putting slide copy into the diagnostic.
    const panel = el.matches('.content-card,.closing-actions > div,[data-layout-box],[data-check=rows],.statement,button,[data-lab-zone],.lab-rail > *');
    const clipped = new Set();
    if (!el.matches('.judge-board')) {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.data.trim()) continue;
        const parent = node.parentElement;
        if (parent.closest('svg[aria-hidden=true],[hidden]')) continue;
        const button = parent.closest('button');
        const box = button ? button.getBoundingClientRect() : panel ? r : bounds;
        range.selectNodeContents(node);
        const text = range.getBoundingClientRect();
        if (!text.width || !text.height || !outside(text, box)) continue;
        let key = field;
        if (el.matches('.content-card,.closing-actions > div')) {
          if (parent.matches('p')) key += '.body';
          if (parent.matches('h3,b')) key += '.title';
        }
        if (button?.matches('[data-choice]')) key += '[' + [...el.querySelectorAll('[data-choice]')].indexOf(button) + ']';
        clipped.add(key);
      }
    }
    // Short line-heights can give headings taller font metrics than line boxes;
    // only enforce vertical scroll bounds on containers with a real height budget.
    if (!clipped.size && (el.scrollWidth > el.clientWidth + 2 ||
        ((panel || el.matches('.judge-board')) && el.scrollHeight > el.clientHeight + 2))) {
      clipped.add(field);
    }
    for (const key of clipped) issues.push({ kind: 'overflow', field: key });
  }

  // Exclude scenery, particle frames and carrier art, which intentionally layer.
  for (const [selector, field] of [
    ['.brand', 'logo'], ['.folio', 'folio'], ['.build-progress', 'progress'],
    ['.opening-copy h1,.cover-copy h1,.chapter-copy h2,.closing-copy h2,.page-title', 'title'],
    ['.opening-copy p,.chapter-copy p,.eyebrow', 'eyebrow'],
    ['.opening-hint', 'hint'], ['.opening-skip', 'skip'], ['.cover-next', 'next'],
    ['.subtitle', 'subtitle'], ['.chapter-no', 'number'], ['.chapter-tech-note', 'goal'],
    ['.statement,.closing-line', 'conclusion'], ['.judge-board', 'judgement']
  ]) check(slide.querySelector(selector), field);
  slide.querySelectorAll('.content-card,.closing-actions > div').forEach((card, index) =>
    check(card, 'items[' + index + ']'));
  for (const element of slide.querySelectorAll('[data-check],.focus-switch')) {
    check(element, element.dataset.check || 'focus');
  }
  for (const zone of slide.querySelectorAll('[data-lab-zone]')) {
    const field = 'lab.' + zone.dataset.labZone;
    check(zone, field);
    const stack = [];
    for (const [i, part] of [...zone.children].entries()) {
      if (!part.matches('.lab-work')) check(part, field + '[' + i + ']', stack, zone.getBoundingClientRect());
    }
  }
  // A wrapped label must not shift a column's zero plane. Use authored sizes
  // for the ratios: skewed lane edges can change the transformed bounding box.
  let zero;
  slide.querySelectorAll('.bars .track').forEach((track, index) => {
    const fill = track.querySelector('.fill');
    const style = getComputedStyle(fill);
    const vertical = style.getPropertyValue('--axis').trim() === 'y';
    const field = 'rows[' + index + '].value';
    const r = track.getBoundingClientRect(), origin = vertical ? r.bottom : r.left;
    if (zero === undefined) zero = origin;
    if (Math.abs(zero-origin) > epsilon) issues.push({kind:'baseline',field});
    const side = vertical ? 'offsetHeight' : 'offsetWidth';
    const share = parseFloat(style.getPropertyValue('--share'))/100;
    if (!Number.isFinite(share) || Math.abs(fill[side]-track[side]*share) > 1) {
      issues.push({kind:'proportion',field});
    }
  });

  const board = slide.querySelector('.judge-board');
  if (board) {
    const zones = [], names = ['status', 'prompt', 'options', 'feedback', 'actions'];
    board.querySelectorAll('[data-layout-box]').forEach((box, index) => {
      const name = box.dataset.layoutBox;
      check(box, 'judgement.' + (names.includes(name) ? name : 'boxes[' + index + ']'),
        zones, board.getBoundingClientRect());
    });
  }
  return issues;
};
