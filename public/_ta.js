// ไลบรารีวิเคราะห์ทางเทคนิค ใช้ร่วมกันทั้งเบราว์เซอร์และเซิร์ฟเวอร์ (ไฟล์เดียวกับ api/_ta.js)
(function (root) {
  const TA = {};
  TA.sma = (a, n) => { const o = new Array(a.length).fill(null); let s = 0; for (let i = 0; i < a.length; i++) { s += a[i]; if (i >= n) s -= a[i - n]; if (i >= n - 1) o[i] = s / n; } return o; };
  TA.ema = (a, n) => { const o = new Array(a.length).fill(null), k = 2 / (n + 1); let e = null; for (let i = 0; i < a.length; i++) { if (i < n - 1) continue; e = e === null ? a.slice(0, n).reduce((x, y) => x + y, 0) / n : a[i] * k + e * (1 - k); o[i] = e; } return o; };
  TA.STAGE = { 1: { en: 'Basing', color: '#d4a64f' }, 2: { en: 'Advancing', color: '#34d399' }, 3: { en: 'Topping', color: '#f0997b' }, 4: { en: 'Declining', color: '#f06a6a' } };

  // Stage Analysis (Stan Weinstein): ดูตำแหน่งราคาเทียบเส้น SMA (150 วัน ≈ 30 สัปดาห์) และความชันของเส้น
  TA.stageSeries = (c, n = 150, flat = 0.5) => {
    const close = c.map((x) => x.close), sma = TA.sma(close, n), lb = Math.max(4, Math.round(n / 7));
    const st = new Array(c.length).fill(null); let prev = null;
    for (let i = n - 1 + lb; i < c.length; i++) {
      const m = sma[i], m0 = sma[i - lb]; if (m == null || m0 == null) continue;
      const slope = (m / m0 - 1) * 100, above = close[i] > m, near = Math.abs(close[i] / m - 1) < 0.01; let s;
      if (slope > flat) s = above ? 2 : (prev === 2 ? (close[i] < m * 0.95 ? 3 : 2) : 1);
      else if (slope < -flat) s = above ? (prev === 4 ? 4 : 3) : 4;
      else if (above) s = (prev === 2 || prev === 3) ? 3 : 1;
      else s = (prev === 2 || prev === 3) ? 3 : (prev === 4 && slope < 0) ? 4 : 1;
      if (prev != null && near && s !== prev) s = prev;   // กันสลับไปมาตอนราคาแกว่งรอบเส้น
      st[i] = s; prev = s;
    }
    return { sma, stage: st, lb };
  };
  TA.stageInfo = (c, n = 150, flat = 0.5) => {
    const ss = TA.stageSeries(c, n, flat); let i = c.length - 1;
    while (i >= 0 && ss.stage[i] == null) i--;
    if (i < 0) return null;
    const stage = ss.stage[i]; let days = 0; for (let j = i; j >= 0 && ss.stage[j] === stage; j--) days++;
    const m = ss.sma[i], m0 = ss.sma[i - ss.lb];
    return { stage, days, sma: m, slope: m0 ? (m / m0 - 1) * 100 : 0, pctFromSma: (c[i].close / m - 1) * 100, series: ss };
  };
  TA.rating = (c) => {
    const close = c.map((x) => x.close), s50 = TA.sma(close, 50), s150 = TA.sma(close, 150), i = c.length - 1;
    const info = TA.stageInfo(c); const p = close[i], a = s50[i], b = s150[i];
    if (a == null || b == null || !info) return { label: 'Neutral', ext: false };
    const ext = (p / b - 1) > 0.30;
    let label = 'Neutral';
    if (info.stage === 2 && p > a && a > b) label = 'Strong Bullish';
    else if (p > a && p > b) label = 'Bullish';
    else if (info.stage === 4 && p < a && a < b) label = 'Strong Bearish';
    else if (p < b) label = 'Bearish';
    return { label, ext };
  };
  TA.returns = (c) => {
    const n = c.length, last = c[n - 1].close, r = (k) => (n > k ? (last / c[n - 1 - k].close - 1) * 100 : null);
    const yr = new Date(c[n - 1].time * 1000).getUTCFullYear(); let base = null;
    for (let i = n - 1; i >= 0; i--) { if (new Date(c[i].time * 1000).getUTCFullYear() < yr) { base = c[i].close; break; } }
    return { d1: r(1), d5: r(5), m1: r(21), m3: r(63), m6: r(126), y1: r(252), ytd: base ? (last / base - 1) * 100 : null };
  };

  // แนวรับ-แนวต้านจากจุดกลับตัว (Swing) รวมโซนใกล้กัน ถ่วงน้ำหนักด้วยวอลุ่ม
  const atrPct = (c) => { const n = Math.min(c.length, 60); let s = 0; for (let i = c.length - n; i < c.length; i++) s += (c[i].high - c[i].low) / c[i].close; return s / n; };
  TA.swingLevels = (c) => {
    const n = c.length, k = Math.max(2, Math.min(8, Math.round(n / 50)));
    const avgVol = c.reduce((a, x) => a + (x.volume || 0), 0) / n || 1, pts = [];
    for (let i = k; i < n - k; i++) {
      let isH = true, isL = true;
      for (let j = i - k; j <= i + k; j++) { if (c[j].high > c[i].high) isH = false; if (c[j].low < c[i].low) isL = false; }
      const w = (c[i].volume || avgVol) / avgVol;
      if (isH) pts.push({ p: c[i].high, w }); if (isL) pts.push({ p: c[i].low, w });
    }
    pts.push({ p: Math.max(...c.map((x) => x.high)), w: 1.5 }, { p: Math.min(...c.map((x) => x.low)), w: 1.5 });
    pts.sort((a, b) => a.p - b.p);
    const tol = Math.max(0.008, Math.min(0.02, atrPct(c) * 0.8)), cl = [];
    for (const pt of pts) {
      const last = cl[cl.length - 1];
      if (last && (pt.p - last.p) / last.p <= tol) { last.sw += pt.w; last.sp += pt.p * pt.w; last.n++; last.p = last.sp / last.sw; }
      else cl.push({ p: pt.p, sw: pt.w, sp: pt.p * pt.w, n: 1 });
    }
    const maxW = Math.max(1, ...cl.map((x) => x.sw));
    return cl.map((x) => ({ v: x.p, n: x.n, s: x.sw / maxW >= 0.6 ? 3 : x.sw / maxW >= 0.3 ? 2 : 1 }));
  };
  TA.nice = (v) => { const st = v >= 500 ? 5 : v >= 50 ? 1 : v >= 10 ? 0.5 : 0.05; return Math.round(v / st) * st; };
  TA.pickNear = (list, price, side, count) => {
    const cand = list.filter((x) => (side === 'sup' ? x.v < price : x.v > price)).sort((a, b) => Math.abs(a.v - price) - Math.abs(b.v - price));
    const out = cand.filter((x) => x.n >= 2).slice(0, count);
    for (const x of cand) { if (out.length >= count) break; if (!out.includes(x)) out.push(x); }
    return out.sort((a, b) => Math.abs(a.v - price) - Math.abs(b.v - price));
  };
  // แนวที่เปลี่ยนบทบาท: เคยเป็นแนวรับแต่ราคาหลุดลงเกิน 5% (กลายเป็นแนวต้าน) หรือกลับกัน
  TA.flip = (c, level, price) => {
    if (level > price) { let seen = false; for (const x of c) { if (x.close > level) seen = true; else if (seen && x.close < level * 0.95) return 'res_from_sup'; } }
    else { let seen = false; for (const x of c) { if (x.close < level) seen = true; else if (seen && x.close > level * 1.05) return 'sup_from_res'; } }
    return null;
  };
  // Mansfield Relative Strength เทียบดัชนี (SPY)
  TA.mansfield = (c, spy, n = 260) => {
    const key = (t) => Math.floor(t / 86400), m = new Map(spy.map((x) => [key(x.time), x.close]));
    const rows = c.map((x) => ({ time: x.time, rs: m.has(key(x.time)) ? x.close / m.get(key(x.time)) : null })).filter((x) => x.rs != null);
    const sma = TA.sma(rows.map((x) => x.rs), n);
    return rows.map((x, i) => ({ time: x.time, value: sma[i] ? (x.rs / sma[i] - 1) * 100 : null })).filter((x) => x.value != null);
  };
  TA.sss = (info, mrs) => {
    if (!info) return { score: 0, label: 'N/A' };
    let s = { 2: 40, 1: 20, 3: 15, 4: 0 }[info.stage];
    s += info.slope > 0.5 ? 20 : info.slope >= -0.5 ? 10 : 0;
    s += info.pctFromSma > 0 ? 20 : 0;
    s += mrs != null && mrs > 0 ? 20 : 0;
    return { score: s, label: s >= 75 ? 'STRONG' : s >= 45 ? 'NEUTRAL' : 'WEAK' };
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = TA; else root.TA = TA;
})(typeof window !== 'undefined' ? window : globalThis);
