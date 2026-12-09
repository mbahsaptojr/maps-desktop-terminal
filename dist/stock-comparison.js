'use strict';
(() => {
 const groups = [
  ['Current Valuation', [
   ['annualPe', 'Current PE Ratio (Annualised)'], ['pe', 'Current PE Ratio (TTM)'],
   ['yield', 'Earnings Yield (TTM)', '%'], ['ps', 'Current Price to Sales (TTM)'],
   ['pb', 'Current Price to Book Value'], ['evEbit', 'EV to EBIT (TTM)'],
   ['evEbitda', 'EV to EBITDA (TTM)'], ['cap', 'Market Cap', 'B'],
   ['ev', 'Enterprise Value', 'B'], ['shares', 'Current Shares Outstanding', 'B']
  ]],
  ['Profitability', [
   ['gross', 'Gross Profit Margin (Quarter)', '%'], ['operating', 'Operating Profit Margin (Quarter)', '%'],
   ['net', 'Net Profit Margin (Quarter)', '%']
  ]],
  ['Management Effectiveness', [
   ['roa', 'Return on Assets (TTM)', '%'], ['roe', 'Return on Equity (TTM)', '%'],
   ['roce', 'Return on Capital Employed (TTM)', '%'], ['roic', 'Return on Invested Capital (TTM)', '%'],
   ['dso', 'Days Sales Outstanding (Quarter)', 'days'], ['assetTurnover', 'Asset Turnover (TTM)'],
   ['dio', 'Days Inventory Outstanding (Quarter)', 'days'], ['dpo', 'Days Payable Outstanding (Quarter)', 'days'],
   ['cycle', 'Cash Conversion Cycle (Quarter)', 'days'], ['receivablesTurnover', 'Receivables Turnover (Quarter)']
  ]],
  ['Solvency', [['currentRatio', 'Current Ratio (Quarter)']]]
 ];
 const metrics = groups.flatMap(([, rows]) => rows);
 const totalSlots = 5;
 const ratio = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
 const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
 let records, loadState, codesByIndustry, codesBySector;
 const views = new Map();

 function indexBy(key) {
  const index = new Map();
  for (const [code, input] of Object.entries(records)) {
   const label = input[key]?.trim().toLowerCase();
   if (!label) continue;
   if (!index.has(label)) index.set(label, []);
   index.get(label).push(code);
  }
  return index;
 }

 function ensure() {
  if (loadState) return;
  loadState = 'loading';
  fetch('data/stock-comparison.json')
   .then(response => {
    if (!response.ok) throw new Error('Comparison data unavailable');
    return response.json();
   }).then(data => {
    if (data.schema !== 1 || !data.records) throw new Error('Invalid Comparison data');
    records = data.records;
    codesByIndustry = indexBy('industry');
    codesBySector = indexBy('sector');
    loadState = 'ready';
   }).catch(() => { loadState = 'error'; })
   .finally(() => {
    if (document.querySelector('.sd-comparison')) MAPSHub.rerender();
   });
 }

 const view = () => ({ peers: [], collapsed: new Set(), recent: [] });
 const stockBy = code => stocks.find(stock => stock.code === code);
 const equity = code => /^[A-Z][A-Z0-9]{3}$/.test(code) && !MAPSInstruments.get(code);
 const finite = value => Number.isFinite(value);
 const value = (number, sample = false) => finite(number) ? { number, sample } : null;
 const calculate = (formula, ...inputs) => inputs.every(Boolean) ?
  value(formula(...inputs.map(input => input.number)), inputs.some(input => input.sample)) : null;
 const quotient = (a, b) => b === 0 ? NaN : a / b;

 function valuesFor(code, price) {
  const input = records[code] || {};
  const seed = [...code].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), 0) % 100;
  const variation = seed / 100;
  const reference = stockQuotes.get(code)?.livePivot || stockQuotes.get(code)?.prev || 1000;
  const pick = (key, sample) => value(sample, true);
  const financial = /bank|insurance|financial services|perbankan|asuransi/i.test([input.industry, input.sector, stockQuotes.get(code)?.sector].join(' '));
  const current = value(price > 0 ? price : reference, true);
  const shares = pick('shares', (1.2 + variation * 22) * 1e9);
  const cap = calculate((p, units) => p * units, current, shares);
  const referenceCap = reference * shares.number;
  const eps = pick('eps', reference / (6 + 16 * variation));
  const annualEps = pick('annualEps', reference / (7 + 15 * variation));
  const sales = pick('sales', referenceCap / (1.8 + 4.2 * variation));
  const book = pick('book', referenceCap / (1.3 + 1.9 * variation));
  const ebit = pick('ebit', referenceCap / (6 + 11 * variation));
  const ebitda = pick('ebitda', Math.max(referenceCap / (5 + 9 * variation), (ebit?.number || 0) * 1.12));
  const ev = calculate((cap, debt) => cap + debt, cap, pick('netDebt', referenceCap * (variation - .5) * .25));
  const pe = calculate(quotient, current, eps);
  const gross = pick('gross', .42 + .22 * variation);
  const operating = pick('operating', gross.number * (.46 + .1 * variation));
  const dso = pick('dso', 24 + variation * 52);
  const dio = pick('dio', 21 + variation * 40);
  const dpo = pick('dpo', 25 + variation * 41);
  return {
   annualPe: calculate(quotient, current, annualEps), pe, yield: calculate(p => quotient(1, p), pe),
   ps: calculate(quotient, cap, sales), pb: calculate(quotient, cap, book),
   evEbit: calculate(quotient, ev, ebit), evEbitda: calculate(quotient, ev, ebitda), cap, ev, shares,
   gross, operating, net: pick('net', operating.number * (.49 + .23 * variation)),
   roa: pick('roa', .021 + .12 * variation), roe: pick('roe', .058 + .18 * variation),
   roce: pick('roce', .038 + .15 * variation), roic: pick('roic', .046 + .17 * variation),
   assetTurnover: pick('assetTurnover', .16 + .93 * variation),
   dso: financial ? null : dso, dio: financial ? null : dio, dpo: financial ? null : dpo,
   cycle: financial ? null : calculate((ds, di, dp) => ds + di - dp, dso, dio, dpo),
   receivablesTurnover: financial ? null : calculate(d => quotient(90, d), dso),
   currentRatio: financial ? null : pick('currentRatio', .9 + 1.6 * variation)
  };
 }

 const stockQuotes = new Map();
 function median(rows, metric) {
  if (metric === 'shares') return null;
  const available = rows.map(row => row[metric]).filter(Boolean);
  const observed = available.filter(cell => !cell.sample);
  const list = (observed.length ? observed : available).map(cell => cell.number).sort((a, b) => a - b);
  if (!list.length) return null;
  const middle = Math.floor(list.length / 2);
  return value(list.length % 2 ? list[middle] : (list[middle - 1] + list[middle]) / 2, !observed.length);
 }

 const livePrices = new Map();
 function refreshQuotes() {
  for (const stock of stocks) {
   livePrices.set(stock.code, stock.price);
   stockQuotes.set(stock.code, stock);
  }
 }

 function columns(code, peers) {
  if (!records) return [];
  const active = records[code];
  const calculated = new Map();
  const read = symbol => {
   if (!calculated.has(symbol)) calculated.set(symbol, valuesFor(symbol, livePrices.get(symbol)));
   return calculated.get(symbol);
  };
  const aggregate = (index, label) => {
   const group = index.get(label?.trim().toLowerCase()) || [];
   const rows = group.map(read);
   return Object.fromEntries(metrics.map(([metric]) => [metric, median(rows, metric)]));
  };
  return [aggregate(codesByIndustry, active?.industry), aggregate(codesBySector, active?.sector), ...[code, ...peers].map(read)];
 }

 function format(cell, unit) {
  if (!cell) return '–';
  let text = ratio.format(cell.number);
  if (unit === '%') text = ratio.format(cell.number * 100) + '%';
  if (unit === 'B') text = (Math.abs(cell.number) >= 1e12 ? whole : ratio).format(cell.number / 1e9) + ' B';
  if (unit === 'days') text = whole.format(cell.number);
  return text;
 }

 function addButton() {
  return '<button type="button" class="sc-add" data-sc-add aria-label="Add comparison stock" title="Add comparison stock" aria-haspopup="listbox">' +
   icon('plus') + '</button>';
 }

 function panel(code, settings, key) {
  if (!equity(code)) return MAPSHub.empty('Comparison is available for stocks');
  ensure();
  const id = key || 'main';
  settings.peers = settings.peers.filter(peer => peer !== code);
  views.set(id, { code, settings });
  refreshQuotes();
  const data = columns(code, settings.peers);
  const slots = Array.from({ length: totalSlots }, (_, i) => i ? settings.peers[i - 1] : code);
  const headers = slots.map((symbol, i) => {
   if (!symbol) return '<th scope="col" class="comparison-slot comparison-slot-' + i + '">' + addButton() + '</th>';
   const stock = stockBy(symbol);
   const remove = i ? '<button type="button" class="sc-remove" data-sc-remove="' + esc(symbol) +
    '" aria-label="Remove ' + esc(symbol) + '" title="Remove ' + esc(symbol) + '">' + icon('x') + '</button>' : '';
   return '<th scope="col" class="comparison-slot comparison-slot-' + i + '">' + remove + '<span class="sc-symbol" tabindex="-1" data-sc-symbol="' + esc(symbol) + '">' +
    (stock ? MAPSHub.logo(stock) : '') + '<strong>' + esc(symbol) + '</strong></span></th>';
  }).join('');
  const body = groups.map(([group, rows], i) => {
   const open = !settings.collapsed.has(i);
   const section = '<tr class="sc-section"><th colspan="8"><button type="button" data-sc-toggle="' + i +
    '" aria-expanded="' + open + '">' + group + icon(open ? 'chevron-up' : 'chevron-down') + '</button></th></tr>';
   return section + (open ? rows.map(([metric, label, unit]) => {
    const cells = Array.from({ length: 7 }, (_, j) => {
     const slot = j - 2;
     if (slot >= 0 && !slots[slot]) return '<td class="comparison-slot comparison-slot-' + slot + '"></td>';
     return '<td' + (slot >= 0 ? ' class="comparison-slot comparison-slot-' + slot + '"' : '') +
      ' data-sc-metric="' + metric + '" data-sc-column="' + j + '">' + format(data[j]?.[metric], unit) + '</td>';
    }).join('');
    return '<tr><th scope="row">' + label + '</th>' + cells + '</tr>';
   }).join('') : '');
  }).join('');
  const selected = records?.[code];
  const groupHeader = (title, label) => '<th scope="col"' + (label ? ' title="' + esc(label) + '"' : '') +
   '>' + title + '</th>';
  return '<section class="sd-comparison" data-sc-view="' + esc(id) + '">' +
   '<div class="sc-toolbar"><span class="sc-legend">Data simulasi</span><div class="sc-search-slot"></div>' +
   (loadState === 'error' ? '<button type="button" class="btn small" data-sc-retry>Coba lagi</button>' : '') + '</div>' +
   '<div class="sc-stage"><button type="button" class="icon-btn sc-nav" data-sc-tab="-1" aria-label="Previous issuer tab">' +
   icon('chevron-left') + '</button><div class="sc-scroll" tabindex="0" role="region" aria-label="Stock comparison" data-keep-scroll="' +
   esc(id + '-comparison') + '"><table class="comparison-table" aria-label="Comparison ' + esc(code) +
   '"><thead><tr><th scope="col">Symbol</th>' + groupHeader('Industry', selected?.industry) +
   groupHeader('Sector', selected?.sector) + headers + '</tr></thead><tbody>' + body + '</tbody></table></div>' +
   '<button type="button" class="icon-btn sc-nav" data-sc-tab="1" aria-label="Next issuer tab">' + icon('chevron-right') +
   '</button></div><button type="button" class="sc-scroll-more icon-btn" data-sc-scroll aria-label="Scroll comparison down">' +
   icon('chevron-down') + '</button></section>';
 }

 const units = new Map(metrics.map(([metric,, unit]) => [metric, unit]));
 function refresh() {
  const panels = document.querySelectorAll('.sd-comparison');
  if (!records || !panels.length) return;
  refreshQuotes();
  for (const panel of panels) {
   const { code, settings } = views.get(panel.dataset.scView);
   const data = columns(code, settings.peers);
   for (const cell of panel.querySelectorAll('[data-sc-metric]')) {
    const { scMetric, scColumn } = cell.dataset;
    const html = format(data[scColumn]?.[scMetric], units.get(scMetric));
    if (cell.innerHTML !== html) cell.innerHTML = html;
   }
  }
 }

 document.addEventListener('click', event => {
  const button = event.target.closest('button');
  const root = button?.closest('.sd-comparison');
  if (!root) return;
  const id = root.dataset.scView;
  const { code, settings } = views.get(id);
  const { scAdd, scRemove, scToggle, scTab, scRetry, scScroll } = button.dataset;
  const redraw = selector => {
   MAPSHub.rerender();
   document.querySelector('[data-sc-view="' + CSS.escape(id) + '"] ' + selector)?.focus({preventScroll:true});
  };
  if (scAdd !== undefined) {
   MAPSStockPicker.open({
    slot: root.querySelector('.sc-search-slot'), label: 'Search comparison stocks',
    placeholder: 'Search stocks', getCode: () => '', getRecent: () => settings.recent,
    setRecent: list => { settings.recent = list; }, restore: () => '',
    filter: stock => stock.code !== code && !settings.peers.includes(stock.code) && equity(stock.code),
    onSelect: (symbol, remember) => {
     if (settings.peers.length >= totalSlots - 1) return;
     settings.peers.push(symbol);
     remember();
     redraw('[data-sc-symbol="' + CSS.escape(symbol) + '"]');
    }
   });
  } else if (scRemove) {
   settings.peers = settings.peers.filter(peer => peer !== scRemove);
   redraw('[data-sc-add]');
  } else if (scToggle !== undefined) {
   const i = Number(scToggle);
   if (settings.collapsed.has(i)) settings.collapsed.delete(i);
   else settings.collapsed.add(i);
   redraw('[data-sc-toggle="' + i + '"]');
  } else if (scTab) {
   const tablist = root.closest('.sd-detail-content').previousElementSibling.querySelector('.sd-tabs');
   const tabs = [...tablist.querySelectorAll('[role="tab"]')];
   const next = tabs[tabs.findIndex(tab => tab.getAttribute('aria-selected') === 'true') + Number(scTab)];
   if (next) {
    const key = tablist.dataset.keepScroll;
    const symbol = next.dataset.value;
    next.click();
    const updated = document.querySelector('[data-keep-scroll="' + CSS.escape(key) + '"] [data-value="' + CSS.escape(symbol) + '"]');
    updated?.focus({preventScroll:true});
    updated?.scrollIntoView({block:'nearest',inline:'nearest'});
   }
  } else if (scScroll !== undefined) {
   const scroll = root.querySelector('.sc-scroll');
   scroll.scrollBy({ top: scroll.clientHeight * .8 });
  } else if (scRetry !== undefined) {
   loadState = null;
   ensure();
   MAPSHub.rerender();
  }
 });

 window.MAPSStockComparison = { view, panel, refresh };
})();
