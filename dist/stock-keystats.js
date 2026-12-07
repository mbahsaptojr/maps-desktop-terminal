'use strict';
(() => {
 const metrics = {
  net: { label: 'Net Income', keys: ['NetIncomeCommonStockholders', 'NetIncome'] },
  eps: { label: 'EPS', keys: ['BasicEPS'] },
  revenue: { label: 'Revenue', keys: ['TotalRevenue', 'OperatingRevenue'] }
 };
 const regions = [
  ['1D', 1], ['1W', 5], ['1M', 21], ['3M', 63], ['6M', 126], ['YTD', null],
  ['1Y', 250], ['3Y', 750], ['5Y', 1250], ['10Y', 2500]
 ];
 const decimal = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
 const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
 const dateFormat = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: '2-digit', timeZone: 'UTC' });
 const number = value => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null;
 const sum = numbers => numbers.length && numbers.every(n => n !== null) ? numbers.reduce((a, b) => a + b, 0) : null;
 const delta = (a, b) => a !== null && b !== null ? a - b : null;
 const divide = (a, b) => Number.isFinite(a) && Number.isFinite(b) && b !== 0 ? a / b : null;
 const multiply = (a, b) => Number.isFinite(a) && Number.isFinite(b) ? a * b : null;
 const readDate = iso => new Date(iso.slice(0, 10) + 'T00:00:00Z');
 const yearOf = period => Number(period.slice(0, 4));
 const quarterOf = period => Math.ceil(Number(period.slice(5, 7)) / 3);
 const quarterKey = period => yearOf(period) * 4 + quarterOf(period);
 const empty = '–';
 const simulation = '<span class="sp-simulation">Simulasi</span>';
 const simulatedDividend = '<span class="sp-simulation">Dividen simulasi</span>';
 const estimate = '<span title="Estimated from the recorded dividend yield">≈</span> ';
 const latest = block => block?.periods[0];
 const get = (block, period, keys) => {
  if (!period || !block) return null;
  const index = block.periods.indexOf(period);
  if (index < 0) return null;
  return keys.map(key => number(block.rows.find(row => row.key === key)?.values[index])).find(n => n !== null) ?? null;
 };
 const closing4 = (block, end, read) => {
  if (!end || !block) return null;
  const index = quarterKey(end);
  const periods = new Map(block.periods.map(period => [quarterKey(period), period]));
  return sum([0, 1, 2, 3].map(step => read(periods.get(index - step))));
 };
 const format = (n, unit, currency = 'IDR') => {
  if (!Number.isFinite(n)) return empty;
  switch (unit) {
   case '%': return decimal.format(n * 100) + '%';
   case 'days': return integer.format(n);
   case 'B': case 'cashflow': {
    const amount = integer.format((unit === 'cashflow' ? Math.abs(n) : n) / 1e9) + ' B' + (currency === 'IDR' ? '' : ' ' + currency);
    return unit === 'cashflow' && n < 0 ? '(' + amount + ')' : amount;
   }
   case 'shares': return decimal.format(n / 1e9) + ' B';
   default: return decimal.format(n) + (currency === 'IDR' ? '' : ' ' + currency);
  }
 };

 // Fictional distribution schedule for the reference issuer. No event is represented as reported.
 const sampleDividends = [
  [2025, 209, '2026-04-21', '2026-05-08'], [2025, 137, '2026-01-02', '2026-01-15'],
  [2024, 190, '2025-04-14', '2025-04-30'], [2024, 128, '2025-01-02', '2025-01-15'],
  [2023, 169, '2024-03-15', '2024-03-28'], [2023, 96, '2024-01-03', '2024-01-17'],
  [2022, 136, '2023-03-22', '2023-04-10'], [2022, 57, '2023-01-03', '2023-01-18']
 ];
 const historyFor = code => code === 'BBRI' ? sampleDividends : [];

 function model(record) {
  const reports = record.reports;
  const income = reports['income-quarterly'], annual = reports['income-annual'];
  const balance = reports['balance-quarterly'], flow = reports['cashflow-quarterly'];
  const incEnd = latest(income), balEnd = latest(balance), flowEnd = latest(flow);
  const incomeCurrency = income?.currency || annual?.currency || 'IDR';
  const balanceCurrency = balance?.currency || 'IDR';
  const cashflowCurrency = flow?.currency || 'IDR';
  const f = record.fundamental?.values || {};
  const b = (...keys) => get(balance, balEnd, keys);
  const quarterlyShares = b('OrdinarySharesNumber', 'ShareIssued');
  const shares = [quarterlyShares, divide(number(f['Kapitalisasi Pasar (IDR)']), number(f['Harga (IDR)']))].find(n => n > 0) ?? null;
  const at = (period, key) => get(income, period, metrics[key].keys) ??
   (key === 'eps' ? divide(get(income, period, metrics.net.keys),
    get(income, period, ['BasicAverageShares']) ?? get(balance, period, ['OrdinarySharesNumber', 'ShareIssued'])) : null);
  const ttm = (...keys) => closing4(income, incEnd, period => get(income, period, keys));
  const cashTtm = (...keys) => closing4(flow, flowEnd, period => get(flow, period, keys));
  const snapshotTTM = Object.fromEntries(Object.entries({
   net: 'Laba Bersih TTM (IDR)', eps: 'EPS TTM (IDR)', revenue: 'Pendapatan TTM (IDR)'
  }).map(([key, label]) => [key, incomeCurrency === 'IDR' ? number(f[label]) : null]));
  const year = incEnd ? yearOf(incEnd) : annual?.periods[0] ? yearOf(annual.periods[0]) : 2026;
  const history = historyFor(record.code);
  const dividends = new Map();
  for (const [bookYear, amount] of history) dividends.set(bookYear, (dividends.get(bookYear) || 0) + amount);
  const annualData = Array.from({ length: 10 }, (_, i) => {
   const y = year - i;
   const slots = Array.from({ length: 4 }, (_, q) => income?.periods.find(p => yearOf(p) === y && quarterOf(p) === q + 1));
   const end = slots.findLast(Boolean);
   const annualPeriod = annual?.periods.find(period => yearOf(period) === y);
   const annualValues = Object.fromEntries(Object.entries(metrics).map(([key, entry]) => {
    const quarters = slots.map(period => at(period, key));
    const reported = quarters.filter(n => n !== null);
    const fromAnnual = annual?.currency === incomeCurrency ? get(annual, annualPeriod, entry.keys) : null;
    const annualised = fromAnnual ?? (reported.length ? sum(reported) * 4 / reported.length : null);
    const trailing = fromAnnual ?? closing4(income, end, period => at(period, key)) ?? (i === 0 ? snapshotTTM[key] : null);
    return [key, { quarters, annualised, trailing }];
   }));
   return { y, ...annualValues, dividend: dividends.get(y) ?? null, end };
  });
  const referenceQuote = number(f['Harga (IDR)']);
  const referenceYield = number(f['Dividend Yield (%)']);
  const dividend = history.length ? dividends.get(history[0][0]) : referenceYield > 0 && referenceQuote > 0 ? referenceYield * referenceQuote : null;

  const netIncome = annualData[0].net.trailing;
  const statementRevenue = ttm(...metrics.revenue.keys);
  const revenue = annualData[0].revenue.trailing;
  const operating = cashTtm('OperatingCashFlow', 'CashFlowsfromusedinOperatingActivitiesDirect');
  const capexOriginal = cashTtm('CapitalExpenditure');
  const capex = capexOriginal === null ? null : -Math.abs(capexOriginal);
  const fcf = sum([operating, capex]) ?? cashTtm('FreeCashFlow');
  const cash = b('CashAndCashEquivalents', 'CashCashEquivalentsAndShortTermInvestments', 'CashFinancial');
  const assets = b('TotalAssets'), liabilities = b('TotalLiabilitiesNetMinorityInterest', 'TotalLiabilities');
  const commonEquity = b('CommonStockEquity', 'StockholdersEquity');
  const currentAssets = b('CurrentAssets'), currentLiabilities = b('CurrentLiabilities');
  const debt = b('TotalDebt');
  const financial = /bank|insurance|financial services|perbankan|asuransi/i.test(
   [record.profile?.industry, record.profile?.sector, f.Industri, record.market?.values?.Sektor].join(' '));
  const ebit = ttm('EBIT', 'OperatingIncome');
  const ebitda = ttm('EBITDA') ?? sum([ebit, ttm('ReconciledDepreciation', 'DepreciationAndAmortizationInIncomeStatement')]);
  const ebitAligned = incomeCurrency === balanceCurrency && incEnd === balEnd;
  const taxRate = divide(ttm('TaxProvision'), ttm('PretaxIncome'));
  const revQ = get(income, incEnd, metrics.revenue.keys);
  const costQ = get(income, incEnd, ['CostOfRevenue']);
  const quarterCost = costQ !== null ? Math.abs(costQ) : null;
  const dso = ebitAligned && !financial ? divide(multiply(90, b('AccountsReceivable')), revQ) : null;
  const dio = ebitAligned && !financial ? divide(multiply(90, b('Inventory')), quarterCost) : null;
  const dpo = ebitAligned && !financial ? divide(multiply(90, b('AccountsPayable')), quarterCost) : null;

  return {
   code: record.code, annualData, incomeCurrency, balanceCurrency, cashflowCurrency, shares, history, dividend,
   reportEnd: incEnd, latestYear: year,
   eps: annualData[0].eps.trailing,
   annualEps: annualData[0].eps.annualised,
   revenue, netIncome, ebitda, cash, assets, liabilities, commonEquity, debt, operating, capex, fcf,
   gross: ttm('GrossProfit') ?? delta(statementRevenue, ttm('CostOfRevenue')),
   investing: cashTtm('InvestingCashFlow', 'CashFlowFromContinuingInvestingActivities'),
   financing: cashTtm('FinancingCashFlow', 'CashFlowFromContinuingFinancingActivities'),
   workingCapital: financial ? null : delta(currentAssets, currentLiabilities),
   totalEquity: b('TotalEquityGrossMinorityInterest') ?? delta(assets, liabilities),
   freeFloat: number(f['Free Float (%)']),
   forwardEps: number(f['Forward EPS (IDR)']),
   currentRatio: financial ? null : divide(currentAssets, currentLiabilities),
   quickRatio: financial ? null : divide(delta(currentAssets, b('Inventory')), currentLiabilities),
   debtEquity: financial ? null : divide(debt, commonEquity),
   roa: ebitAligned ? divide(netIncome, assets) : null,
   roe: (ebitAligned ? divide(netIncome, commonEquity) : null) ?? number(f['ROE (%)']),
   roce: ebitAligned ? divide(ebit, delta(assets, currentLiabilities)) : null,
   roic: ebitAligned && taxRate >= 0 && taxRate <= 1 && taxRate !== null ?
    divide(multiply(ebit, 1 - taxRate), b('InvestedCapital')) : null,
   turnover: ebitAligned ? divide(revenue, assets) : null,
   dso, dio, dpo, cycle: sum([dso, dio, dpo === null ? null : -dpo]), receivables: divide(90, dso)
  };
 }

 function live(stats, price) {
  const cap = multiply(price, stats.shares);
  const ev = stats.balanceCurrency === 'IDR' ? sum([cap, delta(stats.debt, stats.cash)]) : null;
  const incIDR = stats.incomeCurrency === 'IDR';
  const balIDR = stats.balanceCurrency === 'IDR';
  const flowIDR = stats.cashflowCurrency === 'IDR';
  return {
   cap, ev,
   annualPe: incIDR ? divide(price, stats.annualEps) : null,
   pe: incIDR ? divide(price, stats.eps) : null, forwardPe: divide(price, stats.forwardEps),
   ps: incIDR ? divide(cap, stats.revenue) : null,
   pb: balIDR ? divide(cap, stats.commonEquity) : null,
   pCash: flowIDR ? divide(cap, stats.operating) : null,
   pFcf: flowIDR ? divide(cap, stats.fcf) : null,
   evEbitda: incIDR ? divide(ev, stats.ebitda) : null,
   yield: divide(stats.dividend, price)
  };
 }

 const valFormat = { cap: 'B', ev: 'B', yield: '%' };
 const modelCache = new WeakMap();
 const models = new Map();
 const stockFor = code => stocks.find(stock => stock.code === code);
 const span = (key, values) => '<span data-sk-live="' + key + '">' + format(values[key], valFormat[key]) + '</span>';
 const heading = (title, tag = '') => '<header><h3>' + title + '</h3>' + tag + '</header>';
 const card = (title, content, tag = '') => '<section class="sk-card">' + heading(title, tag) + content + '</section>';
 const facts = rows => '<dl class="sk-facts">' + rows.map(([label, html]) =>
  '<div><dt>' + label + '</dt><dd>' + html + '</dd></div>').join('') + '</dl>';
 const factsWith = (title, rows) => card(title, facts(rows));
 const renderFacts = (rows, currency) => rows.map(([label, n, unit]) => [label, format(n, unit, currency)]);
 const pay = (dividend, annualEPS, currency) => currency === 'IDR' && annualEPS > 0 ? divide(dividend, annualEPS) : null;

 function valuations(stats, values) {
  const rows = [
   ['Current PE Ratio (Annualised)', 'annualPe'], ['Current PE Ratio (TTM)', 'pe'],
   ['Forward PE Ratio', 'forwardPe'], ['Current Price to Sales (TTM)', 'ps'], ['Current Price to Book Value', 'pb'],
   ['Current Price To Cashflow (TTM)', 'pCash'], ['Current Price To Free Cashflow (TTM)', 'pFcf'], ['EV to EBITDA (TTM)', 'evEbitda']
  ];
  const withCurrency = (n, currency) => format(divide(n, stats.shares), '', currency);
  return factsWith('Current Valuation', rows.map(([label, key]) => [label, span(key, values)])) +
   factsWith('Per Share', [
    ['Current EPS (TTM)', format(stats.eps, '', stats.incomeCurrency)],
    ['Current EPS (Annualised)', format(stats.annualEps, '', stats.incomeCurrency)],
    ['Revenue Per Share (TTM)', withCurrency(stats.revenue, stats.incomeCurrency)],
    ['Cash Per Share (Quarter)', withCurrency(stats.cash, stats.balanceCurrency)],
    ['Current Book Value Per Share', withCurrency(stats.commonEquity, stats.balanceCurrency)],
    ['Free Cashflow Per Share (TTM)', withCurrency(stats.fcf, stats.cashflowCurrency)]
   ]) +
   factsWith('Solvency', renderFacts([
    ['Current Ratio (Quarter)', stats.currentRatio], ['Quick Ratio (Quarter)', stats.quickRatio],
    ['Debt to Equity Ratio (Quarter)', stats.debtEquity]
   ])) +
   factsWith('Management Effectiveness', renderFacts([
    ['Return on Assets (TTM)', stats.roa, '%'], ['Return on Equity (TTM)', stats.roe, '%'],
    ['Return on Capital Employed (TTM)', stats.roce, '%'], ['Return On Invested Capital (TTM)', stats.roic, '%'],
    ['Days Sales Outstanding (Quarter)', stats.dso, 'days'], ['Days Inventory (Quarter)', stats.dio, 'days'],
    ['Days Payables Outstanding (Quarter)', stats.dpo, 'days'], ['Cash Conversion Cycle (Quarter)', stats.cycle, 'days'],
    ['Receivables Turnover (Quarter)', stats.receivables], ['Asset Turnover (TTM)', stats.turnover]
   ]));
 }

 function statements(stats) {
  return factsWith('Income Statement', renderFacts([
   ['Revenue (TTM)', stats.revenue, 'B'], ['Gross Profit (TTM)', stats.gross, 'B'],
   ['EBITDA (TTM)', stats.ebitda, 'B'], ['Net Income (TTM)', stats.netIncome, 'B']
  ], stats.incomeCurrency)) + factsWith('Balance Sheet', renderFacts([
   ['Cash (Quarter)', stats.cash, 'B'], ['Total Assets (Quarter)', stats.assets, 'B'],
   ['Total Liabilities (Quarter)', stats.liabilities, 'B'], ['Working Capital (Quarter)', stats.workingCapital, 'B'],
   ['Common Equity', stats.commonEquity, 'B'], ['Total Equity', stats.totalEquity, 'B']
  ], stats.balanceCurrency)) + factsWith('Cash Flow Statement', renderFacts([
   ['Cash From Operations (TTM)', stats.operating, 'cashflow'], ['Cash From Investing (TTM)', stats.investing, 'cashflow'],
   ['Cash From Financing (TTM)', stats.financing, 'cashflow'], ['Capital expenditure (TTM)', stats.capex, 'cashflow'],
   ['Free cash flow (TTM)', stats.fcf, 'cashflow']
  ], stats.cashflowCurrency));
 }

 const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + decimal.format(Math.abs(n) * 100) + '%';
 const tone = n => n > 0 ? 'gain' : n < 0 ? 'loss' : 'flat';
 let calendar;
 function sampleCalendar() {
  const H = MAPSHub, today = H.isoDay(new Date());
  if (calendar?.today === today) return calendar;
  const trading = H.tradingDays(2501);
  const year = yearOf(today);
  const lastByYear = new Map(trading.slice(0, -1).map((day, i) => [day.getUTCFullYear(), i]));
  calendar = { today, lastByYear, ytd: trading.filter(day => day.getUTCFullYear() === year).length };
  return calendar;
 }

 function performance(stock, period, days) {
  const H = MAPSHub, current = stock.price;
  if (period === '1D') {
   return { start: stock.prev, low: Math.min(stock.liveLow ?? stock.low ?? current, current),
    high: Math.max(stock.liveHigh ?? stock.high ?? current, current), current };
  }
  const length = days ?? sampleCalendar().ytd;
  const series = H.closes(stock.code, 2501).slice(-Math.max(2, length + 1), -1);
  return { start: series[0], low: Math.min(...series, current), high: Math.max(...series, current), current };
 }
 function performanceRange(stock, period, days) {
  const { start, low, high, current } = performance(stock, period, days);
  const change = start > 0 ? current / start - 1 : 0;
  const position = high > low ? (current - low) / (high - low) * 100 : 50;
  const changeText = signed(change);
  return '<div class="sk-performance-title"><strong>' + period + '</strong> <span>(' + changeText + ')</span></div>' +
   '<div class="sk-range-limits"><span>' + integer.format(low) + '</span><span>' + integer.format(high) + '</span></div>' +
   '<div class="sk-range-bar" role="img" aria-label="' + esc(integer.format(current) + ' in ' + integer.format(low) + '–' + integer.format(high)) +
   '"><i style="left:' + position.toFixed(2) + '%"></i></div>';
 }
 function performanceCard(stock) {
  return card('Price Performance', '<div class="sk-performance">' + regions.map(([period, days]) => {
   const { start, current } = performance(stock, period, days);
   return '<div class="sk-perf-' + tone(start > 0 ? current / start - 1 : 0) + '" data-sk-performance="' + period + '">' +
    performanceRange(stock, period, days) + '</div>';
  }).join('') + '</div>', simulation);
 }

 function quarterly(stats, mode, values, key) {
  const unit = mode === 'eps' ? '' : 'B';
  const years = stats.annualData;
  const q = stats.reportEnd && quarterOf(stats.reportEnd);
  const fmt = value => format(value, unit, stats.incomeCurrency);
  const fixed = (label, read, className = '') => '<tr' + (className ? ' class="' + className + '"' : '') + '><th scope="row">' +
   label + '</th>' + years.map((row, i) => '<td>' + read(row, i) + '</td>').join('') + '</tr>';
  const dividendValue = (row, i) => {
   const amount = i === 0 ? stats.dividend : row.dividend;
   return i === 0 && amount !== null && !stats.history.length ? estimate + format(amount) : format(amount);
  };
  const dividendYield = (row, i) => {
   if (i === 0) return span('yield', values);
   if (row.dividend === null) return empty;
   const index = sampleCalendar().lastByYear.get(row.y);
   const close = MAPSHub.closes(stats.code, 2501)[index];
   return format(divide(row.dividend, close), '%');
  };
  const rows = Array.from({ length: 4 }, (_, i) => fixed('Q' + (i + 1), row => fmt(row[mode].quarters[i]))).join('') +
   fixed('Annualised', row => fmt(row[mode].annualised)) + fixed('TTM' + (q ? ' (Q' + q + ')' : ''), row => fmt(row[mode].trailing)) +
   fixed('Dividend (TTM)', dividendValue, 'sk-dividend-row') +
   fixed('Payout Ratio', (row, i) => format(pay(i === 0 ? stats.dividend : row.dividend, row.eps.annualised, stats.incomeCurrency), '%')) +
   fixed('Div Yield', dividendYield);
  const controls = '<div class="sk-quarter-controls"><div role="group" aria-label="Quarterly metric">' +
   Object.entries(metrics).map(([id, entry]) => '<button type="button" class="chip" data-sk-mode="' + id + '" aria-pressed="' +
    (mode === id) + '">' + entry.label + '</button>').join('') + '</div><div class="sk-year-arrows">' +
   [-1, 1].map(direction => '<button type="button" class="icon-btn" data-sk-years="' + direction + '" aria-label="' +
    (direction < 0 ? 'Newer years' : 'Older years') + '">' + icon(direction < 0 ? 'chevron-left' : 'chevron-right') + '</button>').join('') + '</div></div>';
  return card('Quarterly Results', controls + '<div class="sk-quarter-scroll" tabindex="0" role="region" aria-label="Quarterly results" data-keep-scroll="' +
   esc(key + '-sk-years-' + stats.code) + '"><table class="sk-table"><thead><tr><th scope="col">Period</th>' +
    years.map(({y}) => '<th scope="col">' + y + '</th>').join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div>' + facts([
     ['Market Cap', span('cap', values)], ['Enterprise Value', span('ev', values)],
     ['Current Share Outstanding', format(stats.shares, 'shares')], ['Free Float', format(stats.freeFloat, '%')]
    ]), stats.history.length ? simulatedDividend : '');
 }

 function dividendCards(stats, values) {
  const current = stats.annualData[0];
  const asDate = iso => iso ? dateFormat.format(readDate(iso)) : empty;
  const amount = stats.dividend !== null && !stats.history.length ? estimate + format(stats.dividend) : format(stats.dividend);
  const history = stats.history.length ? '<div class="sk-history-scroll" tabindex="0" role="region" aria-label="Dividend history">' +
   '<table class="sk-table"><thead><tr><th scope="col">Period</th><th scope="col">Dividend</th><th scope="col">Ex-Date</th><th scope="col">Pay Date</th></tr></thead><tbody>' +
   stats.history.map(([year, amount, ex, paid]) => '<tr><th scope="row">' + year + '</th><td>' + format(amount) +
    '</td><td>' + asDate(ex) + '</td><td>' + asDate(paid) + '</td></tr>').join('') +
   '</tbody></table></div><button type="button" class="icon-btn sk-history-more" data-sk-history aria-label="Show older dividends">' +
   icon('chevron-down') + '</button>' : '<p class="sk-message">No dividend history available</p>';
  return card('Dividend', facts([
   ['Dividend (TTM)', amount], ['Payout Ratio', format(pay(stats.dividend, current.eps.annualised, stats.incomeCurrency), '%')],
   ['Dividend Yield', span('yield', values)], ['Latest Dividend Ex-Date', asDate(stats.history[0]?.[2])]
  ]), stats.history.length ? simulation : '') +
   card('Dividend History', history, stats.history.length ? simulation : '');
 }

 const skeleton = () => '<div class="sk-columns" role="status" aria-label="Memuat Key Stats">' +
  Array.from({ length: 3 }, () => '<div>' + Array.from({ length: 3 }, () => '<div class="sk-loading"></div>').join('') + '</div>').join('') + '</div>';

 function panel(stock, mode, key) {
  if (MAPSInstruments.get(stock.code)) return MAPSHub.empty('Key Stats is available for stocks');
  const repo = MAPSFundamentals;
  repo.ensure(stock.code);
  const record = repo.get(stock.code), status = repo.status(stock.code);
  if (!record) {
   if (status === 'loading') return '<div class="sd-keystats">' + skeleton() + '</div>';
   if (status === 'error') return '<div class="empty" role="alert"><strong>Gagal memuat Key Stats</strong><button type="button" class="btn" data-fund-retry="' +
    esc(stock.code) + '">Coba lagi</button></div>';
   return MAPSHub.empty('Key Stats data is unavailable');
  }
  if (!modelCache.has(record)) modelCache.set(record, model(record));
  const stats = modelCache.get(record);
  const values = live(stats, stock.price);
  models.set(stock.code, stats);
  return '<div class="sd-keystats" data-keystats-code="' + esc(stock.code) + '"><div class="sk-columns"><div>' +
   valuations(stats, values) + '</div><div>' + quarterly(stats, mode, values, key) + dividendCards(stats, values) +
   '</div><div>' + statements(stats) + performanceCard(stock) + '</div></div></div>';
 }

 function refresh() {
  for (const panel of document.querySelectorAll('[data-keystats-code]')) {
   const code = panel.dataset.keystatsCode, stock = stockFor(code), stats = models.get(code);
   if (!stock || !stats) continue;
   const values = live(stats, stock.price);
   panel.querySelectorAll('[data-sk-live]').forEach(element => {
    const key = element.dataset.skLive;
    const text = format(values[key], valFormat[key]);
    if (element.textContent !== text) element.textContent = text;
   });
   for (const [period, days] of regions) {
    const element = panel.querySelector('[data-sk-performance="' + period + '"]');
    const { start, low, high, current } = performance(stock, period, days);
    const change = start > 0 ? current / start - 1 : 0;
    const position = high > low ? (current - low) / (high - low) * 100 : 50;
    element.className = 'sk-perf-' + tone(change);
    element.querySelector('.sk-performance-title span').textContent = '(' + signed(change) + ')';
    const limits = element.querySelectorAll('.sk-range-limits span');
    limits[0].textContent = integer.format(low);
    limits[1].textContent = integer.format(high);
    element.querySelector('.sk-range-bar').setAttribute('aria-label', integer.format(current) + ' in ' + integer.format(low) + '–' + integer.format(high));
    element.querySelector('i').style.left = position.toFixed(2) + '%';
   }
  }
 }

 window.MAPSStockKeyStats = { panel, refresh };
})();
