/* Outils de dessin : calque canvas ancré sur (temps, prix), donc il suit le zoom et le déplacement. */
(function (G) {
  'use strict';
  const TG = G.TG = G.TG || {};
  const D = TG.data;
  const COL = { hline: '#ffb020', line: '#5b8cff', arrow: '#ffb020', rect: '#5b8cff', ellipse: '#b07cff', text: '#ffffff' };
  const KEY = 'tg2_draw';

  let cv, cx, store = {}, tool = null, cur = null, askText = null, onState = null, raf = 0, sig = '', dirty = true, running = false;
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { store = {}; }
  const key = () => TG.chart.sym + '|' + TG.chart.tf;
  const list = () => store[key()] || (store[key()] = []);
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }

  function tf() { return D.TFBY[TG.chart.tf].sec; }
  function t0() { return TG.chart.arr[0].time; }
  function toXY(t, p) {
    const ch = TG.chart.api; if (!ch) return null;
    const x = ch.timeScale().logicalToCoordinate((t - t0()) / tf()), y = TG.chart.main.priceToCoordinate(p);
    return x === null || y === null ? null : { x, y };
  }
  function fromXY(x, y) {
    const ch = TG.chart.api; if (!ch) return null;
    const l = ch.timeScale().coordinateToLogical(x), p = TG.chart.main.coordinateToPrice(y);
    return l === null || p === null ? null : { t: t0() + l * tf(), p };
  }

  function resize() {
    if (!cv) return;
    const pw = cv.parentNode.clientWidth, ph = cv.parentNode.clientHeight, d = Math.min(G.devicePixelRatio || 1, 3);
    cv.width = Math.max(1, Math.round(pw * d)); cv.height = Math.max(1, Math.round(ph * d));
    cx.setTransform(d, 0, 0, d, 0, 0); dirty = true;
  }

  function shape(s, preview) {
    const c = COL[s.k], a = s.a && toXY(s.a.t, s.a.p), b = s.b && toXY(s.b.t, s.b.p), w = cv.parentNode.clientWidth;
    cx.save(); cx.lineWidth = 2; cx.strokeStyle = c; cx.fillStyle = c; cx.lineCap = 'round'; cx.lineJoin = 'round';
    if (preview) cx.globalAlpha = 0.85;
    if (s.k === 'hline' && a) {
      cx.setLineDash([6, 5]); cx.beginPath(); cx.moveTo(0, a.y); cx.lineTo(w, a.y); cx.stroke(); cx.setLineDash([]);
      const txt = TG.chart.fmtP(s.a.p); cx.font = '700 11px -apple-system,sans-serif';
      const tw = cx.measureText(txt).width + 12;
      cx.fillStyle = c; rr(w - tw - 66, a.y - 10, tw, 20, 6); cx.fill(); cx.fillStyle = '#10131a'; cx.fillText(txt, w - tw - 60, a.y + 4);
    } else if ((s.k === 'line' || s.k === 'arrow') && a && b) {
      cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke();
      if (s.k === 'arrow') {
        const ang = Math.atan2(b.y - a.y, b.x - a.x), h = 13;
        cx.beginPath(); cx.moveTo(b.x, b.y); cx.lineTo(b.x - h * Math.cos(ang - .42), b.y - h * Math.sin(ang - .42)); cx.lineTo(b.x - h * Math.cos(ang + .42), b.y - h * Math.sin(ang + .42)); cx.closePath(); cx.fill();
      } else { dot(a); dot(b); }
    } else if (s.k === 'rect' && a && b) {
      cx.globalAlpha = (preview ? .85 : 1) * .16; cx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
      cx.globalAlpha = preview ? .85 : 1; cx.strokeRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    } else if (s.k === 'ellipse' && a && b) {
      const ex = (a.x + b.x) / 2, ey = (a.y + b.y) / 2, rx = Math.abs(b.x - a.x) / 2, ry = Math.abs(b.y - a.y) / 2;
      cx.beginPath(); cx.ellipse(ex, ey, Math.max(rx, .5), Math.max(ry, .5), 0, 0, 7); cx.globalAlpha = (preview ? .85 : 1) * .14; cx.fill(); cx.globalAlpha = preview ? .85 : 1; cx.stroke();
    } else if (s.k === 'text' && a) {
      cx.font = '700 15px -apple-system,sans-serif'; const tw = cx.measureText(s.x).width;
      cx.fillStyle = 'rgba(16,19,26,.75)'; rr(a.x - 6, a.y - 16, tw + 12, 24, 8); cx.fill(); cx.fillStyle = '#fff'; cx.fillText(s.x, a.x, a.y + 1);
    }
    cx.restore();
  }
  function dot(p) { cx.beginPath(); cx.arc(p.x, p.y, 3.5, 0, 7); cx.fill(); }
  function rr(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }

  function render() {
    if (!cx || !TG.chart.api) return;
    cx.clearRect(0, 0, cv.parentNode.clientWidth, cv.parentNode.clientHeight);
    list().forEach(s => shape(s, false));
    if (cur) shape(cur, true);
  }
  function signature() {
    const ch = TG.chart.api, m = TG.chart.main; if (!ch || !m) return '';
    const l = D.live[TG.chart.sym];
    return [ch.timeScale().logicalToCoordinate(0), ch.timeScale().logicalToCoordinate(100), m.priceToCoordinate(l), m.priceToCoordinate(l * 1.1), cv.parentNode.clientWidth, cv.parentNode.clientHeight].join('|');
  }
  function loop() {
    if (!running) return;
    if (list().length || cur || tool) { const s = signature(); if (dirty || s !== sig) { sig = s; dirty = false; render(); } }
    else if (dirty) { dirty = false; render(); }
    raf = requestAnimationFrame(loop);
  }

  function pos(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function down(e) {
    if (!tool) return; e.preventDefault();
    const q = pos(e), pt = fromXY(q.x, q.y); if (!pt) return;
    cv.setPointerCapture(e.pointerId);
    if (tool === 'hline') { list().push({ k: 'hline', a: pt }); finish(); return; }
    if (tool === 'text') { cur = null; const at = pt; cv.releasePointerCapture(e.pointerId); if (askText) askText(txt => { if (txt) { list().push({ k: 'text', a: at, x: txt.slice(0, 40) }); finish(); } else dirty = true; }); return; }
    cur = { k: tool, a: pt, b: pt }; dirty = true;
  }
  function move(e) { if (!cur) return; const q = pos(e), pt = fromXY(q.x, q.y); if (pt) { cur.b = pt; dirty = true; } }
  function up() {
    if (!cur) return;
    const a = toXY(cur.a.t, cur.a.p), b = toXY(cur.b.t, cur.b.p);
    if (a && b && Math.hypot(a.x - b.x, a.y - b.y) > 8) { list().push(cur); finish(); } else { cur = null; dirty = true; }
  }
  function finish() { cur = null; persist(); setTool(null); dirty = true; if (onState) onState('done'); }

  function setTool(t) {
    tool = t; cur = null; cv.classList.toggle('on', !!t); dirty = true;
    if (onState) onState(t ? 'tool' : 'idle', t);
  }

  function attach(canvas, opts) {
    cv = canvas; cx = cv.getContext('2d'); askText = opts.askText; onState = opts.onState;
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { cur = null; dirty = true; });
    if (G.ResizeObserver) new ResizeObserver(resize).observe(cv.parentNode);
    resize();
  }
  function start() { if (running) return; running = true; dirty = true; resize(); raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); tool = null; cur = null; if (cv) cv.classList.remove('on'); }
  function undo() { const l = list(); if (l.length) { l.pop(); persist(); dirty = true; } return l.length; }
  function clear() { store[key()] = []; persist(); dirty = true; }
  function count() { return list().length; }
  function refresh() { dirty = true; }

  TG.draw = { attach, start, stop, setTool, undo, clear, count, refresh, get tool() { return tool; } };
})(window);
