'use strict';
(() => {
  const valuationDate = '2026-11-12';
  const valuationLabel = '12 Nov 2026';
  const scenarioKey = 'maps-portfolio-scenario-v1';
  const scenarios = ['All Assets', 'Stocks Only', 'Bonds & Mutual Funds Only', 'Empty Portfolio'];
  const assetNames = { stocks: 'Stocks', etfs: 'ETF', bonds: 'Bonds', funds: 'Mutual Funds' };
  const tabs = ['All Assets', ...Object.values(assetNames)];
  const colors = ['#f58220', '#4585c6', '#53a58c', '#9e82c8', '#c99a46', '#65a7bc'];
  // Fixed presentation fixtures. Bond prices are percentages of nominal; NAV is IDR/unit.
  const bonds = [
    { id: 'FR0100', name: 'Government Bond FR0100', issuer: 'Republic of Indonesia', nominal: 100000000, purchase: 98.75, price: 101.20, coupon: 6.625, maturity: '2034-02-15', coupons: [{ date: '2026-02-15', amount: 3312500 }, { date: '2026-08-15', amount: 3312500 }] },
    { id: 'ORI026T3', name: 'ORI026 · 3 Year', issuer: 'Republic of Indonesia', nominal: 50000000, purchase: 100, price: 99.50, coupon: 6.30, maturity: '2027-10-15', coupons: Array.from({ length: 10 }, (_, i) => ({ date: `2026-${String(i + 1).padStart(2, '0')}-15`, amount: 262500 })) },
    { id: 'FR0096', name: 'Government Bond FR0096', issuer: 'Republic of Indonesia', nominal: 75000000, purchase: 103.20, price: 102.40, coupon: 7, maturity: '2033-02-15', coupons: [{ date: '2026-02-15', amount: 2625000 }, { date: '2026-08-15', amount: 2625000 }] }
  ];
  const funds = [
    { id: 'SMMF', name: 'Sucorinvest Money Market Fund', category: 'Money Market', manager: 'Sucorinvest Asset Management', units: 25000, avg: 1550, nav: 1624.32 },
    { id: 'BDL', name: 'Bahana Dana Likuid', category: 'Money Market', manager: 'Bahana TCW Investment Management', units: 10000, avg: 1800, nav: 1835.75 },
    { id: 'MOUA', name: 'Manulife Obligasi Unggulan · A', category: 'Fixed Income', manager: 'Manulife Aset Manajemen Indonesia', units: 15000, avg: 2800, nav: 2916.40 },
    { id: 'BDS', name: 'Batavia Dana Saham', category: 'Equity', manager: 'Batavia Prosperindo Aset Manajemen', units: 12000, avg: 2100, nav: 2018.75 }
  ];
  let scenario = scenarios[0], assetTab = tabs[0];
  try { const stored = sessionStorage.getItem(scenarioKey); if (scenarios.includes(stored)) scenario = stored; } catch { /* Session-only fallback when storage is unavailable. */ }
  const controls = Object.fromEntries(Object.keys(assetNames).map(k => [k, { query: '', sort: '', direction: 1, page: 1, size: k === 'stocks' ? 10 : 5 }]));
  const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
  const totals = rows => {
    const marketValue = sum(rows, 'marketValue'), investedCost = sum(rows, 'investedCost');
    return { marketValue, investedCost, pnl: marketValue - investedCost, returnPct: investedCost ? (marketValue - investedCost) / investedCost * 100 : 0 };
  };
  const valued = row => ({ ...row, pnl: row.marketValue - row.investedCost, returnPct: row.investedCost ? (row.marketValue - row.investedCost) / row.investedCost * 100 : 0 });
  function snapshot(account = state, quotes = stocks, selected = scenario) {
    const includeStocks = ['All Assets', 'Stocks Only'].includes(selected);
    const includeOther = ['All Assets', 'Bonds & Mutual Funds Only'].includes(selected);
    const listedPositions = includeStocks ? account.holdings.flatMap(h => {
      const quote = quotes.find(s => s.code === h.code);
      if (!quote || h.lot <= 0) return [];
      return [valued({ id: h.code, name: quote.name, source: h, price: quote.price, avg: h.avg, lot: h.lot, marketValue: quote.price * h.lot * 100, investedCost: h.avg * h.lot * 100 })];
    }) : [];
    const rows = {
      stocks: listedPositions.filter(h => !MAPSInstruments.isEtf(h.id)),
      etfs: selected === 'All Assets' ? listedPositions.filter(h => MAPSInstruments.isEtf(h.id)) : [],
      bonds: includeOther ? bonds.map(b => valued({ ...b, marketValue: b.nominal * b.price / 100, investedCost: b.nominal * b.purchase / 100,
        couponYtd: b.coupons.filter(c => c.date.startsWith(valuationDate.slice(0, 4)) && c.date <= valuationDate).reduce((a, c) => a + c.amount, 0) })) : [],
      funds: includeOther ? funds.map(f => valued({ ...f, marketValue: f.units * f.nav, investedCost: f.units * f.avg })) : []
    };
    return { rows, assets: Object.fromEntries(Object.entries(rows).map(([k, value]) => [k, totals(value)])),
      total: totals(Object.values(rows).flat()), availableCash: Math.max(0, account.cash - MAPSDemoTrading.reserved(account)),
      realized: includeStocks ? account.realized : 0, nominal: sum(rows.bonds, 'nominal'), couponYtd: sum(rows.bonds, 'couponYtd') };
  }
  const pnlMoney = value => `${value >= 0 ? '+' : '−'}${money(Math.abs(value))}`;
  function card(label, value, note = '', tone = '', key = '') {
    return `<div class="summary-item" ${key ? `data-ma-kpi="${key}"` : ''}><label>${label}</label><strong class="${tone}">${value}</strong><small>${note}</small></div>`;
  }
  function consolidated(data) {
    return `<div class="summary-band ma-consolidated" aria-label="Consolidated portfolio metrics">${card('Total Portfolio Value', money(data.total.marketValue), 'All included holdings · excludes cash', '', 'value')}${card('Total Investment', money(data.total.investedCost), 'Investment in current holdings', '', 'cost')}${card('Unrealized P&L', unrealizedPnl(data.total.pnl,data.total.returnPct), 'On current holdings', cls(data.total.pnl), 'pnl')}${card('Available Cash', money(data.availableCash), 'Cash less open buys and fees', '', 'cash')}</div>`;
  }
  function assetMetrics(data, kind) {
    const t = data.assets[kind];
    const other = kind === 'stocks' ? card('Realized P&L', pnlMoney(data.realized), 'Executed stock trades · after fees', cls(data.realized))
      : kind === 'bonds' ? card('Coupon Income (YTD)', money(data.couponYtd), `Mock coupons received · ${valuationDate.slice(0, 4)}`)
        : '';
    return `<div class="summary-band ma-asset-metrics" aria-label="${assetNames[kind]} metrics">${card('Market Value', money(t.marketValue), `${data.rows[kind].length} holdings`)}${card(kind === 'bonds' ? 'Nominal Value' : 'Investment', money(kind === 'bonds' ? data.nominal : t.investedCost), kind === 'bonds' ? 'Face value held' : 'Investment in current holdings')}${card('Unrealized P&L', unrealizedPnl(t.pnl,t.returnPct), 'Excludes realized gains and income', cls(t.pnl))}${other}</div>`;
  }
  function allocation(data) {
    const kind = Object.keys(assetNames).find(k => assetNames[k] === assetTab);
    const entries = kind ? data.rows[kind].map(r => ({ label: kind === 'stocks' ? r.id : r.name, value: r.marketValue }))
      : Object.keys(assetNames).map(k => ({ label: assetNames[k], value: data.assets[k].marketValue }));
    const positive = entries.filter(e => e.value > 0), total = positive.reduce((a, e) => a + e.value, 0), circumference = 2 * Math.PI * 58;
    let offset = 0;
    const segments = positive.map((e, i) => {
      const length = e.value / total * circumference;
      const circle = `<circle cx="80" cy="80" r="58" fill="none" stroke="${colors[i % colors.length]}" stroke-width="18" stroke-dasharray="${length} ${circumference - length}" stroke-dashoffset="${-offset}" transform="rotate(-90 80 80)"><title>${esc(e.label)}: ${fmt(e.value / total * 100, 1)}%</title></circle>`;
      offset += length; return circle;
    }).join('');
    return `<section class="panel ma-allocation"><div class="panel-header"><h2>Portfolio allocation</h2>${icon('chart-pie')}</div><p class="ma-chart-caption">${kind ? 'By holding' : 'By asset class'} · excludes cash</p><div class="allocation"><svg viewBox="0 0 160 160" role="img" aria-label="${esc(assetTab)} allocation by market value"><circle cx="80" cy="80" r="58" fill="none" stroke="var(--border)" stroke-width="18"/>${segments}<text x="80" y="79" text-anchor="middle" fill="var(--text)" font-size="22">${total ? '100%' : '—'}</text><text x="80" y="98" text-anchor="middle" fill="var(--secondary)" font-size="10">${total ? 'invested assets' : 'no holdings'}</text></svg></div><div class="allocation-list">${positive.map((e, i) => `<div class="ma-allocation-row" data-ma-allocation-value="${e.value}"><span><span class="swatch" style="background:${colors[i % colors.length]}"></span>${esc(e.label)}</span><strong>${fmt(e.value / total * 100, 1)}%</strong><small>${money(e.value)}</small></div>`).join('') || '<p class="muted">No holdings to allocate in this view.</p>'}</div></section>`;
  }
  const columns = {
    stocks: [['Stock', 'id'], ['Last', 'price'], ['Avg. price', 'avg'], ['Balance lot', 'lot'], ['Market value', 'marketValue'], ['Invested', 'investedCost'], ['Unrealized P&L', 'pnl'], ['', '']],
    etfs: [['ETF', 'id'], ['Last', 'price'], ['Avg. price', 'avg'], ['Balance lot', 'lot'], ['Market value', 'marketValue'], ['Invested', 'investedCost'], ['Unrealized P&L', 'pnl'], ['', '']],
    bonds: [['Name', 'name'], ['Nominal Value', 'nominal'], ['Purchase Price', 'purchase'], ['Market Price', 'price'], ['Coupon Rate', 'coupon'], ['Maturity', 'maturity'], ['Market Value', 'marketValue'], ['Unrealized P&L', 'pnl']],
    funds: [['Name', 'name'], ['Category', 'category'], ['Units', 'units'], ['Avg NAV', 'avg'], ['Latest NAV', 'nav'], ['Market Value', 'marketValue'], ['Unrealized P&L', 'pnl']]
  };
  function header(kind, label, key) {
    const c = controls[kind], active = c.sort === key;
    return `<th scope="col" ${label?'':'aria-label="Actions"'} ${active ? `aria-sort="${c.direction === 1 ? 'ascending' : 'descending'}"` : ''}>${key ? `<button id="ma-${kind}-sort-${key}" data-ma-sort="${kind}:${key}">${label}<span aria-hidden="true">${active ? c.direction === 1 ? '↑' : '↓' : '↕'}</span></button>` : label}</th>`;
  }
  function nonStockTable(kind, rows) {
    const cells = r => kind === 'bonds'
      ? `<td>${money(r.nominal)}</td><td>${fmt(r.purchase, 2)}%</td><td>${fmt(r.price, 2)}%</td><td>${fmt(r.coupon, 3)}%</td><td>${r.maturity}</td><td>${money(r.marketValue)}</td><td class="holding-pnl ${cls(r.pnl)}">${unrealizedPnl(r.pnl,r.returnPct)}</td>`
      : `<td>${esc(r.category)}</td><td>${fmt(r.units, 2)}</td><td>${money(r.avg)}</td><td>Rp${fmt(r.nav, 2)}</td><td>${money(r.marketValue)}</td><td class="holding-pnl ${cls(r.pnl)}">${unrealizedPnl(r.pnl,r.returnPct)}</td>`;
    return `<table class="data holdings-table"><thead><tr>${columns[kind].map(([label, key]) => header(kind, label, key)).join('')}</tr></thead><tbody>${rows.map(r => `<tr class="clickable" data-ma-row="${kind}:${r.id}"><td>${kind === 'stocks' && window.MAPSHub ? `<div class="ma-holding-name">${MAPSHub.logo({ code: r.id })}<div>` : ''}<button class="ma-holding-link" data-ma-detail="${kind}:${r.id}">${esc(r.name)}</button><small class="ma-holding-id">${r.id}</small>${kind === 'stocks' && window.MAPSHub ? '</div></div>' : ''}</td>${cells(r)}</tr>`).join('')}</tbody></table>`;
  }
  function holdingsSection(data, kind) {
    const all = data.rows[kind], c = controls[kind], title = assetNames[kind], t = data.assets[kind];
    const query = c.query.trim().toLowerCase();
    const filtered = all.filter(r => [r.id, r.name, r.category || '', r.issuer || ''].join(' ').toLowerCase().includes(query));
    if (c.sort) filtered.sort((a, b) => (typeof a[c.sort] === 'number' ? a[c.sort] - b[c.sort] : String(a[c.sort]).localeCompare(String(b[c.sort]))) * c.direction);
    const pages = Math.max(1, Math.ceil(filtered.length / c.size)); c.page = Math.min(c.page, pages);
    const start = (c.page - 1) * c.size, visible = filtered.slice(start, start + c.size);
    let table;
    if (kind === 'stocks' || kind === 'etfs') {
      // Reuse the shared holdings cells with sortable headers.
      let column = 0;
      table = positionsTable(false, visible.map(r => r.source)).replace(/<th(?: aria-label="Actions")?>(.*?)<\/th>/g, () => header(kind, ...columns[kind][column++]));
    } else table = nonStockTable(kind, visible);
    const empty = !all.length ? `No ${title.toLowerCase()} holdings in this scenario` : `No ${title.toLowerCase()} match your search`;
    return `<section class="panel ma-holdings" data-ma-section="${kind}" aria-label="${title} holdings"><div class="panel-header"><h2><span class="ma-asset-dot ma-dot-${kind}"></span>${title} <span class="ma-holding-count">${all.length}</span></h2><label class="ma-search">${icon('search')}<input id="ma-${kind}-search" type="search" data-ma-search="${kind}" aria-label="Search ${title}" placeholder="Search ${title.toLowerCase()}" value="${esc(c.query)}"></label></div><div class="table-wrap">${visible.length ? table : `<div class="empty">${icon('briefcase-business')}<strong>${empty}</strong><p>${all.length ? 'Try another name, symbol or category.' : 'Choose another asset tab or Portfolio Scenario to explore demo holdings.'}</p></div>`}</div><div class="ma-table-footer"><span>${filtered.length ? `${start + 1}–${Math.min(start + c.size, filtered.length)}` : '0'} of ${filtered.length} holdings</span><div class="ma-pagination"><label>Rows <select data-ma-size="${kind}" aria-label="${title} rows per page">${[2, 5, 10].map(n => `<option value="${n}" ${c.size === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><button class="icon-btn small" id="ma-${kind}-previous" aria-label="Previous ${title} page" data-ma-page="${kind}:-1" ${c.page === 1 ? 'disabled' : ''}>${icon('chevron-left')}</button><span>Page ${c.page} of ${pages}</span><button class="icon-btn small" id="ma-${kind}-next" aria-label="Next ${title} page" data-ma-page="${kind}:1" ${c.page === pages ? 'disabled' : ''}>${icon('chevron-right')}</button></div></div><div class="ma-subtotal"><span>${title} subtotal <small>· all ${all.length} holdings</small></span><strong>${money(t.marketValue)}</strong><span class="${cls(t.pnl)}">${unrealizedPnl(t.pnl,t.returnPct)}</span></div>${kind === 'stocks' ? '' : ''}</section>`;
  }
  function renderPortfolio(history = '') {
    const data = snapshot(), kind = Object.keys(assetNames).find(k => assetNames[k] === assetTab);
    const holdings = kind ? holdingsSection(data, kind) : Object.keys(assetNames).filter(k => data.rows[k].length).map(k => holdingsSection(data, k)).join('');
    return `${window.MAPSWidgets?.guideTabs()||''}<div class="content-page ma-portfolio" data-keep-scroll="portfolio-${state.portfolioTab}"><div class="page-tabs tabs">${['My Portfolio', 'Orders & history', 'History', 'Performance'].map(t => `<button class="${state.portfolioTab === t ? 'active' : ''}" data-portfolio-tab="${t}">${t}</button>`).join('')}</div><div class="ma-page-head"><div><span class="tag demo">DEMO DATA</span><span class="tiny muted">Sample valuation · ${valuationLabel} · IDR</span></div><label class="ma-scenario" for="ma-scenario">Portfolio Scenario<select id="ma-scenario">${scenarios.map(s => `<option ${s === scenario ? 'selected' : ''}>${s}</option>`).join('')}</select></label></div>${consolidated(data)}${history || `<div class="ma-asset-tabs" role="tablist" aria-label="Portfolio asset classes">${tabs.map(t => `<button role="tab" aria-selected="${t === assetTab}" aria-controls="ma-asset-view" id="ma-tab-${tabs.indexOf(t)}" tabindex="${t === assetTab ? '0' : '-1'}" data-ma-tab="${t}" class="${t === assetTab ? 'active' : ''}">${t}</button>`).join('')}</div><div id="ma-asset-view" role="tabpanel" aria-labelledby="ma-tab-${tabs.indexOf(assetTab)}">${kind ? assetMetrics(data, kind) : ''}<div class="portfolio-layout ma-layout"><div class="ma-holdings-stack">${holdings || `<section class="panel"><div class="empty ma-empty">${icon('briefcase-business')}<strong>Your portfolio is empty</strong><p>Select a different Portfolio Scenario to explore stocks, ETFs, bonds and mutual funds.</p></div></section>`}</div><aside class="portfolio-side">${allocation(data)}${activity()}</aside></div></div>`}<p class="page-note">Product-display prototype · Fixed sample valuations, no live pricing. Unrealized P&L excludes cash, realized gains, dividends and coupons. Trades remain simulated; buy investment includes fees and sell proceeds deduct fees.</p></div>`;
  }
  function detail(kind, id) {
    const r = snapshot().rows[kind]?.find(r => r.id === id); if (!r || kind === 'stocks') return;
    const product = kind === 'bonds'
      ? detailLine('Issuer', esc(r.issuer)) + detailLine('Nominal value', money(r.nominal)) + detailLine('Purchase price (% of nominal)', fmt(r.purchase, 2) + '%') + detailLine('Market price (% of nominal)', fmt(r.price, 2) + '%') + detailLine('Coupon rate (annual)', fmt(r.coupon, 3) + '%') + detailLine('Maturity', r.maturity) + detailLine('Coupon income (YTD)', money(r.couponYtd))
      : detailLine('Category', esc(r.category)) + detailLine('Investment manager', esc(r.manager)) + detailLine('Units held', fmt(r.units, 2)) + detailLine('Average NAV / unit', 'Rp' + fmt(r.avg, 2)) + detailLine('Latest NAV / unit', 'Rp' + fmt(r.nav, 2));
    portfolioDrawer(`${assetNames[kind]} holding`, `<div class="ma-detail-intro"><span class="tag demo">DEMO DATA · READ ONLY</span><h3>${esc(r.name)}</h3><p class="muted">${r.id} · IDR</p></div><h3>Product information</h3><div class="modal-details">${product}</div><h3>Valuation</h3><div class="modal-details">${detailLine('Valuation date', valuationLabel)}${detailLine('Market value', money(r.marketValue))}${detailLine('Investment', money(r.investedCost))}${detailLine('Unrealized P&L', `<span class="${cls(r.pnl)}">${unrealizedPnl(r.pnl,r.returnPct)}</span>`)}</div><div class="notice">Illustrative product and valuation information. ${kind === 'bonds' ? 'Market value = nominal × market price / 100. Coupons are shown separately.' : 'Market value = units × latest NAV.'} No transactions are available for this holding.</div>`);
  }
  function refreshTable(kind, focusId, cursor) {
    const section = document.querySelector(`[data-ma-section="${kind}"]`);
    if (!section) return;
    section.outerHTML = holdingsSection(snapshot(), kind); icons();
    const input = document.getElementById(focusId); input?.focus();
    if (cursor !== undefined) input?.setSelectionRange(cursor, cursor);
  }
  document.addEventListener('input', e => {
    const kind = e.target.dataset.maSearch; if (!kind) return;
    controls[kind].query = e.target.value; controls[kind].page = 1;
    refreshTable(kind, e.target.id, e.target.selectionStart);
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'ma-scenario') {
      scenario = e.target.value;
      try { sessionStorage.setItem(scenarioKey, scenario); } catch { /* Keep the in-memory selection. */ }
      Object.values(controls).forEach(c => { c.page = 1; }); render(); document.getElementById('ma-scenario')?.focus();
    }
    const kind = e.target.dataset.maSize;
    if (kind) { controls[kind].size = Number(e.target.value); controls[kind].page = 1; refreshTable(kind); document.querySelector(`[data-ma-size="${kind}"]`)?.focus(); }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b?.dataset.maTab) { assetTab = b.dataset.maTab; render(); document.querySelector(`[data-ma-tab="${assetTab}"]`)?.focus(); }
    if (b?.dataset.maSort) {
      const [kind, key] = b.dataset.maSort.split(':'), c = controls[kind];
      c.direction = c.sort === key ? -c.direction : 1; c.sort = key; c.page = 1; refreshTable(kind, b.id);
    }
    if (b?.dataset.maPage) { const [kind, step] = b.dataset.maPage.split(':'); controls[kind].page += Number(step); refreshTable(kind, b.id); }
    const target = b?.dataset.maDetail || e.target.closest('[data-ma-row]')?.dataset.maRow;
    if (target) detail(...target.split(':'));
  });
  document.addEventListener('keydown', e => {
    if (!e.target.matches('[data-ma-tab]') || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault(); const i = tabs.indexOf(assetTab);
    assetTab = tabs[e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    render(); document.querySelector(`[data-ma-tab="${assetTab}"]`)?.focus();
  });
  window.MAPSMultiAssetPortfolio = { render: renderPortfolio, snapshot };
})();
