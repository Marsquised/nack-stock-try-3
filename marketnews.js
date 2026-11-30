const { cache, finnhub } = require('./_lib');
const { classify, aggregate } = require('./_news');

module.exports = async (req, res) => {
  try {
    const items = await finnhub('/news', { category: 'general' });
    const news = (Array.isArray(items) ? items : []).filter((n) => n.headline && n.url).sort((a, b) => b.datetime - a.datetime).slice(0, 25)
      .map((n) => ({ headline: n.headline, summary: (n.summary || '').slice(0, 240), source: n.source, url: n.url, time: n.datetime, ...classify(n, { symbol: '@@', name: '' }) }));
    cache(res, 300);
    res.status(200).json({ news, agg: aggregate(news) });
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
};
