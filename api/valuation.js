const { cache, finnhub } = require('./_lib');
const { STOCKS } = require('./market');

// P/E, การเติบโตของกำไร และคะแนนคุณภาพของหุ้นกลุ่มที่ระบบติดตาม (แคช 6 ชม.)
async function one(symbol) {
  const d = await finnhub('/stock/metric', { symbol, metric: 'all' });
  const m = d.metric || {}, g = (k) => (m[k] == null ? null : Number(m[k]));
  const pe = g('peTTM') ?? g('peBasicExclExtraTTM'), epsG = g('epsGrowthTTMYoy'), rev = g('revenueGrowthTTMYoy'), nm = g('netProfitMarginTTM'), roe = g('roeTTM'), de = g('totalDebt/totalEquityQuarterly');
  // คะแนนคุณภาพ 0-100: รายได้โต, กำไรโต, อัตรากำไรสุทธิ >10%, ROE >15%, หนี้ต่อทุน <1.5 (ข้อละ 20)
  const checks = [rev != null && rev > 0, epsG != null && epsG > 0, nm != null && nm > 10, roe != null && roe > 15, de != null && de < 1.5];
  return { symbol, pe, epsG, rev, nm, roe, de, quality: checks.filter(Boolean).length * 20 };
}

module.exports = async (req, res) => {
  try {
    const out = [];
    for (let i = 0; i < STOCKS.length; i += 10) {
      const r = await Promise.allSettled(STOCKS.slice(i, i + 10).map(one));
      r.forEach((x) => { if (x.status === 'fulfilled') out.push(x.value); });
    }
    if (!out.length) throw new Error('ดึงตัวเลขงบไม่สำเร็จ (ตรวจ FINNHUB_KEY)');
    cache(res, 21600);
    res.status(200).json({ items: out });
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
};
