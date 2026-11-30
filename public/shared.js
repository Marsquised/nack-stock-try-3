window.K = (() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (n, d = 2) => n == null || isNaN(n) ? '–' : Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (n, d = 1) => n == null || isNaN(n) ? '–' : (n >= 0 ? '+' : '') + num(n, d) + '%';
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  async function api(path, opt) {
    const r = await fetch('/api/' + path, opt), j = await r.json().catch(() => null);
    if (!r.ok || !j) throw new Error((j && j.error) || `เรียก API ไม่สำเร็จ (HTTP ${r.status})`);
    return j;
  }
  const sk = (n, h = 16) => `<div class="stack">${Array.from({ length: n }, (_, i) => `<span class="sk" style="height:${h}px;width:${i % 2 ? '80%' : '100%'}"></span>`).join('')}</div>`;
  const stageBadge = (s, d) => s ? `<span class="sb s${s}">Stage ${s} · ${TA.STAGE[s].en}${d != null ? ' · ' + d + 'd' : ''}</span>` : '';
  const RCLS = { 'Strong Bullish': 'bull2', 'Bullish': 'bull', 'Neutral': 'neu', 'Bearish': 'bear', 'Strong Bearish': 'bear2' };
  const ratingBadge = (r) => `<span class="rt ${RCLS[r] || 'neu'}">${esc(r)}</span>`;
  const logo = (s) => `<span class="logo"><b>${esc(String(s)[0])}</b><img src="https://financialmodelingprep.com/image-stock/${encodeURIComponent(s)}.png" alt="" loading="lazy" onerror="this.remove()"></span>`;
  const loadList = () => { try { const v = JSON.parse(ls.get('watch') || 'null'); if (Array.isArray(v) && v.length) return v; } catch (e) {} return ['AAPL', 'NVDA', 'MSFT', 'JEPQ', 'SPY']; };

  // ช่องค้นหาพร้อมรายการแนะนำ (debounce 300ms)
  function attachSearch(root, onPick) {
    root.innerHTML = `<form class="sf" autocomplete="off"><input type="text" placeholder="ค้นหาหุ้น เช่น NVDA, Western Digital" aria-label="ค้นหาหุ้น" autocapitalize="characters" spellcheck="false"><button type="submit">ดู</button></form><ul class="sg" hidden></ul>`;
    const inp = root.querySelector('input'), ul = root.querySelector('ul'); let items = [], idx = -1, timer = null, ab = null; const cache = new Map();
    const close = () => { ul.hidden = true; idx = -1; };
    const info = (t) => { ul.innerHTML = `<li class="info">${esc(t)}</li>`; ul.hidden = false; items = []; };
    const show = (l) => { items = l; idx = -1; if (!l.length) return info('ไม่พบหุ้นที่ตรงกับคำค้น'); ul.innerHTML = l.map((r, i) => `<li data-i="${i}" aria-selected="false"><b>${esc(r.symbol)}</b><span>${esc(r.name)}</span></li>`).join(''); ul.hidden = false; };
    const mark = (i) => { idx = i; [...ul.children].forEach((li, k) => li.setAttribute('aria-selected', k === i)); };
    async function suggest(v) {
      const key = v.toUpperCase(); if (cache.has(key)) return show(cache.get(key));
      if (ab) ab.abort(); ab = new AbortController(); info('กำลังค้นหา...');
      try { const j = await api('search?q=' + encodeURIComponent(v), { signal: ab.signal }); cache.set(key, j.results); if (inp.value.trim().toUpperCase() === key) show(j.results); }
      catch (e) { if (e.name !== 'AbortError') info(e.message); }
    }
    inp.addEventListener('input', () => { clearTimeout(timer); const v = inp.value.trim(); if (!v) { if (ab) ab.abort(); return close(); } timer = setTimeout(() => suggest(v), 300); });
    inp.addEventListener('keydown', (e) => {
      if (ul.hidden || !items.length) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); mark((idx + 1) % items.length); } else if (e.key === 'ArrowUp') { e.preventDefault(); mark((idx - 1 + items.length) % items.length); }
      else if (e.key === 'Enter' && idx >= 0) { e.preventDefault(); const s = items[idx].symbol; close(); inp.value = ''; onPick(s); } else if (e.key === 'Escape') close();
    });
    ul.addEventListener('mousedown', (e) => { const li = e.target.closest('li[data-i]'); if (!li) return; e.preventDefault(); const s = items[+li.dataset.i].symbol; close(); inp.value = ''; onPick(s); });
    root.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); const v = inp.value.trim().toUpperCase(); clearTimeout(timer); close(); inp.value = ''; if (/^[A-Z][A-Z.\-]{0,9}$/.test(v)) onPick(v); });
    document.addEventListener('click', (e) => { if (!root.contains(e.target)) close(); });
  }
  return { $, esc, num, pct, ls, api, sk, stageBadge, ratingBadge, logo, loadList, attachSearch };
})();
