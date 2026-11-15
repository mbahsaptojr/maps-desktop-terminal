'use strict';
/*
 * Portfolio History, Performance and richer Order Detail
 * (reference: mapping-fitur-portfolio-desktop.md P06–P11, spesifikasi-portfolio-desktop.md §3–§6).
 * The trade history is a deterministic demo ledger. Formulas are stated on screen:
 *  - Fees: buy 0.15% (broker 0.11% + exchange 0.04%), sell 0.25% (broker 0.11% + exchange 0.04% + tax 0.10%).
 *  - Realized P&L = sell proceeds net of fee − average cost incl. buy fee.
 *  - Win rate = winning closed trades ÷ closed trades; Profit factor = gross profit ÷ |gross loss|.
 *  - Return vs IHSG uses the equity curve with no deposits or withdrawals (the demo has none).
 */
(() => {
  const H = window.MAPSHub;
  const { compact, signedPct, tone, rng, dateFmt, seg, select, lineChart } = H;
  const v = H.view('pf', { range: '3M', equityMode: 'Daily', equityPeriod: 'Last 1 Month', alloc: 'Stocks', openSector: '', tradePeriod: 'Month to Date', rank: 'Top Gainer (Rp)', histMode: 'All', histPeriod: 'Last 3 Months', histQuery: '' });
  v.$onChange = prop => { if (prop === 'equityMode') v.equityPeriod = v.equityMode === 'Daily' ? 'Last 1 Month' : 'Last 1 Year'; };
  let realizedFilter = new Set(['Stock Realized Gain', 'Stock Dividend', 'Bond Realized Gain', 'Bond Coupon']);
  const FEE = { buyBroker: 0.0011, buyExchange: 0.0004, sellBroker: 0.0011, sellExchange: 0.0004, sellTax: 0.001 };

  // ---------- demo ledger ----------
  let ledgerCache = null;
  function ledger() {
    if (ledgerCache) return ledgerCache;
    const r = rng('ledger-v1'), days = H.tradingDays(250), out = [];
    const pool = ['BBCA', 'BMRI', 'TLKM', 'ASII', 'ANTM', 'BBRI', 'ICBP', 'ADRO', 'MDKA', 'KLBF', 'PTBA', 'GOTO'];
    for (let i = 0; i < 46; i++) {
      const code = pool[Math.floor(r() * pool.length)], b = 20 + Math.floor(r() * 220), hold = 2 + Math.floor(r() * 25), sIdx = Math.min(249, b + hold);
      const lot = 5 + Math.floor(r() * 60), buy = H.closes(code)[b], sell = H.closes(code)[sIdx];
      const cost = buy * lot * 100 * (1 + FEE.buyBroker + FEE.buyExchange), proceeds = sell * lot * 100 * (1 - FEE.sellBroker - FEE.sellExchange - FEE.sellTax);
      out.push({ type: 'Buy', code, date: days[b], qty: lot, price: buy, amount: -cost });
      out.push({ type: 'Sell', code, date: days[sIdx], qty: lot, price: sell, amount: proceeds, realized: proceeds - cost, realizedPct: (proceeds - cost) / cost * 100, kind: 'Stock Realized Gain' });
    }
    ['BBCA', 'TLKM', 'BMRI', 'ASII'].forEach((code, i) => { const d = days[60 + i * 45]; const dps = [270, 160, 250, 410][i], lot = [80, 150, 100, 50][i]; out.push({ type: 'Dividend', code, date: d, qty: null, price: null, amount: dps * lot * 100 * 0.9, realized: dps * lot * 100 * 0.9, realizedPct: null, kind: 'Stock Dividend' }); });
    [days[40], days[166]].forEach(d => out.push({ type: 'Coupon', code: 'FR0100', date: d, qty: null, price: null, amount: 3312500 * 0.9, realized: 3312500 * 0.9, realizedPct: null, kind: 'Bond Coupon' }));
    // Monthly fees appear as their own entries with no quantity or price.
    const months = [...new Set(days.map(d => d.getFullYear() + '-' + d.getMonth()))];
    months.forEach(m => { const d = days.filter(x => x.getFullYear() + '-' + x.getMonth() === m).at(-1); out.push({ type: 'Data Fee', code: null, date: d, qty: null, price: null, amount: -2200 }); if (r() > 0.4) out.push({ type: 'Bea Meterai', code: null, date: d, qty: null, price: null, amount: -10000 }); });
    ledgerCache = out.sort((a, b) => b.date - a.date);
    return ledgerCache;
  }
  const PERIOD_DAYS = { 'Month to Date': null, 'Last 1 Month': 21, 'Last 3 Months': 63, 'Last 6 Months': 126, 'Last 1 Year': 250, 'Year to Date': null, 'All Time': 9999 };
  function since(period) {
    const now = new Date();
    if (period === 'Month to Date') return new Date(now.getFullYear(), now.getMonth(), 1);
    if (period === 'Year to Date') return new Date(now.getFullYear(), 0, 1);
    const n = PERIOD_DAYS[period] || 63; return n >= 9999 ? new Date(0) : H.tradingDays(n)[0];
  }

  // ---------- equity curve ----------
  function currentEquity() {
    const snap = window.MAPSMultiAssetPortfolio?.snapshot?.();
    return snap ? snap.total.marketValue + snap.availableCash : state.cash;
  }
  function equitySeries() {
    const days = H.tradingDays(250), end = currentEquity(), r = rng('equity-v1'), out = new Array(250);
    out[249] = end;
    for (let i = 248; i >= 0; i--) out[i] = out[i + 1] / (1 + (r() - 0.47) * 0.018);
    return days.map((d, i) => ({ d, eq: out[i] }));
  }
  const ihsgSeries = () => H.tradingDays(250).map((d, i, a) => 6900 + i * 1.2 + Math.sin(i / 9) * 60 + H.rand('ix' + i, -25, 25));
  const RANGE_N = { '1W': 5, '1M': 21, '3M': 63, 'YTD': null, '1Y': 250, 'All': 250 };

  function performance() {
    const all = equitySeries(), ix = ihsgSeries();
    let n = RANGE_N[v.range]; if (n === null) n = all.filter(x => x.d.getFullYear() === new Date().getFullYear()).length;
    const eq = all.slice(-n), ixs = ix.slice(-n), labels = eq.map(x => dateFmt(x.d, { day: '2-digit', month: 'short' }));
    const ret = eq.map(x => (x.eq / eq[0].eq - 1) * 100), iret = ixs.map(x => (x / ixs[0] - 1) * 100);
    const last = eq.at(-1).eq, chg = last - eq[0].eq;
    const ranges = seg('pf.range', ['1W', '1M', '3M', 'YTD', '1Y', 'All'], v.range, 'aria-label="Chart range"');
    const equityCard = `<section class="panel pf-card"><div class="panel-header"><h2 class="panel-title">Total Equity</h2>${ranges}</div><div class="pf-body"><strong class="pf-big">${money(Math.round(last))}</strong> <span class="${tone(chg)}">${H.signed(Math.round(chg), 0)} (${signedPct(chg / eq[0].eq * 100)})</span>${H.fitChart([{ values: eq.map(x => x.eq), color: 'var(--orange)', name: 'Equity' }], { minH: 90, labels, tipFormat: x => money(Math.round(x)), area: true, ariaLabel: 'Total equity', format: x => compact(x) })}
      <h3 class="ba-sub">Cumulative Portfolio Return</h3>${H.fitChart([{ values: ret, color: 'var(--orange)', name: 'Portfolio' }, { values: iret, color: '#4789e5', name: 'IHSG' }], { minH: 90, labels, tipFormat: x => signedPct(x), zero: true, ariaLabel: 'Portfolio versus IHSG return', format: x => fmt(x, 1) + '%' })}
      <div class="ba-legends pf-legend"><span class="ba-legend"><span><i style="background:var(--orange)"></i>Portfolio ${signedPct(ret.at(-1))}</span></span><span class="ba-legend"><span><i style="background:#4789e5"></i>IHSG ${signedPct(iret.at(-1))}</span></span></div><p class="hub-note">Return = equity change ÷ starting equity. No deposits or withdrawals in this demo.</p></div></section>`;
    // Total Equity Return table
    const tableRows = (() => {
      if (v.equityMode === 'Daily') { const k = PERIOD_DAYS[v.equityPeriod] || 21; return all.slice(-k - 1).map((x, i, a) => i ? { label: dateFmt(x.d), eq: x.eq, pnl: x.eq - a[i - 1].eq, pct: (x.eq / a[i - 1].eq - 1) * 100 } : null).filter(Boolean).reverse(); }
      const months = new Map(); all.forEach(x => months.set(x.d.getFullYear() + '-' + x.d.getMonth(), x));
      const list = [...months.values()], k = v.equityPeriod === 'Last 6 Months' ? 6 : 12;
      return list.slice(-k - 1).map((x, i, a) => i ? { label: dateFmt(x.d, { month: 'short', year: 'numeric' }) + (i === a.length - 1 ? ' · MTD' : ''), eq: x.eq, pnl: x.eq - a[i - 1].eq, pct: (x.eq / a[i - 1].eq - 1) * 100 } : null).filter(Boolean).reverse();
    })();
    const periods = v.equityMode === 'Daily' ? ['Last 1 Month', 'Last 3 Months'] : ['Last 6 Months', 'Last 1 Year'];
    const returnCard = `<section class="panel pf-card"><div class="panel-header"><h2 class="panel-title">Total Equity Return</h2><div class="hub-row">${seg('pf.equityMode', ['Daily', 'Monthly'], v.equityMode)}${select('pf.equityPeriod', periods, v.equityPeriod, 'Period')}</div></div><div class="pf-body pf-scroll"><table class="data hub-table"><thead><tr><th>Date</th><th>Equity</th><th>P&L</th></tr></thead><tbody>${tableRows.map(x => `<tr><td>${x.label}</td><td>${fmt(Math.round(x.eq))}</td><td class="${tone(x.pnl)}">${H.signed(Math.round(x.pnl), 0)}<small> ${signedPct(x.pct)}</small></td></tr>`).join('')}</tbody></table><p class="hub-note">Monthly rows use month-end equity; the current month is month-to-date.</p></div></section>`;
    return `<div class="pf-wrap pf-perf"><div class="pf-grid">${equityCard}${returnCard}${allocationCard()}${tradeSummary()}</div></div>`;
  }

  function allocationCard() {
    const rows = state.holdings.filter(h => h.lot > 0).map(h => { const s = H.stockBy(h.code); return { s, value: s.price * h.lot * 100 }; }).sort((a, b) => b.value - a.value);
    const total = rows.reduce((t, r) => t + r.value, 0) || 1;
    let groups;
    if (v.alloc === 'Stocks') groups = rows.map(r => ({ key: r.s.code, label: r.s.code, value: r.value, members: [] }));
    else { const m = new Map(); rows.forEach(r => { const g = m.get(r.s.sector) || { key: r.s.sector, label: r.s.sector, value: 0, members: [] }; g.value += r.value; g.members.push(r); m.set(r.s.sector, g); }); groups = [...m.values()].sort((a, b) => b.value - a.value); }
    let off = 0;
    const ring = groups.map((g, i) => { const len = g.value / total * 364.4, c = `<circle cx="80" cy="80" r="58" fill="none" stroke="${H.PALETTE[i % 8]}" stroke-width="18" stroke-dasharray="${Math.max(0, len - 2)} ${364.4 - len + 2}" stroke-dashoffset="${-off}" transform="rotate(-90 80 80)"><title>${g.label} ${fmt(g.value / total * 100, 1)}%</title></circle>`; off += len; return c; }).join('');
    const list = groups.map((g, i) => `<li><div class="pf-alloc-row">${v.alloc === 'Sub-Sector' ? `<button class="icon-btn small" data-hub-set="pf.openSector" data-value="${v.openSector === g.key ? '' : g.key}" aria-expanded="${v.openSector === g.key}" aria-label="Show ${g.label} members">${icon(v.openSector === g.key ? 'chevron-down' : 'chevron-right')}</button>` : ''}<i style="background:${H.PALETTE[i % 8]}"></i><span class="grow">${esc(g.label)}</span><span>${compact(g.value)}</span><b>${fmt(g.value / total * 100, 1)}%</b></div><span class="ba-bar"><i style="width:${g.value / total * 100}%;background:${H.PALETTE[i % 8]}"></i></span>${v.openSector === g.key ? `<ul class="pf-members">${g.members.map(r => `<li><span class="grow">${r.s.code}</span><span>${compact(r.value)}</span><b>${fmt(r.value / g.value * 100, 1)}% of group</b></li>`).join('')}</ul>` : ''}</li>`).join('');
    return `<section class="panel pf-card"><div class="panel-header"><h2 class="panel-title">Portfolio Allocation</h2>${seg('pf.alloc', ['Stocks', 'Sub-Sector'], v.alloc)}</div><div class="pf-body pf-scroll">${rows.length ? `<svg class="pf-donut" viewBox="0 0 160 160" role="img" aria-label="Allocation">${ring}<text x="80" y="76" text-anchor="middle" fill="var(--text)" font-size="13">${compact(total)}</text><text x="80" y="94" text-anchor="middle" fill="var(--secondary)" font-size="10">${groups.length} ${v.alloc === 'Stocks' ? 'stocks' : 'sub-sectors'}</text></svg><ul class="pf-alloc">${list}</ul><p class="hub-note">Percentages are of stock market value; cash and other assets excluded. Member rows show share of their group.</p>` : H.empty('No stock holdings')}</div></section>`;
  }

  function tradeSummary() {
    const from = since(v.tradePeriod), L = ledger().filter(x => x.date >= from);
    const sells = L.filter(x => x.type === 'Sell'), buys = L.filter(x => x.type === 'Buy');
    const wins = sells.filter(x => x.realized > 0), losses = sells.filter(x => x.realized < 0);
    const gp = wins.reduce((t, x) => t + x.realized, 0), gl = losses.reduce((t, x) => t + x.realized, 0);
    const divs = L.filter(x => x.type === 'Dividend').reduce((t, x) => t + x.amount, 0);
    const max = (arr, k, f) => arr.length ? arr.reduce((m, x) => f(x[k], m[k]) ? x : m) : null;
    const mp = max(wins, 'realized', (a, b) => a > b), mpp = max(wins, 'realizedPct', (a, b) => a > b), ml = max(losses, 'realized', (a, b) => a < b), mlp = max(losses, 'realizedPct', (a, b) => a < b);
    const winRate = sells.length ? wins.length / sells.length * 100 : null, pf = gl ? gp / Math.abs(gl) : null;
    const byCode = new Map(); sells.forEach(x => { const g = byCode.get(x.code) || { code: x.code, trades: 0, pnl: 0 }; g.trades++; g.pnl += x.realized; byCode.set(x.code, g); });
    const rank = [...byCode.values()].sort((a, b) => v.rank === 'Top Gainer (Rp)' ? b.pnl - a.pnl : a.pnl - b.pnl).slice(0, 6);
    const tv = L.filter(x => x.type === 'Buy' || x.type === 'Sell').reduce((t, x) => t + x.qty * x.price * 100, 0);
    let acc = 0; const cum = [...sells].reverse().map(x => (acc += x.realized));
    const stat = (k, val, cls = '') => `<div><dt>${k}</dt><dd class="${cls}">${val}</dd></div>`;
    const gauge = sells.length ? `<div class="pf-gauge" role="img" aria-label="${wins.length} wins and ${losses.length} losses"><svg viewBox="0 0 120 66"><path d="M10 60 A50 50 0 0 1 110 60" class="pf-g-bg"/><path d="M10 60 A50 50 0 0 1 110 60" class="pf-g-win" style="stroke-dasharray:${(winRate / 100) * 157} 157"/></svg><strong>${sells.length}</strong><small>Trades</small><div class="hub-row pf-wl"><span class="up">${wins.length} Wins</span><span class="down">${losses.length} Losses</span></div></div>` : H.empty('No closed trades in this period', 'Try a longer period.');
    return `<section class="panel pf-trade"><div class="panel-header"><h2 class="panel-title">Trade Summary</h2>${select('pf.tradePeriod', ['Month to Date', 'Last 3 Months', 'Last 6 Months', 'Year to Date', 'Last 1 Year'], v.tradePeriod, 'Period')}</div>
      <div class="pf-trade-grid"><div>${gauge}<dl class="mk-stats pf-stats">${stat('Win Rate', winRate === null ? '—' : fmt(winRate, 1) + '%')}${stat('Profit Factor', pf === null ? '—' : fmt(pf, 2))}${stat('Total Transaction Value', compact(tv))}${stat('Total Orders', fmt(buys.length + sells.length))}</dl></div>
      <div><h3 class="ba-sub up">Profit</h3><dl class="mk-stats pf-stats">${stat('Max Profit', mp ? compact(mp.realized) : '—', 'up')}${stat('Max Profit %', mpp ? signedPct(mpp.realizedPct) : '—', 'up')}${stat('Avg. Profit', wins.length ? compact(gp / wins.length) : '—', 'up')}</dl><h3 class="ba-sub down">Loss</h3><dl class="mk-stats pf-stats">${stat('Max Loss', ml ? compact(ml.realized) : '—', 'down')}${stat('Max Loss %', mlp ? signedPct(mlp.realizedPct) : '—', 'down')}${stat('Avg. Loss', losses.length ? compact(gl / losses.length) : '—', 'down')}</dl></div>
      <div><div class="hub-row">${select('pf.rank', ['Top Gainer (Rp)', 'Top Loser (Rp)'], v.rank, 'Ranking')}</div><table class="data hub-table"><thead><tr><th>Code</th><th>Trades</th><th>P&L</th></tr></thead><tbody>${rank.map(x => `<tr data-hub-row="${x.code}"><td><button class="link-btn" data-hub-stock="${x.code}">${x.code}</button></td><td>${x.trades}</td><td class="${tone(x.pnl)}">${compact(x.pnl)}</td></tr>`).join('') || `<tr><td colspan="3">${H.empty('No trades')}</td></tr>`}</tbody></table></div>
      <div><h3 class="ba-sub">Total Realized ${gp + gl >= 0 ? 'Gain' : 'Loss'}</h3>${cum.length > 1 ? H.fitChart([{ values: cum, color: gp + gl >= 0 ? 'var(--up)' : 'var(--down)' }], { minH: 90, zero: true, ariaLabel: 'Cumulative realized P&L', format: x => compact(x) }) : ''}<dl class="mk-stats pf-stats">${stat('Total Stocks Realized', compact(gp + gl), tone(gp + gl))}${stat('Realized Gain', compact(gp), 'up')}${stat('Realized Loss', compact(gl), 'down')}${stat('Total Dividend Received', compact(divs))}</dl></div></div>
      <p class="hub-note">Win rate = winning closed trades ÷ closed trades. Profit factor = gross profit ÷ |gross loss|. Demo ledger; fees included (buy 0.15%, sell 0.25%).</p></section>`;
  }

  // ---------- History: All / Realized ----------
  function history() {
    const from = since(v.histPeriod), q = v.histQuery.trim().toUpperCase();
    let rows = ledger().filter(x => x.date >= from && (!q || (x.code || '').includes(q)));
    const modeTabs = seg('pf.histMode', ['All', 'Realized'], v.histMode, 'aria-label="History view"');
    const tools = `<div class="hub-row pf-hist-tools">${modeTabs}<label class="pf-search">${icon('search')}<input id="pf-hist-q" type="search" placeholder="Search Symbol" value="${esc(v.histQuery)}" aria-label="Search symbol"></label>${select('pf.histPeriod', ['Last 1 Month', 'Last 3 Months', 'Last 6 Months', 'Last 1 Year', 'All Time'], v.histPeriod, 'Period')}${v.histMode === 'Realized' ? `<button class="btn small" data-pf-realized-filter>${icon('sliders-horizontal')}Filter <span class="tag">${realizedFilter.size}</span></button>` : ''}</div>`;
    const month = d => dateFmt(d, { month: 'long', year: 'numeric' });
    const grouped = list => { const m = new Map(); list.forEach(x => { const k = month(x.date); (m.get(k) || m.set(k, []).get(k)).push(x); }); return [...m.entries()]; };
    let body;
    if (v.histMode === 'All') {
      body = rows.length ? grouped(rows).map(([k, list]) => `<tbody><tr class="pf-month"><th colspan="5">${k}</th></tr>${list.map(x => `<tr><td><span class="${x.type === 'Buy' ? 'up' : x.type === 'Sell' ? 'down' : ''}">${x.type}</span>${x.code ? ` <button class="link-btn" data-hub-stock="${x.code}">${x.code}</button>` : ''}</td><td class="${tone(x.amount)}">${H.signed(Math.round(x.amount), 0)}</td><td>${x.qty === null ? '—' : fmt(x.qty) + ' lot'}</td><td>${x.price === null ? '—' : fmt(x.price)}</td><td>${dateFmt(x.date)}</td></tr>`).join('')}</tbody>`).join('') : '';
      body = body ? `<table class="data hub-table pf-hist"><thead><tr><th>Action</th><th>Net Amount</th><th>Qty</th><th>Price</th><th>Date</th></tr></thead>${body}</table>` : H.empty('No history', 'Change the symbol or period.');
    } else {
      rows = rows.filter(x => x.kind && realizedFilter.has(x.kind));
      const total = rows.reduce((t, x) => t + x.realized, 0);
      body = `<div class="pf-realized-head"><span>Total Realized Gain</span><strong class="${tone(total)}">${H.signed(Math.round(total), 0)}</strong><button class="link-btn" data-pf-go-perf>View Performance ${icon('chevron-right')}</button></div>` + (rows.length ? `<table class="data hub-table pf-hist"><thead><tr><th>Action</th><th>Realized P&L</th><th>Date</th></tr></thead>${grouped(rows).map(([k, list]) => { const sub = list.reduce((t, x) => t + x.realized, 0); return `<tbody><tr class="pf-month"><th colspan="2">${k}</th><th class="${tone(sub)}">${H.signed(Math.round(sub), 0)}</th></tr>${list.map(x => `<tr><td>${x.type} <button class="link-btn" data-hub-stock="${H.stockBy(x.code) ? x.code : ''}">${x.code}</button></td><td class="${tone(x.realized)}">${H.signed(Math.round(x.realized), 0)}${x.realizedPct === null ? '' : `<small> ${signedPct(x.realizedPct)}</small>`}</td><td>${dateFmt(x.date)}</td></tr>`).join('')}</tbody>`; }).join('')}</table>` : H.empty('No realized results', 'Adjust the filter or period.'));
    }
    return `<div class="pf-wrap"><section class="panel pf-history"><div class="panel-header"><h2 class="panel-title">History</h2>${H.demoTag('DEMO LEDGER')}</div><div class="pf-body">${tools}${body}<p class="hub-note">Fees such as Bea Meterai and Data Fee are separate entries with no quantity or price.</p></div></section></div>`;
  }

  // ---------- Order detail ----------
  function orderDetailBody(o) {
    const s = H.stockBy(o.code), buy = o.side === 'Buy', gross = o.price * o.lot * 100;
    const fee = x => buy ? { broker: x * FEE.buyBroker, exchange: x * FEE.buyExchange, tax: 0 } : { broker: x * FEE.sellBroker, exchange: x * FEE.sellExchange, tax: x * FEE.sellTax };
    const f = fee(gross), net = buy ? gross + f.broker + f.exchange : gross - f.broker - f.exchange - f.tax;
    const filledGross = o.price * (o.filled || 0) * 100, ff = fee(filledGross), filledNet = buy ? filledGross + ff.broker + ff.exchange : filledGross - ff.broker - ff.exchange - ff.tax;
    const line = (k, val) => `<div class="hub-row wl-ks"><span>${k}</span><b>${val}</b></div>`;
    const dash = '—', done = o.filled > 0, idxId = 'IDX' + String(H.hash(o.id) % 1e9).padStart(9, '0');
    const holding = state.holdings.find(h => h.code === o.code);
    return `<div class="hub-row">${H.logo(s)}<div><strong>${s.code}</strong><div class="hub-note">${esc(s.name)} · IDX</div></div><div class="grow"></div>${H.changeCell(s)}</div>
      <h3 class="ba-sub ${buy ? 'up' : 'down'}">${o.side} Order</h3>${line('Status', status(o.status))}${line('Order Type', (o.type || 'Limit') + ' Order')}${line('Expiry', (o.expiry || 'DAY') === 'DAY' ? 'Good For Day' : o.expiry)}${line('Lot', fmt(o.lot))}${line('Price', fmt(o.price))}${line(buy ? 'Investment (Plus Fee)' : 'Proceeds (Net Fee)', money(Math.round(net)))}${line('IDX Order ID', idxId)}${line('Order Time', esc(o.time || dash))}
      <h3 class="ba-sub">${o.side} Done</h3>${line('Match Time', done ? esc(o.time) : dash)}${line('Price', done ? fmt(o.price) : dash)}${line('Lot', done ? fmt(o.filled) : dash)}${line(buy ? 'Investment' : 'Proceeds', done ? money(Math.round(filledGross)) : dash)}${line('Broker Fee', done ? money(Math.round(ff.broker)) : dash)}${line('Exchange Fee', done ? money(Math.round(ff.exchange)) : dash)}${!buy ? line('Sales Tax', done ? money(Math.round(ff.tax)) : dash) : ''}${line(buy ? 'Investment (Plus Fee)' : 'Proceeds (Net Fee)', done ? money(Math.round(filledNet)) : dash)}
      <h3 class="ba-sub">In My Portfolio</h3>${buy ? line('Trading Balance', money(state.cash)) : line('Available Lot', fmt(holding ? holding.lot : 0))}
      <p class="hub-note">Fees: buy 0.15% (broker 0.11% + exchange 0.04%); sell 0.25% (broker 0.11% + exchange 0.04% + tax 0.10%). Simulated order.</p>`;
  }

  // ---------- events ----------
  document.addEventListener('input', e => {
    if (e.target.id !== 'pf-hist-q') return;
    v.histQuery = e.target.value; const pos = e.target.selectionStart; H.rerender();
    const q = document.getElementById('pf-hist-q'); q?.focus(); q?.setSelectionRange(pos, pos);
  });
  document.addEventListener('click', e => {
    if (e.target.closest('[data-pf-go-perf]')) { state.portfolioTab = 'Performance'; render(); return; }
    if (e.target.closest('[data-pf-realized-filter]')) {
      const opts = ['Stock Realized Gain', 'Stock Dividend', 'Bond Realized Gain', 'Bond Coupon'];
      modal('Filter realized', `<fieldset class="hub-radios"><legend>Show</legend>${opts.map(o => `<label><input type="checkbox" name="pf-rf" value="${o}" ${realizedFilter.has(o) ? 'checked' : ''}> ${o}</label>`).join('')}</fieldset>`, '<button class="btn" data-pf-rf-reset>Reset</button><button class="btn primary" data-pf-rf-apply>Apply</button>');
      return;
    }
    if (e.target.closest('[data-pf-rf-reset]')) { overlay.querySelectorAll('[name=pf-rf]').forEach(c => { c.checked = true; }); return; }
    if (e.target.closest('[data-pf-rf-apply]')) {
      const picked = [...overlay.querySelectorAll('[name=pf-rf]:checked')].map(c => c.value);
      if (!picked.length) { toast('Choose at least one result type.'); return; }
      realizedFilter = new Set(picked); closeModal(); H.rerender();
    }
  });

  window.MAPSPerformance = { performance, history, orderDetailBody, ledger };
})();
