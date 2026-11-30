const { cache, yahooChart } = require('./_lib');
const TA = require('./_ta');

// [symbol, ชื่อ, คำอธิบายไทย, หมวด]
const ETF = [
  ['SPY', 'S&P 500', 'ตลาดรวม', 'index'], ['QQQ', 'Nasdaq 100', 'เทคโนโลยีขนาดใหญ่', 'index'], ['DIA', 'Dow Jones', 'บริษัทใหญ่ดั้งเดิม', 'index'], ['IWM', 'Russell 2000', 'หุ้นขนาดเล็ก', 'index'],
  ['XLK', 'Technology', 'เทคโนโลยี', 'sector'], ['XLF', 'Financials', 'การเงิน', 'sector'], ['XLE', 'Energy', 'พลังงาน', 'sector'], ['XLV', 'Health Care', 'เฮลธ์แคร์', 'sector'],
  ['XLY', 'Consumer Discretionary', 'บริโภคฟุ่มเฟือย', 'sector'], ['XLP', 'Consumer Staples', 'บริโภคจำเป็น', 'sector'], ['XLI', 'Industrials', 'อุตสาหกรรม', 'sector'],
  ['XLB', 'Materials', 'วัสดุ', 'sector'], ['XLU', 'Utilities', 'สาธารณูปโภค', 'sector'], ['XLRE', 'Real Estate', 'อสังหาริมทรัพย์', 'sector'], ['XLC', 'Communication Services', 'สื่อสาร', 'sector'],
  ['SMH', 'Semiconductors', 'เซมิคอนดักเตอร์', 'theme'], ['IGV', 'Software', 'ซอฟต์แวร์', 'theme'], ['XBI', 'Biotech', 'ไบโอเทค', 'theme'], ['ITA', 'Aerospace & Defense', 'อวกาศและกลาโหม', 'theme'],
  ['GDX', 'Gold Miners', 'เหมืองทอง', 'theme'], ['KRE', 'Regional Banks', 'ธนาคารภูมิภาค', 'theme'], ['ARKK', 'Innovation', 'นวัตกรรม', 'theme']
];
const MACRO = [
  ['TLT', 'US Treasury 20+Y', 'พันธบัตรระยะยาว', 'macro'], ['IEF', 'US Treasury 7-10Y', 'พันธบัตรระยะกลาง', 'macro'], ['HYG', 'High Yield Bonds', 'หุ้นกู้ความเสี่ยงสูง', 'macro'],
  ['UUP', 'US Dollar', 'ดัชนีดอลลาร์', 'macro'], ['GLD', 'Gold', 'ทองคำ', 'macro'], ['SLV', 'Silver', 'เงิน', 'macro'], ['USO', 'Oil', 'น้ำมันดิบ', 'macro'], ['DBC', 'Commodities', 'สินค้าโภคภัณฑ์', 'macro']
];
const STOCKS = ['AAPL', 'MSFT', 'NVDA', 'GOOGL', 'AMZN', 'META', 'AVGO', 'TSLA', 'LLY', 'JPM', 'V', 'WMT', 'XOM', 'UNH', 'MA', 'ORCL', 'COST', 'HD', 'PG', 'JNJ',
  'NFLX', 'BAC', 'ABBV', 'CRM', 'KO', 'CVX', 'AMD', 'MRK', 'CSCO', 'PEP', 'ADBE', 'MCD', 'GE', 'DIS', 'QCOM', 'PLTR', 'MU', 'RKLB', 'TSM', 'INTC'];

async function summarize(symbol, meta) {
  const r = await yahooChart(symbol, '2y', '1d');
  const q = r.indicators.quote[0], c = [];
  (r.timestamp || []).forEach((t, i) => { if (q.close[i] != null && q.open[i] != null && q.high[i] != null && q.low[i] != null) c.push({ time: t, open: q.open[i], high: q.high[i], low: q.low[i], close: q.close[i], volume: q.volume[i] || 0 }); });
  if (c.length < 60) throw new Error('ข้อมูลไม่พอ');
  const info = TA.stageInfo(c), rt = TA.rating(c);
  return { symbol, name: meta ? meta[1] : symbol, th: meta ? meta[2] : '', cat: meta ? meta[3] : 'stock', price: c[c.length - 1].close,
    asOf: c[c.length - 1].time, ret: TA.returns(c), stage: info ? info.stage : null, days: info ? info.days : null, rating: rt.label, ext: rt.ext, pctSma: info ? info.pctFromSma : null };
}

async function runBatches(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) {
    const res = await Promise.allSettled(list.slice(i, i + size).map(([s, m]) => summarize(s, m)));
    res.forEach((x) => { if (x.status === 'fulfilled') out.push(x.value); });
  }
  return out;
}

module.exports = async (req, res) => {
  const group = String(req.query.group || 'stocks');
  let list;
  if (group === 'etf') list = ETF.map((m) => [m[0], m]);
  else if (group === 'macro') list = MACRO.map((m) => [m[0], m]);
  else if (group === 'custom') {
    const syms = String(req.query.symbols || '').toUpperCase().split(',').map((s) => s.trim()).filter((s) => /^[A-Z][A-Z.\-]{0,9}$/.test(s)).slice(0, 15);
    if (!syms.length) return res.status(400).json({ error: 'ไม่มี symbol' });
    list = syms.map((s) => [s, null]);
  } else list = STOCKS.map((s) => [s, null]);
  try {
    const items = await runBatches(list, 10);
    if (!items.length) throw new Error('ดึงข้อมูลจาก Yahoo ไม่สำเร็จ');
    cache(res, 900);
    res.status(200).json({ group, updated: Math.max(...items.map((x) => x.asOf)), total: list.length, items });
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
};
module.exports.STOCKS = STOCKS;
