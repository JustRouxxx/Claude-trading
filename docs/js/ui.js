/* Petits outils d'interface : formats, mini-courbes, feuilles, notifications, animations de valeurs. */
(function (G) {
  'use strict';
  const TG = G.TG = G.TG || {};
  const D = TG.data;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const nf = {};
  function num(x, d) { const k = d; if (!nf[k]) nf[k] = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }); return nf[k].format(x); }
  const qty = x => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 4 }).format(x);
  const money = x => num(x, 2) + ' $';
  const price = (x, sym) => num(x, D.digits(x)) + ' $';
  const sgn = (x, d) => (x > 0 ? '+' : x < 0 ? '−' : '') + num(Math.abs(x), d == null ? 2 : d);
  const pct = x => sgn(x, 2) + ' %';
  const cls = x => x > 0 ? 'up' : x < 0 ? 'down' : 'mut';
  const dt = t => { const d = new Date(t * 1000); return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }) + ' · ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); };

  const ICON = {
    close: '<svg class="ico" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    plus: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    candle: '<svg class="ico" viewBox="0 0 24 24"><path d="M7 3v3M7 14v4M17 6v2M17 17v4"/><rect x="5" y="6" width="4" height="8" rx="1"/><rect x="15" y="8" width="4" height="9" rx="1"/></svg>',
    line: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 17l5-6 4 3 8-9"/></svg>',
    area: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 17l5-6 4 3 8-9v13H3z" fill="currentColor" fill-opacity=".25"/><path d="M3 17l5-6 4 3 8-9"/></svg>',
    hline: '<svg class="ico" viewBox="0 0 24 24"><path d="M3 12h18" stroke-dasharray="3 3"/></svg>',
    tline: '<svg class="ico" viewBox="0 0 24 24"><path d="M4 19L20 5"/><circle cx="4" cy="19" r="1.6" fill="currentColor"/><circle cx="20" cy="5" r="1.6" fill="currentColor"/></svg>',
    arrow: '<svg class="ico" viewBox="0 0 24 24"><path d="M5 19L19 5M10 5h9v9"/></svg>',
    rect: '<svg class="ico" viewBox="0 0 24 24"><rect x="4" y="6" width="16" height="12" rx="1.5"/></svg>',
    ellipse: '<svg class="ico" viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="9" ry="6"/></svg>',
    text: '<svg class="ico" viewBox="0 0 24 24"><path d="M5 6h14M12 6v13M9 19h6"/></svg>',
    undo: '<svg class="ico" viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/></svg>',
    trash: '<svg class="ico" viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    caret: '<svg class="ico" viewBox="0 0 24 24" style="width:12px;height:12px"><path d="M6 9l6 6 6-6"/></svg>'
  };

  /* Mini-courbe : renvoie le tracé SVG (d) pour un tableau de valeurs */
  function sparkD(v, w, h, pad) {
    pad = pad == null ? 3 : pad;
    let mn = Infinity, mx = -Infinity; v.forEach(x => { if (x < mn) mn = x; if (x > mx) mx = x; });
    const rg = (mx - mn) || 1, n = v.length - 1 || 1; let d = '';
    v.forEach((x, i) => { const px = (i / n) * w, py = pad + (1 - (x - mn) / rg) * (h - pad * 2); d += (i ? 'L' : 'M') + px.toFixed(1) + ' ' + py.toFixed(1); });
    return d;
  }
  function sparkSVG(v, w, h, up, animate, uid) {
    const c = up ? '#22c97a' : '#ef4b5b', d = sparkD(v, w, h);
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" class="spark" aria-hidden="true"><defs><linearGradient id="g' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c + '" stop-opacity=".32"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></linearGradient></defs>' +
      '<path class="sa' + (animate ? ' fade-area' : '') + '" d="' + d + 'L' + w + ' ' + h + 'L0 ' + h + 'Z" fill="url(#g' + uid + ')"/>' +
      '<path class="sl' + (animate ? ' draw-line' : '') + '" pathLength="1" d="' + d + '" fill="none" stroke="' + c + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';
  }
  function sparkUpdate(svg, v, w, h, up) {
    if (!svg) return; const c = up ? '#22c97a' : '#ef4b5b', d = sparkD(v, w, h);
    const l = svg.querySelector('.sl'), a = svg.querySelector('.sa'), st = svg.querySelectorAll('stop');
    l.setAttribute('d', d); l.setAttribute('stroke', c); a.setAttribute('d', d + 'L' + w + ' ' + h + 'L0 ' + h + 'Z');
    st.forEach(s => s.setAttribute('stop-color', c));
    if (l.classList.contains('draw-line')) { /* laisse l'animation d'entrée se terminer */ }
  }

  /* Valeur animée (compte jusqu'à la nouvelle valeur) */
  function tween(el, to, fmt, dur) {
    if (!el) return;
    const from = el._v == null ? to : el._v; el._v = to;
    if (el._raf) cancelAnimationFrame(el._raf);
    if (from === to || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = fmt(to); return; }
    const t0 = performance.now(); dur = dur || 600;
    const f = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1) el._raf = requestAnimationFrame(f); };
    el._raf = requestAnimationFrame(f);
  }
  function flash(el, dir) {
    if (!el || !dir) return; el.classList.remove('flash-up', 'flash-down'); void el.offsetWidth; el.classList.add(dir > 0 ? 'flash-up' : 'flash-down');
  }

  /* Feuilles (bottom sheets) avec glisser pour fermer */
  const host = () => $('#sheets'), scrim = () => $('#scrim');
  let cur = null;
  function openSheet(html, o) {
    o = o || {}; if (cur) closeSheet(true);
    const el = document.createElement('div'); el.className = 'sheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<div class="grab"></div>' + html; host().appendChild(el);
    cur = { el, onClose: o.onClose };
    void el.offsetWidth; el.classList.add('on'); scrim().classList.add('on');
    $$('[data-close]', el).forEach(b => b.addEventListener('click', () => closeSheet()));
    const handle = $$('.grab, .sh-head', el); let y0 = null, dy = 0, t0 = 0;
    handle.forEach(h => {
      h.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; y0 = e.clientY; dy = 0; t0 = e.timeStamp; el.classList.add('drag'); h.setPointerCapture(e.pointerId); });
      h.addEventListener('pointermove', e => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); el.style.transform = 'translateY(' + dy + 'px)'; });
      const end = e => { if (y0 == null) return; const v = dy / Math.max(1, e.timeStamp - t0); y0 = null; el.classList.remove('drag'); el.style.transform = ''; if (dy > 110 || v > 0.6) closeSheet(); };
      h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
    });
    if (o.onOpen) o.onOpen(el);
    return el;
  }
  function closeSheet(instant) {
    if (!cur) return; const c = cur; cur = null;
    scrim().classList.remove('on'); c.el.classList.remove('on'); c.el.style.pointerEvents = 'none';
    setTimeout(() => c.el.remove(), instant ? 0 : 520);
    if (c.onClose) c.onClose();
  }
  const sheetEl = () => cur && cur.el;

  /* Notifications éphémères */
  function toast(msg, kind) {
    const box = $('#toasts'), t = document.createElement('div');
    t.className = 'toast glass ' + (kind || 'ok'); t.textContent = msg; box.appendChild(t);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, 2600);
  }

  /* Contrôle segmenté avec pastille animée */
  function seg(root, labels, idx, onPick) {
    root.className = 'seg'; root.innerHTML = '<div class="thumb"></div>' + labels.map((l, i) => '<button data-i="' + i + '"' + (i === idx ? ' class="on"' : '') + '>' + l + '</button>').join('');
    const th = $('.thumb', root), place = i => { const b = root.children[i + 1]; th.style.width = b.offsetWidth + 'px'; th.style.transform = 'translateX(' + (b.offsetLeft - 4) + 'px)'; };
    requestAnimationFrame(() => place(idx));
    root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; $$('button', root).forEach(x => x.classList.toggle('on', x === b)); place(i); onPick(i); });
  }

  TG.ui = { $, $$, esc, num, qty, money, price, sgn, pct, cls, dt, ICON, sparkSVG, sparkUpdate, sparkD, tween, flash, openSheet, closeSheet, sheetEl, toast, seg };
})(window);
