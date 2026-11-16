'use strict';
/*
 * Broker Analysis (reference: mapping-fitur-broker-analysis-desktop.md, BA01–BA16).
 * Two directions over one broker × stock × day cube (MAPSHub.cell): Broker Activity
 * (broker first) and Stock Activity (stock first). Shared filters use the same
 * definitions everywhere so charts, rankings and summaries never contradict each other.
 */
(() => {
  const H = window.MAPSHub;
  const { compact, signedPct, tone, rand, rng, seg, select, demoTag, empty, dateFmt, PALETTE, logo } = H;
  const PRESETS = ['Latest', 'Prev Day', 'Last 7D', 'This Month', 'Prev Month', 'Last 1M', 'Last 3M', 'Last 6M', 'Year to Date', 'Last 1Y'];

  const v = H.view('ba', {
    tab: 'Broker Activity', period: 'Latest', basis: 'Value', investor: 'All Investor', market: 'Regular', net: 'Net',
    broker: 'YP', brokerFilter: 'All', brokerQuery: '', pickerOpen: '', series: null, hidden: '',
    stock: 'BBCA', flowBrokers: 'YP,AK,CC', dailyBroker: 'YP', dailyMode: 'Daily', dailyView: 'Calendar', ownTab: 'Shareholders', ownerMonth: 0, holdScope: 'All', insiderSource: 'All', insiderAction: 'All Action'
  });
  v.$onChange = prop => { if (prop === 'broker' || prop === 'period' || prop === 'investor' || prop === 'market') v.series = null; };
  const filters = () => ({ investor: v.investor, market: v.market });
  const metric = (a, side) => v.basis === 'Value' ? a[side + 'Val'] : a[side + 'Lot'];
  const unit = x => v.basis === 'Value' ? compact(x) : compact(x) + ' lot';

  // ---------- shared filter bar ----------
  function filterBar() {
    const range = H.periodRange(v.period);
    return `<div class="ba-filters"><div class="hub-row ba-period">${icon('calendar-days')}${select('ba.period', PRESETS, v.period, 'Period')}<span class="ba-range" title="Normalised trading days">${range.label} · ${range.days.length} trading day${range.days.length > 1 ? 's' : ''}</span></div>
      <div class="hub-row">${seg('ba.basis', ['Value', 'Volume'], v.basis, 'aria-label="Calculation basis"')}${select('ba.investor', H.INVESTORS, v.investor, 'Investor')}${select('ba.market', H.MARKETS, v.market, 'Market')}</div></div>`;
  }

  // ---------- Broker Activity ----------
  function rankings(brokerCode, days) {
    return H.active().map(s => ({ s, a: H.aggregate(brokerCode, s.code, days, filters()) }));
  }
  // Broker picker: an always-visible search field (as in the reference) with a results popover.
  // Typing filters the list in place (no page re-render), arrows move, Enter picks, Escape closes.
  let pickIndex = 0;
  function brokerMatches() {
    const q = v.brokerQuery.trim().toLowerCase();
    return H.brokers.filter(x => (v.brokerFilter === 'All' || x.type === v.brokerFilter) && (!q || (x.code + ' ' + x.name).toLowerCase().includes(q)));
  }
  function brokerList() {
    const list = brokerMatches(); pickIndex = Math.min(pickIndex, Math.max(0, list.length - 1));
    return list.map((x, i) => `<li role="option" id="ba-opt-${x.code}" aria-selected="${i === pickIndex}" class="${i === pickIndex ? 'hot' : ''}"><button type="button" data-ba-pick-broker="${x.code}"><span class="ba-radio ${x.code === v.broker ? 'on' : ''}" aria-hidden="true"></span><b>${x.code}</b><span>${esc(x.name)}</span><small class="tag">${x.type}</small></button></li>`).join('') || `<li class="ba-noresult">${empty('No broker found', 'Try a broker code such as YP or a name.', 'search-x')}</li>`;
  }
  function brokerPicker() {
    const b = H.broker(v.broker), open = v.pickerOpen === 'broker';
    const pop = open ? `<div class="ba-pop" role="dialog" aria-label="Select Broker"><div class="hub-row ba-pop-head"><strong>Select Broker</strong><div class="hub-seg">${['All', 'Local', 'BUMN', 'Foreign'].map(f => `<button type="button" data-ba-bfilter="${f}" class="${f === v.brokerFilter ? 'active' : ''}" aria-pressed="${f === v.brokerFilter}">${f}</button>`).join('')}</div></div><ul class="ba-pop-list" role="listbox" id="ba-broker-list" aria-label="Brokers">${brokerList()}</ul></div>` : '';
    return `<div class="ba-picker">${b ? `<span class="chip active">${b.code} · ${esc(b.name)}<button class="ba-chip-x" data-ba-clear-broker aria-label="Clear broker">${icon('x')}</button></span>` : ''}<label class="pf-search ba-search">${icon('search')}<input id="ba-broker-q" type="search" placeholder="Search Broker" autocomplete="off" value="${esc(v.brokerQuery)}" role="combobox" aria-expanded="${open}" aria-controls="ba-broker-list" aria-label="Search broker by code or name"></label>${pop}</div>`;
  }
  function brokerActivity() {
    if (!v.broker) return `${brokerPicker()}${empty('Select a broker', 'Search a broker code or name above to see the stocks it bought and sold.', 'users')}`;
    const range = H.periodRange(v.period), rows = rankings(v.broker, range.days);
    const isNet = v.net === 'Net';
    const buyKey = r => isNet ? metric(r.a, 'b') - metric(r.a, 's') : metric(r.a, 'b');
    const sellKey = r => isNet ? metric(r.a, 's') - metric(r.a, 'b') : metric(r.a, 's');
    const topBuy = [...rows].sort((a, b) => buyKey(b) - buyKey(a)).filter(r => buyKey(r) > 0).slice(0, 10);
    const topSell = [...rows].sort((a, b) => sellKey(b) - sellKey(a)).filter(r => sellKey(r) > 0).slice(0, 10);
    if (!v.series) v.series = [...topBuy.slice(0, 3), ...topSell.slice(0, 2)].map(r => r.s.code).join(',');
    const symbols = v.series ? v.series.split(',').filter(Boolean) : [];
    const hidden = new Set(v.hidden.split(',').filter(Boolean));
    // Cumulative net per trading day (or per intraday bucket when one day is selected).
    const INTRADAY = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00'];
    const buckets = range.days.length === 1 ? INTRADAY.length : range.days.length;
    const labels = range.days.length === 1 ? INTRADAY : range.days.map(d => dateFmt(d, { day: '2-digit', month: 'short' }));
    const series = symbols.map((code, i) => {
      let acc = 0;
      const values = range.days.length === 1
        ? (() => { const a = H.aggregate(v.broker, code, range.days, filters()), total = metric(a, 'b') - metric(a, 's'), r = rng('intra' + v.broker + code); let w = 0; const ws = Array.from({ length: buckets }, () => (w += r())); return ws.map(x => total * x / w); })()
        : range.days.map(d => { const c = H.cell(v.broker, code, d, filters()); acc += metric(c, 'b') - metric(c, 's'); return acc; });
      return { code, values, color: PALETTE[i % PALETTE.length] };
    });
    const visible = series.filter(s => !hidden.has(s.code));
    const legend = series.map(s => `<span class="ba-legend ${hidden.has(s.code) ? 'off' : ''}"><button data-ba-toggle-series="${s.code}" aria-pressed="${!hidden.has(s.code)}"><i style="background:${s.color}"></i>${s.code}</button><button class="ba-chip-x" data-ba-remove-series="${s.code}" aria-label="Remove ${s.code} from chart">${icon('x')}</button></span>`).join('');
    const addable = stocks.filter(s => !symbols.includes(s.code));
    const add = symbols.length < 8 ? `<label class="hub-select"><span class="sr-only">Add symbol</span><select data-ba-add-series aria-label="Add symbol to chart"><option value="">+ Add symbol</option>${addable.map(s => `<option>${s.code}</option>`).join('')}</select></label>` : '<span class="hub-note">Maximum 8 series</span>';
    const sideTable = (list, side) => {
      const p = side === 'b' ? 'B' : 'S';
      const mid = side === 'b' ? 'topbuy' : 'topsell';
      return `<section class="panel ba-rank ${H.isMax('ba', mid) ? 'is-max' : ''}"><div class="panel-header"><h2 class="panel-title ${side === 'b' ? 'up' : 'down'}">Top ${side === 'b' ? 'Buy' : 'Sell'}</h2><div class="hub-row"><span class="hub-note">${isNet ? 'Ranked by net' : 'Ranked by gross'} ${v.basis.toLowerCase()}</span>${H.maxButton('ba', mid, 'Top ' + (side === 'b' ? 'Buy' : 'Sell'))}</div></div><div class="table-wrap"><table class="data hub-table"><thead><tr><th>Symbol</th><th>Last 7D</th><th>${p}.Val</th><th>${p}.Lot</th><th>${p}.Freq</th><th>${p}.Avg</th><th><span class="sr-only">Chart and actions</span></th></tr></thead><tbody>${list.length ? list.map(r => {
        const last7 = H.periodRange('Last 7D').days.map(d => { const c = H.cell(v.broker, r.s.code, d, filters()); return metric(c, 'b') - metric(c, 's'); });
        const on = symbols.includes(r.s.code);
        return `<tr data-hub-row="${r.s.code}"><td>${H.symbolCell(r.s)}</td><td>${H.sparkline(last7.reduce((acc, x) => (acc.push((acc.at(-1) || 0) + x), acc), []))}</td><td>${compact(r.a[side + 'Val'])}</td><td>${compact(r.a[side + 'Lot'])}</td><td>${fmt(r.a[side + 'Freq'])}</td><td>${fmt(r.a[side + 'Avg'])}</td><td class="ba-actions"><button class="icon-btn small ${on ? 'is-on' : ''}" data-ba-series-toggle="${r.s.code}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Show'} ${r.s.code} on chart" title="${on ? 'Shown on chart' : 'Show on chart'}">${icon(on ? 'eye' : 'eye-off')}</button><button class="icon-btn small" data-hub-stock="${r.s.code}" aria-label="${r.s.code} actions">${icon('ellipsis')}</button></td></tr>`;
      }).join('') : `<tr><td colspan="7">${empty('No ' + (side === 'b' ? 'buy' : 'sell') + ' activity')}</td></tr>`}</tbody></table></div></section>`;
    };
    return `${brokerPicker()}
      <section class="panel ba-chart-panel ${H.isMax('ba', 'chart') ? 'is-max' : ''}"><div class="panel-header"><h2 class="panel-title">Broker Activity Chart · ${v.broker}</h2><div class="hub-row">${seg('ba.net', ['Net', 'Gross'], v.net, 'aria-label="Ranking mode"')}${seg('ba.period', ['Latest', 'Last 7D', 'Last 1M', 'Last 3M', 'Year to Date', 'Last 1Y'].filter(Boolean), v.period, 'aria-label="Quick period"')}${H.maxButton('ba', 'chart', 'Broker Activity Chart')}</div></div>
      <div class="ba-chart">${visible.length ? H.fitChart(visible, { minH: 120, labels, zero: true, ariaLabel: 'Cumulative net ' + v.basis.toLowerCase() + ' by symbol', format: unit }) : empty('All series hidden', 'Turn a symbol back on below.')}</div>
      <div class="ba-legends">${legend}${add}</div><p class="hub-note ba-formula">Line = cumulative (buy − sell) ${v.basis.toLowerCase()} of ${v.broker} per ${range.days.length === 1 ? '30-minute bucket' : 'trading day'} · ${esc(v.investor)} · ${esc(v.market)}.</p></section>
      <div class="ba-two ${H.anyMax('ba') ? 'hub-maxed' : ''}">${sideTable(topBuy, 'b')}${sideTable(topSell, 's')}</div>`;
  }

  // ---------- Stock Activity ----------
  function stockHeader(s) {
    return `<div class="ba-stock-head">${logo(s)}<div><div class="hub-row"><strong>${s.code}</strong><span class="tag">${esc(s.sector)}</span><span class="tag">Main Board</span>${H.hash('syariah' + s.code) % 3 ? '<span class="tag">Syariah</span>' : ''}</div><span class="hub-note">${esc(s.name)}</span></div><div class="ba-stock-price">${H.changeCell(s)}</div><label class="hub-select"><span class="sr-only">Stock</span><select data-hub-select="ba.stock" aria-label="Select stock">${stocks.map(x => `<option ${x.code === s.code ? 'selected' : ''}>${x.code}</option>`).join('')}</select></label><button class="btn small" data-hub-stock="${s.code}">${icon('ellipsis')}Actions</button></div>`;
  }
  function brokerTotals(code, days) {
    return H.brokers.map(b => ({ b, a: H.aggregate(b.code, code, days, filters()) }));
  }
  function brokerFlow(s, days) {
    const sel = v.flowBrokers.split(',').filter(Boolean);
    const longDays = days.length < 5 ? H.periodRange('Last 1M').days : days;
    const price = longDays.map(d => H.closeOn(s.code, d));
    const flows = sel.map((code, i) => { let acc = 0; return { code, values: longDays.map(d => { const c = H.cell(code, s.code, d, filters()); acc += metric(c, 'b') - metric(c, 's'); return acc; }), color: PALETTE[(i + 1) % PALETTE.length] }; });
    const priceSvg = H.fitChart([{ values: price, color: 'var(--text)', name: s.code + ' close' }], { minH: 60, labels: [], tipLabels: longDays.map(d => dateFmt(d)), ariaLabel: 'Price', format: x => fmt(x) });
    const flowSvg = flows.length ? H.fitChart(flows, { minH: 90, zero: true, labels: longDays.map(d => dateFmt(d, { day: '2-digit', month: 'short' })), ariaLabel: 'Cumulative broker flow', format: unit }) : empty('Add a broker to compare flow');
    // Nominal amounts per selected broker over the plotted period, so brokers can be compared directly.
    const totals = H.brokers.map(b => H.aggregate(b.code, s.code, longDays, filters()));
    const gross = totals.reduce((t, a) => t + a.bVal + a.sVal, 0) || 1;
    const rows = sel.map((code, i) => ({ code, color: PALETTE[(i + 1) % PALETTE.length], a: H.aggregate(code, s.code, longDays, filters()), b: H.broker(code) }));
    const range = longDays.length > 1 ? `${dateFmt(longDays[0], { day: '2-digit', month: 'short' })} – ${dateFmt(longDays[longDays.length - 1], { day: '2-digit', month: 'short' })}` : dateFmt(longDays[0]);
    const amounts = rows.length ? `<div class="ba-flow-table"><div class="hub-row ba-sub"><strong>Transaction value by broker</strong><span class="hub-note">${range} · ${esc(v.investor)} · ${esc(v.market)}</span></div><table class="data hub-table"><thead><tr><th>Broker</th><th>Buy Val</th><th>Sell Val</th><th>Net Val</th><th>Net Lot</th><th>B.Avg</th><th>S.Avg</th><th>Share</th></tr></thead><tbody>${rows.map(r => `<tr><td><span class="ba-flow-code"><i style="background:${r.color}"></i><button class="link-btn" data-ba-open-broker="${r.code}" title="${esc(r.b?.name || '')}"><b class="ba-type-${r.b?.type}">${r.code}</b></button></span></td><td class="up">${compact(r.a.bVal)}</td><td class="down">${compact(r.a.sVal)}</td><td class="${tone(r.a.nVal)}"><b>${r.a.nVal > 0 ? '+' : ''}${compact(r.a.nVal)}</b></td><td class="${tone(r.a.nLot)}">${r.a.nLot > 0 ? '+' : ''}${compact(r.a.nLot)}</td><td>${fmt(r.a.bAvg)}</td><td>${fmt(r.a.sAvg)}</td><td>${fmt((r.a.bVal + r.a.sVal) / gross * 100, 1)}%</td></tr>`).join('')}</tbody><tfoot><tr><td>All ${H.brokers.length}</td><td class="up">${compact(totals.reduce((t, a) => t + a.bVal, 0))}</td><td class="down">${compact(totals.reduce((t, a) => t + a.sVal, 0))}</td><td colspan="4"></td><td>100%</td></tr></tfoot></table><p class="hub-note">Net Val = buy − sell value in rupiah. Share = the broker's buy + sell value ÷ all brokers' buy + sell value for ${s.code}. Simulated broker flow.</p></div>` : '';
    const chips = rows.map(r => `<span class="ba-legend"><span><i style="background:${r.color}"></i>${r.code} <b class="${tone(r.a.nVal)}">${r.a.nVal > 0 ? '+' : ''}${compact(r.a.nVal)}</b></span><button class="ba-chip-x" data-ba-flow-remove="${r.code}" aria-label="Remove ${r.code}">${icon('x')}</button></span>`).join('');
    const add = `<label class="hub-select"><span class="sr-only">Add broker</span><select data-ba-flow-add aria-label="Add broker"><option value="">+ Broker</option>${H.brokers.filter(b => !sel.includes(b.code)).map(b => `<option value="${b.code}">${b.code} · ${esc(b.name)}</option>`).join('')}</select></label>`;
    return card('Broker Flow', `<div class="ba-flow-wrap"><div class="ba-flow-main"><div class="ba-flow"><div class="ba-axis-label">Price</div>${priceSvg}<div class="ba-axis-label">Cumulative net ${v.basis.toLowerCase()}</div>${flowSvg}</div><div class="ba-legends">${chips}${add}</div>${days.length < 5 ? '<p class="hub-note">Short periods show the last month so the trend is readable.</p>' : ''}</div>${amounts}</div>`, 'ba-wide');
  }
  function brokerSummary(s, days) {
    const t = brokerTotals(s.code, days);
    const total = t.reduce((x, r) => x + metric(r.a, 'b'), 0) || 1;
    const top = (k, n = 5) => [...t].sort((a, b) => metric(b.a, k) - metric(a.a, k)).slice(0, n);
    const netOf = (r, k) => k === 'b' ? metric(r.a, 'b') - metric(r.a, 's') : metric(r.a, 's') - metric(r.a, 'b');
    const buyers = v.net === 'Net' ? [...t].sort((a, b) => netOf(b, 'b') - netOf(a, 'b')).slice(0, 8) : top('b', 8);
    const sellers = v.net === 'Net' ? [...t].sort((a, b) => netOf(b, 's') - netOf(a, 's')).slice(0, 8) : top('s', 8);
    const top5 = top('b').reduce((x, r) => x + metric(r.a, 'b'), 0) - top('s').reduce((x, r) => x + metric(r.a, 's'), 0);
    const score = Math.max(-1, Math.min(1, top5 / total / 0.3));
    const label = score <= -0.5 ? 'Big Distribution' : score < -0.15 ? 'Distribution' : score <= 0.15 ? 'Neutral' : score < 0.5 ? 'Accumulation' : 'Big Accumulation';
    const list = (rows, side) => `<table class="data hub-table"><thead><tr><th>Broker</th><th>${side.toUpperCase()}.Val</th><th>${side.toUpperCase()}.Lot</th><th>${side.toUpperCase()}.Avg</th></tr></thead><tbody>${rows.map(r => `<tr><td><button class="link-btn" data-ba-open-broker="${r.b.code}"><b class="ba-type-${r.b.type}">${r.b.code}</b></button></td><td>${compact(r.a[side + 'Val'])}</td><td>${compact(r.a[side + 'Lot'])}</td><td>${fmt(r.a[side + 'Avg'])}</td></tr>`).join('')}</tbody></table>`;
    return card('Broker Summary', `<div class="ba-gauge" role="meter" aria-valuemin="-1" aria-valuemax="1" aria-valuenow="${score.toFixed(2)}" aria-label="Broker Action ${label}"><div class="ba-gauge-bar"><i style="left:${(score + 1) * 50}%"></i></div><div class="ba-gauge-labels"><span>Big Dist.</span><span>Neutral</span><span>Big Acc.</span></div><strong class="${tone(score)}">${label}</strong></div>
      <p class="hub-note">Broker Action = (top-5 buyer ${v.basis.toLowerCase()} − top-5 seller ${v.basis.toLowerCase()}) ÷ total, scaled so ±30% = extreme. A descriptive reading of flow, not a buy or sell signal.</p>
      <div class="ba-two compact"><div><h3 class="up ba-sub">Buy</h3>${list(buyers, 'b')}</div><div><h3 class="down ba-sub">Sell</h3>${list(sellers, 's')}</div></div>`, '', seg('ba.net', ['Net', 'Gross'], v.net));
  }
  function distribution(s, days) {
    const t = brokerTotals(s.code, days);
    const buyers = [...t].sort((a, b) => metric(b.a, 'b') - metric(a.a, 'b')).slice(0, 5);
    const sellers = [...t].sort((a, b) => metric(b.a, 's') - metric(a.a, 's')).slice(0, 5);
    const W = 560, Hh = 260, bt = buyers.reduce((x, r) => x + metric(r.a, 'b'), 0), st = sellers.reduce((x, r) => x + metric(r.a, 's'), 0);
    const color = type => type === 'Foreign' ? '#e05c60' : type === 'BUMN' ? '#2fb380' : '#4789e5';
    let yb = 0, nodesL = '', nodesR = '', flows = '';
    const gap = 6, usable = Hh - gap * 4;
    const posR = []; let yr = 0;
    sellers.forEach(r => { const hgt = usable * metric(r.a, 's') / st; posR.push({ r, y: yr, h: hgt, used: 0 }); yr += hgt + gap; });
    buyers.forEach(rb => {
      const hb = usable * metric(rb.a, 'b') / bt; let used = 0;
      posR.forEach(p => {
        const share = metric(p.r.a, 's') / st, w = hb * share, ws = p.h * (metric(rb.a, 'b') / bt);
        const y1 = yb + used, y2 = p.y + p.used;
        flows += `<path d="M120 ${y1 + w / 2} C ${W / 2} ${y1 + w / 2}, ${W / 2} ${y2 + ws / 2}, ${W - 120} ${y2 + ws / 2}" stroke="${color(rb.b.type)}" stroke-width="${Math.max(1, Math.min(w, ws))}" class="ba-flowband"><title>${rb.b.code} → ${p.r.b.code}: ${unit(metric(rb.a, 'b') * share)}</title></path>`;
        used += w; p.used += ws;
      });
      nodesL += `<rect x="108" y="${yb}" width="12" height="${hb}" fill="${color(rb.b.type)}"/><text x="102" y="${yb + hb / 2 + 4}" text-anchor="end" class="ba-node">${rb.b.code} ${unit(metric(rb.a, 'b'))}</text>`;
      yb += hb + gap;
    });
    posR.forEach(p => { nodesR += `<rect x="${W - 120}" y="${p.y}" width="12" height="${p.h}" fill="${color(p.r.b.type)}"/><text x="${W - 102}" y="${p.y + p.h / 2 + 4}" class="ba-node">${p.r.b.code} ${unit(metric(p.r.a, 's'))}</text>`; });
    return card('Broker Distribution', `<div class="ba-sankey-head"><span>Buyer</span><span>Seller</span></div><svg class="ba-sankey" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Flow from top buyers to top sellers">${flows}${nodesL}${nodesR}</svg><div class="ba-legends"><span class="ba-legend"><span><i style="background:#4789e5"></i>Domestic</span></span><span class="ba-legend"><span><i style="background:#2fb380"></i>BUMN</span></span><span class="ba-legend"><span><i style="background:#e05c60"></i>Foreign</span></span></div><p class="hub-note">Bands are a proportional visual allocation of aggregated buy and sell totals, not matched trade pairs.</p>`);
  }
  function daily(s) {
    const b = H.broker(v.dailyBroker), days = H.periodRange('Last 3M').days;
    const month = days[days.length - 1].getMonth();
    const monthDays = days.filter(d => d.getMonth() === month);
    const first = new Date(monthDays[0]); first.setDate(1);
    const lead = (first.getDay() + 6) % 7, count = new Date(first.getFullYear(), month + 1, 0).getDate();
    const byDay = new Map(monthDays.map(d => [d.getDate(), H.cell(b.code, s.code, d, filters())]));
    const cells = [...Array(lead).fill('<div class="ba-cal-cell blank"></div>'), ...Array.from({ length: count }, (_, i) => {
      const c = byDay.get(i + 1);
      if (!c) return `<div class="ba-cal-cell"><span>${i + 1}</span></div>`;
      const n = metric(c, 'b') - metric(c, 's');
      return `<div class="ba-cal-cell has ${tone(n)}"><span>${i + 1}</span><b>${unit(n)}</b><small>${compact(c.bLot - c.sLot)} lot</small><small>@${fmt(Math.round((c.bAvg + c.sAvg) / 2))}</small></div>`;
    })].join('');
    const mTotal = monthDays.reduce((t, d) => { const c = byDay.get(d.getDate()); t.v += c.bVal - c.sVal; t.l += c.bLot - c.sLot; return t; }, { v: 0, l: 0 });
    // Daily / Weekly / Monthly table over the last 3 months.
    const groups = new Map();
    days.forEach((d, i) => {
      const key = v.dailyMode === 'Daily' ? H.isoDay(d) : v.dailyMode === 'Weekly' ? 'W' + H.isoDay(new Date(d.getTime() - ((d.getDay() + 6) % 7) * 864e5)) : d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      const g = groups.get(key) || { d, nv: 0, nl: 0, val: 0, lot: 0, close: 0, first: H.closeOn(s.code, days[i - 1] || d) };
      const c = H.cell(b.code, s.code, d, filters());
      g.nv += c.bVal - c.sVal; g.nl += c.bLot - c.sLot; g.val += c.bVal + c.sVal; g.lot += c.bLot + c.sLot; g.close = c.close; g.last = d;
      groups.set(key, g);
    });
    const rows = [...groups.values()].reverse().slice(0, v.dailyMode === 'Daily' ? 15 : 12);
    const label = g => v.dailyMode === 'Monthly' ? dateFmt(g.d, { month: 'short', year: 'numeric' }) : v.dailyMode === 'Weekly' ? dateFmt(g.d, { day: '2-digit', month: 'short' }) + ' wk' : dateFmt(g.d, { day: '2-digit', month: 'short' });
    const brokerSel = `<label class="hub-select"><span class="sr-only">Broker</span><select data-hub-select="ba.dailyBroker" aria-label="Broker">${H.brokers.map(x => `<option value="${x.code}" ${x.code === b.code ? 'selected' : ''} title="${esc(x.name)}">${x.code}</option>`).join('')}</select></label>`;
    return card('Broker Daily Activity', `<div class="hub-row ba-sub">${seg('ba.dailyView', ['Calendar', 'Table'], v.dailyView)}</div>${v.dailyView === 'Calendar' ? `<div><h3 class="ba-sub">${esc(b.name)} · ${dateFmt(first, { month: 'long', year: 'numeric' })}</h3><div class="ba-cal" role="grid" aria-label="Daily net activity"><div class="ba-cal-dow">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => `<span>${x}</span>`).join('')}</div>${cells}</div>
      <dl class="mk-stats ba-cal-sum"><div><dt>Net Value</dt><dd class="${tone(mTotal.v)}">${compact(mTotal.v)}</dd></div><div><dt>Net Lot</dt><dd class="${tone(mTotal.l)}">${compact(mTotal.l)}</dd></div><div><dt>Avg Price</dt><dd>${fmt(Math.round(Math.abs(mTotal.v / mTotal.l / 100)) || s.price)}</dd></div></dl></div>` : `<div><div class="hub-row ba-sub">${seg('ba.dailyMode', ['Daily', 'Weekly', 'Monthly'], v.dailyMode)}</div><table class="data hub-table"><thead><tr><th>Date</th><th>N.Val</th><th>N.Lot</th><th>Avg. Price</th><th>Close Price</th><th>Return</th></tr></thead><tbody>${rows.map(g => { const ret = (g.close - g.first) / g.first * 100; return `<tr><td>${label(g)}</td><td class="${tone(g.nv)}">${compact(g.nv)}</td><td class="${tone(g.nl)}">${compact(g.nl)}</td><td>${fmt(Math.round(g.val / g.lot / 100))}</td><td>${fmt(g.close)}</td><td class="${tone(ret)}">${signedPct(ret)}</td></tr>`; }).join('')}</tbody></table><p class="hub-note">Return = close at period end vs the previous period's close.</p></div>`}`, '', brokerSel);
  }
  function ownership(s) {
    const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1 - i); return d; });
    const m = months[v.ownerMonth] || months[0];
    const r = rng('own' + s.code + v.ownerMonth), totalShares = Math.round(rand('shares' + s.code, 4e9, 1.2e11));
    const holders = [['Controlling shareholder (demo)', 0.3 + r() * 0.3], ['Government / strategic (demo)', r() * 0.08], ['Mutual Funds', r() * 0.08], ['Individual', 0.05 + r() * 0.12], ['Pension Funds', r() * 0.05], ['Insurance', r() * 0.04], ['Exchange Traded Funds', r() * 0.02], ['Sovereign Wealth Fund', r() * 0.02], ['Bank / Trustee Bank', r() * 0.03]];
    const rest = Math.max(0, 1 - holders.reduce((t, h) => t + h[1], 0));
    holders.push(['Others / unclassified', rest]);
    const tabs = `<div class="hub-chips">${months.map((d, i) => `<button class="chip ${i === Number(v.ownerMonth) ? 'active' : ''}" data-hub-set="ba.ownerMonth" data-value="${i}">${dateFmt(d, { month: 'short', year: '2-digit' })}</button>`).join('')}</div>`;
    // Real composition (holders ≥1%, one snapshot) when the shareholder file is available; demo otherwise.
    window.MAPSShareholders?.ensure();
    const real = window.MAPSShareholders?.composition(s.code), types = real && window.MAPSShareholders.loaded() ? real : null;
    const comp = types && types.rows.length ? card('Shareholders Composition', `<p class="hub-note">${types.rows.length} holders ≥1% · source snapshot 27 Feb 2026 · rest = public / below 1%</p><ul class="ba-holders">${types.rows.slice(0, 8).map(h => `<li><span title="${esc(h.name)}">${esc(h.name)}</span><span class="ba-bar"><i style="width:${h.pct}%"></i></span><b>${fmt(h.pct, 2)}%</b><small>${compact(h.shares, 2)}</small></li>`).join('')}<li><span>Public / below 1%</span><span class="ba-bar"><i style="width:${types.rest}%"></i></span><b>${fmt(types.rest, 2)}%</b><small></small></li></ul><button class="btn small" data-sh-open="${s.code}">Ownership network ${icon('arrow-right')}</button>`) : card('Shareholders Composition', `${tabs}<p class="hub-note">Total Shares ${compact(totalShares, 2)} · snapshot ${dateFmt(new Date(m.getFullYear(), m.getMonth() + 1, 0))}</p><ul class="ba-holders">${holders.sort((a, b) => b[1] - a[1]).map(([n, p]) => `<li><span>${n}</span><span class="ba-bar"><i style="width:${p * 100}%"></i></span><b>${fmt(p * 100, 2)}%</b><small>${compact(totalShares * p, 2)}</small></li>`).join('')}</ul>`);
    const hist = Array.from({ length: 12 }, (_, i) => 30 + Math.sin(i / 2 + H.hash(s.code) % 7) * 4 + rand('hold' + s.code + i, -1, 1));
    const series = [{ code: 'Foreign', values: hist, color: '#e05c60' }, { code: 'Local', values: hist.map(x => 100 - x), color: '#4789e5' }].filter(x => v.holdScope === 'All' || x.code === v.holdScope);
    const hold = card('Holding Composition', `${H.fitChart(series, { minH: 120, labels: Array.from({ length: 12 }, (_, i) => { const d = new Date(); d.setMonth(d.getMonth() - 11 + i); return dateFmt(d, { month: 'short' }); }), ariaLabel: 'Local versus foreign holding percentage', format: x => fmt(x, 1) + '%' })}<div class="ba-legends">${series.map(x => `<span class="ba-legend"><span><i style="background:${x.color}"></i>${x.code} ${fmt(x.values.at(-1), 1)}%</span></span>`).join('')}</div><p class="hub-note">Last Updated ${dateFmt(new Date(new Date().getFullYear(), new Date().getMonth(), 0))} · Local + Foreign = 100% of classified holdings.</p>`, '', seg('ba.holdScope', ['All', 'Local', 'Foreign'], v.holdScope));
    let count = Math.round(rand('sh' + s.code, 4e4, 9e5));
    const counts = months.map((d, i) => { const c = count; count = Math.round(count * (1 - rand('shc' + s.code + i, -0.04, 0.05))); return { d, c }; });
    const num = card('Number of Shareholders', `<ul class="hub-list">${counts.map((x, i) => { const prev = counts[i + 1]?.c; const ch = prev ? x.c - prev : null; return `<li><span class="grow">${dateFmt(new Date(x.d.getFullYear(), x.d.getMonth() + 1, 0))}</span><span class="hub-num"><strong>${fmt(x.c)}</strong>${ch === null ? '' : `<small class="${tone(ch)}">(${ch > 0 ? '+' : ''}${fmt(ch)})</small>`}</span></li>`; }).join('')}</ul>`);
    return { comp, hold, num };
  }
  function insider(s) {
    const r = rng('si' + s.code), days = H.tradingDays(120);
    const rows = Array.from({ length: 6 }, (_, i) => { const action = r() > 0.45 ? 'Buy' : 'Sell', prev = r() * 15, ch = r() * 0.6; return { date: days[119 - i * 9], name: ['Direktur (demo)', 'Komisaris (demo)', 'Pemegang saham ≥5% (demo)'][i % 3], action, ch, prev, cur: Math.max(0, prev + (action === 'Buy' ? ch : -ch)), qty: Math.round(r() * 3e7), price: Math.round(s.price * (1 + (r() - 0.5) * 0.1)), broker: H.brokers[Math.floor(r() * H.brokers.length)].code, type: r() > 0.6 ? 'Foreign' : 'Domestic', source: r() > 0.5 ? 'IDX' : 'KSEI' }; })
      .filter(x => (v.insiderSource === 'All' || x.source === v.insiderSource) && (v.insiderAction === 'All Action' || x.action === v.insiderAction));
    return card('Stock Insider', rows.length ? `<div class="table-wrap"><table class="data hub-table"><thead><tr><th>Date</th><th>Name</th><th>Changes</th><th>Previous</th><th>Current</th><th>Price</th><th>Broker</th><th>Type</th><th>Action</th><th>Source</th></tr></thead><tbody>${rows.map(x => `<tr><td>${dateFmt(x.date)}</td><td>${x.name}</td><td class="${x.action === 'Buy' ? 'up' : 'down'}">${x.action === 'Buy' ? '+' : '−'}${fmt(x.ch, 3)}%<small> ${compact(x.qty)} sh</small></td><td>${fmt(x.prev, 3)}%</td><td>${fmt(x.cur, 3)}%</td><td>${fmt(x.price)}</td><td>${x.broker}</td><td>${x.type}</td><td class="${x.action === 'Buy' ? 'up' : 'down'}">${x.action}</td><td><span class="tag">${x.source}</span></td></tr>`).join('')}</tbody></table></div><p class="hub-note">Names are role placeholders; demo disclosures are not real filings.</p>` : empty('No insider activity', 'Try another source or action.'), '', select('ba.insiderSource', ['All', 'IDX', 'KSEI'], v.insiderSource, 'Source') + select('ba.insiderAction', ['All Action', 'Buy', 'Sell'], v.insiderAction, 'Action'));
  }
  const cardId = title => title.toLowerCase().replace(/[^a-z]+/g, '-');
  const card = (title, body, cls = '', extra = '') => { const id = ownMode ? 'ownership' : cardId(title); return `<section class="panel ba-card ${cls} ${H.isMax('ba', id) ? 'is-max' : ''}"><div class="panel-header"><h2 class="panel-title">${title}</h2><div class="hub-row">${extra}${panelWidget ? '' : H.maxButton('ba', id, title)}</div></div><div class="ba-card-body">${body}</div></section>`; };
  let panelWidget = false, ownMode = false;
  function stockActivity() {
    const s = H.stockBy(v.stock) || stocks[0], days = H.periodRange(v.period).days;
    ownMode = true; const own = ownership(s), ins = insider(s); ownMode = false;
    const tabs = ['Shareholders', 'Holding', 'Holders #', 'Insider'];
    const ownCard = ({ Shareholders: own.comp, Holding: own.hold, 'Holders #': own.num, Insider: ins }[v.ownTab] || own.comp)
      .replace('<div class="ba-card-body">', `<div class="tabs hub-tabs ba-own-tabs">${tabs.map(t => `<button class="tab ${t === v.ownTab ? 'active' : ''}" data-hub-set="ba.ownTab" data-value="${t}">${t}</button>`).join('')}</div><div class="ba-card-body">`);
    return `${stockHeader(s)}<div class="ba-grid ${H.anyMax('ba') ? 'hub-maxed' : ''}">${brokerFlow(s, days)}${brokerSummary(s, days)}${distribution(s, days)}${daily(s)}${ownCard}</div>`;
  }

  function page() {
    return `<div class="hub-page ba-page">${MAPSWidgets.guideTabs()}<div class="content-page"><header class="hub-heading"><div><h1>Broker Analysis</h1><p>Analyse from the broker's side or from the stock's side with one shared set of filters.</p></div>${demoTag('DEMO BROKER DATA')}</header>
      <div class="tabs hub-tabs ba-main-tabs" role="tablist">${['Broker Activity', 'Stock Activity'].map(t => `<button role="tab" aria-selected="${t === v.tab}" class="tab ${t === v.tab ? 'active' : ''}" data-hub-set="ba.tab" data-value="${t}">${t}</button>`).join('')}</div>
      ${filterBar()}${v.tab === 'Broker Activity' ? brokerActivity() : stockActivity()}</div></div>`;
  }

  // ---------- events ----------
  const setSeries = list => { v.series = [...new Set(list)].slice(0, 8).join(','); H.rerender(); };
  document.addEventListener('click', e => {
    const t = e.target;
    const pb = t.closest('[data-ba-pick-broker]');
    if (pb) { pickBroker(pb.dataset.baPickBroker); return; }
    const bf = t.closest('[data-ba-bfilter]');
    if (bf) { v.brokerFilter = bf.dataset.baBfilter; pickIndex = 0; bf.parentElement.querySelectorAll('button').forEach(x => { x.classList.toggle('active', x === bf); x.setAttribute('aria-pressed', x === bf); }); refreshList(); document.getElementById('ba-broker-q')?.focus(); return; }
    if (t.closest('[data-ba-clear-broker]')) { v.broker = ''; v.series = null; v.pickerOpen = 'broker'; H.rerender(); document.getElementById('ba-broker-q')?.focus(); return; }
    if (t.closest('#ba-broker-q') && v.pickerOpen !== 'broker') { openPicker(); return; }
    const ts = t.closest('[data-ba-toggle-series]');
    if (ts) { const h = new Set(v.hidden.split(',').filter(Boolean)); h.has(ts.dataset.baToggleSeries) ? h.delete(ts.dataset.baToggleSeries) : h.add(ts.dataset.baToggleSeries); v.hidden = [...h].join(','); H.rerender(); return; }
    const rs = t.closest('[data-ba-remove-series]');
    if (rs) { setSeries(v.series.split(',').filter(c => c !== rs.dataset.baRemoveSeries)); return; }
    const st = t.closest('[data-ba-series-toggle]');
    if (st) { const list = v.series.split(',').filter(Boolean), c = st.dataset.baSeriesToggle; if (!list.includes(c) && list.length >= 8) { toast('The chart shows at most 8 symbols.'); return; } setSeries(list.includes(c) ? list.filter(x => x !== c) : [...list, c]); return; }
    const fr = t.closest('[data-ba-flow-remove]');
    if (fr) { v.flowBrokers = v.flowBrokers.split(',').filter(c => c !== fr.dataset.baFlowRemove).join(','); H.rerender(); return; }
    const ob = t.closest('[data-ba-open-broker]');
    if (ob) { openBroker(ob.dataset.baOpenBroker); return; }
    if (v.pickerOpen && !t.closest('.ba-picker')) { v.pickerOpen = ''; H.rerender(); }
  });
  document.addEventListener('change', e => {
    if (e.target.matches('[data-ba-add-series]') && e.target.value) setSeries([...(v.series || '').split(',').filter(Boolean), e.target.value]);
    if (e.target.matches('[data-ba-flow-add]') && e.target.value) { const list = v.flowBrokers.split(',').filter(Boolean); if (list.length >= 6) { toast('Compare at most 6 brokers.'); return; } v.flowBrokers = [...list, e.target.value].join(','); H.rerender(); }
  });
  function refreshList() { const ul = document.getElementById('ba-broker-list'); if (ul) { ul.innerHTML = brokerList(); icons(); ul.querySelector('.hot')?.scrollIntoView({ block: 'nearest' }); } }
  function openPicker() {
    if (v.pickerOpen === 'broker') return;
    const q = document.getElementById('ba-broker-q'), pos = q?.selectionStart ?? 0;
    v.pickerOpen = 'broker'; pickIndex = 0; H.rerender();
    const n = document.getElementById('ba-broker-q'); n?.focus(); n?.setSelectionRange(pos, pos);
  }
  function pickBroker(code) { v.broker = code; v.brokerQuery = ''; v.pickerOpen = ''; v.series = null; v.hidden = ''; pickIndex = 0; H.rerender(); }
  document.addEventListener('focusin', e => { if (e.target.id === 'ba-broker-q') openPicker(); });
  document.addEventListener('input', e => {
    if (e.target.id !== 'ba-broker-q') return;
    v.brokerQuery = e.target.value; pickIndex = 0;
    if (v.pickerOpen !== 'broker') openPicker(); else refreshList();
  });
  document.addEventListener('keydown', e => {
    if (e.target.id !== 'ba-broker-q') return;
    const list = brokerMatches();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (v.pickerOpen !== 'broker') { openPicker(); return; } pickIndex = (pickIndex + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % Math.max(1, list.length); refreshList(); e.target.setAttribute('aria-activedescendant', 'ba-opt-' + (list[pickIndex]?.code || '')); }
    else if (e.key === 'Enter') { e.preventDefault(); if (list[pickIndex]) pickBroker(list[pickIndex].code); }
    else if (e.key === 'Escape') { e.preventDefault(); v.pickerOpen = ''; H.rerender(); }
  });

  function openStock(code) { v.tab = 'Stock Activity'; v.stock = code; state.page = 'broker'; render(); document.getElementById('workspace').scrollTop = 0; }
  function openBroker(code) { v.tab = 'Broker Activity'; v.broker = code; v.series = null; v.hidden = ''; state.page = 'broker'; render(); document.getElementById('workspace').scrollTop = 0; }
  window.MAPSBroker = { page, openStock, openBroker };
  window.MAPSWidgets?.register([
    { id: 'broker-summary', name: 'Broker Summary', category: 'Analysis', icon: 'gauge', description: 'Broker Action gauge with top buyers and sellers for the panel stock.', w: 4, h: 10, minW: 3, minH: 7, render: w => { panelWidget = true; try { return `<div class="hub-widget">${brokerSummary(H.stockBy(w.code), H.periodRange(v.period).days)}</div>`; } finally { panelWidget = false; } } },
    { id: 'broker-distribution', name: 'Broker Distribution', category: 'Analysis', icon: 'git-fork', description: 'Flow from the top buying brokers to the top selling brokers.', w: 5, h: 9, minW: 4, minH: 7, render: w => { panelWidget = true; try { return `<div class="hub-widget">${distribution(H.stockBy(w.code), H.periodRange(v.period).days)}</div>`; } finally { panelWidget = false; } } }
  ]);
})();
