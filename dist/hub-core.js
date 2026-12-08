'use strict';
/*
 * Shared foundation for the Stockbit-reference modules (Markets, Broker Analysis,
 * Stream, Chat, E-IPO). Everything here is deterministic demo data derived from the
 * bundled `stocks` snapshot, so the same symbol/broker/date always yields the same
 * numbers across panels. Nothing here is a live feed or a recommendation.
 */
(() => {
  // ---------- deterministic randomness ----------
  function hash(text) {
    let h = 2166136261;
    for (const ch of String(text)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let a = typeof seed === 'number' ? seed >>> 0 : hash(seed);
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = (seed, min = 0, max = 1) => min + rng(seed)() * (max - min);

  // ---------- formatting ----------
  function compact(v, d = 1) {
    if (v === null || v === undefined || !Number.isFinite(Number(v))) return '—';
    const n = Number(v), a = Math.abs(n);
    const [div, suffix] = a >= 1e12 ? [1e12, 'T'] : a >= 1e9 ? [1e9, 'B'] : a >= 1e6 ? [1e6, 'M'] : a >= 1e3 ? [1e3, 'K'] : [1, ''];
    return (n / div).toLocaleString('en-US', { minimumFractionDigits: suffix ? d : 0, maximumFractionDigits: suffix ? d : 0 }) + suffix;
  }
  const signed = (v, d = 2) => (v > 0 ? '+' : '') + fmt(v, d);
  const signedPct = (v, d = 2) => (v > 0 ? '+' : '') + fmt(v, d) + '%';
  const tone = v => v > 0 ? 'up' : v < 0 ? 'down' : 'flat';
  // Formatters are expensive to construct; reuse them (these run thousands of times per render).
  const fmtCache = new Map();
  const formatter = (locale, opts) => { const k = locale + JSON.stringify(opts); let f = fmtCache.get(k); if (!f) { f = new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Jakarta', ...opts }); fmtCache.set(k, f); } return f; };
  const dateFmt = (d, opts = { day: '2-digit', month: 'short', year: 'numeric' }) => formatter('en-GB', opts).format(d);
  const isoCache = new Map();
  const isoDay = d => { const t = +d; let v = isoCache.get(t); if (v === undefined) { v = formatter('en-CA', {}).format(d); if (isoCache.size > 5000) isoCache.clear(); isoCache.set(t, v); } return v; };

  // ---------- trading calendar ----------
  // Published equity-market closures, including the year-end trading holidays.
  // https://web.ksei.co.id/services/schedule-c-best-instruction
  const marketHolidays = new Set([
    '2025-01-01', '2025-01-27', '2025-01-28', '2025-01-29', '2025-03-28', '2025-03-31', '2025-04-01', '2025-04-02', '2025-04-03', '2025-04-04',
    '2025-04-07', '2025-04-18', '2025-05-01', '2025-05-12', '2025-05-13', '2025-05-29', '2025-05-30', '2025-06-06', '2025-06-09', '2025-06-27',
    '2025-08-18', '2025-09-05', '2025-12-25', '2025-12-26', '2025-12-31',
    '2026-01-01', '2026-01-16', '2026-02-16', '2026-02-17', '2026-03-18', '2026-03-19', '2026-03-20', '2026-03-23', '2026-03-24', '2026-04-03',
    '2026-05-01', '2026-05-14', '2026-05-15', '2026-05-27', '2026-05-28', '2026-06-01', '2026-06-16', '2026-08-17', '2026-08-25', '2026-12-24',
    '2026-12-25', '2026-12-31',
    '2027-01-01', '2027-01-05', '2027-02-05', '2027-03-08', '2027-03-09', '2027-03-10', '2027-03-11', '2027-03-12', '2027-03-15', '2027-03-25',
    '2027-03-26', '2027-05-06', '2027-05-17', '2027-05-18', '2027-05-19', '2027-05-20', '2027-06-01', '2027-08-17', '2027-12-24', '2027-12-31'
  ]);
  const jakartaDay = date => new Date(isoDay(date) + 'T12:00:00+07:00');
  const isOpenDay = date => date.getUTCDay() > 0 && date.getUTCDay() < 6 && !marketHolidays.has(isoDay(date));
  function tradingDays(count, end = new Date()) {
    const out = [];
    const d = jakartaDay(end);
    while (out.length < count) {
      if (isOpenDay(d)) out.unshift(new Date(d));
      d.setUTCDate(d.getUTCDate() - 1);
    }
    return out;
  }
  const PERIODS = {
    '1D': 1, 'Latest': 1, 'Prev Day': 1, '1W': 5, 'Last 7D': 5, '1M': 21, 'Last 1M': 21, 'This Month': null,
    'Prev Month': null, '3M': 63, 'Last 3M': 63, 'Last 6M': 126, 'YTD': null, 'Year to Date': null, '1Y': 250, 'Last 1Y': 250
  };
  // Returns {days:[Date...], label:'start – end'} for a preset. Ranges are normalised trading days.
  function periodRange(preset, end = new Date()) {
    end = jakartaDay(end);
    const all = tradingDays(260, end);
    let days;
    if (preset === 'Prev Day') days = all.slice(-2, -1);
    else if (preset === 'This Month') days = all.filter(d => d.getUTCMonth() === end.getUTCMonth() && d.getUTCFullYear() === end.getUTCFullYear());
    else if (preset === 'Prev Month') { const m = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 1, 1)); days = all.filter(d => d.getUTCMonth() === m.getUTCMonth() && d.getUTCFullYear() === m.getUTCFullYear()); }
    else if (preset === 'YTD' || preset === 'Year to Date') days = all.filter(d => d.getUTCFullYear() === end.getUTCFullYear());
    else days = all.slice(-(PERIODS[preset] || 1));
    if (!days.length) days = all.slice(-1);
    const label = days.length === 1 ? dateFmt(days[0]) : dateFmt(days[0]) + ' – ' + dateFmt(days[days.length - 1]);
    return { days, label };
  }

  // ---------- reference data ----------
  const brokers = [
    ['YP', 'Mirae Asset Sekuritas Indonesia', 'Local'], ['PD', 'Indo Premier Sekuritas', 'Local'], ['XL', 'Stockbit Sekuritas Digital', 'Local'],
    ['CC', 'Mandiri Sekuritas', 'BUMN'], ['NI', 'BNI Sekuritas', 'BUMN'], ['OD', 'BRI Danareksa Sekuritas', 'BUMN'], ['DX', 'Bahana Sekuritas', 'BUMN'],
    ['AK', 'UBS Sekuritas Indonesia', 'Foreign'], ['BK', 'J.P. Morgan Sekuritas Indonesia', 'Foreign'], ['KZ', 'CLSA Sekuritas Indonesia', 'Foreign'],
    ['RX', 'Macquarie Sekuritas Indonesia', 'Foreign'], ['ZP', 'Maybank Sekuritas Indonesia', 'Foreign'], ['KK', 'Phillip Sekuritas Indonesia', 'Foreign'],
    ['LG', 'Trimegah Sekuritas Indonesia', 'Local'], ['SQ', 'BCA Sekuritas', 'Local'], ['EP', 'MNC Sekuritas', 'Local'], ['GR', 'Panin Sekuritas', 'Local'],
    ['AZ', 'Sucor Sekuritas', 'Local'], ['MG', 'Semesta Indovest Sekuritas', 'Local'], ['CP', 'KB Valbury Sekuritas', 'Foreign']
  ].map(([code, name, type]) => ({ code, name, type }));
  const broker = code => brokers.find(b => b.code === code);
  const stockBy = code => stocks.find(s => s.code === code);
  const INVESTORS = ['All Investor', 'Foreign', 'Domestic'];
  const MARKETS = ['All Market', 'Regular', 'Tunai', 'Nego'];
  const MARKET_SHARE = { 'All Market': 1, Regular: 0.9, Tunai: 0.015, Nego: 0.085 };

  // Daily close series that ends on the snapshot price (random walk backwards).
  const closeCache = new Map();
  function closes(code, count = 260) {
    const key = code + ':' + count;
    if (closeCache.has(key)) return closeCache.get(key);
    const s = stockBy(code); const r = rng('close:' + code);
    const out = new Array(count); out[count - 1] = s.livePivot ?? s.price; out[count - 2] = s.prev;
    for (let i = count - 3; i >= 0; i--) out[i] = Math.max(1, Math.round(out[i + 1] * (1 + (r() - 0.5) * 0.04)));
    closeCache.set(key, out); return out;
  }
  // Close for a calendar day, aligned to the same 260-trading-day calendar.
  let dayIndex = null;
  function closeOn(code, day) {
    if (!dayIndex) { dayIndex = new Map(); tradingDays(260).forEach((d, i) => dayIndex.set(isoDay(d), i)); }
    const i = dayIndex.get(isoDay(day));
    return Number.isInteger(i) ? closes(code)[i] : stockBy(code).price;
  }

  // The broker × stock × day cube. Every broker panel reads from here so values stay
  // consistent between charts, rankings, summaries and the daily calendar.
  function cell(brokerCode, code, day, filters = {}) {
    const s = stockBy(code), b = broker(brokerCode);
    if (!s || !b) return null;
    const dayKey = isoDay(day);
    const r = rng(['cube', brokerCode, code, dayKey].join(':'));
    const affinity = rand('aff:' + brokerCode + code, 0.05, 1) ** 2;
    const liquidity = s.valueRaw ? Math.min(6e11, s.valueRaw) : 2e9 + rand('liq:' + code, 0, 4.5e10);
    const base = (2e8 + liquidity * 0.9) * affinity * 0.12;
    const bias = rand('bias:' + brokerCode + code, -0.35, 0.35);
    let bVal = base * (0.5 + r()) * (1 + bias), sVal = base * (0.5 + r()) * (1 - bias);
    const foreignShare = b.type === 'Foreign' ? 0.92 : b.type === 'BUMN' ? 0.18 : 0.07;
    const inv = filters.investor === 'Foreign' ? foreignShare : filters.investor === 'Domestic' ? 1 - foreignShare : 1;
    const mk = MARKET_SHARE[filters.market || 'All Market'] ?? 1;
    bVal *= inv * mk; sVal *= inv * mk;
    const dayClose = closeOn(code, day);
    const bAvg = Math.max(1, Math.round(dayClose * (1 + (r() - 0.5) * 0.01))), sAvg = Math.max(1, Math.round(dayClose * (1 + (r() - 0.5) * 0.01)));
    const bLot = Math.round(bVal / bAvg / 100), sLot = Math.round(sVal / sAvg / 100);
    const bSize = 20 + r() * 80, sSize = 20 + r() * 80;
    return { bVal: bLot * bAvg * 100, sVal: sLot * sAvg * 100, bLot, sLot, bAvg, sAvg,
      bFreq: bLot && Math.max(1, Math.round(bLot / bSize)), sFreq: sLot && Math.max(1, Math.round(sLot / sSize)), close: dayClose };
  }
  // Aggregates are deterministic, so they are memoised; the cache resets when it grows large.
  const aggCache = new Map();
  function aggregate(brokerCode, code, days, filters) {
    const key = brokerCode + '|' + code + '|' + (days.length ? isoDay(days[0]) + '>' + isoDay(days[days.length - 1]) : '') + '|' + days.length + '|' + (filters?.investor || '') + '|' + (filters?.market || '');
    const hit = aggCache.get(key); if (hit) return hit;
    if (aggCache.size > 60000) aggCache.clear();
    const t = { bVal: 0, sVal: 0, bLot: 0, sLot: 0, bFreq: 0, sFreq: 0 };
    for (const d of days) { const c = cell(brokerCode, code, d, filters); if (!c) continue; for (const k in t) t[k] += c[k]; }
    t.bAvg = t.bLot ? Math.round(t.bVal / t.bLot / 100) : null;
    t.sAvg = t.sLot ? Math.round(t.sVal / t.sLot / 100) : null;
    t.nVal = t.bVal - t.sVal; t.nLot = t.bLot - t.sLot;
    aggCache.set(key, t);
    return t;
  }

  const matchedLedger = new Map();
  const emptyBrokerActivity = () => ({ bVal: 0, sVal: 0, bLot: 0, sLot: 0, bFreq: 0, sFreq: 0 });
  function matchedDay(code, day) {
    const dayKey = isoDay(day), key = code + '|' + dayKey;
    if (matchedLedger.has(key)) return matchedLedger.get(key);
    if (matchedLedger.size >= 3000) matchedLedger.clear();
    const close = closeOn(code, day);
    const trades = [];
    if (isOpenDay(jakartaDay(day))) {
      // Use the demo liquidity profile as weights, then match whole lots against one shared book.
      const weights = brokers.map(b => ({ b, ...cell(b.code, code, day) }));
      const buyVolume = weights.reduce((sum, order) => sum + order.bLot, 0);
      const sellVolume = weights.reduce((sum, order) => sum + order.sLot, 0);
      const totalLots = Math.round((buyVolume + sellVolume) / 2);
      const random = rng('match:' + key);
      function book(side, volume, lots) {
        let previous = 0, cumulative = 0;
        return weights.map(order => ({ order, orderKey: random() })).sort((a, b) => a.orderKey - b.orderKey)
          .flatMap(({ order }) => {
            cumulative += volume ? order[side + 'Lot'] : order.bLot + order.sLot;
            const next = Math.round(cumulative / (volume || buyVolume + sellVolume) * lots);
            const remaining = next - previous;
            previous = next;
            return remaining > 0 ? [{ broker: order.b, remaining }] : [];
          });
      }
      for (const market of MARKETS.slice(1)) {
        const lots = Math.round(totalLots * MARKET_SHARE[market]);
        if (!lots) continue;
        const buy = book('b', buyVolume, lots), sell = book('s', sellVolume, lots);
        let i = 0, j = 0;
        while (i < buy.length && j < sell.length) {
          const buyer = buy[i], seller = sell[j];
          const lot = Math.min(buyer.remaining, seller.remaining);
          const price = Math.max(1, Math.round(close * (1 + (random() - .5) * .016)));
          const initiator = random() < .5 ? buyer.broker : seller.broker;
          const foreignShare = initiator.type === 'Foreign' ? .92 : initiator.type === 'BUMN' ? .18 : .07;
          const investor = random() < foreignShare ? 'Foreign' : 'Domestic';
          trades.push({ buyer: buyer.broker.code, seller: seller.broker.code, market, investor,
            lot, value: lot * price * 100, freq: Math.max(1, Math.round(lot / (20 + random() * 80))) });
          buyer.remaining -= lot;
          seller.remaining -= lot;
          if (!buyer.remaining) i++;
          if (!seller.remaining) j++;
        }
      }
    }
    const result = { trades, scopes: new Map() };
    matchedLedger.set(key, result);
    return result;
  }
  const matchingMarket = (trade, market) => !MARKETS.includes(market) || market === 'All Market' || trade.market === market;
  const matchingInvestor = (trade, investor) => !INVESTORS.includes(investor) || investor === 'All Investor' || trade.investor === investor;
  function matchingTrades(ledger, { investor, market }) {
    return ledger.trades.filter(trade => matchingMarket(trade, market) && matchingInvestor(trade, investor));
  }
  function addSide(activity, side, trade) {
    activity[side + 'Val'] += trade.value;
    activity[side + 'Lot'] += trade.lot;
    activity[side + 'Freq'] += trade.freq;
  }
  function matchedBrokerCell(brokerCode, code, day, filters = {}) {
    const ledger = matchedDay(code, day);
    const key = (filters.market || 'All Market') + '|' + (filters.investor || 'All Investor');
    if (!ledger.scopes.has(key)) {
      const cells = Object.fromEntries(brokers.map(b => [b.code, emptyBrokerActivity()]));
      for (const trade of matchingTrades(ledger, filters)) {
        addSide(cells[trade.buyer], 'b', trade);
        addSide(cells[trade.seller], 's', trade);
      }
      ledger.scopes.set(key, cells);
    }
    return ledger.scopes.get(key)[brokerCode];
  }
  function matchedBrokerTotals(brokerCode, code, days, filters) {
    const total = emptyBrokerActivity();
    for (const day of days) {
      const activity = matchedBrokerCell(brokerCode, code, day, filters);
      for (const field of Object.keys(total)) total[field] += activity[field];
    }
    return { ...total, nVal: total.bVal - total.sVal, nLot: total.bLot - total.sLot,
      bAvg: total.bLot ? total.bVal / (total.bLot * 100) : null,
      sAvg: total.sLot ? total.sVal / (total.sLot * 100) : null };
  }
  function matchedBrokerPairs(code, days, filters) {
    const pairs = new Map();
    for (const day of days) {
      for (const { buyer, seller, value, lot } of matchingTrades(matchedDay(code, day), filters)) {
        const key = buyer + ':' + seller;
        if (!pairs.has(key)) pairs.set(key, { buyer, seller, value: 0, lot: 0 });
        const pair = pairs.get(key);
        pair.value += value;
        pair.lot += lot;
      }
    }
    return [...pairs.values()];
  }
  // The most actively traded stocks (by price × volume). Broker-flow views rank within this set
  // so they stay fast with the full 911-stock universe; thinly traded names rarely move broker rankings.
  let activeCache = null;
  function active(n = 150) {
    if (!activeCache || activeCache.len !== stocks.length) activeCache = { len: stocks.length, list: [...stocks].sort((a, b) => (b.valueRaw || 0) - (a.valueRaw || 0) || a.code.localeCompare(b.code)) };
    return activeCache.list.slice(0, n);
  }

  // ---------- SVG charts ----------
  function scale(values, h, pad = 6) {
    let min = Infinity, max = -Infinity;
    for (const value of values) {
      if (!Number.isFinite(value)) continue;
      if (value < min) min = value;
      if (value > max) max = value;
    }
    if (min === max) { min -= 1; max += 1; }
    return { min, max, y: v => pad + (h - pad * 2) * (1 - (v - min) / (max - min)) };
  }
  function linePath(values, w, h, sc) {
    const step = values.length > 1 ? w / (values.length - 1) : 0;
    return values.map((v, i) => (i ? 'L' : 'M') + (i * step).toFixed(1) + ' ' + sc.y(v).toFixed(1)).join(' ');
  }
  function sparkline(values, { w = 80, h = 24, cls: c, reference } = {}) {
    if (!values.length) return '';
    const hasReference=Number.isFinite(reference);
    const sc=scale(hasReference?[...values,reference]:values,h,2),d=linePath(values,w,h,sc);
    const y=hasReference?sc.y(reference).toFixed(1):'';
    const t = c || tone(values[values.length - 1] - values[0]);
    return `<svg class="hub-spark ${t}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${hasReference?`<line class="hub-spark-reference" x1="0" x2="${w}" y1="${y}" y2="${y}"/>`: ''}<path d="${d}"/></svg>`;
  }
  // Reserve space between the reference marker and the right-hand axis labels.
  const linePlotWidth = (width, reference) => reference ? Math.max(1, width - 42) : width;
  function lineScale(series, h, { domain, zero, reference }) {
    const values = series.flatMap(s => s.values);
    if (Array.isArray(domain)) values.push(...domain);
    if (zero) values.push(0);
    if (Number.isFinite(reference?.value)) values.push(reference.value);
    return scale(values, h - 18, 10);
  }
  // Multi-series line chart with an optional dotted price reference.
  function lineChart(series, { w = 640, h = 220, labels = [], zero = false, area = false, ariaLabel = 'Chart', format = v => compact(v), domain = null, showGrid = true, reference = null, secondary = null, bands = [], ticks = null } = {}) {
    const sc = lineScale(series, h, { domain, zero, reference });
    const axisTicks = ticks || [sc.max, (sc.max + sc.min) / 2, sc.min];
    const plotW = linePlotWidth(w, secondary || reference);
    const stripes = bands.map(b => `<rect x="0" y="${sc.y(b.to)}" width="${plotW}" height="${sc.y(b.from)-sc.y(b.to)}" fill="${b.color}"/>`).join('');
    const grid = axisTicks.map(t => `${showGrid ? `<line x1="0" x2="${plotW}" y1="${sc.y(t)}" y2="${sc.y(t)}" class="hub-grid"/>` : ''}<text x="${secondary ? 2 : w - 2}" y="${sc.y(t) - 3}" class="hub-axis" text-anchor="${secondary ? 'start' : 'end'}">${format(t)}</text>`).join('');
    const zeroLine = zero ? `<line x1="0" x2="${plotW}" y1="${sc.y(0)}" y2="${sc.y(0)}" class="hub-zero"/>` : '';
    const paths = series.map(s => {
      const d = linePath(s.values, plotW, h - 18, sc);
      const fill = area ? `<path d="${d} L${plotW} ${h - 18} L0 ${h - 18} Z" class="hub-area" style="fill:${s.color}"/>` : '';
      return `${fill}<path d="${d}" class="hub-line" data-chart-series="${esc(s.code || '')}" style="stroke:${s.color}"/>`;
    }).join('');
    const hasReference = Number.isFinite(reference?.value);
    const refY = hasReference ? sc.y(reference.value) : 0;
    const refLine = hasReference ? `<line class="hub-reference" x1="0" x2="${plotW}" y1="${refY}" y2="${refY}"/>` : '';
    const marker = hasReference ? `<circle class="hub-reference-dot" cx="${plotW}" cy="${refY}" r="3"><title>${esc(reference.label)}</title></circle>` : '';
    const n = labels.length, xl = n ? [...new Set([0, Math.floor(n / 2), n - 1])].map(i => `<text x="${n > 1 ? i / (n - 1) * plotW : 0}" y="${h - 3}" class="hub-axis" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${esc(labels[i])}</text>`).join('') : '';
    const price = secondary ? secondaryChart(secondary, w, h, plotW) : '';
    return `<svg class="hub-chart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${esc(hasReference ? ariaLabel + ' · ' + reference.label : ariaLabel)}">${stripes}${grid}${zeroLine}${refLine}${price}${paths}${marker}${xl}</svg>`;
  }
  function secondaryChart(series, width, height, plotW) {
    const sc = scale(series.bars ? series.bars.flatMap(b => [b.low, b.high]) : series.values, height - 18, 10);
    const labels = [sc.max, (sc.max + sc.min) / 2, sc.min].map(value =>
      `<text x="${width - 2}" y="${sc.y(value) - 3}" class="hub-axis" text-anchor="end">${fmt(value)}</text>`).join('');
    if (!series.bars) return `${labels}<path d="${linePath(series.values, plotW, height, sc)}" class="hub-line ba-price-line"/>`;
    const step = plotW / Math.max(1, series.bars.length - 1), size = Math.min(8, step * .65);
    return labels + series.bars.map((bar, i) => {
      const x = i * step, open = sc.y(bar.open), close = sc.y(bar.close);
      return `<g class="ba-candle ${tone(bar.close - bar.open)}"><line x1="${x}" x2="${x}" y1="${sc.y(bar.low)}" y2="${sc.y(bar.high)}"/><rect x="${x - size / 2}" y="${Math.min(open, close)}" width="${size}" height="${Math.max(1, Math.abs(close - open))}"/></g>`;
    }).join('');
  }
  // A chart that sizes itself to its container (so pages can fit the screen without
  // distorting text). The placeholder is filled after render and on resize.
  const fitSpecs = new Map(); let fitSeq = 0;
  function fitChart(series, opts = {}) {
    const id = 'fit' + (++fitSeq);
    fitSpecs.set(id, { series, opts });
    if (fitSpecs.size > 400) fitSpecs.delete(fitSpecs.keys().next().value);
    return `<div class="hub-fit" data-fit="${id}" style="--min-h:${opts.minH || 90}px"></div>`;
  }
  function fillCharts(all = false) {
    document.querySelectorAll('.hub-fit').forEach(el => {
      const spec = fitSpecs.get(el.dataset.fit); if (!spec) return;
      const w = Math.round(el.clientWidth), h = Math.round(el.clientHeight);
      if (!w || !h || (!all && el.dataset.size === w + 'x' + h)) return;
      el.dataset.size = w + 'x' + h;
      el.innerHTML = lineChart(spec.series, { ...spec.opts, w, h }).replace('preserveAspectRatio="none"', 'preserveAspectRatio="none" width="' + w + '" height="' + h + '"');
    });
  }
  // Hover read-out for self-sizing charts: a guide line, a dot per series and a tooltip with the
  // label (date/time) and each series' value, using the chart's own number format.
  function hideTip(el) { (el || document).querySelectorAll('.hub-tip,.hub-tip-line,.hub-tip-dot').forEach(x => x.remove()); }
  document.addEventListener('pointermove', e => {
    const el = e.target.closest?.('.hub-fit');
    if (!el) { if (document.querySelector('.hub-tip')) hideTip(); return; }
    const spec = fitSpecs.get(el.dataset.fit); if (!spec) return;
    const { secondary, sortTip } = spec.opts;
    const n = Math.max(0, secondary?.values.length || 0, ...spec.series.map(s => s.values.length)); if (n < 2) return;
    const r = el.getBoundingClientRect(), w = r.width, h = r.height;
    const plotW = linePlotWidth(w, secondary || spec.opts.reference);
    const i = Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / plotW)) * (n - 1)), x = i / (n - 1) * plotW;
    const sc = lineScale(spec.series, h, spec.opts), f = spec.opts.tipFormat || spec.opts.format || (v => fmt(v));
    hideTip(el);
    const line = document.createElement('div'); line.className = 'hub-tip-line'; line.style.left = x + 'px'; el.appendChild(line);
    spec.series.forEach(s => { if (!Number.isFinite(s.values[i])) return; const d = document.createElement('div'); d.className = 'hub-tip-dot'; d.style.cssText = `left:${x}px;top:${sc.y(s.values[i])}px;background:${s.color}`; el.appendChild(d); });
    const tip = document.createElement('div'); tip.className = 'hub-tip'; tip.setAttribute('role', 'status');
    const label = (spec.opts.tipLabels || spec.opts.labels)?.[i];
    const ordered = sortTip ? [...spec.series].sort((a, b) => b.values[i] - a.values[i]) : spec.series;
    tip.innerHTML = (label ? `<div class="hub-tip-label">${esc(label)}</div>` : '') +
      (secondary ? `<div>Price<b>${fmt(secondary.values[i])}</b></div>` : '') +
      ordered.map(s => Number.isFinite(s.values[i]) ? `<div><i style="background:${s.color}"></i>${esc(s.code || s.name || spec.opts.seriesName || '')}<b>${esc(f(s.values[i]))}</b></div>` : '').join('');
    el.appendChild(tip);
    const tw = tip.offsetWidth; tip.style.left = (x + 12 + tw > w ? Math.max(0, x - tw - 12) : x + 12) + 'px'; tip.style.top = '4px';
  });
  document.addEventListener('pointerleave', e => { if (e.target?.classList?.contains('hub-fit')) hideTip(e.target); }, true);
  new MutationObserver(() => requestAnimationFrame(() => fillCharts())).observe(document.getElementById('app'), { childList: true, subtree: true });
  new ResizeObserver(() => fillCharts()).observe(document.documentElement);
  window.addEventListener('resize', () => requestAnimationFrame(() => fillCharts()));
  const PALETTE = ['var(--orange)', 'var(--chart-blue)', 'var(--chart-gray)', 'var(--chart-navy)', 'var(--chart-cyan)', 'var(--chart-sky)', 'var(--chart-silver)', 'var(--cancel)'];

  // ---------- small UI helpers ----------
  const seg = (name, options, active, extra = '') => `<div class="hub-seg" role="group" ${extra}>${options.map(o => `<button data-hub-set="${name}" data-value="${esc(o)}" aria-pressed="${o === active}" class="${o === active ? 'active' : ''}">${esc(o)}</button>`).join('')}</div>`;
  const select = (name, options, active, label, optionLabel = value => value) => `<label class="hub-select"><span class="sr-only">${esc(label || name)}</span><select data-hub-select="${name}" aria-label="${esc(label || name)}">${options.map(o => `<option value="${esc(o)}" ${o === active ? 'selected' : ''}>${esc(optionLabel(o))}</option>`).join('')}</select></label>`;
  const logo = s => { const img = window.MAPSLogos?.img(MAPSInstruments.get(s.code)?.underlying||s.underlying||s.code) || ''; return `<span class="hub-logo${img ? ' has-logo' : ''}" aria-hidden="true" style="--hue:${hash(s.code) % 360}">${esc(s.code.slice(0, 2))}${img}</span>`; };
  const symbolCell = (s, extra = '', badge = '') => `<button class="hub-symbol" data-hub-stock="${s.code}" title="Open ${s.code} details">${logo(s)}<span>${badge?`<span class="hub-stock-name"><strong>${s.code}</strong>${badge}</span>`:`<strong>${s.code}</strong>`}${extra}</span></button>`;
  const changeCell = s => {
    const change = pct(s), direction = tone(change);
    return `<span class="${direction}">${fmt(s.price)} <small class="${direction}">${signedPct(change)}</small></span>`;
  };
  const demoTag = (text = 'DEMO DATA') => `<span class="tag demo">${text}</span>`;
  const empty = (title, text = '', iconName = 'inbox') => `<div class="hub-empty">${icon(iconName)}<strong>${esc(title)}</strong>${text ? `<span>${esc(text)}</span>` : ''}</div>`;

  // ---------- module state with change → render ----------
  // Each page keeps its own view state object; `set` updates it and re-renders, keeping scroll.
  const views = {};
  function view(name, initial) { if (!views[name]) views[name] = { ...initial }; return views[name]; }
  function rerender() {
    const main = document.getElementById('workspace'), top = main?.scrollTop || 0;
    const scrolls = [...document.querySelectorAll('[data-keep-scroll]')].map(el => [el.dataset.keepScroll, el.scrollTop, el.scrollLeft]);
    render();
    const m = document.getElementById('workspace'); if (m) m.scrollTop = top;
    scrolls.forEach(([k, t, l]) => { const el = document.querySelector(`[data-keep-scroll="${k}"]`); if (el) { el.scrollTop = t; el.scrollLeft = l; } });
  }

  // Generic setters: data-hub-set="viewName.prop" + data-value, and <select data-hub-select="viewName.prop">.
  // Optional hooks: views[name].$onChange(prop, value) can veto/adjust before re-render.
  function assign(path, value) {
    const [name, prop] = path.split('.');
    const v = views[name]; if (!v) return;
    v[prop] = value;
    if (typeof v.$onChange === 'function') v.$onChange(prop, value);
    rerender();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-hub-set]');
    if (b) { e.preventDefault(); assign(b.dataset.hubSet, b.dataset.value); }
  });
  document.addEventListener('change', e => {
    const s = e.target.closest('[data-hub-select]');
    if (s) assign(s.dataset.hubSelect, s.value);
  });

  // ---------- full screen (whole page / workspace tab) ----------
  // Hides the sidebar, top bar and ticker and asks the browser for full screen. If the browser
  // refuses (e.g. inside an embedded preview), the in-app focus mode still applies. Esc exits.
  const focusOn = () => document.body.classList.contains('app-focus');
  function fullscreenButton(useArrows = false) {
    const on = focusOn();
    const symbol = on ? 'minimize' : 'maximize';
    return `<button class="icon-btn hub-fs-btn ${on ? 'is-on' : ''}" data-hub-fullscreen aria-pressed="${on}" aria-label="${on ? 'Exit full screen' : 'Full screen'}" title="${on ? 'Exit full screen (Esc)' : 'Full screen — hide menus and use the whole screen'}">${icon(useArrows ? symbol + '-2' : symbol)}</button>`;
  }
  function setFocus(on) {
    document.body.classList.toggle('app-focus', on);
    if (on && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => { /* in-app focus mode only */ });
    if (!on && document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    rerender();
    document.querySelector('[data-hub-fullscreen]')?.focus();
    if (on) toast('Full screen. Press Esc or the button again to exit.');
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-hub-fullscreen]')) { e.preventDefault(); setFocus(!focusOn()); } });
  // Leaving browser full screen with Esc also leaves focus mode.
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && focusOn()) { document.body.classList.remove('app-focus'); rerender(); } });

  // ---------- maximize a panel within its page ----------
  // scope (e.g. 'mk', 'ba') -> id of the maximized panel. Escape restores.
  const maxed = {};
  const isMax = (scope, id) => maxed[scope] === id;
  const anyMax = scope => !!maxed[scope];
  const clearMax = scope => { maxed[scope] = null; };
  function maxButton(scope, id, label = 'panel') {
    const on = isMax(scope, id);
    return `<button class="icon-btn small hub-max-btn" data-hub-max="${scope}:${id}" aria-pressed="${on}" aria-label="${on ? 'Restore' : 'Maximize'} ${esc(label)}" title="${on ? 'Restore (Esc)' : 'Maximize'}">${icon(on ? 'minimize-2' : 'maximize-2')}</button>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-hub-max]'); if (!b) return;
    e.preventDefault();
    const [scope, id] = b.dataset.hubMax.split(':');
    maxed[scope] = maxed[scope] === id ? null : id;
    rerender();
    document.querySelector(`[data-hub-max="${scope}:${id}"]`)?.focus();
  });
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.key !== 'Escape' || document.querySelector('#overlay .modal') || document.querySelector('.hub-menu')) return;
    const scope = Object.keys(maxed).find(k => maxed[k] && document.querySelector(`[data-hub-max^="${k}:"]`));
    if (scope) { const id = maxed[scope]; maxed[scope] = null; rerender(); document.querySelector(`[data-hub-max="${scope}:${id}"]`)?.focus(); return; }
    // A maximized panel is restored first; the next Esc leaves in-app full screen.
    if (focusOn() && !document.fullscreenElement) setFocus(false);
  });

  // Live character counter for the workspace "Rename Layout" dialog.
  document.addEventListener('input', e => {
    if (e.target.id === 'rename-close') { const c = document.getElementById('rename-count'); if (c) c.textContent = e.target.value.length + '/48'; }
  });

  // ---------- shared stock context menu ----------
  // One reusable menu so every module routes to the same destinations with the symbol carried along.
  const menuItems = [
    ['Buy', 'arrow-down-left', 'buy'], ['Sell', 'arrow-up-right', 'sell'], ['Fast Order', 'zap', 'fast'], null,
    ['Open in workspace', 'panels-top-left', 'workspace'], ['Fundamental & reports', 'file-spreadsheet', 'research'], ['Analyst Recommendations','clipboard-list','analyst'],
    ['Broker Summary', 'users', 'broker'], ['Broker Transaction by Stock', 'chart-network', 'stock-activity'], ['Stream', 'messages-square', 'stream'], null,
    ['Add to Watchlist', 'star', 'watch'], ['Set Price Alert', 'bell', 'alert']
  ];
  let menuEl = null, menuExtras = [], menuAnchor = null;
  function closeMenu(restoreFocus = false) { menuEl?.remove(); menuEl = null; menuExtras = []; if(restoreFocus===true)menuAnchor?.focus?.({preventScroll:true}); menuAnchor = null; }
  // `extras` = [{label, icon, run}] shown above the shared items (e.g. Pin/Remove in a watchlist).
  function openMenu(code, anchor, extras = [], items = menuItems) {
    closeMenu();
    const s = stockBy(code); if (!s) return;
    menuExtras = extras; menuAnchor = anchor;
    menuEl = document.createElement('div');
    menuEl.className = 'hub-menu'; menuEl.setAttribute('role', 'menu'); menuEl.setAttribute('aria-label', code + ' actions');
    menuEl.innerHTML = `<div class="hub-menu-head">${logo(s)}<div><strong>${s.code}</strong><span>${esc(s.name)}</span></div></div>`
      + extras.map((x, i) => `<button role="menuitem" data-hub-extra="${i}">${icon(x.icon)}${esc(x.label)}</button>`).join('') + (extras.length ? '<hr>' : '')
      + items.map(item => item ? `<button role="menuitem" data-hub-menu="${item[2]}" data-code="${code}">${icon(item[1])}${item[0]}</button>` : '<hr>').join('');
    document.body.appendChild(menuEl); icons();
    positionMenu();
    menuEl?.querySelector('button')?.focus({preventScroll:true});
  }
  function positionMenu() {
    if(!menuEl)return;
    if(menuAnchor.isConnected===false){closeMenu();return}
    const r=menuAnchor.getBoundingClientRect(),mw=menuEl.offsetWidth,mh=menuEl.offsetHeight;
    if(r.bottom<0||r.top>innerHeight){closeMenu();return}
    menuEl.style.left=Math.max(8,Math.min(innerWidth-mw-8,r.left))+'px';
    menuEl.style.top=Math.max(8,Math.min(innerHeight-mh-8,r.bottom+mh+8>innerHeight?r.top-mh-4:r.bottom+4))+'px';
  }
  const menuHandlers = {
    buy: code => window.MAPSPortfolio ? MAPSPortfolio.open(code, 'Buy') : selectStock(code, true),
    sell: code => window.MAPSPortfolio ? MAPSPortfolio.open(code, 'Sell') : selectStock(code, true),
    fast: code => window.MAPSFastTrade?.open(code),
    workspace: code => selectStock(code, true),
    'stock-details': code => window.MAPSStockDetail?.open(code),
    position: code => positionDetail(code),
    analyst: code => window.MAPSFundamentals?.openResearch(code,'Analyst Recommendations'),
    research: code => { if (window.MAPSFundamentals?.openResearch) MAPSFundamentals.openResearch(code); else { state.page = 'research'; render(); } },
    broker: code => window.MAPSBroker?.openStock(code),
    'stock-activity': code => window.MAPSBroker?.openStock(code),
    stream: code => window.MAPSCommunity?.openCashtag(code),
    watch: code => window.MAPSWatchlists ? MAPSWatchlists.promptAdd(code) : toast(code + ' added to watchlist'),
    alert: code => {
      const s = stockBy(code);
      modal('Set price alert · ' + code, `<p>A local alert note for ${code}. This prototype does not monitor live prices.</p><div class="form-field"><label for="hub-alert-price">Target price · IDR</label><input id="hub-alert-price" type="number" min="1" value="${s.price}"></div>`,
        btn('Cancel', 'close', '') + `<button class="btn primary" data-hub-alert-save="${code}">Save local alert</button>`);
    }
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-hub-alert-save]'); if (!b) return;
    const p = Number(document.getElementById('hub-alert-price')?.value);
    if (!Number.isFinite(p) || p <= 0) { toast('Enter a positive price.'); return; }
    state.alerts.push({ code: b.dataset.hubAlertSave, price: p }); closeModal();
    toast('Local alert saved for ' + b.dataset.hubAlertSave + ' at ' + fmt(p) + '. No live monitoring.');
  });
  document.addEventListener('click', e => {
    const extra = e.target.closest('[data-hub-extra]');
    if (extra) { const run = menuExtras[Number(extra.dataset.hubExtra)]?.run; closeMenu(); run?.(); return; }
    const item = e.target.closest('[data-hub-menu]');
    if (item) { const { hubMenu, code } = item.dataset; closeMenu(true); if (item.closest('#overlay')) closeModal(); menuHandlers[hubMenu]?.(code); return; }
    const trigger = e.target.closest('[data-hub-stock]');
    if (trigger) { e.preventDefault(); e.stopPropagation(); if(window.MAPSStockDetail)MAPSStockDetail.open(trigger.dataset.hubStock);else openMenu(trigger.dataset.hubStock, trigger); return; }
    if (menuEl && !e.target.closest('.hub-menu')) closeMenu();
  }, true);
  document.addEventListener('contextmenu', e => {
    const row = e.target.closest('[data-hub-row]');
    if (!row) return;
    e.preventDefault(); openMenu(row.dataset.hubRow, { getBoundingClientRect: () => ({ left: e.clientX, top: e.clientY, bottom: e.clientY }) });
  });
  document.addEventListener('keydown', e => {
    if (!menuEl) return;
    if (e.key === 'Escape') { closeMenu(true); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const items = [...menuEl.querySelectorAll('button')], i = items.indexOf(document.activeElement);
      items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus(); e.preventDefault();
    }
  });
  window.addEventListener('resize', closeMenu);
  document.addEventListener('scroll', positionMenu, true);

  window.MAPSHub = {
    hash, rng, rand, compact, signed, signedPct, tone, dateFmt, isoDay, isTradingDay: date => isOpenDay(jakartaDay(date)), tradingDays, periodRange, brokers, broker, stockBy,
    INVESTORS, MARKETS, closes, closeOn, cell, aggregate, matchedBrokerCell, matchedBrokerTotals, matchedBrokerPairs,
    active, sparkline, lineChart, fitChart, fillCharts, scale, PALETTE, seg, select, logo, symbolCell, changeCell,
    demoTag, empty, view, rerender, openMenu, closeMenu, maxButton, isMax, anyMax, clearMax, fullscreenButton
  };
})();
