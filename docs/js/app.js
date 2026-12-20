/* Application : écrans, navigation, ordres simulés, portefeuille, réglages. */
(function (G) {
  'use strict';
  const TG = G.TG, D = TG.data, P = TG.pf, U = TG.ui, C = TG.chart, DR = TG.draw, L = G.LightweightCharts;
  const { $, $$, esc, ICON } = U;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };

  D.init();

  /* ---------- État ---------- */
  let list = store.get('tg2_list', null);
  if (!Array.isArray(list)) { const old = store.get('list', null); list = Array.isArray(old) ? old : ['NVDA', 'GOOGL', 'XAU', 'BTC']; }
  list = list.filter(s => D.BY[s]);
  let tab = 'markets', chartOpen = false, curSym = null, curTf = store.get('tg2_tf', '15m');
  if (!D.TFBY[curTf]) curTf = '15m';
  let pfTab = 0, orderCtx = null, lastEqLen = -1;
  const dayNum = Math.floor(Date.now() / 86400000);
  const newsOf = s => { const n = D.BY[s].news; return n[(D.hash(s) + dayNum) % n.length]; };
  const chip = x => '<span class="chip ' + U.cls(x) + ' num">' + U.pct(x) + '</span>';

  /* ---------- Fond ---------- */
  let bg = store.get('tg2_bg', null) || store.get('bg', { t: 'c', v: '#05060a' });
  if (bg.t === 'c' && bg.v === '#000000') bg = { t: 'c', v: '#05060a' };
  let dim = store.get('tg2_dim', 0.25);
  function applyBg() {
    const el = $('#bg');
    if (bg.t === 'i') { el.style.backgroundImage = 'url("' + bg.v + '")'; el.style.backgroundColor = '#05060a'; }
    else { el.style.backgroundImage = 'none'; el.style.backgroundColor = bg.v; }
    el.style.setProperty('--dim-bg', bg.t === 'i' ? dim : 0);
    $('meta[name=theme-color]').setAttribute('content', bg.t === 'c' ? bg.v : '#05060a');
  }

  /* ---------- Onglets ---------- */
  const TABS = ['markets', 'portfolio', 'settings'];
  function setTab(t, instant) {
    tab = t;
    $$('.screen').forEach(s => s.classList.toggle('on', s.id === 's-' + t));
    $$('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
    $('#tabpill').style.transform = 'translateX(' + TABS.indexOf(t) * 98 + 'px)';
    if (t === 'markets') renderMarkets(); else if (t === 'portfolio') renderPortfolio(); else renderSettings();
    const sc = $('#s-' + t + ' .scroll'); if (sc && !instant) sc.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' });
  }
  $$('#tabbar button').forEach(b => b.addEventListener('click', () => { if (b.dataset.tab !== tab) setTab(b.dataset.tab); }));

  /* ---------- Marchés ---------- */
  function tickerHTML() {
    const one = list.map(s => { const c = D.change(s); return '<span data-t="' + s + '"><b>' + s + '</b><i class="num tp" style="font-style:normal">' + U.price(D.live[s]) + '</i><small class="tc num ' + U.cls(c.pct) + '">' + U.pct(c.pct) + '</small></span>'; }).join('');
    return one + one;
  }
  function rowHTML(s, i) {
    const a = D.BY[s], c = D.change(s);
    return '<button class="mrow card in" style="animation-delay:' + i * 45 + 'ms" data-s="' + s + '" aria-label="Ouvrir le graphique de ' + esc(a.n) + '">' +
      '<div class="badge" style="--c:' + a.c + '">' + s.slice(0, 4) + '</div>' +
      '<div class="mid"><b>' + esc(a.n) + '</b><small>' + s + '</small></div>' +
      '<div class="sp">' + U.sparkSVG(D.spark[s], 74, 34, c.pct >= 0, true, 'm' + s) + '</div>' +
      '<div class="end"><b class="num rp">' + U.price(D.live[s]) + '</b>' + '<span class="chip rc ' + U.cls(c.pct) + ' num">' + U.pct(c.pct) + '</span></div>' +
      '<div class="nw">' + esc(newsOf(s)) + '</div></button>';
  }
  function eqVals() { return P.state.eq.slice(-60).map(p => p.v); }
  function heroSpark() {
    const v = eqVals(); if (v.length < 2) return '';
    const up = v[v.length - 1] >= v[0]; return U.sparkSVG(v, 200, 60, up, false, 'hero');
  }
  function renderMarkets() {
    const total = P.total(D.live), pnl = P.r2(total - P.START);
    $('#markets').innerHTML =
      '<div class="top"><h1>Marchés</h1><button class="round glass press" id="m-edit" aria-label="Modifier la liste">' + ICON.plus + '</button></div>' +
      (list.length ? '<div class="ticker glass in"><div class="track" id="trk">' + tickerHTML() + '</div></div>' : '') +
      '<div class="card hero in" id="hero"><div class="lbl">Portefeuille <span class="badge-fict">DONNÉES FICTIVES</span></div>' +
      '<div class="big num" id="h-total">' + U.money(total) + '</div>' +
      '<div class="sub"><span class="num ' + U.cls(pnl) + '" id="h-pnl">' + U.sgn(pnl) + ' $ (' + U.pct(pnl / P.START * 100) + ')</span><span class="mut">depuis le départ</span></div>' +
      '<div id="h-spark">' + heroSpark() + '</div></div>' +
      '<div class="sec"><span>Mes actions suivies</span><span>' + list.length + '</span></div>' +
      (list.length ? '<div class="list" id="rows">' + list.map(rowHTML).join('') + '</div>' : '<div class="card empty">Aucune action suivie pour le moment.<br>Appuie sur + pour en ajouter.</div>') +
      '<p class="note" style="margin-top:14px">Tous les prix sont simulés. Aucune donnée réelle, aucun argent réel.</p>';
    $('#h-total')._v = total;
    $('#m-edit').addEventListener('click', openListSheet);
    $$('.mrow').forEach(r => r.addEventListener('click', () => openChart(r.dataset.s, r)));
    lastEqLen = P.state.eq.length;
  }
  function tickMarkets(moved) {
    list.forEach(s => {
      const m = moved[s], c = D.change(s), r = $('.mrow[data-s="' + s + '"]');
      if (r) {
        const rp = $('.rp', r), rc = $('.rc', r);
        rp.textContent = U.price(m.price); U.flash(rp, m.price - m.prev);
        rc.textContent = U.pct(c.pct); rc.className = 'chip rc num ' + U.cls(c.pct);
        U.sparkUpdate($('.spark', r), D.spark[s], 74, 34, c.pct >= 0);
      }
      $$('[data-t="' + s + '"]').forEach(t => { $('.tp', t).textContent = U.price(m.price); const tc = $('.tc', t); tc.textContent = U.pct(c.pct); tc.className = 'tc num ' + U.cls(c.pct); });
    });
    const total = P.total(D.live), pnl = P.r2(total - P.START);
    U.tween($('#h-total'), total, U.money, 500);
    const hp = $('#h-pnl'); if (hp) { hp.textContent = U.sgn(pnl) + ' $ (' + U.pct(pnl / P.START * 100) + ')'; hp.className = 'num ' + U.cls(pnl); }
    if (P.state.eq.length !== lastEqLen) { lastEqLen = P.state.eq.length; $('#h-spark').innerHTML = heroSpark(); }
  }

  /* Feuille : modifier la liste suivie */
  function openListSheet() {
    const items = D.ASSETS.map(a => '<div class="item"><div class="badge" style="--c:' + a.c + ';width:38px;height:38px;border-radius:12px;font-size:11px">' + a.s.slice(0, 4) + '</div><div class="mid"><b>' + esc(a.n) + '</b><small class="mut" style="display:block;font-size:12px">' + a.s + '</small></div>' +
      '<button class="sw" role="switch" data-s="' + a.s + '" aria-label="Suivre ' + esc(a.n) + '" aria-checked="' + list.includes(a.s) + '"></button></div>').join('');
    U.openSheet('<div class="sh-head"><h3>Mes actions suivies</h3><button data-close aria-label="Fermer">' + ICON.close + '</button></div>' + items, {
      onOpen(el) {
        $$('.sw', el).forEach(b => b.addEventListener('click', () => {
          const s = b.dataset.s, on = b.getAttribute('aria-checked') !== 'true';
          b.setAttribute('aria-checked', on);
          list = on ? D.ASSETS.map(a => a.s).filter(x => x === s || list.includes(x)) : list.filter(x => x !== s);
          store.set('tg2_list', list);
        }));
      }, onClose() { if (tab === 'markets') renderMarkets(); }
    });
  }

  /* ---------- Écran graphique ---------- */
  const chartEl = $('#s-chart');
  let drawAttached = false;
  function headerUpdate(flashDir) {
    const p = D.live[curSym], c = D.change(curSym);
    const t1 = $('#ch-price'); t1.innerHTML = '<span class="mut" style="font-weight:700">' + curSym + '</span> ' + U.price(p);
    if (flashDir) { t1.style.color = flashDir > 0 ? 'var(--up)' : 'var(--down)'; clearTimeout(t1._t); t1._t = setTimeout(() => t1.style.color = '', 450); }
    const t2 = $('#ch-chg'); t2.className = 't2 num ' + U.cls(c.abs); t2.textContent = 'Aujourd\'hui ' + U.sgn(c.abs, p >= 1000 ? 0 : D.digits(p)) + ' (' + U.pct(c.pct) + ')';
  }
  function toolbarUpdate() {
    $('#ch-tf').innerHTML = D.TFBY[curTf].k.replace('1M', '1 mois') + ' ' + ICON.caret;
    $('#ch-type').innerHTML = ICON[C.type === 'candle' ? 'candle' : C.type === 'line' ? 'line' : 'area'];
    $('#ch-draw').style.color = DR.count() ? 'var(--amber)' : '';
  }
  function ohlc(p, d) {
    const el = $('#ohlc'), a = C.arr; let c = d && d.close != null ? d : (d && d.value != null ? { close: d.value } : null), v = null;
    if (!p) c = a[a.length - 1];
    if (!c) { el.textContent = ''; return; }
    const f = x => U.num(x, D.digits(x));
    if (p) { const bar = a.find(x => x.time === p.time); if (bar) v = bar.vol; }
    el.textContent = (c.open != null ? 'O ' + f(c.open) + '  H ' + f(c.high) + '  B ' + f(c.low) + '  ' : '') + 'C ' + f(c.close) + (v != null ? '  Vol ' + C.volTxt(v) : '');
  }
  function reveal() {
    const b = $('#chartbox'); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    b.animate([{ clipPath: 'inset(0 100% 0 0)', opacity: .4 }, { clipPath: 'inset(0 0 0 0)', opacity: 1 }], { duration: 950, easing: 'cubic-bezier(.22,1,.36,1)' });
  }
  function openChart(sym, from) {
    if (chartOpen) return;
    chartOpen = true; curSym = sym; closeDrawUI();
    chartEl.hidden = false;
    headerUpdate(); C.open($('#chartbox'), sym, curTf); toolbarUpdate(); ohlc(null, null);
    C.onCross = ohlc;
    if (!drawAttached) {
      drawAttached = true;
      DR.attach($('#drawcv'), { askText: askText, onState: drawState });
    }
    DR.start();
    history.pushState({ c: 1 }, '');
    const W = G.innerWidth, H = G.innerHeight;
    if (from && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const r = from.getBoundingClientRect();
      chartEl.animate([
        { transform: 'translate(' + (r.left + r.width / 2 - W / 2) + 'px,' + (r.top + r.height / 2 - H / 2) + 'px) scale(' + r.width / W + ',' + r.height / H + ')', opacity: 0, borderRadius: '40px' },
        { transform: 'none', opacity: 1, borderRadius: '0px' }], { duration: 560, easing: 'cubic-bezier(.22,1,.36,1)' });
    }
    reveal();
  }
  function doClose(fromPop) {
    if (!chartOpen) return; chartOpen = false; U.closeSheet(true);
    DR.stop(); closeDrawUI();
    const done = () => { chartEl.hidden = true; C.destroy(); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { done(); return; }
    const a = chartEl.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.92) translateY(30px)', opacity: 0 }], { duration: 300, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    a.onfinish = () => { done(); a.cancel(); };
  }
  function closeChart() { if (history.state && history.state.c) history.back(); else doClose(); }
  G.addEventListener('popstate', () => doClose(true));
  $('#ch-back').addEventListener('click', closeChart);
  $('#ch-reset').addEventListener('click', () => { C.resetView(); DR.refresh(); });
  $('#ch-type').addEventListener('click', () => {
    const order = ['candle', 'line', 'area'], names = { candle: 'Bougies', line: 'Courbe', area: 'Aire' };
    const n = order[(order.indexOf(C.type) + 1) % 3]; C.setType(n); toolbarUpdate(); DR.refresh(); reveal(); U.toast(names[n]);
  });

  /* Échelle de temps */
  $('#ch-tf').addEventListener('click', () => {
    U.openSheet('<div class="sh-head"><h3>Sélectionner une échelle de temps</h3><button data-close aria-label="Fermer">' + ICON.close + '</button></div>' +
      '<div class="grid g5">' + D.TFS.map(t => '<button class="tile txt' + (t.k === curTf ? ' on' : '') + '" data-k="' + t.k + '">' + t.l + '</button>').join('') + '</div>', {
      onOpen(el) { $$('.tile', el).forEach(b => b.addEventListener('click', () => { curTf = b.dataset.k; store.set('tg2_tf', curTf); C.setTf(curTf); DR.refresh(); toolbarUpdate(); ohlc(null, null); reveal(); U.closeSheet(); })); }
    });
  });

  /* Indicateurs */
  $('#ch-fx').addEventListener('click', () => {
    const defs = [['vol', 'Volume', 'Histogramme des échanges'], ['sma', 'Moyenne mobile 20', 'Lisse le prix sur 20 bougies'], ['ema', 'Moyenne mobile exp. 50', 'Réagit plus vite aux variations'], ['boll', 'Bandes de Bollinger', '20 périodes, 2 écarts-types'], ['rsi', 'RSI (14)', 'Surachat au-dessus de 70, survente sous 30'], ['macd', 'MACD (12, 26, 9)', 'Tendance et momentum']];
    U.openSheet('<div class="sh-head"><h3>Indicateurs techniques</h3><button data-close aria-label="Fermer">' + ICON.close + '</button></div>' +
      defs.map(d => '<div class="item"><div class="mid"><b>' + d[1] + '</b><small class="mut" style="display:block;font-size:12px;margin-top:2px">' + d[2] + '</small></div><button class="sw" role="switch" data-i="' + d[0] + '" aria-label="' + d[1] + '" aria-checked="' + !!C.ind[d[0]] + '"></button></div>').join(''), {
      onOpen(el) { $$('.sw', el).forEach(b => b.addEventListener('click', () => { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', on); C.toggle(b.dataset.i, on); DR.refresh(); ohlc(null, null); })); }
    });
  });

  /* Outils de dessin */
  const TOOLS = [['hline', 'Ligne horizontale', ICON.hline, 'Touche le graphique à la hauteur voulue'], ['line', 'Ligne', ICON.tline, 'Glisse sur le graphique pour tracer'], ['arrow', 'Flèche', ICON.arrow, 'Glisse sur le graphique pour tracer'], ['rect', 'Rectangle', ICON.rect, 'Glisse pour dessiner un rectangle'], ['ellipse', 'Ellipse', ICON.ellipse, 'Glisse pour dessiner une ellipse'], ['text', 'Texte', ICON.text, 'Touche pour placer ton texte']];
  $('#ch-draw').addEventListener('click', () => {
    U.openSheet('<div class="sh-head"><h3>Outils de dessin</h3><button data-close aria-label="Fermer">' + ICON.close + '</button></div>' +
      '<div class="grid g3">' + TOOLS.map(t => '<button class="tile" data-t="' + t[0] + '">' + t[2] + '<span>' + t[1] + '</span></button>').join('') + '</div>' +
      '<div class="grid" style="grid-template-columns:1fr 1fr;margin-top:12px"><button class="tile" id="d-undo"' + (DR.count() ? '' : ' disabled style="opacity:.4"') + '>' + ICON.undo + '<span>Annuler le dernier</span></button><button class="tile" id="d-clear"' + (DR.count() ? '' : ' disabled style="opacity:.4"') + '>' + ICON.trash + '<span>Tout effacer (' + DR.count() + ')</span></button></div>', {
      onOpen(el) {
        $$('[data-t]', el).forEach(b => b.addEventListener('click', () => { U.closeSheet(); DR.setTool(b.dataset.t); }));
        $('#d-undo', el).addEventListener('click', () => { DR.undo(); toolbarUpdate(); U.closeSheet(); });
        $('#d-clear', el).addEventListener('click', () => { DR.clear(); toolbarUpdate(); U.closeSheet(); U.toast('Tracés effacés'); });
      }
    });
  });
  function drawState(st, tool) {
    const bar = $('#drawbar');
    if (st === 'tool') { const t = TOOLS.find(x => x[0] === tool); $('#drawtxt').textContent = t[3]; bar.hidden = false; bar.animate([{ opacity: 0, transform: 'translate(-50%,16px)' }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 320, easing: 'cubic-bezier(.34,1.56,.64,1)' }); }
    else { bar.hidden = true; if (st === 'done') { toolbarUpdate(); U.toast('Tracé ajouté'); } }
  }
  function closeDrawUI() { $('#drawbar').hidden = true; if (DR.tool) DR.setTool(null); }
  $('#drawstop').addEventListener('click', () => DR.setTool(null));
  function askText(cb) {
    let done = false;
    U.openSheet('<div class="sh-head"><h3>Ajouter du texte</h3><button data-close aria-label="Fermer">' + ICON.close + '</button></div><input class="txt-in" id="t-in" maxlength="40" placeholder="Ex. : support, objectif…" autocomplete="off"><button class="cta buy" id="t-ok">Ajouter</button>', {
      onOpen(el) { const ok = () => { const v = $('#t-in', el).value.trim(); if (v) { done = true; U.closeSheet(); cb(v); } }; $('#t-ok', el).addEventListener('click', ok); $('#t-in', el).addEventListener('keydown', e => { if (e.key === 'Enter') ok(); }); },
      onClose() { if (!done) cb(null); }
    });
  }

  /* Ordre simulé */
  function stepOf(p) { return p >= 20000 ? 0.01 : p >= 1000 ? 0.1 : 1; }
  const fl4 = x => Math.floor(x * 10000 + 1e-6) / 10000;
  function openOrder(side) {
    const sym = curSym, a = D.BY[sym], buy = side === 'buy';
    let held = P.qtyOf(sym), qty = Math.min(stepOf(D.live[sym]), buy ? Infinity : held);
    if (buy) qty = Math.min(qty, Math.max(0, P.maxBuy(D.live[sym]))) || stepOf(D.live[sym]);
    const html = '<div class="sh-head"><h3>' + (buy ? 'Acheter ' : 'Vendre ') + esc(a.n) + '</h3><button data-close aria-label="Fermer">' + ICON.close + '</button></div>' +
      '<div class="ord-price"><span>Prix du marché (simulé)</span><b class="num" id="o-px"></b></div>' +
      '<div class="qty"><button id="o-m" aria-label="Moins">−</button><input id="o-q" inputmode="decimal" autocomplete="off" aria-label="Quantité"><button id="o-p" aria-label="Plus">+</button></div>' +
      '<div class="chips"><button data-p=".25">25 %</button><button data-p=".5">50 %</button><button data-p=".75">75 %</button><button data-p="1">Max</button></div>' +
      '<div class="avail" id="o-av"></div>' +
      '<dl class="sum"><dt>Montant</dt><dd class="num" id="o-a"></dd><dt>Frais simulés (' + U.num(P.FEE * 100, 1) + ' %)</dt><dd class="num" id="o-f"></dd><dt class="tot">' + (buy ? 'Total à payer' : 'Total reçu') + '</dt><dd class="num tot" id="o-t"></dd></dl>' +
      '<div class="err" id="o-e"></div><button class="cta ' + side + '" id="o-go">' + (buy ? 'Acheter' : 'Vendre') + '</button><p class="fine">Argent fictif · simulation uniquement</p>';
    U.openSheet(html, {
      onOpen(el) {
        const q = $('#o-q', el), go = $('#o-go', el);
        const parse = () => { const v = parseFloat(String(q.value).replace(/\s/g, '').replace(',', '.')); return isFinite(v) ? v : 0; };
        const fq = x => String(Math.round(x * 10000) / 10000).replace('.', ',');
        function upd() {
          const p = D.live[sym], n = parse(), cost = P.r2(n * p), fee = P.r2(cost * P.FEE);
          $('#o-px', el).textContent = U.price(p);
          $('#o-a', el).textContent = U.money(cost); $('#o-f', el).textContent = U.money(fee); $('#o-t', el).textContent = U.money(buy ? cost + fee : cost - fee);
          held = P.qtyOf(sym);
          $('#o-av', el).textContent = buy ? 'Liquidités : ' + U.money(P.state.cash) + ' · max ' + U.num(Math.max(0, P.maxBuy(p)), 4).replace(/,?0+$/, '') + ' ' + sym : 'Position : ' + U.qty(held) + ' ' + sym + (held ? ' · prix moyen ' + U.price(P.state.pos[sym].avg) : '');
          let err = n > 0 || q.value.trim() ? P.check(side, sym, n, p) : null;
          if (!buy && !held) err = 'Tu ne possèdes pas de ' + sym + '.';
          $('#o-e', el).textContent = err || ''; go.disabled = !!err || n <= 0;
        }
        q.value = fq(qty); upd();
        orderCtx = { upd };
        q.addEventListener('input', upd);
        const step = stepOf(D.live[sym]);
        $('#o-m', el).addEventListener('click', () => { q.value = fq(Math.max(0, fl4(parse() - step))); upd(); });
        $('#o-p', el).addEventListener('click', () => { q.value = fq(fl4(parse() + step)); upd(); });
        $$('.chips button', el).forEach(b => b.addEventListener('click', () => { const f = +b.dataset.p, base = buy ? P.maxBuy(D.live[sym]) : P.qtyOf(sym); q.value = fq(f === 1 ? fl4(base) : fl4(base * f)); upd(); }));
        go.addEventListener('click', () => {
          const n = parse(), p = D.live[sym], r = P.trade(side, sym, n, p);
          if (!r.ok) { $('#o-e', el).textContent = r.err; return; }
          U.closeSheet(); C.posLine(); P.snapshot(D.live, true);
          const rec = r.rec; U.toast((buy ? 'Achat simulé : ' : 'Vente simulée : ') + U.qty(rec.qty) + ' ' + sym + ' à ' + U.price(rec.price), buy ? 'ok' : 'ok');
          if (!r.saved) U.toast('Stockage plein : ton portefeuille ne sera pas conservé.', 'ko');
          const bt = $(buy ? '#ch-buy' : '#ch-sell'); bt.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.34,1.56,.64,1)' });
        });
      }, onClose() { orderCtx = null; }
    });
  }
  $('#ch-buy').addEventListener('click', () => openOrder('buy'));
  $('#ch-sell').addEventListener('click', () => openOrder('sell'));

  /* ---------- Portefeuille ---------- */
  let eqChart = null, eqSeries = null;
  function eqData() { return P.state.eq.map(p => ({ time: p.t, value: p.v })); }
  function buildEq() {
    if (eqChart) { try { eqChart.remove(); } catch (e) {} eqChart = null; }
    const box = $('#eqbox'); if (!box) return;
    const d = eqData(), up = d[d.length - 1].value >= P.START, col = up ? '#22c97a' : '#ef4b5b';
    eqChart = L.createChart(box, {
      autoSize: true,
      layout: { background: { type: 'solid', color: 'transparent' }, textColor: '#8c94a8', fontSize: 11, attributionLogo: true },
      grid: { vertLines: { visible: false }, horzLines: { color: 'rgba(255,255,255,.05)' } },
      rightPriceScale: { borderVisible: false, scaleMargins: { top: .15, bottom: .12 } },
      timeScale: { borderVisible: false, timeVisible: true, secondsVisible: true, tickMarkFormatter: (t, k) => { const d = new Date(t * 1000), sp = P.state.eq[P.state.eq.length - 1].t - P.state.eq[0].t; return d.toLocaleTimeString('fr-FR', sp < 900 ? { hour: '2-digit', minute: '2-digit', second: '2-digit' } : { hour: '2-digit', minute: '2-digit' }); } },
      localization: { locale: 'fr-FR' },
      crosshair: { vertLine: { color: 'rgba(255,255,255,.3)', labelBackgroundColor: '#2b3350' }, horzLine: { visible: false, labelVisible: false } },
      handleScroll: false, handleScale: false
    });
    eqSeries = eqChart.addSeries(L.AreaSeries, { lineColor: col, topColor: up ? 'rgba(34,201,122,.35)' : 'rgba(239,75,91,.35)', bottomColor: 'rgba(0,0,0,0)', lineWidth: 2, priceFormat: { type: 'price', precision: 0, minMove: 1 } });
    eqSeries.setData(d); eqChart.timeScale().fitContent();
    eqBox = box; eqBox.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 900, easing: 'cubic-bezier(.22,1,.36,1)' });
  }
  let eqBox = null;
  function donutHTML(total) {
    const segs = [{ n: 'Liquidités', v: P.state.cash, c: '#5d6578' }].concat(Object.keys(P.state.pos).map(s => ({ n: s, v: P.state.pos[s].qty * D.live[s], c: D.BY[s].c })));
    const sum = segs.reduce((a, s) => a + s.v, 0) || 1, R = 44, CF = 2 * Math.PI * R; let acc = 0;
    const circles = segs.map(s => { const len = s.v / sum * CF, o = '<circle cx="56" cy="56" r="' + R + '" fill="none" stroke="' + s.c + '" stroke-width="14" data-d="' + Math.max(0, len - 1.5).toFixed(2) + ' ' + CF.toFixed(2) + '" stroke-dasharray="0 ' + CF.toFixed(2) + '" stroke-dashoffset="' + (-acc).toFixed(2) + '"/>'; acc += len; return o; }).join('');
    return '<div class="card donut in"><svg viewBox="0 0 112 112" aria-label="Répartition">' + circles + '</svg><div class="legend">' + segs.map(s => '<div><i style="background:' + s.c + '"></i>' + s.n + '<span class="num">' + U.num(s.v / sum * 100, 1) + ' %</span></div>').join('') + '</div></div>';
  }
  function renderPortfolio() {
    const st = P.state, total = P.total(D.live), pnl = P.r2(total - P.START), inv = P.holdings(D.live);
    let latent = 0; Object.keys(st.pos).forEach(s => latent += (D.live[s] - st.pos[s].avg) * st.pos[s].qty); latent = P.r2(latent);
    $('#portfolio').innerHTML =
      '<div class="top"><h1>Portefeuille</h1><span class="badge-fict">FICTIF</span></div>' +
      '<div class="card hero in"><div class="lbl">Valeur totale</div><div class="big num" id="p-total">' + U.money(total) + '</div>' +
      '<div class="sub"><span class="num ' + U.cls(pnl) + '" id="p-pnl">' + U.sgn(pnl) + ' $ (' + U.pct(pnl / P.START * 100) + ')</span><span class="mut">depuis le départ</span></div>' +
      '<div class="eq" id="eqbox"></div>' + (st.eq.length < 3 ? '<div class="hint" style="position:static;margin-top:-6px">La courbe se construit au fil du temps.</div>' : '') + '</div>' +
      '<div class="stats"><div class="card stat"><small>Liquidités</small><b class="num" id="p-cash">' + U.money(st.cash) + '</b></div><div class="card stat"><small>Investi</small><b class="num" id="p-inv">' + U.money(inv) + '</b></div>' +
      '<div class="card stat"><small>Gain latent</small><b class="num ' + U.cls(latent) + '" id="p-lat">' + U.sgn(latent) + ' $</b></div><div class="card stat"><small>Gains réalisés</small><b class="num ' + U.cls(st.realized) + '" id="p-real">' + U.sgn(st.realized) + ' $</b></div></div>' +
      (inv > 0 ? donutHTML(total) : '') + '<div id="pf-seg"></div><div class="list" id="pf-list"></div>';
    buildEq();
    requestAnimationFrame(() => requestAnimationFrame(() => $$('.donut circle').forEach(c => c.setAttribute('stroke-dasharray', c.dataset.d))));
    U.seg($('#pf-seg'), ['Positions', 'Historique'], pfTab, i => { pfTab = i; renderPfList(); });
    renderPfList(); $('#p-total')._v = total;
  }
  function renderPfList() {
    const st = P.state, el = $('#pf-list'); let h = '';
    if (pfTab === 0) {
      const syms = Object.keys(st.pos);
      if (!syms.length) h = '<div class="card empty">Aucune position ouverte.<br>Ouvre un graphique puis appuie sur Acheter.<br><br><button class="btn" id="go-m">Voir les marchés</button></div>';
      syms.forEach((s, i) => { const p = st.pos[s], a = D.BY[s], pn = (D.live[s] / p.avg - 1) * 100;
        h += '<button class="card prow in" style="animation-delay:' + i * 40 + 'ms" data-open="' + s + '"><div class="badge" style="--c:' + a.c + '">' + s.slice(0, 4) + '</div><div class="mid"><b>' + esc(a.n) + '</b><small class="mut" style="display:block;font-size:12px">' + U.qty(p.qty) + ' × ' + U.price(p.avg) + '</small></div><div class="end"><b class="num" data-pv="' + s + '">' + U.money(p.qty * D.live[s]) + '</b><span class="chip num ' + U.cls(pn) + '" data-pc="' + s + '">' + U.pct(pn) + '</span></div></button>'; });
    } else {
      if (!st.hist.length) h = '<div class="card empty">Aucune transaction pour le moment.</div>';
      st.hist.slice(0, 60).forEach((t, i) => { h += '<div class="card prow in" style="animation-delay:' + Math.min(i, 8) * 30 + 'ms"><span class="side ' + t.side + '">' + (t.side === 'buy' ? 'ACHAT' : 'VENTE') + '</span><div class="mid"><b>' + t.sym + ' · ' + U.qty(t.qty) + '</b><small class="mut" style="display:block;font-size:12px">' + U.dt(t.t) + ' · à ' + U.price(t.price) + '</small></div><div class="end"><b class="num">' + U.money(t.total) + '</b>' + (t.pnl != null ? '<span class="chip num ' + U.cls(t.pnl) + '">' + U.sgn(t.pnl) + ' $</span>' : '<span class="mut" style="font-size:12px">frais ' + U.money(t.fee) + '</span>') + '</div></div>'; });
    }
    el.innerHTML = h;
    $$('[data-open]', el).forEach(b => b.addEventListener('click', () => openChart(b.dataset.open, b)));
    const g = $('#go-m'); if (g) g.addEventListener('click', () => setTab('markets'));
  }
  function tickPortfolio() {
    const st = P.state, total = P.total(D.live), pnl = P.r2(total - P.START), inv = P.holdings(D.live);
    let latent = 0; Object.keys(st.pos).forEach(s => latent += (D.live[s] - st.pos[s].avg) * st.pos[s].qty); latent = P.r2(latent);
    U.tween($('#p-total'), total, U.money, 500);
    const set = (id, txt, v) => { const e = $(id); if (e) { e.textContent = txt; if (v != null) e.className = 'num ' + U.cls(v); } };
    set('#p-pnl', U.sgn(pnl) + ' $ (' + U.pct(pnl / P.START * 100) + ')', pnl);
    const pb = $('#p-inv'); if (pb) pb.textContent = U.money(inv);
    const pl = $('#p-lat'); if (pl) { pl.textContent = U.sgn(latent) + ' $'; pl.className = 'num ' + U.cls(latent); }
    $$('[data-pv]').forEach(e => { const s = e.dataset.pv; if (st.pos[s]) { e.textContent = U.money(st.pos[s].qty * D.live[s]); const c = $('[data-pc="' + s + '"]'); const pn = (D.live[s] / st.pos[s].avg - 1) * 100; c.textContent = U.pct(pn); c.className = 'chip num ' + U.cls(pn); } });
    if (eqSeries) { const l = st.eq[st.eq.length - 1]; try { eqSeries.update({ time: l.t, value: l.v }); } catch (e) {} }
  }

  /* ---------- Réglages ---------- */
  const SW = [['#05060a', 'Noir'], ['#0b1226', 'Minuit'], ['#052e22', 'Émeraude'], ['#2a0a14', 'Bordeaux'], ['#1b1d24', 'Graphite']];
  function renderSettings() {
    $('#settings').innerHTML =
      '<div class="top"><h1>Réglages</h1></div>' +
      '<h2 class="hd">Fond d\'écran</h2><div class="card group"><div class="swatches">' +
      SW.map(s => '<button class="dotc' + (bg.t === 'c' && bg.v === s[0] ? ' on' : '') + '" style="background:' + s[0] + '" data-c="' + s[0] + '" aria-label="' + s[1] + '"></button>').join('') +
      '<label class="dotc' + (bg.t === 'c' && !SW.some(s => s[0] === bg.v) ? ' on' : '') + '" style="background:conic-gradient(#f55,#fd5,#5f5,#5df,#55f,#f5f,#f55)" aria-label="Couleur personnalisée"><input type="color" id="cc" value="' + (bg.t === 'c' ? bg.v : '#05060a') + '"></label></div>' +
      '<button class="line" id="s-photo"><span class="grow">Choisir une photo<small>Stockée uniquement sur ton téléphone</small></span><span class="mut">›</span></button>' +
      (bg.t === 'i' ? '<div class="line"><span class="grow">Assombrir la photo<small>Pour garder les chiffres lisibles</small></span><input type="range" id="dim" min="0" max="0.7" step="0.05" value="' + dim + '" aria-label="Assombrir"></div><button class="line" id="s-nophoto"><span class="grow">Retirer la photo</span></button>' : '') +
      '<input type="file" id="file" accept="image/*" hidden></div>' +
      '<h2 class="hd">Mes actions</h2><div class="card group"><button class="line" id="s-list"><span class="grow">Modifier la liste suivie<small>' + list.length + ' sur ' + D.ASSETS.length + ' actifs</small></span><span class="mut">›</span></button></div>' +
      '<h2 class="hd">Données</h2><div class="card group"><button class="line" id="s-reset"><span class="grow down">Réinitialiser le portefeuille<small>Repartir de ' + U.money(P.START) + ' fictifs</small></span></button></div>' +
      '<h2 class="hd">À propos</h2><div class="card group"><div class="line"><span class="grow">Données fictives<small>Les prix sont générés par un simulateur. Aucune donnée de marché réelle, aucune connexion réseau, aucun suivi, aucune collecte.</small></span></div>' +
      '<div class="line"><span class="grow">Graphiques<small>TradingView Lightweight Charts™ (licence Apache-2.0), embarqué dans l\'app. Ce n\'est pas un conseil financier.</small></span></div></div>' +
      '<p class="note"><a href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer">tradingview.com</a></p>';
    $$('[data-c]').forEach(b => b.addEventListener('click', () => { bg = { t: 'c', v: b.dataset.c }; store.set('tg2_bg', bg); applyBg(); renderSettings(); }));
    $('#cc').addEventListener('input', e => { bg = { t: 'c', v: e.target.value }; store.set('tg2_bg', bg); applyBg(); });
    $('#cc').addEventListener('change', renderSettings);
    $('#s-photo').addEventListener('click', () => $('#file').click());
    $('#file').addEventListener('change', e => { const f = e.target.files[0]; if (f) loadPhoto(f); });
    const dm = $('#dim'); if (dm) dm.addEventListener('input', e => { dim = +e.target.value; store.set('tg2_dim', dim); applyBg(); });
    const np = $('#s-nophoto'); if (np) np.addEventListener('click', () => { bg = { t: 'c', v: '#05060a' }; store.set('tg2_bg', bg); applyBg(); renderSettings(); });
    $('#s-list').addEventListener('click', openListSheet);
    $('#s-reset').addEventListener('click', () => {
      U.openSheet('<div class="sh-head"><h3>Réinitialiser le portefeuille ?</h3><button data-close aria-label="Fermer">' + ICON.close + '</button></div><p class="note" style="font-size:14px">Tu repars de ' + U.money(P.START) + ' fictifs. Positions et historique seront effacés. Cette action est définitive.</p><div class="grid" style="grid-template-columns:1fr 1fr"><button class="btn" data-close>Annuler</button><button class="btn danger" id="r-ok">Réinitialiser</button></div>', {
        onOpen(el) { $('#r-ok', el).addEventListener('click', () => { P.reset(); U.closeSheet(); U.toast('Portefeuille réinitialisé'); }); }
      });
    });
  }
  function loadPhoto(file) {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, 900 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
      cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      const data = cv.toDataURL('image/jpeg', 0.6); bg = { t: 'i', v: data };
      if (!store.set('tg2_bg', bg)) U.toast('Photo appliquée, mais trop lourde pour être gardée au prochain lancement.', 'ko');
      applyBg(); renderSettings();
    };
    img.onerror = () => { URL.revokeObjectURL(url); U.toast('Impossible de lire cette image.', 'ko'); };
    img.src = url;
  }

  /* ---------- Boucle de ticks ---------- */
  D.onTick(moved => {
    P.snapshot(D.live, false);
    if (chartOpen) {
      C.live(); headerUpdate(moved[curSym].price - moved[curSym].prev);
      if (orderCtx) orderCtx.upd();
    } else if (tab === 'markets') tickMarkets(moved);
    else if (tab === 'portfolio') tickPortfolio();
  });
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); D.stop(); P.snapshot(D.live, true); }
    else {
      if (hiddenAt && Date.now() - hiddenAt > 30000) { D.resync(); if (chartOpen) { C.setTf(curTf); DR.refresh(); } if (tab === 'markets' && !chartOpen) renderMarkets(); }
      D.start();
    }
  });
  G.addEventListener('pagehide', () => { D.savePrices(); P.snapshot(D.live, true); });
  G.addEventListener('error', e => { try { U.toast('Erreur inattendue : ' + (e.message || '').slice(0, 60), 'ko'); } catch (x) {} });

  applyBg(); setTab('markets', true); D.start();
  G.__TG_READY = true;
})(window);
