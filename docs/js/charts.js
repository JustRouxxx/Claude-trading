/* Écran graphique : enveloppe autour de TradingView Lightweight Charts (zoom tactile, déplacement, panneaux). */
(function (G) {
  'use strict';
  const TG = G.TG = G.TG || {};
  const D = TG.data, I = TG.ind, L = G.LightweightCharts;
  const UP = '#22c97a', DN = '#ef4b5b';
  const IND_DEFAULT = { vol: true, sma: true, ema: false, boll: false, rsi: true, macd: false };

  let box, ch, main, vol, sym, tfk, type = 'candle', arr = [];
  let ov = {}, lower = [], ind = Object.assign({}, IND_DEFAULT);
  let onCross = null;

  try { Object.assign(ind, JSON.parse(localStorage.getItem('tg2_ind') || '{}')); } catch (e) {}
  try { type = localStorage.getItem('tg2_type') || 'candle'; } catch (e) {}
  if (!['candle', 'line', 'area'].includes(type)) type = 'candle';

  const pad = n => String(n).padStart(2, '0');
  const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  function tickFmt(time, kind) {
    const d = new Date(time * 1000);
    if (kind === 0) return String(d.getFullYear());
    if (kind === 1) return MONTHS[d.getMonth()];
    if (kind === 2) return String(d.getDate());
    if (kind === 4) return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function timeFmt(time) {
    const d = new Date(time * 1000), t = D.TFBY[tfk].sec;
    const day = pad(d.getDate()) + ' ' + MONTHS[d.getMonth()] + ' ' + String(d.getFullYear()).slice(2);
    if (t >= 86400) return day;
    return day + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + (t < 60 ? ':' + pad(d.getSeconds()) : '');
  }

  function fmtP(p) { return p.toLocaleString('fr-FR', { minimumFractionDigits: D.digits(p), maximumFractionDigits: D.digits(p) }); }
  function volTxt(v) { return v >= 1e6 ? (v / 1e6).toFixed(2) + ' M' : v >= 1e3 ? (v / 1e3).toFixed(1) + ' k' : String(v); }

  function destroy() {
    if (ch) { try { ch.remove(); } catch (e) {} }
    ch = main = vol = null; ov = {}; lower = [];
  }

  function build(keepRange) {
    let range = null;
    if (keepRange && ch) { try { range = ch.timeScale().getVisibleLogicalRange(); } catch (e) {} }
    destroy();
    arr = D.series(sym, tfk);
    const tf = D.TFBY[tfk].sec, dg = D.digits(D.live[sym]);
    const pf = { type: 'price', precision: dg, minMove: Math.pow(10, -dg) };
    ch = L.createChart(box, {
      autoSize: true,
      layout: { background: { type: 'solid', color: 'transparent' }, textColor: '#8c94a8', fontSize: 11, fontFamily: '-apple-system,BlinkMacSystemFont,"SF Pro Text",sans-serif', attributionLogo: true, panes: { separatorColor: 'rgba(255,255,255,.1)', separatorHoverColor: 'rgba(255,255,255,.2)', enableResize: false } },
      grid: { vertLines: { color: 'rgba(255,255,255,.035)' }, horzLines: { color: 'rgba(255,255,255,.05)' } },
      crosshair: { mode: L.CrosshairMode.Normal, vertLine: { color: 'rgba(255,255,255,.35)', labelBackgroundColor: '#2b3350', width: 1, style: 3 }, horzLine: { color: 'rgba(255,255,255,.35)', labelBackgroundColor: '#2b3350', width: 1, style: 3 } },
      rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.08, bottom: ind.vol ? 0.2 : 0.08 }, minimumWidth: 62 },
      timeScale: { borderVisible: false, timeVisible: tf < 86400, secondsVisible: tf < 60, rightOffset: 7, barSpacing: 9, minBarSpacing: 1.5, tickMarkFormatter: tickFmt },
      localization: { locale: 'fr-FR', timeFormatter: timeFmt },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
      handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: true, axisDoubleClickReset: true },
      kineticScroll: { touch: true, mouse: false }
    });

    if (type === 'candle') {
      main = ch.addSeries(L.CandlestickSeries, { upColor: UP, downColor: DN, wickUpColor: UP, wickDownColor: DN, borderVisible: false, priceFormat: pf, priceLineColor: '#3b6cff', priceLineWidth: 1 });
    } else if (type === 'line') {
      main = ch.addSeries(L.LineSeries, { color: '#5b8cff', lineWidth: 2, priceFormat: pf, priceLineColor: '#3b6cff', crosshairMarkerRadius: 4 });
    } else {
      main = ch.addSeries(L.AreaSeries, { lineColor: UP, topColor: 'rgba(34,201,122,.38)', bottomColor: 'rgba(34,201,122,0)', lineWidth: 2, priceFormat: pf, priceLineColor: '#3b6cff' });
    }
    main.setData(arr);

    if (ind.vol) {
      vol = ch.addSeries(L.HistogramSeries, { priceScaleId: 'vol', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false });
      ch.priceScale('vol').applyOptions({ scaleMargins: { top: 0.85, bottom: 0 } });
      vol.setData(arr.map(volPt));
    }
    if (ind.sma) { ov.sma = ch.addSeries(L.LineSeries, { color: '#ffb020', lineWidth: 2, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false }); ov.sma.setData(I.sma(arr, 20)); }
    if (ind.ema) { ov.ema = ch.addSeries(L.LineSeries, { color: '#5b8cff', lineWidth: 2, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false }); ov.ema.setData(I.ema(arr, 50)); }
    if (ind.boll) {
      const b = I.boll(arr, 20, 2), o = { lineWidth: 1, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false };
      ov.bu = ch.addSeries(L.LineSeries, Object.assign({ color: 'rgba(176,124,255,.85)' }, o)); ov.bm = ch.addSeries(L.LineSeries, Object.assign({ color: 'rgba(176,124,255,.4)', lineStyle: 2 }, o)); ov.bl = ch.addSeries(L.LineSeries, Object.assign({ color: 'rgba(176,124,255,.85)' }, o));
      ov.bu.setData(b.up); ov.bm.setData(b.mid); ov.bl.setData(b.lo);
    }
    let pane = 1;
    if (ind.rsi) {
      ov.rsi = ch.addSeries(L.LineSeries, { color: '#ff7ac6', lineWidth: 2, priceLineVisible: false, lastValueVisible: true, priceFormat: { type: 'price', precision: 1, minMove: 0.1 } }, pane);
      ov.rsi.setData(I.rsi(arr, 14));
      ov.rsi.createPriceLine({ price: 70, color: 'rgba(239,75,91,.7)', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: 'Surachat' });
      ov.rsi.createPriceLine({ price: 30, color: 'rgba(34,201,122,.7)', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: 'Survente' });
      ov.rsi.applyOptions({ autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 100 } }) });
      pane++;
    }
    if (ind.macd) {
      const m = I.macd(arr, 12, 26, 9);
      ov.mh = ch.addSeries(L.HistogramSeries, { priceLineVisible: false, lastValueVisible: false }, pane); ov.mh.setData(m.hist);
      ov.mm = ch.addSeries(L.LineSeries, { color: '#5b8cff', lineWidth: 2, priceLineVisible: false, lastValueVisible: false }, pane); ov.mm.setData(m.macd);
      ov.ms = ch.addSeries(L.LineSeries, { color: '#ffb020', lineWidth: 2, priceLineVisible: false, lastValueVisible: false }, pane); ov.ms.setData(m.sig);
      pane++;
    }
    // Hauteurs : le graphique principal garde la plus grande part
    const panes = ch.panes(), extra = panes.length - 1;
    if (extra > 0) { panes[0].setStretchFactor(extra === 1 ? 3.1 : 3.6); for (let i = 1; i < panes.length; i++) panes[i].setStretchFactor(1); }

    posLine();
    if (range) ch.timeScale().setVisibleLogicalRange(range);
    else ch.timeScale().setVisibleLogicalRange({ from: arr.length - 72, to: arr.length + 6 });

    ch.subscribeCrosshairMove(p => { if (onCross) onCross(p && p.time ? p : null, p && p.seriesData ? p.seriesData.get(main) : null); });
    legend();
  }

  let pl = null;
  function posLine() {
    if (!main) return;
    if (pl) { try { main.removePriceLine(pl); } catch (e) {} pl = null; }
    const p = TG.pf.state.pos[sym];
    if (p) pl = main.createPriceLine({ price: p.avg, color: '#5b8cff', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: 'Mon prix moyen' });
  }
  function volPt(c) { return { time: c.time, value: c.vol, color: c.close >= c.open ? 'rgba(34,201,122,.38)' : 'rgba(239,75,91,.38)' }; }

  function legend() {
    const el = document.getElementById('lgov'); if (!el) return;
    const chips = [];
    if (ind.sma) chips.push(['#ffb020', 'MM 20']);
    if (ind.ema) chips.push(['#5b8cff', 'EMA 50']);
    if (ind.boll) chips.push(['#b07cff', 'Bollinger']);
    if (ind.rsi) chips.push(['#ff7ac6', 'RSI 14']);
    if (ind.macd) chips.push(['#5b8cff', 'MACD']);
    if (ind.vol) chips.push(['#8c94a8', 'Volume']);
    el.innerHTML = chips.map(c => '<span class="lg" style="background:' + c[0] + '">' + c[1] + '</span>').join('');
  }

  /* Mise à jour en direct : ne touche qu'à la dernière bougie */
  function live() {
    if (!ch) return;
    const c = arr[arr.length - 1];
    main.update(c);
    if (vol) vol.update(volPt(c));
    const last = a => a.length ? a[a.length - 1] : null, set = (s, a) => { const p = last(a); if (s && p && p.time === c.time) s.update(p); };
    if (ov.sma) set(ov.sma, I.sma(arr, 20));
    if (ov.ema) set(ov.ema, I.ema(arr, 50));
    if (ov.bu) { const b = I.boll(arr, 20, 2); set(ov.bu, b.up); set(ov.bm, b.mid); set(ov.bl, b.lo); }
    if (ov.rsi) set(ov.rsi, I.rsi(arr, 14));
    if (ov.mm) { const m = I.macd(arr, 12, 26, 9); set(ov.mh, m.hist); set(ov.mm, m.macd); set(ov.ms, m.sig); }
  }

  function open(el, s, tf) { box = el; sym = s; tfk = tf; build(false); }
  function setTf(tf) { tfk = tf; build(false); }
  function setType(t) { type = t; try { localStorage.setItem('tg2_type', t); } catch (e) {} build(true); }
  function toggle(id, on) {
    ind[id] = on; try { localStorage.setItem('tg2_ind', JSON.stringify(ind)); } catch (e) {}
    build(true);
  }
  function resetView() { if (ch) { ch.timeScale().setVisibleLogicalRange({ from: arr.length - 72, to: arr.length + 6 }); ch.priceScale('right').applyOptions({ autoScale: true }); } }
  function zoom(f) {
    if (!ch) return; const r = ch.timeScale().getVisibleLogicalRange(); if (!r) return;
    const mid = r.to - (r.to - r.from) * 0.15, half = (r.to - r.from) * f / 2, c = (r.from + r.to) / 2;
    ch.timeScale().setVisibleLogicalRange({ from: c - half, to: c + half });
  }

  TG.chart = {
    open, destroy, posLine, setTf, setType, toggle, live, resetView, zoom, fmtP, volTxt,
    get api() { return ch; }, get main() { return main; }, get arr() { return arr; },
    get tf() { return tfk; }, get sym() { return sym; }, get type() { return type; }, get ind() { return ind; },
    set onCross(fn) { onCross = fn; }
  };
})(window);
