/* Données 100 % fictives et simulées. Aucun réseau : tout est généré localement. */
(function (G) {
  'use strict';
  const TG = G.TG = G.TG || {};

  const ASSETS = [
    { s: 'NVDA',  n: 'NVIDIA',          c: '#76b900', p: 188,   v: 0.032, news: ['Puces IA : une nouvelle gamme annoncée (fictif)', 'Les commandes des centres de données grimpent (fictif)', 'Un analyste relève son objectif (fictif)'] },
    { s: 'GOOGL', n: 'Alphabet',        c: '#4285f4', p: 292,   v: 0.022, news: ['Nouveau modèle d\'IA présenté (fictif)', 'La publicité en ligne reste solide (fictif)', 'Investissement dans le cloud (fictif)'] },
    { s: 'XAU',   n: 'Or',              c: '#e0a800', p: 4060,  v: 0.014, news: ['L\'or près de son record (fictif)', 'Les banques centrales continuent d\'acheter (fictif)', 'Le dollar recule, l\'or avance (fictif)'] },
    { s: 'AAPL',  n: 'Apple',           c: '#9aa0ab', p: 268,   v: 0.018, news: ['Nouvel iPhone : démarrage rapide (fictif)', 'Les services battent leurs records (fictif)', 'Rachat d\'actions confirmé (fictif)'] },
    { s: 'TSLA',  n: 'Tesla',           c: '#e31937', p: 395,   v: 0.045, news: ['Livraisons trimestrielles attendues (fictif)', 'Nouveau modèle compact en vue (fictif)', 'Forte volatilité cette semaine (fictif)'] },
    { s: 'MSFT',  n: 'Microsoft',       c: '#00a4ef', p: 485,   v: 0.017, news: ['Le cloud tire la croissance (fictif)', 'Partenariat IA élargi (fictif)', 'Résultats au-dessus des attentes (fictif)'] },
    { s: 'AMZN',  n: 'Amazon',          c: '#ff9900', p: 232,   v: 0.024, news: ['Fêtes de fin d\'année : ventes record (fictif)', 'Logistique : nouveaux entrepôts (fictif)', 'AWS signe un gros contrat (fictif)'] },
    { s: 'MC',    n: 'LVMH',            c: '#a8845a', p: 520,   v: 0.02,  news: ['Le luxe reprend des couleurs (fictif)', 'Ventes asiatiques en hausse (fictif)', 'Nouvelle boutique phare (fictif)'] },
    { s: 'BTC',   n: 'Bitcoin',         c: '#f7931a', p: 46500, v: 0.05,  news: ['Les flux vers les ETF repartent (fictif)', 'Volatilité en hausse (fictif)', 'Un seuil technique est testé (fictif)'] },
    { s: 'SOL',   n: 'Solana',          c: '#9945ff', p: 60,    v: 0.07,  news: ['Activité du réseau en hausse (fictif)', 'Nouvelle mise à jour annoncée (fictif)', 'Forte volatilité (fictif)'] }
  ];
  const BY = {}; ASSETS.forEach(a => BY[a.s] = a);

  const TFS = [
    { k: '15s', l: '15 sec',  sec: 15 },
    { k: '1m',  l: '1 min',   sec: 60 },
    { k: '5m',  l: '5 min',   sec: 300 },
    { k: '15m', l: '15 min',  sec: 900 },
    { k: '30m', l: '30 min',  sec: 1800 },
    { k: '1h',  l: '1 heure', sec: 3600 },
    { k: '4h',  l: '4 heures', sec: 14400 },
    { k: '8h',  l: '8 heures', sec: 28800 },
    { k: '1d',  l: '1 jour',  sec: 86400 },
    { k: '1M',  l: '1 mois',  sec: 2592000 }
  ];
  const TFBY = {}; TFS.forEach(t => TFBY[t.k] = t);

  /* PRNG déterministe */
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function gauss(r) { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  const N = 320;          // bougies par échelle de temps
  const live = {};       // prix courant
  const dayRef = {};     // prix de référence « il y a 24 h »
  const cache = {};      // `${sym}|${tf}` -> bougies
  const spark = {};      // sym -> 48 clôtures pour les mini-courbes

  function loadPrices() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem('tg2_px') || '{}') || {}; } catch (e) {}
    ASSETS.forEach(a => {
      const v = saved[a.s];
      live[a.s] = (typeof v === 'number' && v > 0 && isFinite(v)) ? v : a.p * (1 + (rng(hash(a.s + 'start'))() - .5) * .06);
    });
  }
  function savePrices() { try { localStorage.setItem('tg2_px', JSON.stringify(live)); } catch (e) {} }

  /* Génère une série seedée terminant exactement au prix courant */
  function build(sym, tfk) {
    const a = BY[sym], tf = TFBY[tfk].sec, r = rng(hash(sym + '|' + tfk));
    const sig = a.v * Math.sqrt(tf / 86400) * (tf >= 86400 ? 0.75 : 1);
    const now = Math.floor(Date.now() / 1000);
    const last = Math.floor(now / tf) * tf;
    const raw = [100];
    let drift = 0;
    for (let i = 1; i <= N; i++) {
      drift = drift * 0.92 + gauss(r) * sig * 0.12;
      raw.push(raw[i - 1] * Math.exp(gauss(r) * sig + drift));
    }
    const k = live[sym] / raw[N];
    const out = new Array(N);
    let prevClose = raw[0] * k;
    for (let i = 0; i < N; i++) {
      const o = i === 0 ? raw[0] * k : prevClose;
      const c = raw[i + 1] * k;
      const wick = Math.abs(gauss(r)) * sig * 0.55;
      const h = Math.max(o, c) * (1 + wick * r());
      const l = Math.min(o, c) * (1 - wick * r());
      out[i] = { time: last - (N - 1 - i) * tf, open: o, high: h, low: l, close: c, value: c, vol: Math.round((300 + r() * 900) * (1 + Math.abs(c - o) / o * 90)) };
      prevClose = c;
    }
    return out;
  }
  function series(sym, tfk) {
    const key = sym + '|' + tfk;
    if (!cache[key]) cache[key] = build(sym, tfk);
    return cache[key];
  }
  function initSpark(sym) {
    const s = series(sym, '1h'), l = s.length;
    spark[sym] = s.slice(l - 48).map(c => c.close);
    dayRef[sym] = s[l - 25].close;
  }

  /* Mise à jour d'une série avec un nouveau prix ; renvoie la bougie modifiée */
  function applyTick(arr, tf, price, tNow) {
    let c = arr[arr.length - 1];
    const bucket = Math.floor(tNow / tf) * tf;
    if (bucket > c.time) {
      const n = { time: Math.min(bucket, c.time + tf), open: c.close, high: Math.max(c.close, price), low: Math.min(c.close, price), close: price, value: price, vol: 0 };
      arr.push(n);
      return n;
    }
    c.close = price; c.value = price;
    if (price > c.high) c.high = price;
    if (price < c.low) c.low = price;
    c.vol += Math.round(Math.random() * 40);
    return c;
  }

  const listeners = [];
  function onTick(fn) { listeners.push(fn); }

  /* Moteur de ticks : marche aléatoire avec rappel vers le cours de base */
  function step() {
    const t = Date.now() / 1000;
    const moved = {};
    ASSETS.forEach(a => {
      const p = live[a.s];
      const vol = a.v * 0.0125;
      const pull = Math.log(a.p / p) * 0.004;
      let np = p * Math.exp(gauss(Math.random) * vol + pull);
      if (!isFinite(np) || np <= 0) np = p;
      np = Math.round(np * 10000) / 10000;
      live[a.s] = np;
      const sp = spark[a.s];
      if (sp) sp[sp.length - 1] = np;
      Object.keys(cache).forEach(key => {
        if (key.startsWith(a.s + '|')) applyTick(cache[key], TFBY[key.split('|')[1]].sec, np, t);
      });
      moved[a.s] = { price: np, prev: p };
    });
    listeners.forEach(fn => fn(moved));
  }

  let timer = null, saveTimer = null;
  function start() {
    if (timer) return;
    timer = setInterval(step, 900);
    saveTimer = setInterval(savePrices, 5000);
  }
  function stop() { clearInterval(timer); clearInterval(saveTimer); timer = saveTimer = null; savePrices(); }

  function init() { loadPrices(); ASSETS.forEach(a => initSpark(a.s)); }
  /* Après une longue pause en arrière-plan : on régénère les séries autour du prix courant */
  function resync() { Object.keys(cache).forEach(k => delete cache[k]); ASSETS.forEach(a => initSpark(a.s)); }

  function change(sym) { const p = live[sym], r = dayRef[sym]; return { abs: p - r, pct: (p / r - 1) * 100 }; }
  function digits(p) { return p >= 1000 ? 2 : p >= 10 ? 2 : p >= 1 ? 3 : 4; }

  TG.data = { ASSETS, BY, TFS, TFBY, N, live, dayRef, spark, series, init, resync, start, stop, onTick, change, digits, savePrices, hash, rng };
})(window);
