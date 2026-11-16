'use strict';
/*
 * Rule Screener (reference: mapping-fitur-screener-desktop.md, SC01–SC14).
 * Built on a metric registry + rule evaluator: presets, the builder, Add Metrics and
 * the results grid all read the same metric definitions. Rules are combined with AND.
 * Universes are stored as references (index:LQ45, sector:Banking, watchlist:<id>) and
 * resolved when Screen runs. Metric values are deterministic demo data.
 */
(() => {
  const H = window.MAPSHub;
  const { compact, signedPct, tone, rand } = H;
  const KEY = 'maps-rule-screeners-v1';

  // ---------- metric registry ----------
  const closes = s => H.closes(s.code);
  const ret = (s, n) => { const c = closes(s); return (c.at(-1) / c[c.length - 1 - n] - 1) * 100; };
  const ma = (s, n) => { const c = closes(s).slice(-n); return c.reduce((t, x) => t + x, 0) / c.length; };
  function rsi(s, n = 14) { const c = closes(s).slice(-n - 1); let g = 0, l = 0; for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1]; d > 0 ? g += d : l -= d; } return l === 0 ? 100 : 100 - 100 / (1 + g / l); }
  const cap = s => magnitude(s.cap);
  const netIncome = s => s.pe ? cap(s) / s.pe : cap(s) * rand('ni' + s.code, -0.03, 0.01);
  const M = (id, label, group, unit, freshness, get) => ({ id, label, group, unit, freshness, get });
  const METRICS = [
    M('mcap', 'Market Cap', 'Size', 'IDR', 'market', cap),
    M('shares', 'Shares Outstanding', 'Size', 'sh', 'fundamental', s => cap(s) / s.price),
    M('pe', 'Current PE Ratio (TTM)', 'Valuation', 'x', 'market', s => s.pe ?? null),
    M('pbv', 'Current Price to Book Value', 'Valuation', 'x', 'market', s => s.pb ?? null),
    M('ey', 'Earnings Yield TTM', 'Valuation', '%', 'market', s => s.pe ? 100 / s.pe : null),
    M('ps', 'Current Price to Sales TTM', 'Valuation', 'x', 'market', s => rand('ps' + s.code, 0.4, 6)),
    M('evebit', 'EV to EBIT TTM', 'Valuation', 'x', 'market', s => rand('ev' + s.code, 3, 25)),
    M('peband', 'PE Standard Deviation Band', 'Valuation', 'σ', 'fundamental', s => rand('pb' + s.code, -2.2, 2.2)),
    M('fscore', 'Piotroski F-Score', 'Valuation', '', 'fundamental', s => H.hash('f' + s.code) % 10),
    M('upside', 'Consensus Target Upside', 'Analyst Consensus', '%', 'fundamental', s => rand('up' + s.code, -15, 45)),
    M('dy', 'Dividend Yield', 'Dividend', '%', 'market', s => rand('dy' + s.code, 0, 7)),
    M('payout', 'Dividend Payout Ratio', 'Dividend', '%', 'fundamental', s => rand('po' + s.code, 0, 90)),
    M('price', 'Price', 'Technical', 'IDR', 'market', s => s.price),
    M('chg', 'Price Change 1D', 'Technical', '%', 'market', s => pct(s)),
    M('vol', 'Volume', 'Technical', 'sh', 'market', s => s.volumeRaw ?? magnitude(s.volume)),
    M('val', 'Value', 'Technical', 'IDR', 'market', s => s.valueRaw ?? magnitude(s.value)),
    M('ma20', 'Price MA 20', 'Technical', 'IDR', 'market', s => ma(s, 20)),
    M('ma50', 'Price MA 50', 'Technical', 'IDR', 'market', s => ma(s, 50)),
    M('vsma20', 'Price vs MA 20', 'Technical', '%', 'market', s => (s.price / ma(s, 20) - 1) * 100),
    M('rsi', 'RSI 14', 'Technical', '', 'market', s => rsi(s)),
    M('hi52', 'Distance to 52W High', 'Technical', '%', 'market', s => (s.price / Math.max(...closes(s)) - 1) * 100),
    M('nf', 'Net Foreign 1D', 'Bandarmology', 'IDR', 'market', s => rand('nf' + s.code, -2.5e11, 2.5e11)),
    M('acc', 'Top-5 Broker Accumulation', 'Bandarmology', '%', 'market', s => { const d = H.periodRange('Latest').days; const t = H.brokers.map(b => H.aggregate(b.code, s.code, d, {})); const tot = t.reduce((x, a) => x + a.bVal, 0) || 1; const tb = [...t].sort((a, b) => b.bVal - a.bVal).slice(0, 5).reduce((x, a) => x + a.bVal, 0); const ts = [...t].sort((a, b) => b.sVal - a.sVal).slice(0, 5).reduce((x, a) => x + a.sVal, 0); return (tb - ts) / tot * 100; }),
    M('r1w', 'Price Return 1W', 'Price Performance', '%', 'market', s => ret(s, 5)),
    M('r1m', 'Price Return 1M', 'Price Performance', '%', 'market', s => ret(s, 21)),
    M('r3m', 'Price Return 3M', 'Price Performance', '%', 'market', s => ret(s, 63)),
    M('r1y', 'Price Return 1Y', 'Price Performance', '%', 'market', s => ret(s, 249)),
    M('roe', 'Return on Equity (TTM)', 'Profitability', '%', 'fundamental', s => s.roe ?? null),
    M('roe5', 'Average RoE 5 yr', 'Profitability', '%', 'fundamental', s => s.roe == null ? null : s.roe + rand('r5' + s.code, -4, 3)),
    M('npm', 'Net Profit Margin', 'Profitability', '%', 'fundamental', s => rand('npm' + s.code, -5, 35)),
    M('roa', 'Return on Assets (TTM)', 'Management Effectiveness', '%', 'fundamental', s => s.roe == null ? null : s.roe * rand('roa' + s.code, 0.15, 0.6)),
    M('roce5', 'Average RoCE 5 yr', 'Management Effectiveness', '%', 'fundamental', s => rand('rc' + s.code, 2, 28)),
    M('epsr', 'EPS Rating', 'Ranking', '', 'fundamental', s => 1 + H.hash('eps' + s.code) % 99),
    M('epsstreak', 'EPS Growth Streak', 'Ranking', 'yr', 'fundamental', s => H.hash('st' + s.code) % 7),
    M('rev', 'Revenue TTM', 'Income Statement', 'IDR', 'fundamental', s => Math.abs(netIncome(s)) / (rand('npm' + s.code, 3, 35) / 100)),
    M('ni', 'Net Income TTM', 'Income Statement', 'IDR', 'fundamental', netIncome),
    M('bv', 'Book Value Quarter', 'Balance Sheet', 'IDR', 'fundamental', s => s.pb ? cap(s) / s.pb : null),
    M('ltd', 'Long-term Debt Quarter', 'Balance Sheet', 'IDR', 'fundamental', s => cap(s) * rand('ltd' + s.code, 0, 0.4)),
    M('fcf', 'Free Cash Flow TTM', 'Cash Flow', 'IDR', 'fundamental', s => netIncome(s) * rand('fcf' + s.code, -0.4, 1.3)),
    M('volspike', 'Volume vs 20D Average', 'New Feature (Beta)', 'x', 'market', s => rand('vs' + s.code, 0.4, 3.2)),
    M('der', 'Debt to Equity', 'Solvency', 'x', 'fundamental', s => rand('der' + s.code, 0, 2.5)),
    M('cr', 'Current Ratio', 'Solvency', 'x', 'fundamental', s => rand('cr' + s.code, 0.6, 3.5))
  ];
  const GROUPS = [...new Set(METRICS.map(m => m.group))];
  const metric = id => METRICS.find(m => m.id === id);
  const valueOf = (s, id) => { const m = metric(id); if (!m) return null; const x = m.get(s); return Number.isFinite(x) ? x : null; };
  const show = (id, x) => { if (x === null || x === undefined) return '-'; const m = metric(id); if (m.unit === 'IDR' || m.unit === 'sh') return compact(x); if (m.unit === '%') return fmt(x, 2) + '%'; if (m.unit === 'x') return fmt(x, 2) + 'x'; return fmt(x, m.unit === 'σ' ? 2 : 0); };
  const OPS = { '>': (a, b) => a > b, '>=': (a, b) => a >= b, '<': (a, b) => a < b, '<=': (a, b) => a <= b, '=': (a, b) => Math.abs(a - b) < 1e-9 };

  // ---------- universes ----------
  const byCap = [...stocks].sort((a, b) => cap(b) - cap(a));
  const INDEXES = { IHSG: () => stocks, LQ45: () => byCap.slice(0, 45), IDX30: () => byCap.slice(0, 30), IDX80: () => byCap.slice(0, 80), JII: () => stocks.filter(s => s.sector !== 'Banking' && H.hash('syr' + s.code) % 3), ISSI: () => stocks.filter(s => s.sector !== 'Banking'), 'SRI-KEHATI': () => byCap.filter(s => H.hash('sri' + s.code) % 2).slice(0, 25) };
  function universeList(ref) {
    const [type, key] = ref.split(':');
    if (type === 'index') return (INDEXES[key] || INDEXES.IHSG)();
    if (type === 'sector') return stocks.filter(s => s.sector === key);
    if (type === 'watchlist') { const codes = window.MAPSWatchlists?.codesFor(key) || []; return stocks.filter(s => codes.includes(s.code)); }
    return stocks;
  }
  const universeLabel = ref => { const [type, key] = ref.split(':'); return type === 'watchlist' ? (window.MAPSWatchlists?.lists().find(l => l.id === key)?.name || 'Watchlist') : key; };

  // ---------- presets ----------
  const B = (m, op, value) => ({ kind: 'basic', metric: m, op, value });
  const R = (m, op, mult, m2) => ({ kind: 'ratio', metric: m, op, mult, metric2: m2 });
  const P = (id, category, name, description, rules, columns = []) => ({ id, category, name, description, universe: 'index:IHSG', rules, columns, preset: true });
  const PRESETS = [
    P('buffett', 'Guru Screener', 'Buffettology Sustainable Growth', 'Quality business, growing profit and low debt.', [B('roe5', '>=', 12), B('epsstreak', '>=', 2), B('fcf', '>', 0), R('ltd', '<=', 5, 'ni'), B('ey', '>', 4)], ['roce5', 'vol', 'bv']),
    P('magic', 'Guru Screener', "Greenblatt's Magic Formula", 'Cheap valuation with efficient use of capital and enough size.', [B('ey', '>=', 6), B('roce5', '>=', 12), B('mcap', '>=', 5e12)]),
    P('titans', 'Guru Screener', 'Tiny Titans', 'Low price-to-sales, positive momentum and smaller companies.', [B('ps', '<=', 2), B('r3m', '>', 0), B('mcap', '<=', 1.5e14)]),
    P('valmom', 'Guru Screener', 'Value Momentum', 'Growing earnings, reasonable valuation and positive momentum.', [B('epsstreak', '>=', 1), B('pe', '<=', 18), B('r1m', '>', 0)]),
    P('pricemom', 'Guru Screener', 'Price Momentum', 'Outperforming over several horizons with room to rebound.', [B('r1m', '>', 0), B('r3m', '>', 0), B('vsma20', '>', 0)]),
    P('topcap', 'Popular', 'Top Market Cap', 'The largest companies by market capitalisation.', [B('mcap', '>=', 1e14)]),
    P('liquid', 'Popular', 'Most Liquid', 'Highest daily traded value.', [B('val', '>=', 1e11)]),
    P('pemean', 'Valuation', 'PE Below Mean', 'PE trading below its historical mean band.', [B('peband', '<', 0), B('pe', '>', 0)]),
    P('lowpbv', 'Valuation', 'Low PBV', 'Price to book under 1.5x with positive ROE.', [B('pbv', '<=', 1.5), B('roe', '>', 0)]),
    P('cheapbig', 'Valuation', 'Cheap Big Caps', 'Large caps with PE under 12x and ROE over 10%.', [B('mcap', '>=', 1e14), B('pe', '<=', 12), B('roe', '>=', 10)]),
    P('breakout', 'Technical', 'High Volume Breakout', 'Price above MA 20 with volume above its average.', [B('vsma20', '>', 0), B('volspike', '>=', 1.5)]),
    P('ma20', 'Technical', 'Price Breakout MA20 Today', 'Price closed above its 20-day moving average.', [R('price', '>', 1, 'ma20'), B('chg', '>', 0)]),
    P('near52', 'Technical', 'Almost Break Out 52W High', 'Within 5% of the 52-week high.', [B('hi52', '>=', -5)]),
    P('oversold', 'Technical', 'Potential Reversal on Bearish Trend', 'RSI under 35 after a falling month.', [B('rsi', '<=', 35), B('r1m', '<', 0)]),
    P('divhigh', 'Dividend', 'High Dividend Yield', 'Dividend yield above 4% with sustainable payout.', [B('dy', '>=', 4), B('payout', '<=', 80)]),
    P('solid', 'Fundamental', 'Solid Balance Sheet', 'Low leverage, healthy liquidity and profits.', [B('der', '<=', 1), B('cr', '>=', 1.2), B('ni', '>', 0)]),
    P('bandaracc', 'Bandarmology', 'Broker Accumulation', 'Top-5 brokers bought more than they sold today.', [B('acc', '>', 5)]),
    P('foreignin', 'Bandarmology', 'Foreign Inflow', 'Net foreign buying today.', [B('nf', '>', 0)]),
    P('overview', 'Overview', 'Profitable & Liquid', 'A quick first look: profitable and actively traded.', [B('ni', '>', 0), B('val', '>=', 3e10)])
  ];
  const CATEGORIES = [['Guru Screener', 'Cari saham ala investor terkenal'], ['Popular', 'Saham favorit investor'], ['Valuation', 'Saham dengan valuasi murah'], ['Technical', 'Ikuti pergerakan harga dan volume'], ['Dividend', 'Saham rajin bagi dividen'], ['Fundamental', 'Saham dengan bisnis yang solid'], ['Bandarmology', 'Cari dan ikuti pergerakan bandar'], ['Overview', 'Lihat-lihat dulu aja sekilas']];

  // ---------- persistence & state ----------
  let store = { saved: [], favorites: [] };
  try { const x = JSON.parse(localStorage.getItem(KEY) || 'null'); if (x && Array.isArray(x.saved)) store = x; } catch { /* ignore */ }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { toast('Screeners could not be saved in this browser.'); } };
  const ui = { tab: 'Preset', open: new Set(['Guru Screener']), selected: 'buffett', mode: 'view', draft: null, result: null, ranHash: '', sort: null, selecting: false, picked: new Set(), extraCols: {} };
  const all = () => [...PRESETS, ...store.saved];
  const find = id => all().find(x => x.id === id);
  const hashOf = d => JSON.stringify([d.universe, d.rules]);

  function validRule(r) { return metric(r.metric) && OPS[r.op] && (r.kind === 'basic' ? Number.isFinite(Number(r.value)) && r.value !== '' : metric(r.metric2) && Number.isFinite(Number(r.mult)) && r.mult !== ''); }
  function execute(def) {
    const list = universeList(def.universe);
    const rows = list.filter(s => def.rules.every(r => {
      const a = valueOf(s, r.metric); if (a === null) return false; // null never passes a rule
      const b = r.kind === 'basic' ? Number(r.value) : (valueOf(s, r.metric2) === null ? null : Number(r.mult) * valueOf(s, r.metric2));
      return b !== null && OPS[r.op](a, b);
    }));
    return { rows, universeSize: list.length, ranAt: new Date(), hash: hashOf(def) };
  }
  function current() { return ui.mode === 'edit' ? ui.draft : find(ui.selected); }
  function ensureResult() { const d = current(); if (!d) return; if (ui.mode === 'view' && (!ui.result || ui.result.id !== d.id)) { ui.result = { ...execute(d), id: d.id }; ui.sort = null; } }

  // ---------- render ----------
  const ruleText = r => r.kind === 'basic' ? `${metric(r.metric)?.label} ${r.op} ${r.value}` : `${metric(r.metric)?.label} ${r.op} ${r.mult} × ${metric(r.metric2)?.label}`;
  function catalogPanel() {
    const favs = all().filter(d => store.favorites.includes(d.id));
    const item = d => `<li class="${ui.selected === d.id && ui.mode === 'view' ? 'active' : ''}"><button class="sr-item" data-sr-open="${d.id}"><strong>${esc(d.name)}</strong>${d.description ? `<small>${esc(d.description)}</small>` : ''}</button><button class="icon-btn small ${store.favorites.includes(d.id) ? 'is-on' : ''}" data-sr-fav="${d.id}" aria-pressed="${store.favorites.includes(d.id)}" aria-label="${store.favorites.includes(d.id) ? 'Remove from' : 'Add to'} Favorite">${icon('star')}</button>${d.preset ? '' : `<button class="icon-btn small" data-sr-delete="${d.id}" aria-label="Delete ${esc(d.name)}">${icon('trash-2')}</button>`}</li>`;
    let body;
    if (ui.tab === 'Preset') body = CATEGORIES.map(([c, desc]) => { const open = ui.open.has(c), list = PRESETS.filter(p => p.category === c); return `<div class="sr-cat"><button class="sr-cat-head" data-sr-cat="${c}" aria-expanded="${open}">${icon(open ? 'chevron-down' : 'chevron-right')}<span><strong>${c}</strong><small>${desc}</small></span><span class="tag">${list.length}</span></button>${open ? `<ul>${list.map(item).join('')}</ul>` : ''}</div>`; }).join('');
    else if (ui.tab === 'Favorite') body = favs.length ? `<ul>${favs.map(item).join('')}</ul>` : H.empty('No favorites yet', 'Star a screener to keep it here.', 'star');
    else body = store.saved.length ? `<ul>${store.saved.map(item).join('')}</ul>` : H.empty('No saved screeners', 'Create a screener or edit a preset, then Save Screener.', 'bookmark');
    return `<aside class="panel sr-catalog"><div class="tabs hub-tabs">${['Preset', 'Favorite', 'Saved'].map(t => `<button class="tab ${ui.tab === t ? 'active' : ''}" data-sr-tab="${t}">${t}${t === 'Saved' ? ` <span class="tag">${store.saved.length}</span>` : ''}</button>`).join('')}</div><div class="sr-cat-body" data-keep-scroll="sr-cat">${body}</div><div class="sr-create"><button class="btn orange full" data-sr-create>${icon('plus')}Create Screener</button></div></aside>`;
  }
  function metricButton(attr, id) { const m = metric(id); return `<button class="btn small sr-metric" ${attr}>${m ? esc(m.label) : 'Financial Metric'}${icon('chevron-down')}</button>`; }
  function builder() {
    const d = ui.draft, valid = d.rules.length && d.rules.every(validRule), stale = ui.result && ui.result.hash !== hashOf(d);
    const rows = d.rules.map((r, i) => `<div class="sr-rule"><span class="sr-rule-n">${i + 1}</span>${metricButton(`data-sr-pick="${i}:metric"`, r.metric)}<select data-sr-rule="${i}:op" aria-label="Rule ${i + 1} operator">${Object.keys(OPS).map(o => `<option ${o === r.op ? 'selected' : ''}>${o}</option>`).join('')}</select>${r.kind === 'basic' ? `<input type="number" step="any" data-sr-rule="${i}:value" value="${esc(r.value)}" placeholder="Value" aria-label="Rule ${i + 1} value"><span class="sr-unit">${metric(r.metric)?.unit || ''}</span>` : `<input type="number" step="any" data-sr-rule="${i}:mult" value="${esc(r.mult)}" aria-label="Rule ${i + 1} multiplier" class="sr-mult"><span>×</span>${metricButton(`data-sr-pick="${i}:metric2"`, r.metric2)}`}<button class="icon-btn small" data-sr-remove="${i}" aria-label="Remove rule ${i + 1}">${icon('minus-circle')}</button></div>`).join('');
    const uniTabs = ['Index', 'Sectors', 'Watchlist'];
    const [utype] = d.universe.split(':');
    const uniOptions = ui.uniTab === 'Sectors' ? [...new Set(stocks.map(s => s.sector))].map(x => ['sector:' + x, x]) : ui.uniTab === 'Watchlist' ? (window.MAPSWatchlists?.lists() || []).map(l => ['watchlist:' + l.id, l.name + ' (' + l.codes.length + ')']) : Object.keys(INDEXES).map(k => ['index:' + k, k]);
    return `<section class="panel sr-builder"><div class="sr-form">
      <div class="hub-field"><span>Nama Screener</span><input type="text" data-sr-field="name" value="${esc(d.name)}" maxlength="60" aria-label="Screener name"></div>
      <div class="hub-field"><span>Description</span><textarea data-sr-field="description" rows="2" aria-label="Description">${esc(d.description || '')}</textarea></div>
      <div class="hub-field"><span>Stock Universe · ${universeLabel(d.universe)} (${universeList(d.universe).length} stocks)</span><div class="hub-seg">${uniTabs.map(t => `<button data-sr-unitab="${t}" class="${(ui.uniTab || (utype === 'sector' ? 'Sectors' : utype === 'watchlist' ? 'Watchlist' : 'Index')) === t ? 'active' : ''}">${t}</button>`).join('')}</div><select data-sr-universe aria-label="Stock universe">${uniOptions.map(([ref, label]) => `<option value="${esc(ref)}" ${ref === d.universe ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select></div>
      <div class="hub-field"><span>Rules · all must pass (AND)</span></div><div class="sr-rules">${rows || '<p class="hub-note">No rules yet. Add a Basic Ratio or compare two metrics.</p>'}</div>
      <div class="hub-row"><button class="btn small" data-sr-add="basic">${icon('plus')}Basic Ratio</button><button class="btn small" data-sr-add="ratio">${icon('plus')}Ratio VS Ratio</button></div></div>
      <div class="sr-actions">${stale ? `<span class="tag demo">Rules changed · results are stale</span>` : ''}<div class="grow"></div><button class="btn" data-sr-cancel>Cancel</button><button class="btn" data-sr-save ${valid ? '' : 'disabled'}>Save Screener</button><button class="btn primary" data-sr-screen ${valid ? '' : 'disabled'}>${icon('play')}Screen</button></div></section>`;
  }
  function resultsPanel() {
    const d = current(); if (!d) return '';
    const res = ui.result;
    if (!res) return `<section class="panel sr-results">${H.empty('Screener results will be displayed here', 'Add valid rules, then Screen.', 'list-filter')}</section>`;
    const cols = [...new Set([...d.rules.flatMap(r => [r.metric, r.kind === 'ratio' ? r.metric2 : null]).filter(Boolean), ...(d.columns || []), ...(ui.extraCols[d.id || '__draft'] || [])])];
    let rows = [...res.rows];
    if (ui.sort) { const { col, dir } = ui.sort; rows.sort((a, b) => { const x = col === 'symbol' ? a.code : valueOf(a, col), y = col === 'symbol' ? b.code : valueOf(b, col); if (x === null) return 1; if (y === null) return -1; return (typeof x === 'string' ? x.localeCompare(y) : x - y) * dir; }); }
    const th = (col, label) => `<th><button class="sr-sort" data-sr-sort="${col}" aria-label="Sort by ${esc(label)}">${esc(label)}${ui.sort?.col === col ? icon(ui.sort.dir > 0 ? 'arrow-up' : 'arrow-down') : icon('arrow-up-down')}</button></th>`;
    const allPicked = rows.length && rows.every(s => ui.picked.has(s.code));
    const sel = ui.selecting ? `<div class="sr-selbar"><label><input type="checkbox" data-sr-all ${allPicked ? 'checked' : ''}> Select all</label><strong>${ui.picked.size} Selected</strong><div class="grow"></div><button class="btn small" data-sr-sel-cancel>Cancel</button><button class="btn small primary" data-sr-sel-commit ${ui.picked.size ? '' : 'disabled'}>Add to Watchlist</button></div>` : '';
    const fresh = [...new Set(cols.map(c => metric(c)?.freshness))];
    return `<section class="panel sr-results"><div class="panel-header"><div class="hub-row"><h2 class="panel-title">${esc(d.name)}</h2>${ui.mode === 'view' ? `<button class="btn small" data-sr-edit>${icon('pencil')}Edit</button>` : ''}<span class="tag">${res.rows.length} of ${res.universeSize} symbols</span></div><div class="hub-row"><button class="btn small" data-sr-addmetric>${icon('columns-3')}Add Metrics</button><button class="btn small" data-sr-select ${ui.selecting ? 'disabled' : ''}>${icon('star')}Add to Watchlist</button>${ui.mode === 'view' ? `<button class="icon-btn small ${store.favorites.includes(d.id) ? 'is-on' : ''}" data-sr-fav="${d.id}" aria-label="Favorite">${icon('star')}</button>` : ''}</div></div>
      ${d.rules.length ? `<div class="sr-chips">${d.rules.map(r => `<span class="chip">${esc(ruleText(r))}</span>`).join('')}<span class="chip">Universe: ${esc(universeLabel(d.universe))}</span></div>` : ''}${sel}
      <div class="table-wrap sr-table" data-keep-scroll="sr-table">${rows.length ? `<table class="data hub-table"><thead><tr>${ui.selecting ? '<th><span class="sr-only">Select</span></th>' : ''}${th('symbol', 'Symbol')}${cols.map(c => th(c, metric(c).label)).join('')}</tr></thead><tbody>${rows.map(s => `<tr data-hub-row="${s.code}">${ui.selecting ? `<td><input type="checkbox" data-sr-pickrow="${s.code}" ${ui.picked.has(s.code) ? 'checked' : ''} aria-label="Select ${s.code}"></td>` : ''}<td>${H.symbolCell(s, `<small>${fmt(s.price)} <span class="${tone(pct(s))}">${signedPct(pct(s))}</span></small>`)}</td>${cols.map(c => { const x = valueOf(s, c); return `<td class="${metric(c).unit === '%' && /chg|r1|r3|vsma|nf|acc|upside/.test(c) ? tone(x) : ''}">${show(c, x)}</td>`; }).join('')}</tr>`).join('')}</tbody></table>` : H.empty('No stocks pass these rules', 'Loosen a threshold or widen the universe.', 'filter-x')}</div>
      <p class="hub-note sr-fresh">${fresh.includes('market') ? 'Market & technical data (price, volume, value) refresh every 15 minutes. ' : ''}${fresh.includes('fundamental') ? 'Fundamental data (revenue, net profit) refresh at end of day ~18:30 WIB. ' : ''}Ran ${res.ranAt.toLocaleTimeString('en-GB', { timeZone: 'Asia/Jakarta' })} WIB · demo values · null values never pass a rule and sort last.</p></section>`;
  }
  function view() {
    ensureResult();
    return `<div class="sr-layout">${catalogPanel()}<div class="sr-main">${ui.mode === 'edit' ? builder() : ''}${resultsPanel()}</div></div>`;
  }

  // ---------- metric picker ----------
  let pickTarget = null;
  function openPicker(target, title = 'Select Financial Metric') {
    pickTarget = target;
    modal(title, `<div class="sr-picker"><input id="sr-mq" type="search" placeholder="Search metric" aria-label="Search metric"><div class="sr-picker-grid"><nav>${GROUPS.map((g, i) => `<button data-sr-group="${g}" class="${i === 0 ? 'active' : ''}">${g}<span>${METRICS.filter(m => m.group === g).length}</span></button>`).join('')}</nav><ul id="sr-mlist">${metricItems(GROUPS[0], '')}</ul></div></div>`, '', true);
    overlay.querySelector('.modal')?.classList.add('sr-picker-modal');
    document.getElementById('sr-mq')?.focus();
  }
  function metricItems(group, q) {
    const ql = q.toLowerCase(), list = METRICS.filter(m => q ? (m.label + ' ' + m.group).toLowerCase().includes(ql) : m.group === group);
    return list.map(m => `<li><button data-sr-choose="${m.id}"><strong>${esc(m.label)}</strong><small>${m.group} · ${m.unit || 'score'} · ${m.freshness === 'market' ? '15-min' : 'end of day'}</small></button></li>`).join('') || `<li>${H.empty('No metric found')}</li>`;
  }

  // ---------- events ----------
  const rr = () => H.rerender();
  const startEdit = d => { ui.mode = 'edit'; ui.draft = structuredClone({ ...d, id: d.preset ? null : d.id, preset: false, name: d.preset ? d.name + ' (copy)' : d.name }); ui.uniTab = null; ui.selecting = false; ui.picked.clear(); };
  document.addEventListener('click', e => {
    const t = e.target, el = s => t.closest(s);
    let b;
    if ((b = el('[data-sr-tab]'))) { ui.tab = b.dataset.srTab; rr(); return; }
    if ((b = el('[data-sr-cat]'))) { const c = b.dataset.srCat; ui.open.has(c) ? ui.open.delete(c) : ui.open.add(c); rr(); return; }
    if ((b = el('[data-sr-open]'))) { ui.selected = b.dataset.srOpen; ui.mode = 'view'; ui.result = null; ui.selecting = false; ui.picked.clear(); rr(); return; }
    if ((b = el('[data-sr-fav]'))) { const id = b.dataset.srFav; store.favorites = store.favorites.includes(id) ? store.favorites.filter(x => x !== id) : [...store.favorites, id]; persist(); rr(); return; }
    if ((b = el('[data-sr-delete]'))) { const d = find(b.dataset.srDelete); modal('Delete screener?', `<p>“${esc(d.name)}” will be removed from this browser. This cannot be undone.</p>`, btn('Cancel', 'close', '') + `<button class="btn danger" data-sr-delete-ok="${d.id}">Delete</button>`); return; }
    if ((b = el('[data-sr-delete-ok]'))) { const id = b.dataset.srDeleteOk; store.saved = store.saved.filter(x => x.id !== id); store.favorites = store.favorites.filter(x => x !== id); persist(); if (ui.selected === id) { ui.selected = 'buffett'; ui.result = null; } closeModal(); rr(); return; }
    if (el('[data-sr-create]')) { ui.mode = 'edit'; ui.draft = { id: null, name: 'Untitled', description: '', universe: 'index:IHSG', rules: [], columns: [] }; ui.result = null; ui.uniTab = null; rr(); return; }
    if (el('[data-sr-edit]')) { startEdit(current()); rr(); return; }
    if (el('[data-sr-cancel]')) { ui.mode = 'view'; ui.draft = null; ui.result = null; rr(); return; }
    if ((b = el('[data-sr-add]'))) { ui.draft.rules.push(b.dataset.srAdd === 'basic' ? B('', '>', '') : R('', '<=', 1, '')); rr(); openPicker(`${ui.draft.rules.length - 1}:metric`); return; }
    if ((b = el('[data-sr-remove]'))) { ui.draft.rules.splice(Number(b.dataset.srRemove), 1); rr(); return; }
    if ((b = el('[data-sr-pick]'))) { openPicker(b.dataset.srPick); return; }
    if ((b = el('[data-sr-unitab]'))) { ui.uniTab = b.dataset.srUnitab; rr(); return; }
    if ((b = el('[data-sr-group]'))) { overlay.querySelectorAll('[data-sr-group]').forEach(x => x.classList.toggle('active', x === b)); document.getElementById('sr-mlist').innerHTML = metricItems(b.dataset.srGroup, ''); document.getElementById('sr-mq').value = ''; return; }
    if ((b = el('[data-sr-choose]'))) {
      const id = b.dataset.srChoose;
      if (pickTarget === 'column') { const d = current(); const key = d.id || '__draft'; ui.extraCols[key] = [...new Set([...(ui.extraCols[key] || []), id])]; if (ui.mode === 'edit') ui.draft.columns = [...new Set([...(ui.draft.columns || []), id])]; }
      else { const [i, k] = pickTarget.split(':'); ui.draft.rules[Number(i)][k] = id; }
      closeModal(); rr(); return;
    }
    if (el('[data-sr-screen]')) { ui.result = { ...execute(ui.draft), id: '__draft' }; ui.sort = null; rr(); return; }
    if (el('[data-sr-save]')) {
      const d = ui.draft; if (!d.name.trim()) { toast('Enter a screener name.'); return; }
      const def = { ...structuredClone(d), id: d.id || crypto.randomUUID(), preset: false };
      const i = store.saved.findIndex(x => x.id === def.id); i >= 0 ? store.saved[i] = def : store.saved.push(def);
      persist(); ui.mode = 'view'; ui.selected = def.id; ui.tab = 'Saved'; ui.result = null; ui.draft = null; rr(); toast(`Saved “${def.name}”.`); return;
    }
    if ((b = el('[data-sr-sort]'))) { const col = b.dataset.srSort; ui.sort = ui.sort?.col === col ? { col, dir: -ui.sort.dir } : { col, dir: col === 'symbol' ? 1 : -1 }; rr(); return; }
    if (el('[data-sr-addmetric]')) { openPicker('column', 'Add Metrics'); return; }
    if (el('[data-sr-select]')) { ui.selecting = true; ui.picked.clear(); rr(); return; }
    if (el('[data-sr-sel-cancel]')) { ui.selecting = false; ui.picked.clear(); rr(); return; }
    if (el('[data-sr-sel-commit]')) { const codes = [...ui.picked]; ui.selecting = false; ui.picked.clear(); rr(); window.MAPSWatchlists?.promptAdd(codes); return; }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('[data-sr-pickrow]')) { t.checked ? ui.picked.add(t.dataset.srPickrow) : ui.picked.delete(t.dataset.srPickrow); rr(); }
    if (t.matches('[data-sr-all]')) { (ui.result?.rows || []).forEach(s => t.checked ? ui.picked.add(s.code) : ui.picked.delete(s.code)); rr(); }
    if (t.matches('[data-sr-universe]')) { ui.draft.universe = t.value; rr(); }
    if (t.matches('[data-sr-rule]')) { const [i, k] = t.dataset.srRule.split(':'); ui.draft.rules[Number(i)][k] = t.value; rr(); }
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.matches('[data-sr-field]')) ui.draft[t.dataset.srField] = t.value;
    if (t.id === 'sr-mq') document.getElementById('sr-mlist').innerHTML = metricItems(null, t.value);
  });

  window.MAPSRuleScreener = { view, METRICS, execute, PRESETS };
})();
