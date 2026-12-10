'use strict';
/*
 * Markets dashboard (reference: mapping-fitur-market-desktop.md, M01–M11).
 * Seven independent panels; each keeps its own tab/filter state so changing one
 * never resets another. All values are deterministic demo data from MAPSHub.
 */
(() => {
  const H = window.MAPSHub;
  const { compact, signedPct, tone, rand, rng, seg, select, symbolCell, empty, dateFmt, logo } = H;

  const v = H.view('mk', {
    rtSource: null, rtPaused: false,
    rankingScreen: '0100', listView: 'Most Searched', stockList: 'Rights, Warrants & ETFs', special: 'Day Trade',
    rankBrokerMetric: 'Value', rankBrokerCode: 'BBCA', rankBrokerStockMetric: 'Value',
    rankContinueDays: '10', rankContinueMarket: 'Regular', rankContinueMetric: 'Cont. Buy',
    rankMove: 'Gainer(%)', rankMetric: 'Volume', rankForeignSide: 'Buy', rankForeignMetric: 'Value', rankForeignMarket: 'Regular',
    calendar: 'Today', global: 'Index', overview: 'Sectors', sectorPeriod: '1D', actors: 'Top Broker',
    ihsgOffset: 0,
    brokerMarket: 'All Market', stockInvestor: 'All Investor', stockMarket: 'Regular', stockMetric: 'Net',
    insiderSource: 'All', insiderAction: 'All Action'
  });
  // Running-trade filter is applied via a dialog with Reset/Apply, so it lives outside the auto-rerender view.
  const rtDefault = { action: 'All', market: 'All Market', priceFrom: '', priceTo: '', chgFrom: '', chgTo: '', minLot: 0, maxLot: '', bigLot: 1000, minValue: 0, bigValue: 1e9 };
  let rtFilter = { ...rtDefault };
  let trades = [], queued = 0, seq = 0, pausedAt = 0;

  // ---------- data ----------
  const valueOf = s => s.valueRaw ?? Math.round(rand('val:' + s.code, 2e10, 9e11));
  const volumeOf = s => s.volumeRaw ?? Math.round(valueOf(s) / s.price);
  const freqOf = s => Math.round(rand('freq:' + s.code, 1500, 42000));
  const universe = () => stocks.map(s => ({ s, value: valueOf(s), volume: volumeOf(s), freq: freqOf(s), chg: pct(s) }));

  function negoOnly(t){
    const {clock,weekday}=sessionInfo(t);
    return !['Sat','Sun'].includes(weekday)&&clock>='16:15:00 WIB'&&clock<'16:30:00 WIB';
  }

  function makeTrade(t = new Date(), repeat = null) {
    const r = rng('rt:' + seq++);
    // A split print: same stock and price as the previous trade, a different volume, still its own row.
    if (repeat) {
      const lot = Math.max(1, Math.round((r() ** 2) * 900));
      return { ...repeat, id: seq, time: t, lot, value: repeat.price * lot * 100 };
    }
    // When the tape is limited to a list or one stock, bias new trades towards it so the panel keeps flowing.
    const pool = tapeSourceCodes(v.rtSource).map(H.stockBy).filter(Boolean);
    // Unfiltered tape follows liquidity: most prints come from the 150 most traded names.
    const liquid = H.active(150);
    const s = pool?.length && Math.random() < 0.6 ? pool[Math.floor(Math.random() * pool.length)] : r() < 0.85 ? liquid[Math.floor(r() * liquid.length)] : stocks[Math.floor(r() * stocks.length)];
    const tick = s.price < 200 ? 1 : s.price < 500 ? 2 : s.price < 2000 ? 5 : s.price < 5000 ? 10 : 25;
    const price = Math.max(1, s.price + Math.round((r() - 0.5) * 6) * tick);
    const lot = Math.max(1, Math.round((r() ** 3) * 6000));
    const m = r();
    return { id: seq, time: t, code: s.code, price, action: r() > 0.48 ? 'Buy' : 'Sell', lot, value: price * lot * 100, market: negoOnly(t)||m > 0.97 ? 'Nego' : m > 0.955 ? 'Tunai' : 'Regular', chg: (price - s.prev) / s.prev * 100 };
  }
  function seedTrades() {
    if (trades.length) return;
    const now = new Date();
    const {clock,weekday}=sessionInfo(now);
    if(['Sat','Sun'].includes(weekday))now.setTime(now.getTime()-(weekday==='Sat'?1:2)*86400000);
    const afterClose=['Sat','Sun'].includes(weekday)||clock>='16:30:00 WIB';
    if(afterClose)now.setUTCHours(9,30,0,0);
    const interval=afterClose?30000:1700;
    for (let i = 60; i > 0; i--) { const t = makeTrade(new Date(now.getTime() - i * interval)); t.seed = true; trades.unshift(t); }
  }
  const tapeSourceCodes = source => source?.codes || (source?.list == null ? [] : window.MAPSWatchlists?.codesFor(source.list) || []);
  function tapeSourceLabel(source) {
    if (source?.codes?.length) return source.codes.length === 1 ? source.codes[0] : source.codes.length + ' Stocks';
    if (source?.list != null) return window.MAPSWatchlists?.lists().find(l => l.id === source.list)?.name || 'Watchlist';
    return 'All Stocks';
  }
  function passes(t, codes, f = rtFilter) {
    if (codes && !codes.has(t.code)) return false;
    if (f.action !== 'All' && t.action !== f.action) return false;
    if (f.market !== 'All Market' && t.market !== f.market) return false;
    if (f.priceFrom !== '' && t.price < Number(f.priceFrom)) return false;
    if (f.priceTo !== '' && t.price > Number(f.priceTo)) return false;
    if (f.chgFrom !== '' && t.chg < Number(f.chgFrom)) return false;
    if (f.chgTo !== '' && t.chg > Number(f.chgTo)) return false;
    return t.lot >= f.minLot && (f.maxLot === '' || f.maxLot == null || t.lot <= f.maxLot) && t.value >= f.minValue;
  }
  const filterActive = () => JSON.stringify(rtFilter) !== JSON.stringify(rtDefault);

  // ---------- panels ----------
  function panel(id, title, tabs, body, extra = '') {
    const inWidget = !!panel.widget;
    const movable = !inWidget && !H.anyMax('mk');
    return `<section class="panel mk-panel mk-${id} ${H.isMax('mk', id) && !inWidget ? 'is-max' : ''}" data-mk-panel="${id}" aria-labelledby="mk-${id}-title"><header class="panel-header wm-widget-header mk-panel-header" ${movable ? `data-mk-drag="${id}" tabindex="0" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight" title="Drag or use arrow keys to move the panel"` : ''}><h2 class="panel-title" id="mk-${id}-title">${uiText(title)}</h2><div class="grow"></div><div class="hub-row">${extra}${inWidget ? '' : H.maxButton('mk', id, title)}</div></header>${tabs || ''}<div class="mk-body" data-keep-scroll="mk-${id}">${body}</div></section>`;
  }
  const tabRow = (name, options, active, labels = {}) => `<div class="tabs hub-tabs" role="tablist">${options.map(o => `<button role="tab" aria-selected="${o === active}" class="tab ${o === active ? 'active' : ''}" data-hub-set="mk.${name}" data-value="${o}">${uiText(labels[o] || o)}</button>`).join('')}</div>`;

  function rtRows() {
    const codes = v.rtSource ? new Set(tapeSourceCodes(v.rtSource)) : null;
    const rows = trades.filter(t => (!v.rtPaused || t.id <= pausedAt) && passes(t, codes)).slice(0, 80);
    if (!rows.length) return `<tr data-trade-id="empty"><td colspan="7">${empty('No trades match', 'Change the source or reset the filter.', 'filter-x')}</td></tr>`;
    return rows.map(t => {
      const big = t.lot >= rtFilter.bigLot || t.value >= rtFilter.bigValue;
      const marketRow=state.page==='markets';
      const intent=marketRow?`Buy ${t.code} at ${fmt(t.price)}`:`Show ${t.code} in workspace`;
      return `<tr class="${big ? 'mk-big' : ''}" data-trade-id="${t.id}" data-hub-row="${t.code}" data-workspace-tape-row="${t.code}" data-mk-trade-price="${t.price}"><td>${t.time.toLocaleTimeString('en-GB', { timeZone: 'Asia/Jakarta' })}</td><td><button type="button" class="link-btn" data-workspace-tape-stock="${t.code}" title="${esc(intent)}">${t.code}</button></td><td class="${t.action === 'Buy' ? 'up' : 'down'}">${t.action}</td><td class="${tone(t.chg)}">${fmt(t.price)}</td><td>${fmt(t.lot)}</td><td>${compact(t.value)}</td><td>${MAPSDemoTrading.marketCodes[t.market]}</td></tr>`;
    }).join('');
  }
  function runningTrade(embedded=false) {
    seedTrades();
    const source = `<button class="btn small" data-mk-source aria-haspopup="dialog">${icon('list-filter')}<span class="mk-src-label">${esc(tapeSourceLabel(v.rtSource))}</span>${icon('chevron-down')}</button>`;
    const pause = `<button class="btn small" data-mk-pause aria-pressed="${v.rtPaused}">${icon(v.rtPaused ? 'play' : 'pause')}${v.rtPaused?'Resume':'Pause'}</button>`;
    const action = `<select data-mk-tape-action aria-label="Market tape action">${['All','Buy','Sell'].map(label=>`<option ${rtFilter.action===label?'selected':''}>${label}</option>`).join('')}</select>`;
    const filter = `<button class="icon-btn ${filterActive() ? 'is-on' : ''}" data-mk-filter title="Filter running trade" aria-label="Filter running trade">${icon('sliders-horizontal')}</button>`;
    const note = v.rtPaused ? `<div class="mk-paused">${icon('pause')}Paused · <span ${embedded?'':'id="mk-queued"'} data-mk-queued>${queued}</span> new trades held. Resume to show them.</div>` : '';
    const controls=filter+tradeColumnsButton();
    const body=`<div class="wm-tape-filters">${pause}${source}${action}${embedded?controls:''}</div>${note}<div class="table-wrap" data-keep-scroll="${embedded?'trade-market-tape':'mk-market-tape'}"><table class="data mk-rt" data-tape-table="workspace"><thead><tr><th>Time</th><th>Code</th><th>Buy / Sell</th><th>Price</th><th>Lot</th><th>Value</th><th>Market</th></tr></thead><tbody ${embedded?'':'id="mk-rt-body"'} data-mk-rt-body>${rtRows()}</tbody></table></div>`;
    return embedded?`<div class="trade-market-tape" data-mk-embedded-tape>${body}</div>`:panel('rt','Running Trade','',body,controls);
  }
  function marketPanelFor(control, id) {
    const widget = control.closest('[data-widget-id]')?.dataset.widgetId;
    return document.querySelector(widget ? `[data-widget-id="${CSS.escape(widget)}"] .mk-${id}` : `.mk-page .mk-${id}`);
  }
  document.addEventListener('change',event=>{
    if(!event.target.matches('[data-mk-tape-action]'))return;
    const embedded=!!event.target.closest('[data-mk-embedded-tape]');
    rtFilter.action=event.target.value;
    H.rerender();
    document.querySelector(embedded?'[data-mk-embedded-tape] [data-mk-tape-action]':'.mk-panel [data-mk-tape-action]')?.focus({preventScroll:true});
  });

  function ihsgSeries(offset) {
    const r = rng('ihsg:' + offset), out = [];
    let x = 7180 + rand('ihsg-open:' + offset, -60, 60);
    for (let i = 0; i < 74; i++) { x += (r() - 0.48) * 9; out.push(x); }
    return out;
  }
  // ---------- imported global data (tools/import-global-markets.py) ----------
  const GM = window.MAPS_GLOBAL_MARKETS?.schemaVersion === 1 ? window.MAPS_GLOBAL_MARKETS : null;
  const IHSG = GM?.indices.find(x => x.ticker === 'IDX:COMPOSITE') || null;
  const live = (key, base) => base * (1 + (window.MAPSLive ? MAPSLive.drift(key) : 0) / 100);
  // Daily bars: the latest day is the imported OHLC; earlier days chain back from its previous close.
  function dayBar(offset) {
    if (!IHSG) return null;
    if (offset === 0) return { open: IHSG.open, high: IHSG.high, low: IHSG.low, close: IHSG.value, prev: IHSG.prevClose };
    let close = IHSG.prevClose;
    for (let k = -1; k > offset; k--) close = close / (1 + rand('ihsg-ret:' + k, -0.012, 0.012));
    const prev = close / (1 + rand('ihsg-ret:' + offset, -0.012, 0.012)), open = prev * (1 + rand('ihsg-gap:' + offset, -0.004, 0.004));
    return { open, close, prev, high: Math.max(open, close) * (1 + rand('ihsg-h:' + offset, 0.001, 0.008)), low: Math.min(open, close) * (1 - rand('ihsg-l:' + offset, 0.001, 0.008)) };
  }
  // Illustrative intraday path that starts at the open, ends at the close and touches the day's high and low.
  function intraday(bar, seed, n = 74) {
    const r = rng('ihsg-path:' + seed), noise = []; let w = 0;
    for (let i = 0; i < n; i++) { w += r() - 0.5; noise.push(w); }
    const line = i => bar.open + (bar.close - bar.open) * i / (n - 1);
    const dev = noise.map((x, i) => x - noise[0] - (noise[n - 1] - noise[0]) * i / (n - 1));
    const iMax = dev.indexOf(Math.max(...dev)), iMin = dev.indexOf(Math.min(...dev));
    const kUp = dev[iMax] > 0 ? (bar.high - line(iMax)) / dev[iMax] : 0, kDn = dev[iMin] < 0 ? (bar.low - line(iMin)) / dev[iMin] : 0;
    return dev.map((d, i) => Math.min(bar.high, Math.max(bar.low, line(i) + d * (d >= 0 ? kUp : kDn))));
  }
  const flowMetrics = {
    'Value (IDR)': ['Val', 1], 'Volume (shares)': ['Lot', 100], 'Frequency': ['Freq', 1]
  };
  const signedCompact = value => (value > 0 ? '+' : '') + compact(value, 2);
  const percent = (count, total) => total ? count / total * 100 : 0;
  const ratioBar = parts => `<div class="mk-ratio-bar" aria-hidden="true">${parts.map(([style, share]) => `<span class="${style}" style="flex-grow:${share}"></span>`).join('')}</div>`;

  function marketStrength() {
    const counts = { Buy: 0, Neutral: 0, Sell: 0 };
    for (const s of stocks) {
      if (s.source === 'Instrument demo' || !(s.prev > 0) || !Number.isFinite(s.price)) continue;
      counts[s.price > s.prev ? 'Buy' : s.price < s.prev ? 'Sell' : 'Neutral']++;
    }
    const total = counts.Buy + counts.Neutral + counts.Sell;
    const legend = [['Buy', 'up'], ['Neutral', 'flat'], ['Sell', 'down']].map(([label, color]) => ({
      label, color, share: percent(counts[label], total)
    }));
    return `<section class="mk-strength" aria-label="${uiText('Market Strength')}">
      ${ratioBar(legend.map(({ color, share }) => [color, share]))}
      <dl class="mk-strength-labels">${legend.map(({ label, color, share }) => `<div class="${color}">
        <dt>${uiText(label)}</dt>
        <dd>${fmt(share, 2)}%</dd>
      </div>`).join('')}</dl>
    </section>`;
  }

  const ihsgFlowCache = new Map();
  function investorFlow(days, market) {
    const key = [dateFmt(days[0]), dateFmt(days.at(-1)), days.length, market].join('|');
    if (ihsgFlowCache.has(key)) return ihsgFlowCache.get(key);
    const sample = H.active();
    const totals = {};
    for (const investor of ['Foreign', 'Domestic']) {
      const filters = { market, investor };
      const amounts = { bVal: 0, sVal: 0, bLot: 0, sLot: 0, bFreq: 0, sFreq: 0 };
      for (const s of sample) for (const broker of H.brokers) {
        const row = H.aggregate(broker.code, s.code, days, filters);
        for (const field in amounts) amounts[field] += row[field];
      }
      totals[investor] = amounts;
    }
    ihsgFlowCache.set(key, totals);
    return totals;
  }

  function flowAmounts(totals, metric) {
    const [field, multiplier] = flowMetrics[metric];
    return {
      foreignBuy: totals.Foreign['b' + field] * multiplier,
      foreignSell: totals.Foreign['s' + field] * multiplier,
      domesticBuy: totals.Domestic['b' + field] * multiplier,
      domesticSell: totals.Domestic['s' + field] * multiplier
    };
  }

  function flowShare({ foreignBuy, foreignSell, domesticBuy, domesticSell }) {
    const foreign = foreignBuy + foreignSell, domestic = domesticBuy + domesticSell;
    return [['Foreign', 'foreign', percent(foreign, foreign + domestic)], ['Domestic', 'domestic', percent(domestic, foreign + domestic)]];
  }

  const flowShareLabels = split => `<dl class="mk-flow-share">${split.map(([name, style, share]) => `<div><dt><i class="${style}" aria-hidden="true"></i>${uiText(name)}</dt><dd>${fmt(share, 1)}%</dd></div>`).join('')}</dl>`;

  function ihsgCard(title, rows, opensDrawer = false) {
    return `<div class="mk-seg${opensDrawer ? ' mk-seg-foreign' : ''}">
      ${opensDrawer ? `<button type="button" class="mk-seg-title" data-mk-foreign-open aria-haspopup="dialog"><strong>${uiText(title)}</strong>${icon('chevron-right')}</button>` : `<strong class="mk-seg-title">${uiText(title)}</strong>`}
      <dl>${rows.map(([label, value, style = '']) => `<div><dt>${uiText(label)}</dt><dd class="${style}">${value}</dd></div>`).join('')}</dl>
    </div>`;
  }

  function foreignCard(totals) {
    const { foreignBuy: buy, foreignSell: sell } = flowAmounts(totals, 'Value (IDR)');
    const net = buy - sell;
    return ihsgCard('Foreign', [['Buy', compact(buy, 2), 'up'], ['Sell', compact(sell, 2), 'down'], ['Net', signedCompact(net), tone(net)]], true);
  }

  const foreignPeriods = { '1D': '1 day', '1W': '1 week', '1M': '1 month' };
  const foreignMarkets = [['Regular', 'Regular'], ['All Market', 'All Markets'], ['Nego', 'Negotiated'], ['Tunai', 'Cash']];

  function foreignMetricChart(totals, metric) {
    const amounts = flowAmounts(totals, metric);
    const { foreignBuy, foreignSell, domesticBuy, domesticSell } = amounts;
    const max = Math.max(foreignBuy, foreignSell, domesticBuy, domesticSell);
    const bars = [
      ['Foreign Buy', 'F Buy', 'foreign buy', foreignBuy], ['Foreign Sell', 'F Sell', 'foreign sell', foreignSell],
      ['Domestic Buy', 'D Buy', 'domestic buy', domesticBuy], ['Domestic Sell', 'D Sell', 'domestic sell', domesticSell]
    ];
    return `<section class="mk-foreign-chart"><h3>${uiText(metric)}</h3>${flowShareLabels(flowShare(amounts))}
      <ul class="mk-foreign-bars">${bars.map(([name, label, style, amount]) => `<li>
        <span class="sr-only">${uiText(name)} ${fmt(amount)}</span>
        <span class="mk-foreign-bar-track" aria-hidden="true"><strong>${compact(amount, 2)}</strong><i class="${style}" style="--bar-size:${percent(amount, max)}%"></i></span>
        <span class="mk-foreign-bar-label" aria-hidden="true">${uiText(label)}</span>
      </li>`).join('')}</ul>
    </section>`;
  }

  function openForeignDrawer(trigger) {
    const day = ihsgDay(Number(v.ihsgOffset));
    let market = 'All Market', period = '1D';
    trigger.focus({ preventScroll: true });
    portfolioDrawer(uiText('Foreign-Domestic Activity'), `<div class="mk-foreign-filters">
      <div class="hub-chips mk-foreign-market" role="group" aria-label="${uiText('Market')}">
        ${foreignMarkets.map(([value, label]) => `<button type="button" class="chip" data-mk-foreign-market="${value}" aria-pressed="${value === market}">${uiText(label)}</button>`).join('')}
      </div><select data-mk-foreign-period aria-label="${uiText('Period')}">${Object.entries(foreignPeriods).map(([value, label]) => `<option value="${value}">${uiText(label)}</option>`).join('')}</select>
    </div><div class="mk-foreign-results"></div>`);
    const drawer = overlay.querySelector('.ma-drawer');
    drawer.classList.add('mk-foreign-drawer');
    const results = drawer.querySelector('.mk-foreign-results');
    const refresh = () => {
      const range = H.periodRange(period, day);
      const totals = investorFlow(range.days, market);
      const { foreignBuy: buy, foreignSell: sell } = flowAmounts(totals, 'Value (IDR)');
      const net = buy - sell;
      results.innerHTML = `<dl class="mk-foreign-summary">
        <div><dt>${uiText('Period')}</dt><dd>${range.label}</dd></div>
        <div><dt>${uiText('Foreign Buy')}</dt><dd class="up">${compact(buy, 2)}</dd></div>
        <div><dt>${uiText('Foreign Sell')}</dt><dd class="down">${compact(sell, 2)}</dd></div>
        <div><dt>${uiText('Net Foreign Transaction')}</dt><dd class="${tone(net)}">${signedCompact(net)}</dd></div>
      </dl>${Object.keys(flowMetrics).map(metric => foreignMetricChart(totals, metric)).join('')}`;
    };
    refresh();
    drawer.querySelector('[data-mk-foreign-period]').addEventListener('change', event => {
      period = event.target.value;
      refresh();
    });
    const markets = drawer.querySelectorAll('[data-mk-foreign-market]');
    for (const button of markets) button.addEventListener('click', () => {
      market = button.dataset.mkForeignMarket;
      for (const option of markets) option.setAttribute('aria-pressed', String(option === button));
      refresh();
    });
  }

  function ihsgDay(offset) {
    const anchor = IHSG ? new Date(IHSG.updatedAt) : new Date();
    return H.tradingDays(30, anchor)[29 + offset] || anchor;
  }

  function ihsg() {
    const offset = Number(v.ihsgOffset), bar = dayBar(offset);
    const day = ihsgDay(offset);
    const totals = investorFlow([day], 'All Market');
    const series = bar ? intraday(bar, offset) : ihsgSeries(offset);
    if (offset === 0 && window.MAPSLive) { const d = MAPSLive.drift('ihsg') / 100; for (let i = series.length - 8; i < series.length; i++) series[i] *= 1 + d * (i - series.length + 9) / 8; }
    const last = series[series.length - 1], open = bar ? bar.open : series[0];
    const prevClose = bar ? bar.prev : open - rand('ihsg-gap:' + offset, -25, 25), chg = last - prevClose;
    const labels = series.map((_, i) => { const m = 9 * 60 + i * 5 + (i > 36 ? 90 : 0); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); });
    const hi = Math.max(bar ? bar.high : -Infinity, ...series), lo = Math.min(bar ? bar.low : Infinity, ...series);
    const stats = bar ? [['Open', fmt(open, 2)], ['High', fmt(hi, 2)], ['Low', fmt(lo, 2)], ['Prev Close', fmt(prevClose, 2)], ['52W High', fmt(IHSG.high52, 2)], ['52W Low', fmt(IHSG.low52, 2)]]
      : [['Open', fmt(open, 2)], ['High', fmt(hi, 2)], ['Low', fmt(lo, 2)], ['Market Cap', compact(rand('mc:' + offset, 1.21e16, 1.26e16))], ['PER', fmt(rand('per', 13, 15), 2) + 'x'], ['PBV', fmt(rand('pbv', 1.7, 2), 2) + 'x']];
    const segs = ['All Market', 'Regular', 'Negotiated', 'Cash'].map((n, i) => {
      const share = [1, 0.9, 0.085, 0.015][i], base = rand('seg-val:' + offset, 9e12, 1.4e13);
      return ihsgCard(n, [['Lot', compact(base / 1250 * share)], ['Value', compact(base * share)], ['Freq', compact(rand('seg-f:' + offset, 1.1e6, 1.5e6) * share)]]);
    }).join('');
    const nav = `<div class="hub-row mk-date"><button class="icon-btn" data-mk-ihsg="-1" aria-label="Previous trading day" ${offset <= -20 ? 'disabled' : ''}>${icon('chevron-left')}</button><span>${dateFmt(day)}</span><button class="icon-btn" data-mk-ihsg="1" aria-label="Next trading day" ${offset >= 0 ? 'disabled' : ''}>${icon('chevron-right')}</button></div>`;
    return panel('ihsg', 'IHSG', '', `<div class="mk-index-head"><div ${offset===0?`data-mk-global-quote="ihsg" data-base="${bar?.close||series.at(-1)}" data-prev="${prevClose}" data-dp="2"`:''}><strong class="mk-index-value">${fmt(last, 2)}</strong> <span class="${tone(chg)}">${H.signed(chg, 2)} (${signedPct(chg / prevClose * 100)})</span></div>${nav}</div>
      ${H.fitChart([{ values: series, color: chg >= 0 ? 'var(--up)' : 'var(--down)', name: 'IHSG' }], { labels, tipFormat: x => fmt(x, 2), area: true, ariaLabel: 'IHSG intraday', format: x => fmt(x, 0), showGrid: false, reference: { value: prevClose, label: 'Prev Close: ' + fmt(prevClose, 2) }, minH: 86 })}
      ${offset === 0 ? marketStrength() : ''}
      <dl class="mk-stats">${stats.map(([k, val]) => `<div><dt>${k}</dt><dd>${val}</dd></div>`).join('')}</dl><div class="mk-segs">${segs}${foreignCard(totals)}</div>`);
  }

  // Papan Khusus membership is demo metadata with an effective date, not an official list.
  const SPECIAL = ['Day Trade', 'Trading Limit', 'UMA', 'Suspended', 'Unsuspended', 'FCA', 'FCA Out', 'Notasi Khusus'];
  // Use explicit memberships for demo suspension and event badges.
  const specialEvents = { Suspended: ['MKNT'], UMA: [], Unsuspended: [], 'FCA Out': [] };
  const notationLetters = code => [...new Set(window.MAPS_STOCK_DETAIL_TAGS?.notation.byCode[code] || '')];
  function specialMembers(cat) {
    if (Object.hasOwn(specialEvents, cat)) return stocks.filter(s => specialEvents[cat].includes(s.code));
    if (cat === 'FCA') return stocks.filter(s => notationLetters(s.code).includes('X'));
    if (cat === 'Notasi Khusus') return stocks.filter(s => notationLetters(s.code).length);
    return stocks.filter(s => H.hash(cat + s.code) % 7 === 0).slice(0, 8);
  }
  // Illustrative badge values follow the supplied visual reference; board membership remains the existing demo sample.
  const dayTradeBadges={AADI:'4x',GOTO:'5x',WIFI:'2x'};
  function specialTags(s, cat, badge=(value,kind)=>stockBadge(value,kind,cat+' '+value)) {
    let values,kind;
    if(cat==='Day Trade'){values=[dayTradeBadges[s.code]||'4x'];kind='leverage'}
    else if(cat==='Trading Limit'){values=['TL'];kind='limit'}
    else if(cat==='Suspended'){values=['SUSPENDED'];kind='suspended'}
    else if(cat==='Unsuspended'){values=['UNSUSPENDED'];kind='resumed'}
    else if(cat==='FCA'||cat==='Notasi Khusus'){values=notationLetters(s.code);kind='notation'}
    else{values=[cat.toUpperCase()];kind='notation'}
    return values.map(value=>badge(value,kind,cat)).join('');
  }
  function stockBadge(value,kind,label){
    return `<span class="mk-board-tag ${kind}${kind==='notation'?' stock-notation':''}${value.length===1&&!['leverage','limit'].includes(kind)?' is-square':''}" aria-label="${esc(label)}">${['leverage','limit'].includes(kind)?icon('zap'):''}${esc(value)}</span>`;
  }
  function issuerTags(s,categories=SPECIAL,renderBadge=(value,kind,cat)=>stockBadge(value,kind,cat+' '+value)){
    const seen=new Set();
    const uniqueBadge=(value,kind,cat)=>{
      if(seen.has(value))return '';
      seen.add(value);
      return renderBadge(value,kind,cat);
    };
    return categories.filter(cat=>(cat==='Day Trade'&&Object.hasOwn(dayTradeBadges,s.code))||specialMembers(cat).some(row=>row.code===s.code))
      .map(cat=>specialTags(s,cat,uniqueBadge)).join('');
  }
  function listNotationBadge(s){
    const notation=notationLetters(s.code);
    return notation.length?stockBadge(notation.length===1?notation[0]:'!','notation','Notasi Khusus: '+notation.join(', ')):'';
  }
  // Compact sector label shown for every stock in lists, so each row carries the same information.
  const sectorShort={'Basic Materials':'Materials','Consumer Cyclicals':'Cyclicals','Consumer Non-Cyclicals':'Non-Cyclicals','Transportation & Logistic':'Transport','Properties & Real Estate':'Property'};
  function listSectorTag(s){
    const sector=s.sector;
    if(!sector||/warrant|right|etf/i.test(sector))return '';
    return `<span class="tag stock-classification sector list-sector" title="Sector: ${esc(sector)}">${esc(sectorShort[sector]||sector)}</span>`;
  }
  function listStockTags(s){
    if(MAPSInstruments.get(s.code))return '';
    return listSectorTag(s)+issuerTags(s,['Day Trade','Trading Limit','Suspended'])+listNotationBadge(s)+corporateBadge(s.code);
  }
  const discoverSymbol = (s, badge = '') => symbolCell(s, `<small class="mk-discover-name">${esc(s.name)}</small>`, badge+corporateBadge(s.code));

  function warrantList(type) {
    const pattern = new RegExp('^[A-Z]{6}' + (type === 'Call Warrant' ? 'C' : 'P') + '[FGHJKMNQUVXZ][0-9][A-Z0-9]$');
    const rows = stocks.filter(s => pattern.test(s.code));
    if (!rows.length) return `<div class="mk-board-empty">${empty('No ' + type + ' available', '', 'table-2')}</div>`;
    return table(['Symbol', 'Price'], rows.map(s => [discoverSymbol(s), H.changeCell(s)]), rows.map(s => s.code));
  }
  const moveModes = ['Gainer(%)','Loser(%)','Gainer','Loser','UnChange'];
  const activityModes = ['Volume','Value','Freq'];
  const stockLists = ['HSC','Rights, Warrants & ETFs','Put Warrant','Call Warrant','IEP/IEV'];
  function rankingRows() {
    const read = (s, raw, display) => {
      if (Object.hasOwn(s,raw)) return s[raw];
      const value = magnitude(s[display]);
      return Number.isFinite(value) ? value : null;
    };
    return stocks.map(s=>{
      const shares = read(s,'volumeRaw','volume');
      return {s, delta:s.price-s.prev, percent:pct(s), shares,
        value:read(s,'valueRaw','value'), frequency:shares===0?0:Number.isFinite(s.frequencyRaw)?s.frequencyRaw:shares>0?freqOf(s):null};
    });
  }

  function stockCodeCell(s) {
    return `<button class="mk-ranking-code link-btn" data-hub-stock="${esc(s.code)}" aria-label="Open ${esc(s.code)} details" title="${esc(s.name)}">${logo(s)}<strong>${esc(s.code)}</strong></button>`;
  }

  function rankChange(row) {
    const {delta,percent} = row;
    return `<span class="mk-ranking-change ${tone(delta)}"><span aria-hidden="true">${delta>0?'▲':delta<0?'▼':''}</span><span>${H.signed(delta,0)}</span><span>${signedPct(percent)}</span></span>`;
  }

  function rankingTable(headers,rows,codes,kind='stocks') {
    return `<div class="mk-ranking-scroll" data-ranking-grid="${kind}" tabindex="0" role="region" aria-label="${uiText('Ranking table')}">${table(headers,rows,codes)}</div>`;
  }

  function rankChips(key,label,options,active,labels={}) {
    return `<div class="hub-chips mk-category-chips" data-keep-scroll="mk-${key}-chips" role="group" aria-label="${uiText(label)}">${options.map(option=>`<button class="chip ${option===active?'active':''}" data-hub-set="mk.${key}" data-value="${option}" aria-pressed="${option===active}">${uiText(labels[option]||option)}</button>`).join('')}</div>`;
  }

  function stockRanking(code) {
    const activity=code==='0102';
    const noTransaction=code==='0101';
    const controls=noTransaction?'':activity?
      rankChips('rankMetric','Rank by',activityModes,v.rankMetric,{Volume:'Top Volume',Value:'Top Value',Freq:'Top Frequency'}):
      rankChips('rankMove','Rank by',moveModes,v.rankMove,{'Gainer(%)':'Top Gainer','Loser(%)':'Top Loser',Gainer:'Gainer (Rp)',Loser:'Loser (Rp)'});
    const selected=rankingRows();
    let rows;
    if(noTransaction) rows=selected.filter(row=>row.shares===0).sort((a,b)=>a.s.code.localeCompare(b.s.code));
    else if(activity){
      const key={Volume:'shares', Value:'value', Freq:'frequency'}[v.rankMetric];
      rows=selected.filter(row=>Number.isFinite(row[key])&&row[key]>0).sort((a,b)=>b[key]-a[key]||a.s.code.localeCompare(b.s.code));
    }else{
      const loser=v.rankMove.startsWith('Loser');
      const flat=v.rankMove==='UnChange';
      const key=v.rankMove.includes('%')?'percent':'delta';
      rows=selected.filter(row=>flat?row.delta===0:loser?row.delta<0:row.delta>0)
        .sort((a,b)=>(flat?0:loser?a[key]-b[key]:b[key]-a[key])||a.s.code.localeCompare(b.s.code));
    }
    rows=rows.slice(0,50);
    const grid=rows.length?table(
      ['Code','Last','Value','Volume','<abbr title="Frequency is sampled when unavailable">Freq</abbr>'],
      rows.map(row=>[discoverSymbol(row.s),H.changeCell(row.s),compact(row.value),compact(row.shares),compact(row.frequency)]),
      rows.map(row=>row.s.code)):
      empty(noTransaction?'No stocks with reported zero volume':'No stocks match these filters');
    return controls+grid;
  }

  function stockForeignRanking() {
    const controls=rankChips('rankForeignSide','Transaction side',['Buy','Sell'],v.rankForeignSide)+
      rankChips('rankForeignMetric','Rank by',['Volume','Value'],v.rankForeignMetric)+
      select('mk.rankForeignMarket',H.MARKETS,v.rankForeignMarket,'Market',orderMarketLabel);
    const byVolume=v.rankForeignMetric==='Volume';
    const days=H.periodRange('Latest').days;
    const rows=H.active().map(s=>{
      let buy=0,sell=0;
      for(const broker of H.brokers){
        const activity=H.aggregate(broker.code,s.code,days,{investor:'Foreign',market:v.rankForeignMarket});
        buy+=byVolume?activity.bLot:activity.bVal;
        sell+=byVolume?activity.sLot:activity.sVal;
      }
      return {s,buy,sell,net:buy-sell,delta:s.price-s.prev,percent:pct(s)};
    }).filter(row=>row.buy||row.sell);
    rows.sort((a,b)=>v.rankForeignSide==='Buy'?b.net-a.net:a.net-b.net);
    const visible=rows.slice(0,50);
    const amount=value=>fmt(byVolume?value:value/1000);
    return `${controls}<p class="mk-ranking-note">${uiText('Latest session · Sample transactions')} · ${uiText(byVolume?'Lots':'IDR thousands')}</p>${visible.length?rankingTable(
      ['Code','Last','Change (%)','Frg Buy','Frg Sell','Net Buy'],
      visible.map(row=>[stockCodeCell(row.s),fmt(row.s.price),rankChange(row),amount(row.buy),amount(row.sell),`<span class="${tone(row.net)}">${amount(row.net)}</span>`]),
      visible.map(row=>row.s.code),'foreign'):empty('No matching foreign transactions')}`;
  }

  const rankingMenu = [
    ['0100','Stock Gainer/Loser'], ['0101','Stock No Transaction'],
    ['0102','Stock Freq/Volume/Value'], ['0103','Market Capitalization 200'],
    ['0130','Broker Freq/Volume/Value'], ['0133','Broker Freq/Volume/Value by Stock'],
    ['0141','Foreign Transaction'], ['0142','Foreign Continue Transaction']
  ];
  const brokerRankMetrics = ['Freq','Volume','Value'];

  function marketCapRanking() {
    const rows=stocks.filter(s=>s.marketCapRaw>0)
      .sort((a,b)=>b.marketCapRaw-a.marketCapRaw||a.code.localeCompare(b.code)).slice(0,200);
    return `<p class="mk-ranking-note">${uiText('Snapshot · Ranked by market capitalization')}</p>${rankingTable(
      ['No.','Code','Last','Change (%)','Market Cap (IDR)'],
      rows.map((s,i)=>[i+1,stockCodeCell(s),fmt(s.price),rankChange({delta:s.price-s.prev,percent:pct(s)}),fmt(s.marketCapRaw)]),
      rows.map(s=>s.code),'cap')}`;
  }

  function brokerRanking(byStock=false) {
    const day=H.periodRange('Latest').days;
    const metric=byStock?v.rankBrokerStockMetric:v.rankBrokerMetric;
    const controls=rankChips(byStock?'rankBrokerStockMetric':'rankBrokerMetric','Rank by',brokerRankMetrics,metric)+
      (byStock?select('mk.rankBrokerCode',stocks.map(s=>s.code).sort(),v.rankBrokerCode,'Code'):'');
    const symbols=byStock?[v.rankBrokerCode]:H.active().map(s=>s.code);
    const rows=H.brokers.map(broker=>{
      const row={broker,bFreq:0,sFreq:0,bLot:0,sLot:0,bVal:0,sVal:0};
      for(const code of symbols){
        const value=H.aggregate(broker.code,code,day,{});
        for(const key of ['bFreq','sFreq','bLot','sLot','bVal','sVal'])row[key]+=value[key];
      }
      return row;
    });
    const basis={Freq:'Freq',Volume:'Lot',Value:'Val'}[metric];
    const codeCell=({broker})=>`<button class="link-btn" data-mk-broker="${esc(broker.code)}" title="${esc(broker.name)}">${esc(broker.code)}</button>`;
    const thousand=value=>fmt(value/1000);
    const note=`<p class="mk-ranking-note">${uiText('Latest session · Sample transactions')}</p>`;
    if(byStock){
      const columns=side=>{
        const ranked=rows.filter(row=>row[side+basis]>0).sort((a,b)=>b[side+basis]-a[side+basis]||a.broker.code.localeCompare(b.broker.code));
        return rankingTable(['No.',side==='b'?'Buyer':'Seller','Freq','Volume','Value(T)'],
          ranked.map((row,i)=>[i+1,codeCell(row),fmt(row[side+'Freq']),fmt(row[side+'Lot']),thousand(row[side+'Val'])]),[],'broker-side');
      };
      const stock=H.stockBy(v.rankBrokerCode);
      return `${controls}${note}<div class="mk-ranking-stock">${stockCodeCell(stock)}<span>${esc(stock.name)}</span><strong>${fmt(stock.price)}</strong></div><div class="mk-broker-rank-split">${columns('b')}${columns('s')}</div>`;
    }
    rows.sort((a,b)=>b['b'+basis]+b['s'+basis]-a['b'+basis]-a['s'+basis]||a.broker.code.localeCompare(b.broker.code));
    return controls+note+rankingTable(['No.','BK','Freq','Total Volume','Total Value(T)','Buy Vol','Buy Val(T)','Offer Vol','Offer Val(T)'],
      rows.map((row,i)=>[i+1,codeCell(row),fmt(row.bFreq+row.sFreq),fmt(row.bLot+row.sLot),thousand(row.bVal+row.sVal),
        fmt(row.bLot),thousand(row.bVal),fmt(row.sLot),thousand(row.sVal)]),[],'broker');
  }

  function foreignContinueRanking() {
    const days=H.tradingDays(Number(v.rankContinueDays));
    const metrics=['Cont. Buy','Cont. Sell','Tot. Buy','Tot. Sell'];
    const controls=rankChips('rankContinueMetric','Rank by',metrics,v.rankContinueMetric)+
      select('mk.rankContinueMarket',H.MARKETS,v.rankContinueMarket,'Market',orderMarketLabel)+
      select('mk.rankContinueDays',['5','10','20'],v.rankContinueDays,'Trading Days');
    const rows=H.active(100).map(s=>{
      let current=0,totalBuy=0,totalSell=0,netLots=0,netValue=0;
      for(const day of days){
        let dailyNet=0,dailyLots=0;
        for(const broker of H.brokers){
          const t=H.cell(broker.code,s.code,day,{investor:'Foreign',market:v.rankContinueMarket});
          if(t){dailyNet+=t.bVal-t.sVal;dailyLots+=t.bLot-t.sLot}
        }
        netValue+=dailyNet;netLots+=dailyLots;
        if(dailyNet>0){totalBuy++;current=Math.max(0,current)+1}
        else if(dailyNet<0){totalSell++;current=Math.min(0,current)-1}
        else current=0;
      }
      return {s,netLots,netValue,totalBuy,totalSell,contBuy:Math.max(0,current),contSell:Math.max(0,-current)};
    });
    const key={'Cont. Buy':'contBuy','Cont. Sell':'contSell','Tot. Buy':'totalBuy','Tot. Sell':'totalSell'}[v.rankContinueMetric];
    rows.sort((a,b)=>b[key]-a[key]||Math.abs(b.netValue)-Math.abs(a.netValue));
    const visible=rows.slice(0,50);
    return controls+`<p class="mk-ranking-note">${uiText('Sample transactions · C = current streak, T = total days')}</p>`+rankingTable(
      ['Code','Last','Change (%)','C Buy','C Sell','T Buy','T Sell','Net Vol','Net Val(T)'],
      visible.map(({s,contBuy,contSell,totalBuy,totalSell,netLots,netValue})=>[
        stockCodeCell(s),fmt(s.price),rankChange({delta:s.price-s.prev,percent:pct(s)}),
        contBuy,contSell,totalBuy,totalSell,fmt(netLots),fmt(netValue/1000)]),visible.map(row=>row.s.code),'foreign');
  }

  function discover() {
    const code=v.rankingScreen;
    let content;
    switch(code){
      case '0101':
      case '0102': content=stockRanking(code);break;
      case '0103': content=marketCapRanking();break;
      case '0130': content=brokerRanking();break;
      case '0133': content=brokerRanking(true);break;
      case '0141': content=stockForeignRanking();break;
      case '0142': content=foreignContinueRanking();break;
      default: content=stockRanking('0100');
    }
    const tabs=tabRow('rankingScreen',rankingMenu.map(([id])=>id),code,Object.fromEntries(rankingMenu))
      .replace('role="tablist"','role="tablist" aria-label="Ranking tabs" data-keep-scroll="mk-ranking-tabs"');
    return panel('discover','Ranking',tabs,content);
  }

  function stockListsPanel() {
    let body;
    if (v.listView==='Most Searched') {
      const rows=stocks.map(s=>({s,searches:window.MAPSStockPicker?.searchCount(s.code)||0})).filter(row=>row.searches>0)
        .sort((a,b)=>b.searches-a.searches||a.s.code.localeCompare(b.s.code)).slice(0,15);
      body=rows.length?table(['Code','Last','Change (%)','Searches'],rows.map(({s,searches})=>
        [discoverSymbol(s),fmt(s.price),rankChange({delta:s.price-s.prev,percent:pct(s)}),fmt(searches)]),rows.map(row=>row.s.code)):
        empty('No searches yet','Select a stock from search results to populate this ranking.');
    } else if (v.listView==='Other Lists') {
      const list=v.stockList;
      const picker=select('mk.stockList',stockLists,list,'Stock list',uiText);
      let content;
      if(list==='Rights, Warrants & ETFs'){
        const rows=MAPSInstruments.quotes().map(({code})=>H.stockBy(code)).filter(Boolean);
        content=table(['Code','Last (IDR)','Action'],rows.map(s=>[discoverSymbol(s),fmt(s.price),
          `<button class="btn buy small" data-action="portfolio-buy" data-code="${esc(s.code)}" aria-label="Buy ${esc(s.code)}">Buy</button>`]),rows.map(s=>s.code));
      }else if(list==='HSC') content=window.MAPSStockDetail?.hscDirectory({showSource:false})||'';
      else if(list==='IEP/IEV'){
        const rows=stocks.slice(0,15);
        content=table(['Code','IEP','IEV','Change (%)'],rows.map(s=>{
          const iep=Math.round(s.price*(1+rand('iep'+s.code,-.02,.02)));
          return [discoverSymbol(s),fmt(iep),compact(rand('iev'+s.code,1e4,9e6)),`<span class="${tone(iep-s.prev)}">${signedPct((iep/s.prev-1)*100)}</span>`];
        }),rows.map(s=>s.code));
      }else content=warrantList(list);
      body=`<div class="mk-ranking-controls">${picker}</div>${content}`;
    } else {
      const sub=`<div class="hub-chips mk-category-chips mk-board-tabs" data-keep-scroll="mk-special-tabs" role="group" aria-label="Special board category">${SPECIAL.map(t=>`<button class="chip ${t===v.special?'active':''}" data-hub-set="mk.special" data-value="${t}" aria-pressed="${t===v.special}">${uiText(t)}</button>`).join('')}</div>`;
      const rows=specialMembers(v.special);
      body=sub+(rows.length?table(['Code','Last','Value','Lot','Freq'],rows.map(s=>
        [discoverSymbol(s,specialTags(s,v.special)),H.changeCell(s),compact(valueOf(s)),compact(volumeOf(s)/100),compact(freqOf(s))]),rows.map(s=>s.code)):
        `<div class="mk-board-empty">${empty('No '+v.special+' stocks to display','','table-2')}</div>`);
    }
    const tabs=tabRow('listView',['Most Searched','Papan Khusus','Other Lists'],v.listView,{'Papan Khusus':'Board and Stock Type'});
    return panel('stock-lists','Stock Lists',tabs,body);
  }

  function table(head, rows, codes = []) {
    return `<table class="data hub-table"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr ${codes[i] ? `data-hub-row="${codes[i]}"` : ''}>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }

  const corporateToday=[['BBCA','Dividend',100],['ADRO','RUPS',null],['TLKM','Dividend',80],['BBRI','Dividend',120]];
  function corporateEvent(code){
    const row=corporateToday.find(item=>item[0]===code);
    if(!row)return null;
    const date=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',dateStyle:'medium'}).format(new Date());
    return {values:{'Jenis Aksi':row[1],'Event Date':date,'Status':'Active','Dividend per share':row[2],Keterangan:'Sample corporate action'}};
  }
  const corporateBadge=code=>corporateEvent(code)?`<span class="stock-icon-tag corporate-action-tag" title="Active corporate action · sample" aria-label="Active corporate action · sample">${icon('calendar-check')}</span>`:'';
  function calendar() {
    const today = new Date(), d = n => { const x = new Date(today); x.setDate(x.getDate() + n); return dateFmt(x, { day: '2-digit', month: 'short' }); };
    const pick = (seed, n) => [...stocks].sort((a, b) => H.hash(seed + a.code) - H.hash(seed + b.code)).slice(0, n);
    let body;
    if (v.calendar === 'Today') {
      const groups = [['Dividend', corporateToday.filter(item=>item[1]==='Dividend').map(item=>H.stockBy(item[0])).filter(Boolean), ['Cum Date', 'Ex Date', 'Payment']], ['Warrant', pick('wrt', 2), ['Trading End', 'Exercise']], ['RUPS', pick('rups', 2), ['Annual', 'Extraordinary']]];
      body = groups.map(([g, list, stages]) => `<div class="mk-cal-group"><h3>${g}</h3>${list.map((s, i) => `<div class="mk-cal-row" data-hub-row="${s.code}">${symbolCell(s)}<span>${g === 'Dividend' ? 'Rp' + fmt(corporateEvent(s.code)?.values['Dividend per share']??rand('dv' + s.code, 5, 420), 0) : g === 'Warrant' ? 'Rp' + fmt(Math.round(s.price * 0.8)) : ''}</span><span class="tag">${stages[i % stages.length]}</span></div>`).join('')}</div>`).join('');
    } else if (v.calendar === 'Economic') {
      const ev = [['ID', 'Bank Indonesia rate decision', '6.00%'], ['US', 'Nonfarm payrolls', '—'], ['ID', 'Inflation YoY', '2.4%'], ['CN', 'Caixin manufacturing PMI', '50.6'], ['US', 'FOMC minutes', '—'], ['ID', 'Trade balance', '$3.1B'], ['EU', 'ECB rate decision', '3.15%']];
      body = table(['Date', 'Time', 'Event', 'Actual'], ev.map((e, i) => [d(i - 2), ['09:00', '14:30', '11:00', '08:45', '19:30', '11:00', '19:15'][i], `<span class="tag">${e[0]}</span> ${e[1]}`, i < 3 ? e[2] : '—']));
    } else if (v.calendar === 'Dividend') {
      const active=corporateToday.filter(item=>item[1]==='Dividend').map(item=>H.stockBy(item[0])).filter(Boolean);
      const rows = [...active,...pick('div', 8).filter(s=>!active.some(x=>x.code===s.code))].slice(0,8);
      body = table(['Code', 'Dividend / Share', 'Closing Price', 'Est. Yield', 'Cum Date', 'Ex Date', 'Payment'], rows.map((s, i) => { const dv = corporateEvent(s.code)?.values['Dividend per share']??Math.round(rand('dv' + s.code, 5, 420)); return [symbolCell(s), 'Rp' + fmt(dv), fmt(s.prev), s.prev>0?fmt(dv / s.prev * 100, 2) + '%':'—', d(i), d(i + 1), d(i + 14)]; }), rows.map(s => s.code));
    } else {
      const rows = pick(v.calendar, v.calendar === 'Stock Split' ? 3 : 1);
      body = table(['Symbol', 'Ratio', 'Cum Date', 'Ex Date', 'Trading'], rows.map((s, i) => [symbolCell(s), v.calendar === 'Stock Split' ? '1 : ' + [2, 5, 10][i % 3] : '10 : 1', d(i + 3), d(i + 4), d(i + 5)]), rows.map(s => s.code));
    }
    return panel('cal', 'Calendar', tabRow('calendar', ['Today', 'Economic', 'Dividend', 'Stock Split', 'Reverse Split'], v.calendar), body);
  }

  const GLOBAL = {
    Index: [['Dow Jones', 'USA', 43820, 'pts'], ['S&P 500', 'USA', 5975, 'pts'], ['Nasdaq', 'USA', 19310, 'pts'], ['Nikkei 225', 'Japan', 38900, 'pts'], ['Hang Seng', 'Hong Kong', 20150, 'pts'], ['KOSPI', 'Korea', 2560, 'pts'], ['STI', 'Singapore', 3770, 'pts'], ['FTSE 100', 'UK', 8270, 'pts'], ['DAX', 'Germany', 19480, 'pts']],
    Commodities: [['Brent Oil', 'ICE', 73.4, 'USD/bbl'], ['WTI Oil', 'NYMEX', 69.8, 'USD/bbl'], ['Crude Palm Oil', 'Bursa Malaysia', 4720, 'MYR/t'], ['Newcastle Coal', 'ICE', 139.5, 'USD/t'], ['Gold', 'COMEX', 2655, 'USD/oz'], ['Silver', 'COMEX', 31.2, 'USD/oz'], ['Nickel', 'LME', 15950, 'USD/t'], ['Copper', 'LME', 9120, 'USD/t'], ['Tin', 'LME', 29300, 'USD/t']],
    Currencies: [['USD/IDR', 'Spot', 15890, 'IDR'], ['EUR/IDR', 'Spot', 16740, 'IDR'], ['SGD/IDR', 'Spot', 11820, 'IDR'], ['JPY/IDR', 'Spot', 103.2, 'IDR'], ['CNY/IDR', 'Spot', 2196, 'IDR'], ['AUD/IDR', 'Spot', 10360, 'IDR'], ['GBP/IDR', 'Spot', 20110, 'IDR']]
  };
  function globalRows() {
    if (GM && v.global === 'Index') return GM.indices.filter(x => x.ticker !== 'IDX:COMPOSITE').map(x => ({ key: 'gl:' + x.ticker, name: x.name, sub: `${x.region} · ${x.ticker.split(':').pop()}`, base: x.value, prev: x.prevClose, high52: x.high52, low52: x.low52, icon: 'landmark', group: x.region }));
    if (GM && v.global === 'Commodities') return GM.commodities.map(x => ({ key: 'gl:' + x.ticker, name: x.name, sub: `Proxy ${x.ticker.split(':').pop()} · USD per unit`, base: x.price, prev: x.prevClose, high52: x.high52, low52: x.low52, icon: 'package', group: x.category, title: x.instrument }));
    return (GLOBAL[v.global] || []).map(([n, src, val, unit]) => { const c = rand('gl' + n, -1.8, 1.8); return { key: 'gl' + n, name: n, sub: `${src} · ${unit}`, base: val, prev: val / (1 + c / 100), icon: 'banknote', demo: true }; });
  }
  const quoteDirection = change => change > 0 ? '▲' : change < 0 ? '▼' : '–';
  function global() {
    const rows = globalRows();
    let lastGroup = null;
    const items = rows.map(r => {
      const val = live(r.key, r.base), ch = val - r.prev, pctCh = ch / r.prev * 100, dp = r.demo && val >= 1000 ? 0 : 2;
      const pos = r.high52 && r.low52 && r.high52 > r.low52 ? Math.max(0, Math.min(100, (val - r.low52) / (r.high52 - r.low52) * 100)) : null;
      const head = v.global === 'Commodities' && r.group !== lastGroup ? `<li class="mk-gl-group">${esc(r.group)}</li>` : '';
      lastGroup = r.group;
      const quote = `<span class="hub-num" data-mk-global-quote="${esc(r.key)}" data-base="${r.base}" data-prev="${r.prev}" data-dp="${dp}">
        <strong class="mk-global-price ${tone(ch)}"><span data-mk-quote-value>${fmt(val, dp)}</span><span data-mk-quote-direction aria-hidden="true">${quoteDirection(ch)}</span></strong>
        <small class="${tone(ch)}">${H.signed(ch, dp)} (${signedPct(pctCh)})</small>
      </span>`;
      return `${head}<li ${r.title ? `title="${esc(r.title)}"` : ''}><span class="hub-glyph" aria-hidden="true">${icon(r.icon)}</span><span class="grow"><strong>${esc(r.name)}</strong><small>${esc(r.sub)}</small>${pos === null || v.global==='Index' ? '' : `<span class="mk-52w" title="52-week range ${fmt(r.low52, dp)} – ${fmt(r.high52, dp)}" aria-label="${Math.round(pos)}% of 52-week range"><i style="left:${pos}%"></i></span>`}</span>${quote}</li>`;
    }).join('');
    return panel('global', 'World Market Data', tabRow('global', ['Index', 'Commodities', 'Currencies'], v.global), `<ul class="hub-list mk-global-list">${items}</ul>`);
  }

  const idxSectors = window.MAPS_IDX_SECTORS;
  const sectorPeriods = ['1D', ...idxSectors.fields.slice(1)];
  const sectorNames = {
    A: ['Energy'], B: ['Basic Materials'], C: ['Industrials'], D: ['Consumer Non-Cyclicals', 'Non-Cyclicals'],
    E: ['Consumer Cyclicals', 'Cyclicals'], F: ['Healthcare'], G: ['Financials'], H: ['Properties & Real Estate', 'Property'],
    I: ['Technology'], J: ['Infrastructures', 'Infrastructure'], K: ['Transportation & Logistic', 'Transport']
  };

  function sectorPerformance(period) {
    const field = idxSectors.fields.indexOf(period);
    const sectors = Object.entries(sectorNames).map(([code, [name, label = name]]) => ({ code, name, label, rows: [], weight: 0, weightedChange: 0, totalChange: 0 }));
    const byCode = new Map(sectors.map(sector => [sector.code, sector]));
    for (const stock of stocks) {
      const record = idxSectors.byTicker[stock.code];
      const sector = byCode.get(record?.[0]);
      if (!sector || stock.source === 'Instrument demo' || !(stock.price > 0)) continue;
      const change = period === '1D' ? pct(stock) : record[field];
      if (!Number.isFinite(change)) continue;
      const weight = stock.marketCapRaw > 0 ? stock.marketCapRaw : 0;
      sector.rows.push({ stock, change });
      sector.weight += weight;
      sector.weightedChange += change * weight;
      sector.totalChange += change;
    }
    for (const sector of sectors) {
      sector.change = sector.weight ? sector.weightedChange / sector.weight : sector.rows.length ? sector.totalChange / sector.rows.length : null;
    }
    return sectors;
  }

  function sectorReturn(change) {
    return change === null ? '—' : signedPct(Math.abs(change) < 0.005 ? 0 : change);
  }

  function heatmapRange(items) {
    const changes = items.map(({ change }) => change ?? 0);
    return { min: Math.min(0, ...changes), max: Math.max(0, ...changes) };
  }

  function heatmapWeights(items, range, minimumShare) {
    const minimum = Math.max(Math.abs(range.min), range.max, 0.01) * minimumShare;
    return items.map(item => ({ ...item, weight: minimum + Math.abs(item.change ?? 0) }));
  }

  function heatmapColor(change, range) {
    const neutral = [162, 169, 178];
    const start = change < 0 ? [237, 164, 173] : [153, 215, 180];
    const extreme = change < 0 ? [143, 21, 30] : [5, 88, 61];
    const peak = change < 0 ? -range.min : range.max;
    const intensity = peak && Math.abs(change ?? 0) >= 0.005 ? Math.sqrt(Math.abs(change) / peak) : 0;
    const rgb = intensity ? start.map((value, i) => Math.round(value + (extreme[i] - value) * intensity)) : neutral;
    const linear = rgb.map(value => value <= 10 ? value / 3294.6 : ((value / 255 + 0.055) / 1.055) ** 2.4);
    const luminance = linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
    return `--mk-heat-fill:rgb(${rgb.join(',')});--mk-heat-ink:${luminance > 0.179 ? '#000' : '#fff'}`;
  }

  function heatmapRects(items, width, height) {
    const sorted = [...items].sort((a, b) => b.weight - a.weight);
    const total = sorted.reduce((sum, entry) => sum + entry.weight, 0);
    if (!total || width <= 0 || height <= 0) return [];
    const scale = width * height / total;
    const result = [];
    let x = 0, y = 0, row = [], area = 0;

    // Lay out each strip on the shorter edge while its tiles become more square.
    function flush() {
      const vertical = width >= height;
      const thickness = area / (vertical ? height : width);
      let offset = 0;
      for (const entry of row) {
        const length = entry.area / thickness;
        result.push({ ...entry.item, x: x + (vertical ? 0 : offset), y: y + (vertical ? offset : 0),
          width: vertical ? thickness : length, height: vertical ? length : thickness });
        offset += length;
      }
      if (vertical) { x += thickness; width -= thickness; }
      else { y += thickness; height -= thickness; }
      row = [];
      area = 0;
    }

    for (const item of sorted) {
      const nextArea = item.weight * scale;
      const side = Math.min(width, height);
      const aspect = (head, tail, sum) => Math.max(side ** 2 * head / sum ** 2, sum ** 2 / (side ** 2 * tail));
      if (row.length && aspect(row[0].area, nextArea, area + nextArea) > aspect(row[0].area, row.at(-1).area, area)) flush();
      row.push({ item, area: nextArea });
      area += nextArea;
    }
    flush();
    return result;
  }

  const heatmapPosition = box => `left:${box.x}px;top:${box.y}px;width:${box.width}px;height:${box.height}px`;

  function heatmapStockRects(sector, width, height) {
    const ordered = [...sector.rows].sort((a, b) => Math.abs(b.change) - Math.abs(a.change) || a.stock.code.localeCompare(b.stock.code));
    const limit = Math.max(2, Math.min(30, Math.floor(width * height / 1300)));
    const unchanged = ordered.filter(row => Math.abs(row.change) < 0.005)
      .sort((a, b) => (b.stock.marketCapRaw ?? 0) - (a.stock.marketCapRaw ?? 0))
      .slice(0, Math.max(1, Math.floor(limit / 10)));
    const items = ordered.filter(row => !unchanged.includes(row)).slice(0, limit - unchanged.length).concat(unchanged);
    const visible = new Set(items);
    const rest = ordered.filter(row => !visible.has(row));
    if (rest.length) {
      const change = rest.reduce((sum, row) => sum + row.change, 0) / rest.length;
      items.push({ change, remaining: rest.length });
    }
    return heatmapRects(heatmapWeights(items, heatmapRange(items), 0.08), width, height);
  }

  function heatmapStocks(sector, range) {
    return sector.stocks.map(box => {
      const value = sectorReturn(box.change);
      const label = box.stock ? box.stock.code : `+${box.remaining}`;
      const description = box.stock ? `${box.stock.code} · ${box.stock.name} · ${value}` : `${box.remaining} ${uiText('more stocks')} · ${uiText(sector.name)}`;
      const action = box.stock ? `data-hub-stock="${esc(box.stock.code)}"` : `data-mk-sector-rest="${sector.code}" aria-haspopup="dialog"`;
      const showText = box.width >= 28 && box.height >= 18;
      const showValue = box.stock && box.width >= 47 && box.height >= 36;
      const showLogo = showValue && box.width >= 58 && box.height >= 73;
      return `<button type="button" class="mk-heat-stock" style="${heatmapPosition(box)};${heatmapColor(box.change, range)}" ${action} aria-label="${esc(description)}" data-mk-heat-sector="${sector.code}" data-mk-heat-change="${box.change}" data-mk-heat-count="${box.remaining ?? ''}">
        ${showLogo ? logo(box.stock) : ''}${showText ? `<strong>${label}</strong>` : ''}${showValue ? `<small>${value}</small>` : ''}
      </button>`;
    }).join('');
  }

  function drawSectorMap(map) {
    const { width, height } = map.getBoundingClientRect();
    if (!width || !height) return;
    const period = map.dataset.mkTreemap, size = `${width}x${height}:${period}`;
    if (map.dataset.size === size) return;
    map.dataset.size = size;
    const active = map.contains(document.activeElement) ? document.activeElement : null;
    if (map.contains(heatmapTipTrigger)) hideHeatmapTip();
    const sectors = sectorPerformance(period), detailed = width >= 540;
    const sectorRange = heatmapRange(sectors);
    const rectangles = heatmapRects(heatmapWeights(sectors, sectorRange, detailed ? 0.12 : 0.25), width, height);
    for (const box of rectangles) {
      box.stocks = detailed && box.width >= 78 && box.height >= 67 && box.rows.length ? heatmapStockRects(box, box.width - 4, box.height - 26) : [];
    }
    const stockRange = heatmapRange(rectangles.flatMap(box => box.stocks));
    map.innerHTML = rectangles.map(box => {
      const value = sectorReturn(box.change);
      const description = `${uiText(box.name)} · ${value} · ${box.rows.length} ${uiText('stocks')}`;
      const representative = box.rows.reduce((largest, { stock }) => !largest || (stock.marketCapRaw ?? 0) > (largest.marketCapRaw ?? 0) ? stock : largest, null);
      const label = `${representative ? logo(representative) : ''}<span class="mk-sector-name">${uiText(box.label)}</span><strong>${value}</strong>`;
      const action = `data-mk-sector="${box.code}" aria-haspopup="dialog" aria-label="${esc(description)}" data-mk-heat-sector="${box.code}" data-mk-heat-change="${box.change ?? ''}" data-mk-heat-count="${box.rows.length}" data-mk-heat-icon="${esc(representative?.code ?? '')}"`;
      const style = `${heatmapPosition(box)};${heatmapColor(box.change, sectorRange)}`;
      if (!box.stocks.length) {
        const density = `${box.width < 64 || box.height < 65 ? ' is-tight' : ''}${box.height < 51 ? ' is-short' : ''}`;
        return `<button type="button" class="mk-sector-tile mk-heat-box${density}" style="${style}" ${action}>${label}</button>`;
      }
      return `<div class="mk-heat-box" style="${style}">
        <button type="button" class="mk-sector-tile mk-sector-caption" ${action}>${label}</button>
        <div class="mk-heat-stocks">${heatmapStocks(box, stockRange)}</div>
      </div>`;
    }).join('');
    if (active) {
      const selector = active.dataset.hubStock ? `[data-hub-stock="${CSS.escape(active.dataset.hubStock)}"]` : `[data-mk-sector="${CSS.escape(active.dataset.mkSector || active.dataset.mkSectorRest)}"]`;
      map.querySelector(selector)?.focus({ preventScroll: true });
    }
  }

  const sectorMapObserver = new ResizeObserver(entries => entries.forEach(({ target }) => drawSectorMap(target)));
  let sectorMapFrame;
  let heatmapTipTrigger = null, heatmapTip = null;

  function hideHeatmapTip() {
    heatmapTipTrigger?.removeAttribute('aria-describedby');
    heatmapTipTrigger = null;
    heatmapTip?.remove();
    heatmapTip = null;
  }

  function showHeatmapTip(button, x, y) {
    if (heatmapTipTrigger !== button) {
      hideHeatmapTip();
      const { hubStock, mkSectorRest, mkHeatSector, mkHeatChange, mkHeatCount } = button.dataset;
      const stock = hubStock ? H.stockBy(hubStock) : null;
      const iconStock = stock || H.stockBy(button.dataset.mkHeatIcon);
      const sector = uiText(sectorNames[mkHeatSector][0]);
      const change = mkHeatChange === '' ? null : Number(mkHeatChange);
      const title = stock ? esc(stock.code) : mkSectorRest ? `${fmt(Number(mkHeatCount))} ${uiText('more stocks')}` : esc(sector);
      const subtitle = stock || mkSectorRest ? esc(sector) : `${fmt(Number(mkHeatCount))} ${uiText('stocks')}`;
      const timeframe = button.closest('[data-mk-treemap]').dataset.mkTreemap;
      const direction = Math.abs(change ?? 0) < 0.005 ? 'flat' : tone(change);
      heatmapTip = document.createElement('div');
      heatmapTip.id = 'mk-heat-tooltip';
      heatmapTip.className = 'mk-heat-tooltip';
      heatmapTip.setAttribute('role', 'tooltip');
      heatmapTip.innerHTML = `<div class="mk-heat-tooltip-head">${iconStock ? logo(iconStock) : ''}<div><strong>${title}</strong><small>${subtitle}</small></div></div>
        <dl>${stock ? `<div><dt>${uiText('Last Price')}</dt><dd>Rp ${fmt(stock.price)}</dd></div>` : ''}
        <div><dt>${uiText(mkSectorRest ? 'Average return' : 'Return')} ${timeframe}</dt><dd class="${direction}">${sectorReturn(change)}</dd></div>
        ${stock ? `<div><dt>${uiText('Market cap')}</dt><dd>${stock.marketCapRaw > 0 ? 'Rp ' + compact(stock.marketCapRaw, 2) : '—'}</dd></div>` : ''}</dl>`;
      document.body.append(heatmapTip);
      button.setAttribute('aria-describedby', heatmapTip.id);
      heatmapTipTrigger = button;
    }
    const right = document.documentElement.clientWidth - heatmapTip.offsetWidth - 8;
    const bottom = window.innerHeight - heatmapTip.offsetHeight - 8;
    const left = x + 12 <= right ? x + 12 : x - heatmapTip.offsetWidth - 12;
    const top = y + 12 <= bottom ? y + 12 : y - heatmapTip.offsetHeight - 12;
    heatmapTip.style.left = Math.max(8, Math.min(left, right)) + 'px';
    heatmapTip.style.top = Math.max(8, Math.min(top, bottom)) + 'px';
  }

  document.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const tile = event.target.closest?.('[data-mk-heat-sector]');
    if (tile) showHeatmapTip(tile, event.clientX, event.clientY);
    else if (heatmapTipTrigger) hideHeatmapTip();
  });
  document.addEventListener('pointerout', event => {
    if (heatmapTipTrigger?.contains(event.target) && !heatmapTipTrigger.contains(event.relatedTarget)) hideHeatmapTip();
  });
  document.addEventListener('focusin', event => {
    const tile = event.target.closest?.('[data-mk-heat-sector]:focus-visible');
    if (!tile) return;
    const bounds = tile.getBoundingClientRect();
    showHeatmapTip(tile, bounds.right, Math.min(bounds.bottom, window.innerHeight - 8));
  });
  document.addEventListener('focusout', event => { if (event.target === heatmapTipTrigger) hideHeatmapTip(); });
  document.addEventListener('pointerdown', hideHeatmapTip, true);
  document.addEventListener('scroll', hideHeatmapTip, true);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !heatmapTip || overlay.querySelector('.modal')) return;
    hideHeatmapTip();
    event.preventDefault();
  }, true);
  window.addEventListener('resize', hideHeatmapTip);

  function sectorHeatmap() {
    hideHeatmapTip();
    const period = v.sectorPeriod;
    cancelAnimationFrame(sectorMapFrame);
    sectorMapFrame = requestAnimationFrame(() => {
      sectorMapObserver.disconnect();
      document.querySelectorAll('[data-mk-treemap]').forEach(map => sectorMapObserver.observe(map));
    });
    return `<div class="hub-chips mk-heatmap-periods" role="group" aria-label="${uiText('Timeframe')}">
      ${sectorPeriods.map(option => `<button type="button" class="chip" data-mk-sector-period="${option}" aria-pressed="${option === period}">${option}</button>`).join('')}
    </div><div class="mk-heatmap" data-mk-treemap="${period}" role="group" aria-label="${uiText('Sector heatmap')}"></div>`;
  }

  function openSectorDrawer(trigger) {
    const period = v.sectorPeriod;
    const sector = sectorPerformance(period).find(group => group.code === (trigger.dataset.mkSector || trigger.dataset.mkSectorRest));
    if (!sector) return;
    const leaders = sector.rows.sort((a, b) => b.change - a.change || a.stock.code.localeCompare(b.stock.code)).slice(0, 15);
    const daily = period === '1D';
    const headings = ['#', 'Stock', ...(daily ? ['Last'] : []), 'Change', ''];
    const rows = leaders.map(({ stock, change }, i) => {
      const code = esc(stock.code);
      const detailId = `mk-sector-detail-${i}`;
      const detailLabel = uiText('Check Detail');
      return `<tr class="mk-sector-stock-row">
        <td>${i + 1}</td>
        <td><button type="button" class="mk-sector-symbol" aria-expanded="false" aria-controls="${detailId}">${logo(stock)}<span><strong>${code}</strong><small>${esc(stock.name)}</small></span></button></td>
        ${daily ? `<td>${fmt(stock.price)}</td>` : ''}
        <td><strong class="${tone(change)}">${sectorReturn(change)}</strong></td>
        <td class="mk-sector-chevron" aria-hidden="true">${icon('chevron-down')}</td>
      </tr><tr id="${detailId}" hidden><td class="mk-sector-detail-cell" colspan="${headings.length}">
        <div class="mk-sector-stock-detail">
          <div class="mk-sector-stock-links">
            <dl><div><dt>${uiText('Last Price')}</dt><dd>Rp ${fmt(stock.price)}</dd></div></dl>
            <button type="button" class="btn small mk-sector-watchlist" data-detail-stock="${code}" aria-label="${esc(detailLabel+': '+stock.code)}">${detailLabel}${icon('arrow-up-right')}</button>
          </div>
          <div class="mk-sector-order-buttons">${['Sell', 'Buy'].map(side => btn(side, `portfolio-${side.toLowerCase()}`, `small ${side.toLowerCase()}`, `type="button" data-code="${code}" aria-label="${uiText(side)} ${code}"`)).join('')}</div>
        </div>
      </td></tr>`;
    }).join('');
    trigger.focus({ preventScroll: true });
    portfolioDrawer(esc(uiText(sector.name)), `<div class="mk-sector-summary">
      <div><span>${uiText('Sector return')} · ${period}</span><strong class="${tone(sector.change)}">${sectorReturn(sector.change)}</strong></div>
      <small>${sector.rows.length} ${uiText('stocks')}</small>
    </div><h3 class="mk-sector-leaders">${uiText('Top stocks')}</h3>
    ${rows ? `<table class="data hub-table"><thead><tr>${headings.map(heading => `<th scope="col">${uiText(heading)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>` : empty(uiText('No stock prices available'))}`);
    const drawer = overlay.querySelector('.ma-drawer');
    drawer.classList.add('mk-sector-drawer');
    drawer.addEventListener('click', e => {
      const button = e.target.closest('.mk-sector-stock-row')?.querySelector('.mk-sector-symbol');
      if (!button) return;
      const current = drawer.querySelector('.mk-sector-symbol[aria-expanded="true"]');
      if (current) {
        current.setAttribute('aria-expanded', 'false');
        current.closest('tr').nextElementSibling.hidden = true;
      }
      button.focus({ preventScroll: true });
      if (button === current) return;
      button.setAttribute('aria-expanded', 'true');
      const detail = button.closest('tr').nextElementSibling;
      detail.hidden = false;
      detail.scrollIntoView({ block: 'nearest' });
    });
  }

  function overview() {
    let body;
    if (v.overview === 'Sectors') {
      body = sectorHeatmap();
    } else {
      const idx = [['IHSG', IHSG ? IHSG.value : 7203], ['LQ45', 905], ['IDX30', 468], ['IDX80', 132], ['KOMPAS100', 1150], ['JII', 528], ['ISSI', 214], ['SRI-KEHATI', 392], ['IDXHIDIV20', 451], ['IDXBUMN20', 362]];
      body = `<ul class="hub-list">${idx.map(([n, val]) => { let c; if (n === 'IHSG' && IHSG) { val = live('ihsg', IHSG.value); c = (val / IHSG.prevClose - 1) * 100; } else { c = rand('idx' + n, -1.5, 1.5) + (window.MAPSLive ? MAPSLive.drift('idx' + n) : 0); val = val * (1 + (c - rand('idx' + n, -1.5, 1.5)) / 100); } return `<li><span class="grow"><strong>${n}</strong></span><span class="hub-num"><strong>${fmt(val, 2)}</strong><small class="${tone(c)}">${H.signed(val * c / 100, 2)} (${signedPct(c)})</small></span></li>`; }).join('')}</ul>`;
    }
    return panel('overview', 'Market Overview', tabRow('overview', ['Sectors', 'Index'], v.overview), body);
  }

  function foreignTotals(code){const days=H.periodRange('Latest').days;let buy=0,sell=0;for(const broker of H.brokers){const r=H.aggregate(broker.code,code,days,{investor:'Foreign'});buy+=r.bVal;sell+=r.sVal}return {buy,sell,net:buy-sell}}
  function actors() {
    const days = H.periodRange('Latest').days;
    let body, extra = '';
    if (v.actors === 'Top Broker' || v.actors === 'Foreign Activity') {
      extra = select('mk.brokerMarket', H.MARKETS, v.brokerMarket, 'Market', orderMarketLabel);
      const rows = H.brokers.map(b => {
        let bv = 0, sv = 0;
        H.active().forEach(s => { const a = H.aggregate(b.code, s.code, days, { market: v.brokerMarket, investor:v.actors==='Foreign Activity'?'Foreign':'All Investor' }); bv += a.bVal; sv += a.sVal; });
        return { b, bv, sv, tv: bv + sv, nv: bv - sv };
      }).sort((a, b) => b.tv - a.tv);
      body = table(['#', 'Code', 'Broker Name', 'Total Value', 'Net Value', 'Buy Value','Sell Value'], rows.map((r, i) => [i + 1, `<button class="link-btn" data-mk-broker="${r.b.code}"><b>${r.b.code}</b></button>`, `<span class="hub-trunc" title="${esc(r.b.name)}">${esc(r.b.name)}</span>`, compact(r.tv), `<span class="${tone(r.nv)}">${compact(r.nv)}</span>`, compact(r.bv), compact(r.sv)]));
    } else if (v.actors === 'Top Stock') {
      extra = select('mk.stockInvestor', H.INVESTORS, v.stockInvestor, 'Investor', value => uiText(value === 'All Investor' ? 'All Investors' : value)) + select('mk.stockMarket', H.MARKETS, v.stockMarket, 'Market', orderMarketLabel);
      const net = H.active().map(s => {
        let n = 0, lot = 0, fq = 0;
        H.brokers.forEach(b => { const a = H.aggregate(b.code, s.code, days, { investor: v.stockInvestor, market: v.stockMarket }); n += a.nVal; lot += a.nLot; fq += a.bFreq - a.sFreq; });
        return { s, n, lot, fq };
      });
      const side = (rows, label) => `<div><h3 class="mk-side ${label === 'Buy' ? 'up' : 'down'}">${uiText(label === 'Buy' ? 'Top Net Buy' : 'Top Net Sell')}</h3>${table(['Code', 'Net Value', 'Net Lots', 'Last'], rows.map(r => [`<button class="link-btn" data-hub-stock="${r.s.code}">${r.s.code}</button>`, compact(Math.abs(r.n)), compact(Math.abs(r.lot)), fmt(r.s.price)]), rows.map(r => r.s.code))}</div>`;
      body = `<div class="mk-split">${side([...net].sort((a, b) => b.n - a.n).slice(0, 10), 'Buy')}${side([...net].sort((a, b) => a.n - b.n).slice(0, 10), 'Sell')}</div>`;
    } else {
      extra = select('mk.insiderSource', ['All', 'IDX', 'KSEI'], v.insiderSource, 'Source') + select('mk.insiderAction', ['All Action', 'Buy', 'Sell'], v.insiderAction, 'Action', value => uiText(value === 'All Action' ? 'All Actions' : value));
      const rows = insiderRows().filter(r => (v.insiderSource === 'All' || r.source === v.insiderSource) && (v.insiderAction === 'All Action' || r.action === v.insiderAction));
      body = rows.length ? table(['Date', 'Code', 'Name', 'Change (%)', 'Previous (%)', 'Current (%)', 'Source'], rows.map(r => [dateFmt(r.date, { day: '2-digit', month: 'short' }), `<button class="link-btn" data-hub-stock="${r.code}">${r.code}</button>`, `<span class="hub-trunc">${esc(r.name)}</span>`, `<span class="${r.action === 'Buy' ? 'up' : 'down'}">${r.action === 'Buy' ? '+' : '−'}${fmt(r.changePct, 3)}%<small> ${compact(r.qty)}</small></span>`, fmt(r.prev, 3) + '%', fmt(r.cur, 3) + '%', r.source]), rows.map(r => r.code)) : empty('No insider activity', 'Try another source or action.');
    }
    return panel('actors', 'Ranking & Insider', tabRow('actors', ['Top Broker', 'Top Stock', 'Foreign Activity','Insider Activity'], v.actors, {'Top Broker':'Broker Ranking','Top Stock':'Stock Net Buy/Sell'}), body, extra);
  }
  function insiderRows() {
    const days = H.tradingDays(30), roles = ['Direktur (demo)', 'Komisaris (demo)', 'Pemegang saham ≥5% (demo)', 'Entitas afiliasi (demo)'];
    return H.active(160).filter(s => H.hash('ins' + s.code) % 4 === 0).slice(0, 30).map((s, i) => {
      const r = rng('ins' + s.code), prev = r() * 12, changePct = r() * 0.8, action = r() > 0.45 ? 'Buy' : 'Sell';
      return { date: days[29 - i], code: s.code, name: roles[i % roles.length], action, changePct, qty: Math.round(r() * 5e7), prev, cur: Math.max(0, prev + (action === 'Buy' ? changePct : -changePct)), source: r() > 0.5 ? 'IDX' : 'KSEI', broker: H.brokers[Math.floor(r() * H.brokers.length)].code, price: s.price };
    });
  }

  // ---------- resizable layout ----------
  // Column widths and the left, center and right row splits resize independently.
  // Older saved layouts inherit their existing row proportions for each pair.
  const LAYOUT_KEY = 'maps-markets-layout-v1', ORDER = ['rt', 'ihsg', 'discover', 'cal', 'global', 'overview', 'actors'], DEF = { cols: [1, 1.1, 1, 1.45], rows: [1.15, 1], leftRows: [1.15, 1], sideRows: [1.15, 1], order: ORDER };
  let layout = structuredClone(DEF);
  try { const x = JSON.parse(localStorage.getItem(LAYOUT_KEY) || 'null'); if (x?.cols?.length === 4 && x?.rows?.length === 2) layout = { ...x, leftRows: Array.isArray(x.leftRows) && x.leftRows.length === 2 && x.leftRows.every(n => Number.isFinite(n) && n > 0) ? x.leftRows : [...x.rows], sideRows: Array.isArray(x.sideRows) && x.sideRows.length === 2 && x.sideRows.every(n => Number.isFinite(n) && n > 0) ? x.sideRows : [...x.rows], order: Array.isArray(x.order) && x.order.length === ORDER.length && ORDER.every(id => x.order.includes(id)) ? x.order : ORDER }; } catch { /* default */ }
  const customized = () => JSON.stringify(layout) !== JSON.stringify(DEF);
  const fr = a => a.map(x => `minmax(0,${x.toFixed(3)}fr)`).join(' ');
  const pctAt = (a, i) => a.slice(0, i + 1).reduce((t, x) => t + x, 0) / a.reduce((t, x) => t + x, 0) * 100;
  const rowSizes = key => key[0] === 'l' ? layout.leftRows : key[0] === 's' ? layout.sideRows : layout.rows;
  function splitters() {
    const rowAt = pctAt(layout.rows, 0);
    // The splitter between columns 2 and 3 crosses IHSG (which spans both), so it only covers the bottom row.
    const cols = [0, 1, 2].map(i => `<button class="mk-split-v" data-mk-split="c${i}" style="left:${pctAt(layout.cols, i)}%;${i === 1 ? `top:${rowAt}%` : ''}" aria-label="Resize columns ${i + 1} and ${i + 2}. Use arrow keys; double-click to reset." title="Drag to resize · double-click to reset"></button>`).join('');
    return cols + `<button class="mk-split-h" data-mk-split="l0" style="top:${pctAt(layout.leftRows,0)}%;right:${100-pctAt(layout.cols,0)}%" aria-label="Resize left top and bottom panels. Use arrow keys; double-click to reset." title="Drag to resize · double-click to reset"></button><button class="mk-split-h" data-mk-split="r0" style="top:${rowAt}%;left:${pctAt(layout.cols,0)}%;right:${100-pctAt(layout.cols,2)}%" aria-label="Resize center top and bottom panels. Use arrow keys; double-click to reset." title="Drag to resize · double-click to reset"></button><button class="mk-split-h" data-mk-split="s0" style="top:${pctAt(layout.sideRows,0)}%;left:${pctAt(layout.cols,2)}%" aria-label="Resize right top and bottom panels. Use arrow keys; double-click to reset." title="Drag to resize · double-click to reset"></button>`;
  }
  function applyLayout(grid) {
    grid.style.setProperty('--mk-cols', fr(layout.cols)); grid.style.setProperty('--mk-rows', fr(layout.rows));grid.style.setProperty('--mk-side-pct',pctAt(layout.sideRows,0)+'%');grid.style.setProperty('--mk-left-pct',pctAt(layout.leftRows,0)+'%');
    grid.querySelectorAll('[data-mk-split]').forEach(h => {
      const k = h.dataset.mkSplit, i = Number(k.slice(1));
      if (k[0] === 'c') { h.style.left = pctAt(layout.cols, i) + '%'; if (i === 1) h.style.top = pctAt(layout.rows, 0) + '%'; }
      else {h.style.top = pctAt(rowSizes(k), 0) + '%';if(k[0] === 's')h.style.left=pctAt(layout.cols,2)+'%';else if(k[0] === 'l')h.style.right=(100-pctAt(layout.cols,0))+'%';else {h.style.left=pctAt(layout.cols,0)+'%';h.style.right=(100-pctAt(layout.cols,2))+'%';}}
    });
    H.fillCharts();
  }
  const saveLayout = () => { try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout)); } catch { /* session only */ } };
  function fitIhsgGrid() {
    const grid = document.querySelector('.mk-page .mk-grid:not(.hub-maxed)');
    if (!grid) return;
    grid.style.removeProperty('--mk-ihsg-extra-height');
    if (!matchMedia('(min-width:1100px) and (min-height:600px)').matches) return;
    const body = grid.querySelector('.mk-ihsg > .mk-body');
    const shortage = body.scrollHeight - body.clientHeight;
    if (shortage > 1) {
      const slot = [...grid.querySelectorAll(':scope > [data-mk-panel]')].indexOf(body.parentElement);
      const rows = slot === 0 || slot === 3 ? layout.leftRows : slot === 2 || slot === 6 ? layout.sideRows : layout.rows;
      const share = rows[slot < 3 ? 0 : 1] / (rows[0] + rows[1]);
      const padding = parseFloat(getComputedStyle(body).paddingBottom);
      grid.style.setProperty('--mk-ihsg-extra-height', Math.ceil((shortage + padding + 2) / share) + 'px');
    }
    H.fillCharts();
  }
  window.addEventListener('resize', fitIhsgGrid);

  function nudge(grid, key, delta) {
    const arr = key[0] === 'c' ? layout.cols : rowSizes(key), i = Number(key.slice(1)), min = key[0] === 'c' ? 0.45 : 0.4;
    const beforeA = arr[i], beforeB = arr[i + 1];
    const a = beforeA + delta, b = beforeB - delta;
    if (a < min || b < min) return false;
    arr[i] = a; arr[i + 1] = b;
    applyLayout(grid);
    const body = grid.querySelector('.mk-ihsg > .mk-body');
    if (body.scrollHeight <= body.clientHeight + 1 && body.scrollWidth <= body.clientWidth + 1) return true;
    arr[i] = beforeA; arr[i + 1] = beforeB;
    applyLayout(grid);
    return false;
  }
  let drag = null;
  document.addEventListener('pointerdown', e => {
    const h = e.target.closest('[data-mk-split]'); if (!h || e.button !== 0) return;
    const grid = h.closest('.mk-grid'), r = grid.getBoundingClientRect(), key = h.dataset.mkSplit;
    drag = { h, grid, key, last: key[0] === 'c' ? e.clientX : e.clientY, size: key[0] === 'c' ? r.width : r.height, total: (key[0] === 'c' ? layout.cols : rowSizes(key)).reduce((t, x) => t + x, 0) };
    h.setPointerCapture(e.pointerId); grid.classList.add('mk-resizing'); e.preventDefault();
  });
  document.addEventListener('pointermove', e => {
    if (!drag) return;
    const pos = drag.key[0] === 'c' ? e.clientX : e.clientY, d = (pos - drag.last) / drag.size * drag.total;
    if (Math.abs(d) < 0.002) return;
    if (nudge(drag.grid, drag.key, d)) drag.last = pos;
  });
  document.addEventListener('pointerup', () => { if (!drag) return; drag.grid.classList.remove('mk-resizing'); drag = null; saveLayout(); H.rerender(); });
  document.addEventListener('dblclick', e => { if (!e.target.closest('[data-mk-split]')) return; layout = structuredClone(DEF); saveLayout(); H.rerender(); toast('Markets layout reset.'); });
  document.addEventListener('keydown', e => {
    const h = e.target.closest?.('[data-mk-split]'); if (!h) return;
    const k = h.dataset.mkSplit, horiz = k[0] === 'c';
    const step = (horiz ? { ArrowLeft: -1, ArrowRight: 1 } : { ArrowUp: -1, ArrowDown: 1 })[e.key];
    if (!step) return; e.preventDefault();
    if (nudge(h.closest('.mk-grid'), k, step * 0.05)) saveLayout();
  });

  // ---------- page ----------
  // Panels render in the saved order; the second slot spans two columns ("mk-wide").
  function ordered() {
    const html = { rt: runningTrade, ihsg, discover, cal: calendar, global, overview, actors };
    return layout.order.map((id, i) => { const h = html[id](); return i === 1 ? h.replace('class="panel mk-panel ', 'class="panel mk-panel mk-wide ') : h; }).join('');
  }
  function topbarActions() {
    return customized()&&!H.anyMax('mk')?'<button class="btn small mk-topbar-reset" data-mk-reset-layout>Reset layout</button>':'';
  }
  function page() {
    seedTrades();
    const maxed = H.anyMax('mk');
    if (!maxed) requestAnimationFrame(fitIhsgGrid);
    return `<div class="hub-page mk-page">${MAPSWidgets.guideTabs()}<div class="content-page">
      <div class="mk-grid ${maxed ? 'hub-maxed' : ''}" style="--mk-cols:${fr(layout.cols)};--mk-rows:${fr(layout.rows)};--mk-side-pct:${pctAt(layout.sideRows,0)}%;--mk-left-pct:${pctAt(layout.leftRows,0)}%">${ordered()}${maxed ? '' : splitters()}</div></div></div>`;
  }

  // ---------- running-trade dialogs ----------
  function sourceStocks(q, selected) {
    const query = q.trim().toLowerCase();
    const rank = stock => stock.code.toLowerCase() === query ? 0 : stock.code.toLowerCase().startsWith(query) ? 1 : 2;
    const results = stocks.filter(s => (s.code + ' ' + s.name).toLowerCase().includes(query))
      .sort((a, b) => rank(a) - rank(b)).slice(0, 30);
    return results.map(s => `<label class="mk-src-stock"><input type="checkbox" data-mk-src-stock="${s.code}" aria-label="${esc(s.code + ' ' + s.name)}" ${selected.has(s.code) ? 'checked' : ''}>${H.logo(s)}<b>${s.code}</b><small>${esc(s.name)}</small></label>`).join('') || '<p class="hub-note" role="status">No stocks match.</p>';
  }

  function sourceDialog(source, apply) {
    const lists = window.MAPSWatchlists?.lists() || [];
    const selected = new Set(source?.codes || []);
    modal('Running Trade source', `<div class="mk-src"><label class="pf-search mk-src-search">${icon('search')}<input id="mk-src-q" type="search" placeholder="Search Stocks" autocomplete="off" aria-label="Search stocks"></label>
      <div class="mk-src-selected" aria-label="Selected stocks"></div>
      <div id="mk-src-results" class="mk-src-results" hidden></div>
      <fieldset class="hub-radios"><legend>Show trades from</legend><label><input type="radio" name="mk-src" value="" ${!source ? 'checked' : ''}> All Stocks</label><p class="hub-note">From My Watchlist</p>${lists.map(l => `<label><input type="radio" name="mk-src" value="${esc(l.id)}" ${source?.list === l.id ? 'checked' : ''} ${l.codes.length ? '' : 'disabled'}> ${esc(l.name)} <small>${l.codes.length} ${l.codes.length === 1 ? 'stock' : 'stocks'}</small></label>`).join('')}</fieldset></div>`,
      btn('Cancel', 'close', '') + '<button class="btn primary" data-mk-source-apply>Apply</button>');

    const body = overlay.querySelector('.mk-src'), input = body.querySelector('#mk-src-q');
    const results = body.querySelector('#mk-src-results'), chips = body.querySelector('.mk-src-selected');
    const radios = [...body.querySelectorAll('[name="mk-src"]')];
    function showResults() {
      const query = input.value.trim();
      results.hidden = !query;
      results.innerHTML = query ? sourceStocks(query, selected) : '';
      icons();
    }
    function showSelected() {
      chips.innerHTML = [...selected].map(code => `<button class="btn small mk-src-chip" type="button" data-mk-src-remove="${esc(code)}" aria-label="Remove ${esc(code)}">${esc(code)}${icon('x')}</button>`).join('');
      icons();
    }
    function toggleStock(code, checked) {
      if (checked) {
        selected.add(code);
        radios.forEach(radio => { radio.checked = false; });
      } else {
        selected.delete(code);
        if (!selected.size) radios[0].checked = true;
      }
      showSelected();
    }

    input.addEventListener('input', showResults);
    input.addEventListener('keydown', event => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      results.querySelector('[data-mk-src-stock]:not(:checked)')?.click();
    });
    body.addEventListener('change', event => {
      const target = event.target;
      if (target.dataset.mkSrcStock) toggleStock(target.dataset.mkSrcStock, target.checked);
      if (target.name === 'mk-src') {
        selected.clear();
        showSelected();
        showResults();
      }
    });
    chips.addEventListener('click', event => {
      const code = event.target.closest('[data-mk-src-remove]')?.dataset.mkSrcRemove;
      if (code) {
        toggleStock(code, false);
        showResults();
        input.focus();
      }
    });
    overlay.querySelector('[data-mk-source-apply]').addEventListener('click', () => {
      const list = radios.find(radio => radio.checked)?.value;
      closeModal();
      apply(selected.size ? { codes: [...selected] } : list ? { list } : null);
    });
    showSelected();
    input.focus();
  }
  let widgetFilter = null;
  function filterDialog(current, onApply) {
    widgetFilter = onApply || null;
    const f = {...rtDefault,...(current||rtFilter)};
    const presetBtns = (name, values, fmtv) => values.map(x => `<button type="button" class="chip ${Number(f[name]) === x ? 'active' : ''}" data-mk-preset="${name}" data-value="${x}">${fmtv(x)}</button>`).join('');
    modal('Filter Running Trade', `<form id="mk-filter" class="hub-form">
      <div class="hub-field"><span>Action Type</span>${['All', 'Buy', 'Sell'].map(a => `<label class="chip-radio"><input type="radio" name="action" value="${a}" ${f.action === a ? 'checked' : ''}>${a}</label>`).join('')}</div>
      <div class="hub-field"><span>Market Type</span>${H.MARKETS.map(a => `<label class="chip-radio"><input type="radio" name="market" value="${a}" ${f.market === a ? 'checked' : ''}>${a}</label>`).join('')}</div>
      <div class="hub-field"><span>Price Range · Rp</span><input name="priceFrom" type="number" min="0" placeholder="From" value="${f.priceFrom}" aria-label="Price from"><input name="priceTo" type="number" min="0" placeholder="To" value="${f.priceTo}" aria-label="Price to"></div>
      <div class="hub-field"><span>Price Change · %</span><input name="chgFrom" type="number" step="0.1" placeholder="From" value="${f.chgFrom}" aria-label="Change from"><input name="chgTo" type="number" step="0.1" placeholder="To" value="${f.chgTo}" aria-label="Change to"></div>
      <div class="hub-field"><span>Volume (lots)</span><input name="minLot" type="number" min="0" value="${f.minLot}" aria-label="Minimum lot to display"><input name="maxLot" type="number" min="0" placeholder="To" value="${f.maxLot}" aria-label="Maximum lot to display"><span>Highlight Big Lot ≥</span><input name="bigLot" type="number" min="0" value="${f.bigLot}" aria-label="Highlight lot threshold"><div class="hub-chips">${presetBtns('bigLot', [100, 200, 500, 1000, 5000], x => fmt(x))}</div></div>
      <div class="hub-field"><span>Display Value ≥</span><input name="minValue" type="number" min="0" value="${f.minValue}" aria-label="Minimum value to display"><span>Highlight Big Value ≥</span><input name="bigValue" type="number" min="0" value="${f.bigValue}" aria-label="Highlight value threshold"><div class="hub-chips">${presetBtns('bigValue', [1e8, 2.5e8, 5e8, 1e9, 5e9], x => compact(x))}</div></div>
      <p class="hub-note">Display thresholds hide small trades. Highlight thresholds only emphasise large ones.</p></form>`,
      '<button class="btn" data-mk-filter-reset>Reset</button><button class="btn primary" data-mk-filter-apply>Apply</button>');
  }
  function applyTradeFilter(value){const apply=widgetFilter;widgetFilter=null;closeModal();if(apply)apply(value);else{rtFilter=value;H.rerender()}}
  function refreshRt() {
    const bodies=[...document.querySelectorAll('[data-mk-rt-body]')].filter(body=>!body.closest('[hidden]'));
    if(!bodies.length)return;
    const rows=rtRows();
    bodies.forEach(body=>MAPSLive.syncTape(body,rows));
  }

  document.addEventListener('click', e => {
    const t = e.target;
    const period = t.closest('[data-mk-sector-period]');
    if (period) {
      const value = period.dataset.mkSectorPeriod;
      if (value !== v.sectorPeriod && sectorPeriods.includes(value)) {
        v.sectorPeriod = value;
        H.rerender();
        marketPanelFor(period, 'overview')?.querySelector('[data-mk-sector-period][aria-pressed="true"]')?.focus({ preventScroll: true });
      }
      return;
    }
    const sector = t.closest('[data-mk-sector],[data-mk-sector-rest]');
    if (sector) { openSectorDrawer(sector); return; }
    const foreign = t.closest('[data-mk-foreign-open]');
    if (foreign) { openForeignDrawer(foreign); return; }
    if (t.closest('[data-mk-pause]')) { v.rtPaused = !v.rtPaused; if (v.rtPaused) pausedAt = seq; else queued = 0; H.rerender(); return; }
    if (t.closest('[data-mk-source]')) {
      const embedded=!!t.closest('[data-mk-embedded-tape]');
      sourceDialog(v.rtSource, selection => {
        v.rtSource = selection;
        queued = 0;
        H.rerender();
        document.querySelector(embedded?'[data-mk-embedded-tape] [data-mk-source]':'.mk-panel [data-mk-source]')?.focus({ preventScroll: true });
      });
      return;
    }
    if (t.closest('[data-mk-filter]')) { filterDialog(); return; }
    const preset = t.closest('[data-mk-preset]');
    if (preset) { const input = overlay.querySelector(`[name=${preset.dataset.mkPreset}]`); input.value = preset.dataset.value; preset.parentElement.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c === preset)); return; }
    if (t.closest('[data-mk-filter-reset]')) { applyTradeFilter({ ...rtDefault }); return; }
    if (t.closest('[data-mk-filter-apply]')) {
      const fd = new FormData(overlay.querySelector('#mk-filter'));
      const num = k => fd.get(k) === '' ? '' : Number(fd.get(k));
      const next = { action: fd.get('action'), market: fd.get('market'), priceFrom: num('priceFrom'), priceTo: num('priceTo'), chgFrom: num('chgFrom'), chgTo: num('chgTo'), minLot: Number(fd.get('minLot')) || 0, maxLot: num('maxLot'), bigLot: Number(fd.get('bigLot')) || Infinity, minValue: Number(fd.get('minValue')) || 0, bigValue: Number(fd.get('bigValue')) || Infinity };
      if((next.priceFrom!==''&&next.priceTo!==''&&next.priceFrom>next.priceTo)||(next.chgFrom!==''&&next.chgTo!==''&&next.chgFrom>next.chgTo)||(next.maxLot!==''&&next.minLot>next.maxLot)){toast('Enter a maximum equal to or greater than the minimum.');return}
      applyTradeFilter(next);return;
    }
    if (t.closest('[data-mk-reset-layout]')) { layout = structuredClone(DEF); saveLayout(); H.rerender(); toast('Markets layout reset.'); return; }
    const ih = t.closest('[data-mk-ihsg]');
    if (ih) {
      v.ihsgOffset = Math.min(0, Math.max(-20, Number(v.ihsgOffset) + Number(ih.dataset.mkIhsg)));
      H.rerender();
      const dateButtons = marketPanelFor(ih, 'ihsg')?.querySelector('.mk-date');
      const next = dateButtons?.querySelector(`[data-mk-ihsg="${ih.dataset.mkIhsg}"]:enabled`) || dateButtons?.querySelector('[data-mk-ihsg]:enabled');
      next?.focus({ preventScroll: true });
      return;
    }
    const br = t.closest('[data-mk-broker]');
    if (br) { window.MAPSBroker?.openBroker(br.dataset.mkBroker); }
  });

  // Live tape: dense terminal flow. Every 100–200 ms a batch of 0–N trades lands just under the header
  // (newest on top), the rest shift down by that many rows and the oldest drop out of the viewport.
  // No animation: rows snap to their new slot. Quiet ticks change nothing.
  function tapeBatchSize() {
    const x = Math.random();
    return x < 0.18 ? 0 : x < 0.62 ? 1 : x < 0.84 ? 2 : x < 0.95 ? 3 + Math.floor(Math.random() * 2) : 5 + Math.floor(Math.random() * 4);
  }
  function tapeTick() {
    const live = window.MAPSLive?.on();
    const now=new Date(), finalNego=negoOnly(now);
    if (document.hidden || (sessionInfo(now).tone !== 'open' && !finalNego) || (!live && state.page !== 'markets' && !document.querySelector('[data-mk-embedded-tape]:not([hidden] *), [data-widget-type="market-tape"]'))) return;
    seedTrades();
    const n = tapeBatchSize();
    if (!n) return;
    const codes = v.rtSource ? new Set(tapeSourceCodes(v.rtSource)) : null;
    let matched = 0, last = null;
    for (let i = 0; i < n; i++) {
      const t = last && Math.random() < 0.35 ? makeTrade(now, last) : makeTrade(now);
      trades.unshift(t); last = t;
      if (passes(t, codes)) matched++;
    }
    trades.length = Math.min(trades.length, 400);
    if (v.rtPaused) { queued += matched; document.querySelectorAll('[data-mk-queued]').forEach(q=>q.textContent=queued); }
    else if (matched) refreshRt();
    if(state.page==='trading')window.MAPSWidgets?.refreshMarketTape();
  }
  // Start after every script has loaded (live.js comes later); a failing tick never stops the loop.
  setTimeout(function loop(){ try { if (window.MAPSLive) tapeTick(); } catch (error) { console.error(error); } setTimeout(loop, 100 + Math.random() * 100); }, 1000);

  // ---------- drag panels to reorder ----------
  let move = null;
  const panelsIn = grid => [...grid.querySelectorAll(':scope > [data-mk-panel]')];
  function previewOrder(grid, order) {
    const els = panelsIn(grid), before = new Map(els.map(el => [el, el.getBoundingClientRect()]));
    const anchor = grid.querySelector(':scope > [data-mk-split]');
    order.forEach(id => grid.insertBefore(grid.querySelector(`:scope > [data-mk-panel="${id}"]`), anchor));
    panelsIn(grid).forEach((el, i) => el.classList.toggle('mk-wide', i === 1));
    els.forEach(el => { if (el === move?.el) return; const a = before.get(el), b = el.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top; if ((dx || dy) && el.animate) el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
    H.fillCharts();
  }
  const reorder = (order, id, to) => { const o = order.filter(x => x !== id); o.splice(Math.max(0, Math.min(o.length, to)), 0, id); return o; };
  function finish(commit) {
    if (!move) return;
    const m = move; move = null;
    m.ghost?.remove(); m.el.classList.remove('mk-lifted', 'wm-dragging'); document.body.classList.remove('mk-moving');
    if (commit && m.order.join() !== layout.order.join()) { layout.order = m.order; saveLayout(); toast('Urutan panel Markets disimpan.'); }
    H.rerender();
  }
  document.addEventListener('pointerdown', e => {
    const head = e.target.closest('[data-mk-drag]'); if (!head || e.button !== 0) return;
    if (e.target.closest('button,input,select,a,[role="tab"],label')) return;
    const el = head.closest('[data-mk-panel]'), grid = el.parentElement;
    move = { el, grid, id: el.dataset.mkPanel, x: e.clientX, y: e.clientY, started: false, order: [...layout.order] };
  });
  document.addEventListener('pointermove', e => {
    if (!move) return;
    if (!move.started) {
      if (Math.hypot(e.clientX - move.x, e.clientY - move.y) < 6) return;
      move.started = true; move.el.classList.add('mk-lifted', 'wm-dragging'); document.body.classList.add('mk-moving');
      move.ghost = document.createElement('div'); move.ghost.className = 'mk-ghost';
      move.ghost.innerHTML = `${icon('grip-vertical')}<span>${esc(move.el.querySelector('.panel-title')?.textContent || '')}</span>`; document.body.appendChild(move.ghost); icons();
    }
    move.ghost.style.transform = `translate(${e.clientX + 12}px,${e.clientY + 10}px)`;
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-mk-panel]');
    if (!over || over === move.el || over.parentElement !== move.grid) return;
    const order = reorder(move.order, move.id, move.order.indexOf(over.dataset.mkPanel));
    if (order.join() === move.order.join()) return;
    move.order = order; previewOrder(move.grid, order);
  });
  document.addEventListener('pointerup', () => { if (!move) return; if (move.started) finish(true); else move = null; });
  document.addEventListener('keydown', e => {
    if (move && e.key === 'Escape') { move.order = [...layout.order]; finish(false); return; }
    const g = e.target; if (!g.matches?.('[data-mk-drag]')) return;
    const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!d) return;
    e.preventDefault(); const id = g.dataset.mkDrag, i = layout.order.indexOf(id), to = i + d;
    if (to < 0 || to >= layout.order.length) return;
    layout.order = reorder(layout.order, id, to); saveLayout(); H.rerender();
    document.querySelector(`[data-mk-drag="${id}"]`)?.focus();
  });

  function refreshIndexQuotes() {
    for (const el of document.querySelectorAll('[data-mk-global-quote]')) {
      const val = live(el.dataset.mkGlobalQuote, Number(el.dataset.base)), prev = Number(el.dataset.prev);
      const dp = Number(el.dataset.dp), change = val - prev;
      const [value, delta] = el.children;
      const price = value.querySelector('[data-mk-quote-value]') || value;
      const direction = value.querySelector('[data-mk-quote-direction]');
      price.textContent = fmt(val, dp);
      if (direction) direction.textContent = quoteDirection(change);
      for (const node of [value, delta]) {
        node.classList.remove('up', 'down', 'flat');
        node.classList.add(tone(change));
      }
      const changeText = `${H.signed(change, dp)} (${signedPct(change / prev * 100)})`;
      delta.textContent = direction ? changeText : `${quoteDirection(change)} ${changeText}`;
    }
  }
  setInterval(()=>{if(!document.hidden)refreshIndexQuotes()},1000);
  window.MAPSMarkets = { page, corporateEvent, corporateBadge, openTradeFilter:filterDialog, passesTradeFilter:(t,filter)=>!filter||passes(t,null,filter), embeddedRunningTrade:()=>runningTrade(true), topbarActions, openTapeSource: sourceDialog, tapeSourceLabel, tapeSourceCodes, issuerTags, notationLetters, listStockTags, listNotationBadge, isSuspended: code => specialEvents.Suspended.includes(code), insiderRows, recentTrades: () => {seedTrades();return trades}, panel: id => { panel.widget = true; try { return ({ ihsg, discover, global, overview })[id]?.() || ''; } finally { panel.widget = false; } } };
  // Markets panels are also available as workspace widgets (they share the Markets page tab state).
  const asWidget = fn => () => { panel.widget = true; try { return `<div class="hub-widget">${fn()}</div>`; } finally { panel.widget = false; } };
  window.MAPSWidgets?.register([
    { id: 'ihsg', name: 'IHSG', category: 'Market', icon: 'chart-area', description: 'Intraday index chart, statistics and market segments.', w: 6, h: 10, minW: 4, minH: 7, unique: true, stockless: true, render: asWidget(ihsg) },
    { id: 'discover-board', name: 'Ranking', category: 'Market', icon: 'trending-up', description: 'Eight HOTS stock, broker and foreign transaction rankings.', w: 4, h: 10, minW: 3, minH: 6, unique: true, stockless: true, render: asWidget(discover) },
    { id: 'stock-lists', name: 'Stock Lists', category: 'Market', icon: 'list', description: 'Most searched stocks, board classifications, warrants and ETFs.', w: 4, h: 10, minW: 3, minH: 6, unique: true, stockless: true, render: asWidget(stockListsPanel) },
    { id: 'market-calendar', name: 'Calendar', category: 'Market', icon: 'calendar-days', description: 'Today, economic, dividend and split agenda.', w: 4, h: 9, minW: 3, minH: 6, unique: true, stockless: true, render: asWidget(calendar) },
    { id: 'global-markets', name: 'World Market Data', category: 'Market', icon: 'globe', description: 'Global indices, commodities and currencies with units.', w: 3, h: 9, minW: 3, minH: 6, unique: true, stockless: true, render: asWidget(global) },
    { id: 'market-overview', name: 'Market Overview', category: 'Market', icon: 'layout-grid', description: 'Sector performance with members, and local indices.', w: 3, h: 9, minW: 3, minH: 6, unique: true, stockless: true, render: asWidget(overview) },
    { id: 'market-actors', name: 'Ranking & Insider', category: 'Market', icon: 'users', description: 'Rank brokers by total traded value, compare net stock trades and review insider disclosures.', w: 4, h: 10, minW: 3, minH: 6, unique: true, stockless: true, render: asWidget(actors) }
  ]);
})();
