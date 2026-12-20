/* Indicateurs techniques : SMA, EMA, Bollinger, RSI (Wilder), MACD. Tous renvoient des points {time, value}. */
(function (G) {
  'use strict';
  const TG = G.TG = G.TG || {};

  function sma(c, n) {
    const out = []; let sum = 0;
    for (let i = 0; i < c.length; i++) {
      sum += c[i].close;
      if (i >= n) sum -= c[i - n].close;
      if (i >= n - 1) out.push({ time: c[i].time, value: sum / n });
    }
    return out;
  }
  function emaVals(vals, n) {
    const k = 2 / (n + 1), out = new Array(vals.length);
    let e = vals[0];
    for (let i = 0; i < vals.length; i++) { e = i === 0 ? vals[0] : vals[i] * k + e * (1 - k); out[i] = e; }
    return out;
  }
  function ema(c, n) {
    const e = emaVals(c.map(x => x.close), n);
    return c.map((x, i) => ({ time: x.time, value: e[i] })).slice(n - 1);
  }
  function boll(c, n, m) {
    const up = [], mid = [], lo = [];
    for (let i = n - 1; i < c.length; i++) {
      let s = 0; for (let j = i - n + 1; j <= i; j++) s += c[j].close;
      const mean = s / n; let q = 0;
      for (let j = i - n + 1; j <= i; j++) q += (c[j].close - mean) ** 2;
      const sd = Math.sqrt(q / n);
      up.push({ time: c[i].time, value: mean + m * sd });
      mid.push({ time: c[i].time, value: mean });
      lo.push({ time: c[i].time, value: mean - m * sd });
    }
    return { up, mid, lo };
  }
  function rsi(c, n) {
    const out = []; if (c.length <= n) return out;
    let g = 0, l = 0;
    for (let i = 1; i <= n; i++) { const d = c[i].close - c[i - 1].close; if (d >= 0) g += d; else l -= d; }
    g /= n; l /= n;
    out.push({ time: c[n].time, value: l === 0 ? 100 : 100 - 100 / (1 + g / l) });
    for (let i = n + 1; i < c.length; i++) {
      const d = c[i].close - c[i - 1].close;
      g = (g * (n - 1) + (d > 0 ? d : 0)) / n;
      l = (l * (n - 1) + (d < 0 ? -d : 0)) / n;
      out.push({ time: c[i].time, value: l === 0 ? 100 : 100 - 100 / (1 + g / l) });
    }
    return out;
  }
  function macd(c, f, s, sg) {
    const cl = c.map(x => x.close), ef = emaVals(cl, f), es = emaVals(cl, s);
    const line = cl.map((_, i) => ef[i] - es[i]), sig = emaVals(line, sg);
    const from = s - 1, up = '#22c97a', dn = '#ef4b5b';
    const M = [], S = [], H = [];
    for (let i = from; i < c.length; i++) {
      const h = line[i] - sig[i];
      M.push({ time: c[i].time, value: line[i] });
      S.push({ time: c[i].time, value: sig[i] });
      H.push({ time: c[i].time, value: h, color: h >= 0 ? 'rgba(34,201,122,.7)' : 'rgba(239,75,91,.7)' });
    }
    return { macd: M, sig: S, hist: H };
  }
  TG.ind = { sma, ema, boll, rsi, macd };
})(window);
