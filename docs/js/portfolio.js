/* Portefeuille virtuel : argent fictif, ordres au marché simulés, frais simulés. */
(function (G) {
  'use strict';
  const TG = G.TG = G.TG || {};
  const KEY = 'tg2_pf', START = 100000, FEE = 0.001;
  const r2 = x => Math.round((x + Number.EPSILON) * 100) / 100;
  const r4 = x => Math.round((x + Number.EPSILON) * 10000) / 10000;

  let S;
  function fresh() { return { cash: START, pos: {}, hist: [], eq: [{ t: Math.floor(Date.now() / 1000), v: START }], realized: 0, id: 1 }; }
  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY));
      if (v && typeof v.cash === 'number' && isFinite(v.cash) && v.pos && Array.isArray(v.hist) && Array.isArray(v.eq)) { S = v; return; }
    } catch (e) {}
    S = fresh();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { return false; } }

  function holdings(prices) {
    let v = 0; Object.keys(S.pos).forEach(k => { v += S.pos[k].qty * prices[k]; });
    return r2(v);
  }
  function total(prices) { return r2(S.cash + holdings(prices)); }
  function qtyOf(sym) { return S.pos[sym] ? S.pos[sym].qty : 0; }

  /* Quantité max achetable avec le cash (frais inclus), arrondie à 4 décimales vers le bas */
  function maxBuy(price) { return Math.floor(S.cash / (price * (1 + FEE)) * 10000) / 10000; }

  function check(side, sym, qty, price) {
    if (!isFinite(qty) || qty <= 0) return 'Entre une quantité supérieure à 0.';
    if (qty > 1e7) return 'Quantité trop grande.';
    qty = r4(qty); if (qty <= 0) return 'Quantité trop petite.';
    const cost = r2(qty * price), fee = r2(cost * FEE);
    if (side === 'buy') { if (r2(cost + fee) > S.cash + 1e-9) return 'Fonds insuffisants (' + fmt(S.cash) + ' disponibles).'; }
    else if (qty > qtyOf(sym) + 1e-9) return 'Tu ne possèdes que ' + new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 4 }).format(qtyOf(sym)) + ' ' + sym + '.';
    return null;
  }
  function fmt(x) { return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'USD' }).format(x); }

  function trade(side, sym, qty, price) {
    const err = check(side, sym, qty, price);
    if (err) return { ok: false, err };
    qty = r4(qty);
    const cost = r2(qty * price), fee = r2(cost * FEE);
    let pnl = null;
    if (side === 'buy') {
      S.cash = r2(S.cash - cost - fee);
      const p = S.pos[sym] || { qty: 0, avg: 0 };
      p.avg = (p.qty * p.avg + qty * price) / (p.qty + qty);
      p.qty = r4(p.qty + qty); S.pos[sym] = p;
    } else {
      const p = S.pos[sym];
      pnl = r2((price - p.avg) * qty - fee);
      S.realized = r2(S.realized + pnl);
      S.cash = r2(S.cash + cost - fee);
      p.qty = r4(p.qty - qty);
      if (p.qty <= 0.00005) delete S.pos[sym];
    }
    const rec = { id: S.id++, t: Math.floor(Date.now() / 1000), sym, side, qty, price, fee, total: side === 'buy' ? r2(cost + fee) : r2(cost - fee), pnl };
    S.hist.unshift(rec); if (S.hist.length > 300) S.hist.length = 300;
    const saved = save();
    return { ok: true, rec, saved };
  }

  function snapshot(prices, force) {
    const t = Math.floor(Date.now() / 1000), v = total(prices), l = S.eq[S.eq.length - 1];
    if (!force && l && t - l.t < 20) return;
    if (l && t <= l.t) { l.v = v; } else S.eq.push({ t, v });
    if (S.eq.length > 600) S.eq.splice(1, 100);
    save();
  }
  function reset() { S = fresh(); save(); }

  load();
  TG.pf = { get state() { return S; }, START, FEE, holdings, total, qtyOf, maxBuy, check, trade, snapshot, reset, fmt, r2, r4 };
})(window);
