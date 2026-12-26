/* C52 — pages own a live board, independent of navigation, motion, zoom or question state. */
(() => {
  'use strict';
  const factories = new Map();
  const register = (key, create) => factories.set(key, create);
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
  const point = (event, element) => {
    const r = element.getBoundingClientRect();
    return [(event.clientX - r.left) / r.width, (event.clientY - r.top) / r.height];
  };
  function listen(board) {
    const find = sel => board.querySelector(sel);
    const range = (key, value, label) => {
      const input = find('[data-dial=' + key + ']');
      input.value = value;
      input.setAttribute('aria-valuetext', label);
      input.style.setProperty('--pos', 100 * (input.valueAsNumber - input.min) / (input.max - input.min) + '%');
      find('[data-value=' + key + ']').textContent = label;
    };
    const msg = (title, note, phase = 'ready') => {
      board.dataset.phase = phase;
      find('.lab-result b').textContent = title;
      find('.lab-result span').textContent = note;
    };
    const slide = board.closest('.slide');
    const visible = () => !document.hidden && !document.documentElement.hasAttribute('data-parked') &&
      slide.classList.contains('active');
    const calm = () => document.documentElement.hasAttribute('data-calm') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cancels = new Set();
    let live = false;
    // Pointer capture keeps release/cancel local when the user leaves a tiny control.
    function gesture(el, callbacks) {
      let held;
      const cancel = () => {
        if (!held) return;
        const id = held.id;
        held = null;
        if (el.hasPointerCapture(id)) el.releasePointerCapture(id);
        callbacks.cancel?.();
      };
      cancels.add(cancel);
      el.addEventListener('pointerdown', e => {
        if (held || e.button !== 0 || !e.isPrimary || !visible()) return;
        if (callbacks.down?.(e) === false) return;
        held = { id:e.pointerId, x:e.clientX, y:e.clientY, moved:false };
        el.setPointerCapture(e.pointerId);
      });
      el.addEventListener('pointermove', e => {
        if (!held || held.id !== e.pointerId) return;
        const dx = e.clientX - held.x, dy = e.clientY - held.y;
        held.moved ||= Math.hypot(dx, dy) > 5;
        if (held.moved) callbacks.move(e, dx, dy);
      });
      el.addEventListener('pointerup', e => {
        if (!held || held.id !== e.pointerId) return;
        const moved = held.moved;
        held = null;
        callbacks.up(e, moved);
      });
      for (const type of ['lostpointercapture','pointercancel']) {
        el.addEventListener(type, e => { if (e.pointerId === held?.id) cancel(); });
      }
      return cancel;
    }
    const cancel = () => cancels.forEach(fn => fn());
    const lab = factories.get(board.dataset.lab)({
      board, find, msg, range, gesture, visible, calm, point, clamp, options:JSON.parse(board.dataset.options)
    });
    // A canvas or SVG gesture need not focus the element it captures.
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && live) { cancel(); lab.cancel?.(); }
    });
    window.addEventListener('blur', cancel);
    function sync() {
      if (visible() !== live) {
        live = !live;
        board.toggleAttribute('data-live', live);
        if (!live) { cancel(); lab.cancel?.(); }
        lab.activate?.(live);
      }
      if (live) lab.preference?.();
    }
    const observation = new MutationObserver(sync);
    observation.observe(slide, {attributes:true, attributeFilter:['class']});
    observation.observe(document.documentElement, {attributes:true, attributeFilter:['data-calm','data-parked']});
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('beforeprint', () => lab.print?.());
    sync();
    board.dataset.ready = 'true';
  }
  window.FangcunLabs = { register };
  document.addEventListener('DOMContentLoaded', () => {
    for (const board of document.querySelectorAll('.lab-board')) listen(board);
  }, {once:true});
})();
