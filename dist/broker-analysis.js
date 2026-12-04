'use strict';
(() => {
  const H = window.MAPSHub, M = window.MAPSBrokerModel;
  const { compact, signed, signedPct, tone, rand, rng, seg, select, empty, dateFmt, PALETTE, logo } = H;
  const periods = { '1D': 'Latest', '1W': 'Last 7D', '1M': 'Last 1M', '3M': 'Last 3M', YTD: 'Year to Date', '1Y': 'Last 1Y' };
  const tabs = ['Broker Activity', 'Stock Activity', 'Broker Transaction'];
  const preferenceKey = 'maps-broker-analysis-v2', stockHistoryKey = 'maps-broker-stock-search-v1';
  function read(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch { return {}; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* session only */ }
  }
  const preferences = read(preferenceKey), stockHistory = read(stockHistoryKey);
  const heightKey = 'maps-broker-panel-heights-v1', panelHeights = read(heightKey);
  const minPanelHeight = 250, maxPanelHeight = 1200;
  function codes(value, check = H.broker) {
    const list = typeof value === 'string' ? value.split(',') : Array.isArray(value) ? value : [];
    return [...new Set(list.filter(check))];
  }
  const stockLocal = {};
  const valid = (options, value, fallback) => options.includes(value) ? value : fallback;
  const v = H.view('ba', {
    tab: tabs[0], day: '', from: '', period: 'Latest', basis: valid(['Value', 'Volume'], preferences.basis, 'Value'),
    investor: valid(H.INVESTORS, preferences.investor, 'All Investor'), market: valid(H.MARKETS, preferences.market, 'Regular'),
    net: valid(['Net', 'Gross'], preferences.net, 'Net'), broker: preferences.broker === '' || H.broker(preferences.broker) ? preferences.broker : 'YP',
    top: valid(['20', '50'], preferences.top, '20'), compare: codes(preferences.compare).slice(0, 4), transactionBroker: '', shared: false,
    activityPeers: codes(preferences.activityPeers).slice(0, 4),
    activityRange: valid(Object.keys(periods), preferences.activityRange, '1D'),
    flowRange: valid(Object.keys(periods), preferences.flowRange, '1D'),
    distributionBasis: valid(['Value', 'Volume'], preferences.distributionBasis, 'Value'),
    flowBrokers: typeof preferences.flowBrokers === 'string' ? codes(preferences.flowBrokers).slice(0, 5).join(',') : null,
    flowLocked: !!preferences.flowLocked,
    flowPrice: valid(['Line', 'Candles', 'Off'], preferences.flowPrice, 'Line'),
    brokerFilter: 'All', brokerQuery: '', pickerOpen: '', series: null, buyPage: 0, sellPage: 0,
    stock: stockHistory.selectedStock === '' || H.stockBy(stockHistory.selectedStock) ? stockHistory.selectedStock : 'BBCA',
    dailyBrokers: codes(preferences.dailyBrokers).slice(0, 5), dailyMonth: '', dailyFrom: '', dailyTo: '',
    dailyPage: 0, dailyMode: 'Daily', dailyView: 'Calendar',
    ownTab: 'Shareholders', holdScope: 'All Scripless', insiderSource: 'All', insiderAction: 'All Action', insiderFrom: '', insiderTo: '', insiderPage: 0
  });
  const savedFields = ['broker', 'top', 'compare', 'activityPeers', 'basis', 'investor', 'market', 'net', 'activityRange', 'flowRange', 'distributionBasis', 'flowPrice', 'flowLocked', 'flowBrokers', 'dailyBrokers'];
  const persist = () => write(preferenceKey, Object.fromEntries(savedFields.map(key => [key, v[key]])));
  const number = (n, dp = 0) => Number.isFinite(n) ? fmt(n, dp) : '—';
  const full = (n, dp = 0) => Number.isFinite(n) ? fmt(n, dp) : 'Unavailable';
  const valueCell = (n, unit = '', sign = false) => `<span title="${full(n)}${unit ? ' ' + unit : ''}">${sign && n > 0 ? '+' : ''}${compact(n)}</span>`;
  const avgCell = n => `<span title="${full(n, 4)}">${number(n, 2)}</span>`;
  const time = (date, seconds = false) => date.toLocaleTimeString('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', ...(seconds ? { second: '2-digit' } : {}) }) + ' WIB';
  const asDay = key => new Date(key + 'T12:00:00+07:00');
  const shiftDay = (date, step) => new Date(+date + step * 864e5);
  const tradingDay = H.isTradingDay;
  const normalizeDay = date => {
    while (!tradingDay(date)) date = shiftDay(date, -1);
    return date;
  };
  function latestDay() {
    const now = new Date(), today = asDay(H.isoDay(now));
    return normalizeDay(time(now) < '09:00' ? shiftDay(today, -1) : today);
  }
  let available;
  function firstDay() {
    const latest = latestDay();
    if (available?.latest !== +latest) available = { latest: +latest, first: demoDays(260, latest)[0] };
    return available.first;
  }
  const demoDays = H.tradingDays;
  function dayRange(start, end) {
    const days = [];
    for (let day = start; day <= end; day = shiftDay(day, 1)) if (tradingDay(day)) days.push(day);
    return days;
  }
  const activeDay = () => v.day ? asDay(v.day) : latestDay();
  const rangeLabel = days => days.length < 2 ? dateFmt(days[0] || activeDay()) : `${dateFmt(days[0])} – ${dateFmt(days.at(-1))}`;
  const scope = () => ({ investor: v.investor, market: v.market, date: H.isoDay(activeDay()), from: v.from });
  const filters = () => ({ investor: v.investor, market: v.market });
  function chartDays(range, end) {
    const start = firstDay();
    if (range === 'YTD') return dayRange(asDay(H.isoDay(end).slice(0, 4) + '-01-01'), end).filter(day => day >= start);
    if (range === '1Y') {
      const previousYear = new Date(end);
      previousYear.setUTCFullYear(end.getUTCFullYear() - 1);
      if (previousYear.getUTCMonth() !== end.getUTCMonth()) previousYear.setUTCDate(0);
      return dayRange(previousYear, end).filter(day => day >= start);
    }
    const count = { '1D': 1, '1W': 5, '1M': 21, '3M': 63 }[range];
    return demoDays(count, end).filter(day => day >= start);
  }
  const intraday = day => {
    const friday = dateFmt(day, { weekday: 'short' }) === 'Fri';
    const session = (start, end) => Array.from({ length: end - start + 1 }, (_, i) => {
      const minute = start + i;
      return `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
    });
    return [...session(540, friday ? 690 : 720), ...session(friday ? 840 : 810, 975)];
  };
  function timeline(days, single) {
    const minutes = single ? intraday(days[0]) : [];
    const labels = single ? ['Open', ...minutes] : ['Start', ...days.map(day => dateFmt(day, { day: '2-digit', month: 'short' }))];
    return { single, minutes, labels };
  }
  function chartValues(brokers, code, days, current, basis, frame) {
    const selected = [].concat(brokers);
    const cells = days.map(day => selected.length === 1 ? H.matchedBrokerCell(selected[0], code, day, current)
      : M.totals(selected.map(broker => H.matchedBrokerCell(broker, code, day, current))));
    if (!frame.single) return [0, ...M.cumulative(cells, basis)];
    const cell = cells[0];
    const random = rng(['minute', selected.join(','), code, H.isoDay(days[0])].join(':'));
    const curve = side => {
      const weights = frame.minutes.map(() => random() > .70 ? random() ** 2 : 0);
      return M.intraday(M.size(cell, side, basis), weights.length, weights);
    };
    const buy = curve('b'), sell = curve('s');
    return [0, ...buy.map((amount, i) => amount - sell[i])];
  }
  function colorsFor(cache, list) {
    const current = new Set(list.map(key => cache.get(key)).filter(Boolean));
    list.forEach(key => {
      if (cache.has(key)) return;
      const color = PALETTE.find(candidate => !current.has(candidate));
      for (const [code, assigned] of cache) if (assigned === color) cache.delete(code);
      cache.set(key, color);
      current.add(color);
    });
    return list.map(code => cache.get(code));
  }
  const activityColors = new Map(), flowColors = new Map();
  const sorts = {};
  const ordered = (rows, side, mode, key) => M.sideRows(rows, side, mode, sorts[key]);
  function sortHead(key, name, label) {
    const sort = sorts[key] || { key: 'value', direction: -1 };
    const active = sort.key === name;
    return `<th scope="col"${active ? ` aria-sort="${sort.direction === -1 ? 'descending' : 'ascending'}"` : ''}><button class="ba-sort" data-ba-sort="${key}" data-column="${name}">${label}${active ? icon(sort.direction === -1 ? 'chevron-down' : 'chevron-up') : ''}</button></th>`;
  }
  const priceText = value => number(value);
  const units = basis => basis === 'Volume' ? 'lot' : 'IDR';
  const unit = x => v.basis === 'Volume' ? compact(x) + ' lot' : compact(x);
  const stockButton = (s, broker, style = 'hub-symbol') => `<button class="${style}" data-ba-open-stock="${s.code}" data-broker="${Array.isArray(broker) ? broker.join(',') : broker}" title="${esc(s.name)} · Open Stock Activity">${style === 'hub-symbol' ? logo(s) : ''}<strong>${s.code}</strong></button>`;
  function stamp(day) {
    const latest = H.isoDay(latestDay()), now = new Date(), sameSession = H.isoDay(day) === latest && H.isoDay(now) === latest && time(now) < '16:15';
    return `${dateFmt(day)} · ${sameSession ? time(now) + ' · Provisional' : '16:15 WIB'}`;
  }
  function dateControl(day) {
    const key = H.isoDay(day), latest = H.isoDay(latestDay()), first = H.isoDay(firstDay());
    return `<div class="hub-row mk-date ba-date-nav"><button class="icon-btn" data-ba-step="-1" aria-label="Previous trading day" ${key <= first ? 'disabled' : ''}>${icon('chevron-left')}</button><label class="ba-date-field"><span class="sr-only">Transaction date</span><input type="date" data-ba-date="day" aria-label="Transaction date" value="${key}" min="${first}" max="${latest}"></label><button class="icon-btn" data-ba-step="1" aria-label="Next trading day" ${key >= latest ? 'disabled' : ''}>${icon('chevron-right')}</button></div>`;
  }
  function dateField(action, label, value, max = H.isoDay(latestDay()), min = H.isoDay(firstDay())) {
    return `<label class="ba-date-field"><span>${label}</span><input type="date" data-ba-date="${action}" value="${value}" min="${min}" max="${max}"></label>`;
  }
  const investorLabel = option => uiText(option === 'All Investor' ? 'All Investors' : option);
  function filterBar() {
    const stock = v.tab === 'Stock Activity', transaction = v.tab === 'Broker Transaction';
    return `<div class="ba-filters"><div class="hub-row ba-period">${stock ? dateField('from', 'From', v.from || H.isoDay(activeDay()), H.isoDay(activeDay())) + '<span class="ba-date-label">To</span>' : ''}${dateControl(activeDay())}</div>
      <div class="hub-row ba-filter-options">${!transaction && !stock ? seg('ba.basis', ['Value', 'Volume'], v.basis, 'aria-label="Chart unit"') : ''}
      ${select('ba.investor', H.INVESTORS, v.investor, 'Investor', investorLabel)}${select('ba.market', H.MARKETS, v.market, 'Market', orderMarketLabel)}</div></div>`;
  }
  function card(title, body, cls = '', extra = '', id = title.toLowerCase().replace(/[^a-z]+/g, '-'), titleSuffix = '') {
    const maxed = H.isMax('ba', id) && !panelWidget;
    const adjustable = !panelWidget && !maxed;
    const height = adjustable && panelHeights[id] >= minPanelHeight && panelHeights[id] <= maxPanelHeight ? panelHeights[id] : null;
    const customHeight = height ? `data-ba-height style="--ba-card-height:${Number(height)}px"` : '';
    const resize = adjustable ? `<button class="ba-height-grip" type="button" data-ba-resize="${id}"
      aria-label="Resize ${uiText(title)} height" aria-keyshortcuts="ArrowUp ArrowDown Home"
      title="Drag or use ↑ ↓ to resize. Double-click or press Home to reset."></button>` : '';
    return `<section data-ba-panel="${id}" class="panel ba-card ${cls} ${maxed ? 'is-max' : ''} ${adjustable ? 'ba-height-panel' : ''}" ${customHeight}>
      <header class="panel-header"><h2 class="panel-title">${uiText(title)}${titleSuffix}</h2><div class="hub-row">${extra}${panelWidget ? '' : H.maxButton('ba', id, title)}</div></header>
      <div class="ba-card-body" ${adjustable ? `data-keep-scroll="ba-height-${id}"` : ''} ${height ? 'tabindex="0"' : ''}>${body}</div>${resize}</section>`;
  }
  const noTrade = (title = 'No transactions for this date') => `${empty(title)}<div class="ba-empty-action"><button class="btn small" data-ba-latest>Latest trading day</button></div>`;
  let panelWidget = false, pickIndex = 0, restoringPickerFocus = false;
  const activityBrokers = () => codes([v.broker, ...v.activityPeers]).slice(0, 5);
  const selectedBrokers = () => [...new Set([v.broker, ...v.compare].filter(H.broker))].slice(0, 5);
  const destinations = kind => kind === 'flow' ? stockFlowCodes(v.stock, flowScope()).map(row => row.b.code)
    : kind === 'daily' ? dailyCodes() : kind === 'transaction' ? selectedBrokers() : kind === 'broker' ? activityBrokers() : [];
  function brokerMatches() {
    const q = v.brokerQuery.trim().toLowerCase(), excluded = destinations(v.pickerOpen);
    return H.brokers.filter(b => !excluded.includes(b.code) && (v.brokerFilter === 'All' || b.type === v.brokerFilter)
      && (!q || (b.code + ' ' + b.name).toLowerCase().includes(q)));
  }
  function brokerList() {
    const list = brokerMatches();
    pickIndex = Math.min(pickIndex, Math.max(0, list.length - 1));
    return list.map((b, i) => `<li role="option" id="ba-opt-${b.code}" aria-selected="${i === pickIndex}" class="${i === pickIndex ? 'hot' : ''}"><button type="button" tabindex="-1" data-ba-pick-broker="${b.code}"><span class="ba-radio ${b.code === v.broker ? 'on' : ''}" aria-hidden="true"></span><b>${b.code}</b><span class="ba-broker-name">${esc(b.name)}</span><small class="tag">${uiText(b.type)}</small></button></li>`).join('')
      || `<li class="ba-noresult">${empty('No broker found', 'Search by broker code or name.', 'search-x')}</li>`;
  }
  function brokerPicker(kind, chips = '', showInput = true) {
    const open = v.pickerOpen === kind, id = kind === 'broker' ? 'ba-broker-q' : 'ba-' + kind + '-q';
    const input = `<label class="pf-search ba-search">${icon('search')}<input id="${id}" data-ba-broker-input="${kind}" type="search" placeholder="${uiText('Search Broker')}" autocomplete="off" value="${open ? esc(v.brokerQuery) : ''}" role="combobox" aria-expanded="${open}" ${open ? 'aria-controls="ba-broker-list"' : ''} aria-autocomplete="list" aria-label="Search broker by code or name"></label>`;
    const pop = open ? `<div class="ba-pop"><div class="hub-row ba-pop-head"><strong>${uiText('Select Broker')}</strong><div class="hub-seg" aria-label="Broker category">${['All', 'Local', 'BUMN', 'Foreign'].map(f => `<button type="button" data-ba-bfilter="${f}" class="${f === v.brokerFilter ? 'active' : ''}" aria-pressed="${f === v.brokerFilter}">${uiText(f)}</button>`).join('')}</div></div><ul class="ba-pop-list" role="listbox" id="ba-broker-list" aria-label="Brokers">${brokerList()}</ul></div>` : '';
    const add = `<button class="btn small" data-ba-picker="${kind}" aria-expanded="${open}" ${destinations(kind).length >= 5 ? 'disabled title="Maximum 5 brokers"' : ''}>${icon('plus')}${uiText('Add broker')}</button>`;
    return `<div class="ba-picker">${chips}<div class="ba-picker-anchor">${showInput || open ? input : add}${pop}</div></div>`;
  }
  function activityAggregate(brokers, code, days) {
    const selected = [].concat(brokers);
    if (selected.length === 1) return H.matchedBrokerTotals(selected[0], code, days, filters());
    const rows = selected.map(broker => H.matchedBrokerTotals(broker, code, days, filters()));
    return { ...M.totals(rows), bFreq: rows.reduce((n, row) => n + row.bFreq, 0), sFreq: rows.reduce((n, row) => n + row.sFreq, 0) };
  }
  const rankings = (brokers, day) => stocks.map(s => ({ s, a: activityAggregate(brokers, s.code, [day]) }));
  function activityRows(day) {
    const rows = rankings(activityBrokers(), day);
    const defaults = ['b', 's'].flatMap(side => M.sideRows(rows, side, 'Net').slice(0, 3).map(row => row.s.code));
    return { rows, defaults };
  }
  function activityCodes() {
    return v.series === null && v.broker ? activityRows(activeDay()).defaults : codes(v.series, H.stockBy);
  }
  function lastSeven(brokers, code, day) {
    const bars = demoDays(7, day).map(d => {
      const value = brokers.reduce((sum, broker) => {
        const a = H.matchedBrokerCell(broker, code, d, filters());
        return sum + a.bVal - a.sVal;
      }, 0);
      return { day: d, value };
    });
    const max = Math.max(1, ...bars.map(bar => Math.abs(bar.value)));
    return `<span class="ba-spark" aria-label="Net value over the last 7 trading days">${bars.map(bar => `<i class="${tone(bar.value)}" style="--bar-height:${Math.abs(bar.value) / max * 46}%" title="${dateFmt(bar.day)} · ${signed(bar.value, 0)}"></i>`).join('')}</span>`;
  }
  function brokerActivity() {
    const brokers = activityBrokers();
    const chips = brokers.map(code => `<span class="chip ba-active-broker" title="${esc(H.broker(code).name)}">
      <i style="background:${sankeyColor(code)}" aria-hidden="true"></i><b>${code}</b>
      <button class="ba-chip-x" data-ba-activity-remove="${code}" aria-label="Remove ${code} from Broker Activity">${icon('x')}</button>
    </span>`).join('');
    const picker = `<div class="ba-activity-brokers" role="group" aria-label="Broker Activity selection">${brokerPicker('broker', chips, brokers.length < 5)}</div>`;
    if (!brokers.length) return picker + empty('Select a broker', 'Search by code or name to see its activity.', 'users');
    const day = activeDay(), { rows, defaults } = activityRows(day);
    const symbols = v.series === null ? defaults : codes(v.series, H.stockBy);
    const days = chartDays(v.activityRange, day), frame = timeline(days, v.activityRange === '1D');
    const colors = colorsFor(activityColors, symbols);
    const series = symbols.map((code, i) => ({ code, color: colors[i], values: chartValues(brokers, code, days, filters(), v.basis, frame) }));
    const legend = series.map(row => `<span class="ba-legend" tabindex="0" data-ba-highlight-series="${row.code}"><span><i style="background:${row.color}"></i>${row.code}</span><button class="ba-chip-x" data-ba-remove-series="${row.code}" aria-label="Remove ${row.code} from chart">${icon('x')}</button></span>`).join('');
    const add = symbols.length < 6 ? `<span class="ba-stock-picker" data-ba-series-slot>${MAPSStockPicker.trigger('', 'Add symbol to chart', 'data-ba-add-series')}</span>`
      : `<button class="btn small" disabled title="Maximum 6 symbols">${icon('plus')}Add symbol</button>`;
    const sideTable = side => {
      const buy = side === 'b', prefix = buy ? 'B.' : 'S.', title = buy ? 'Top Buy' : 'Top Sell', id = buy ? 'topbuy' : 'topsell';
      const list = ordered(rows, side, v.net, id), page = paginate(list, buy ? 'buyPage' : 'sellPage', 30);
      const head = ['value', 'lot', 'freq', 'avg'].map((key, i) => sortHead(id, key, prefix + ['Val', 'Lot', 'Freq', 'Avg'][i])).join('');
      const body = page.rows.map(row => {
        const { s } = row, on = symbols.includes(s.code), suspended = MAPSMarkets.isSuspended(s.code);
        return `<tr data-ba-activity-row="${s.code}" data-side="${side}" data-value="${row.value}"><td><button class="icon-btn small ${on ? 'is-on' : ''}" data-ba-series-toggle="${s.code}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Show'} ${s.code} ${on ? 'from' : 'on'} chart">${icon(on ? 'eye' : 'eye-off')}</button></td><td>${stockButton(s, brokers)}${suspended ? '<small class="tag">Suspended</small>' : ''}</td><td>${lastSeven(brokers, s.code, day)}</td><td>${valueCell(row.value)}</td><td>${valueCell(row.lot, 'lot')}</td><td>${valueCell(row.freq)}</td><td>${avgCell(row.avg)}</td><td><button class="icon-btn small" data-ba-row-menu="${s.code}" aria-haspopup="menu" aria-label="${s.code} actions">${icon('ellipsis')}</button></td></tr>`;
      }).join('');
      const table = list.length ? `<div class="table-wrap ba-rank-scroll" tabindex="0" role="region" aria-label="${title} table" data-keep-scroll="ba-${id}">
        <table class="data hub-table"><thead><tr><th><span class="sr-only">On chart</span></th><th>Stock</th><th>Last 7D</th>${head}<th><span class="sr-only">Actions</span></th></tr></thead>
        <tbody>${body}</tbody></table></div><div class="ba-rank-pagination">${page.nav}</div>`
        : noTrade('No ' + (buy ? 'buy' : 'sell') + ' activity');
      return card(title, table, 'ba-rank', '', id);
    };
    const chartBody = `<div class="ba-chart"><p class="ba-panel-note">Cumulative net ${units(v.basis)} · ${rangeLabel(days)}${frame.single ? ' · Sample intraday' : ''}</p>
      ${series.length ? H.fitChart(series, { minH: 240, labels: frame.labels, zero: true, sortTip: true, ariaLabel: 'Cumulative net by stock', format: unit, tipFormat: n => signed(n, 0) + ' ' + units(v.basis) }) : empty('No symbols selected', 'Add a symbol to compare its activity.')}</div>
      <div class="ba-legends">${legend}${add}${v.series !== null ? '<button class="btn small" data-ba-reset-series>Reset chart</button>' : ''}</div>`;
    const chart = card('Broker Activity Chart', chartBody, 'ba-chart-panel',
      seg('ba.activityRange', Object.keys(periods), v.activityRange, 'aria-label="Chart range"'), 'chart', ' · ' + brokers.join(', '));
    return `${picker}${chart}<div class="ba-table-controls hub-row">${seg('ba.net', ['Net', 'Gross'], v.net, 'aria-label="Table mode"')}<span class="ba-panel-note">${brokers.length > 1 ? 'Combined transactions' : 'Transactions'} · ${stamp(day)}</span></div><div class="ba-two ${H.anyMax('ba') ? 'hub-maxed' : ''}">${sideTable('b')}${sideTable('s')}</div>`;
  }

  function openStockSearch(add) {
    const mode = add ? 'series' : 'stock';
    const slot = app.querySelector(add ? '[data-ba-series-slot]' : '[data-ba-stock-slot]');
    const attr = add ? 'data-ba-add-series' : 'data-ba-stock-search', label = add ? 'Add symbol to chart' : 'Search Broker stock';
    MAPSStockPicker.open({
      id: 'broker-' + mode, slot, label, caption: add ? 'Broker Activity Chart' : 'Stock Activity', getCode: () => add ? '' : v.stock,
      placeholder: add ? 'Search stocks to add' : 'Search Stocks',
      getRecent: () => Array.isArray(stockHistory[mode]) ? stockHistory[mode] : [],
      setRecent: selected => { stockHistory[mode] = selected; write(stockHistoryKey, stockHistory); },
      restore: () => add ? MAPSStockPicker.trigger('', label, attr) : stockSelector(),
      filter: add ? s => !activityCodes().includes(s.code) : null,
      onSelect: (code, remember) => {
        remember();
        if (add) setSeries([...activityCodes(), code]);
        else { setStock(code); H.rerender(); }
      }
    });
  }
  function stockSelector() {
    const s = H.stockBy(v.stock);
    return `<button type="button" class="wm-symbol-trigger ba-one-stock" data-ba-stock-search aria-label="Search Broker stock"
      aria-haspopup="listbox" aria-expanded="false">${s
      ? `${logo(s)}<strong>${s.code}</strong><span class="ba-one-stock-name">${esc(s.name)}</span>`
      : `${icon('search')}<span class="ba-one-stock-placeholder">Search Stocks</span>`}</button>
      ${s ? `<button type="button" class="icon-btn small" data-ba-clear-stock aria-label="Remove ${s.code} from Stock Activity">${icon('x')}</button>` : ''}`;
  }
  function stockHeader() {
    return `<div class="ba-stock-selection" role="group" aria-label="Stock Activity selection">
      <div class="ba-stock-selection-slot" data-ba-stock-slot>${stockSelector()}</div></div>`;
  }
  const brokerTotals = (code, days, current) => H.brokers.map(b => ({ b, a: H.matchedBrokerTotals(b.code, code, days, current) }));
  const panelScope = id => stockLocal[id] || scope();
  const selectScope = (id, field, label, options, current, format) => `<label class="hub-select"><span class="sr-only">${label}</span><select data-ba-local-filter="${field}" data-id="${id}" aria-label="${label}">${options.map(option => `<option value="${option}" ${current === option ? 'selected' : ''}>${format(option)}</option>`).join('')}</select></label>`;
  function panelFilters(id, flow = false) {
    if (panelWidget || !stockLocal[id]) return '';
    const { investor, market, date, from } = stockLocal[id];
    return `<div class="hub-row ba-panel-filters">${dateField(id + ':date', 'To', date)}${flow ? '' : dateField(id + ':from', 'From', from || date, date)}${selectScope(id, 'investor', 'Panel investor', H.INVESTORS, investor, investorLabel)}${selectScope(id, 'market', 'Panel market', H.MARKETS, market, orderMarketLabel)}</div>`;
  }
  function linkedButton(id) {
    if (panelWidget) return '';
    const detached = !!stockLocal[id], label = detached ? 'Link to page filters' : 'Use independent filters';
    return `<button class="icon-btn ${detached ? 'is-on' : ''}" data-ba-link="${id}" aria-label="${label}" title="${label}" aria-pressed="${detached}">${icon(detached ? 'unlink' : 'link')}</button>`;
  }
  const scopeDays = current => dayRange(asDay(current.from || current.date), asDay(current.date));
  const flowScope = () => panelScope('flow');
  function stockFlowCodes(code, current, days = chartDays(v.flowRange, asDay(current.date))) {
    const rows = brokerTotals(code, days, current);
    if (v.flowBrokers !== null) return codes(v.flowBrokers).map(code => rows.find(row => row.b.code === code));
    return rows.filter(row => row.a.nVal).sort((a, b) => Math.abs(b.a.nVal) - Math.abs(a.a.nVal) || a.b.code.localeCompare(b.b.code)).slice(0, 3);
  }
  function priceHistory(s, days, frame) {
    const first = days[0], opening = H.closeOn(s.code, demoDays(2, first)[0]);
    const bars = (frame.single ? frame.minutes : days).map((day, i, array) => {
      const close = frame.single
        ? Math.max(1, Math.round(opening + (H.closeOn(s.code, first) - opening) * (i + 1) / array.length + Math.sin(i / 9) * opening * .002 * (1 - (i + 1) / array.length)))
        : H.closeOn(s.code, day);
      return { close };
    });
    bars.forEach((bar, i) => {
      bar.open = bars[i - 1]?.close ?? opening;
      const spread = frame.single ? 0 : Math.round(bar.close * rand('candle' + s.code + H.isoDay(days[i]), .001, .006));
      bar.low = Math.max(1, Math.min(bar.open, bar.close) - spread);
      bar.high = Math.max(bar.open, bar.close) + spread;
    });
    bars.unshift({ close: opening, open: opening, high: opening, low: opening });
    return { values: bars.map(bar => bar.close), bars: v.flowPrice === 'Candles' ? bars : null };
  }
  function brokerFlow(s, current, days = chartDays(v.flowRange, asDay(current.date))) {
    const rows = stockFlowCodes(s.code, current, days);
    const colors = colorsFor(flowColors, rows.map(row => row.b.code));
    const frame = timeline(days, days.length === 1 && (panelWidget || v.flowRange === '1D'));
    const series = rows.map((row, i) => ({ code: row.b.code, color: colors[i], values: chartValues(row.b.code, s.code, days, current, v.basis, frame) }));
    const price = v.flowPrice === 'Off' ? null : priceHistory(s, days, frame);
    const chips = rows.map(({ b, a }, i) => {
      const net = v.basis === 'Value' ? a.nVal : a.nLot;
      return `<span class="ba-legend" tabindex="0" data-ba-highlight-series="${b.code}">
        <span title="${esc(b.name)}"><i style="background:${colors[i]}"></i>${b.code} <b class="${tone(net)}">${a.bLot + a.sLot ? valueCell(net, units(v.basis), true) : 'No transactions'}</b></span>
        <button class="ba-chip-x" data-ba-flow-remove="${b.code}" aria-label="Remove ${b.code}">${icon('x')}</button></span>`;
    }).join('');
    const amounts = `<div class="ba-flow-table"><div class="table-wrap"><table class="data hub-table ba-flow-totals"><thead><tr><th>Broker</th><th>Buy Val</th><th>Sell Val</th><th>Net Val</th><th>Net Lot</th><th>B.Avg</th><th>S.Avg</th></tr></thead><tbody>${rows.map(({ b, a }, i) => `<tr data-flow-broker="${b.code}"><td><span class="ba-flow-code"><i style="background:${colors[i]}"></i><button class="link-btn" data-ba-open-broker="${b.code}" data-date="${current.date}" data-investor="${current.investor}" data-market="${current.market}" title="${esc(b.name)}">${b.code}</button></span></td><td>${valueCell(a.bVal)}</td><td>${valueCell(a.sVal)}</td><td class="${tone(a.nVal)}" data-net-value="${a.nVal}">${valueCell(a.nVal, 'IDR', true)}</td><td class="${tone(a.nLot)}" data-net-lot="${a.nLot}">${valueCell(a.nLot, 'lot', true)}</td><td>${priceText(a.bAvg)}</td><td>${priceText(a.sAvg)}</td></tr>`).join('')}</tbody></table></div></div>`;
    const chartOptions = `<div class="hub-row ba-panel-filters">${seg('ba.basis', ['Value', 'Volume'], v.basis, 'aria-label="Flow unit"')}${seg('ba.flowRange', Object.keys(periods), v.flowRange, 'aria-label="Flow range"')}${select('ba.flowPrice', ['Line', 'Candles', 'Off'], v.flowPrice, 'Price display', option => 'Price: ' + option)}<button class="btn small ${v.flowLocked ? 'is-on' : ''}" data-ba-flow-lock aria-pressed="${v.flowLocked}" title="Keep selected brokers when switching stocks">${icon(v.flowLocked ? 'lock-keyhole' : 'lock-keyhole-open')}Lock brokers</button></div>`;
    const chart = series.length || price ? H.fitChart(series, { minH: 215, labels: frame.labels, zero: true, sortTip: true, secondary: price, ariaLabel: 'Cumulative broker flow', format: unit, tipFormat: n => signed(n, 0) + ' ' + units(v.basis) }) : empty('Add a broker to compare flow');
    return card('Broker Flow', `${panelFilters('flow', true)}${chartOptions}<div class="ba-flow"><p class="ba-panel-note ba-flow-note"><span>Cumulative net ${units(v.basis)} · ${rangeLabel(days)}${frame.single ? ' · Sample intraday' : ''}</span>${price ? '<span>Price (IDR)</span>' : ''}</p>${chart}</div>${panelWidget ? '' : brokerPicker('flow', chips, false)}${rows.length ? amounts : ''}`, 'ba-wide', linkedButton('flow'));
  }
  function brokerSummary(s, current, days = scopeDays(current)) {
    const rows = brokerTotals(s.code, days, current), action = M.brokerAction(rows);
    const gross = M.totals(rows.map(row => row.a));
    const meter = Math.min(1, Math.max(-1, (action.score || 0) / .20));
    const table = side => {
      const buy = side === 'b', title = buy ? 'Buy' : 'Sell', id = 'summary-' + side, prefix = buy ? 'B.' : 'S.';
      const list = ordered(rows, side, v.net, id);
      const footer = v.net === 'Gross' ? `<tfoot><tr data-ba-summary-gross="${side}" data-value="${gross[side + 'Val']}" data-lot="${gross[side + 'Lot']}">
        <th scope="row">Total</th><td>${valueCell(gross[side + 'Val'], 'IDR')}</td><td>${valueCell(gross[side + 'Lot'], 'lot')}</td>
        <td>${avgCell(flowPrice(gross[side + 'Val'], gross[side + 'Lot']))}</td></tr></tfoot>` : '';
      return `<div class="table-wrap ba-summary-scroll" data-keep-scroll="ba-${id}" tabindex="0" role="region" aria-label="Broker Summary ${title}"><table class="data hub-table ba-summary-table"><thead><tr><th class="${buy ? 'ba-buy' : 'ba-sell'}">${title}</th>${sortHead(id, 'value', prefix + 'Val')}${sortHead(id, 'lot', prefix + 'Lot')}${sortHead(id, 'avg', prefix + 'Avg')}</tr></thead><tbody>${list.map(row => `<tr data-summary-side="${side}" data-broker="${row.b.code}" data-amount="${row.value}"><td><button class="link-btn" ${panelWidget ? `data-ba-open-broker="${row.b.code}" data-date="${current.date}" data-investor="${current.investor}" data-market="${current.market}"` : `data-ba-include-broker="${row.b.code}"`} title="${esc(row.b.name)}">${row.b.code}</button>${panelWidget ? '' : `<button class="ba-summary-open icon-btn small" data-ba-open-broker="${row.b.code}" data-date="${current.date}" data-investor="${current.investor}" data-market="${current.market}" aria-label="Open ${row.b.code} Broker Activity" title="Open Broker Activity">${icon('arrow-up-right')}</button>`}</td><td>${valueCell(row.value)}</td><td>${valueCell(row.lot, 'lot')}</td><td>${avgCell(row.avg)}</td></tr>`).join('') || '<tr><td colspan="4">No matching activity</td></tr>'}</tbody>${footer}</table></div>`;
    };
    return card('Broker Summary', `${panelFilters('summary')}<div class="hub-row ba-panel-filters">${seg('ba.net', ['Net', 'Gross'], v.net, 'aria-label="Summary mode"')}<span class="ba-panel-note">${rangeLabel(days)}</span></div>
      <div class="ba-gauge"><div class="ba-gauge-heading"><span>Broker Action</span><strong>${action.label}</strong></div><div role="meter" aria-valuemin="-1" aria-valuemax="1" aria-valuenow="${meter.toFixed(2)}" aria-label="Broker Action" aria-valuetext="${action.label}"><div class="ba-gauge-bar"><i style="left:${(meter + 1) * 50}%"></i></div><div class="ba-gauge-labels"><span>Big Dist</span><span>Neutral</span><span>Big Acc</span></div></div></div>
      <div class="ba-two compact">${table('b')}${table('s')}</div><details class="ba-method"><summary>Broker Action breakdown</summary><dl><div><dt>Top 3 net buy</dt><dd>${valueCell(action.buy)}</dd></div><div><dt>Top 3 net sell</dt><dd>${valueCell(action.sell)}</dd></div><div><dt>Sample traded value</dt><dd>${valueCell(action.volume)}</dd></div><div><dt>Score</dt><dd>${action.score === null ? '—' : signedPct(action.score * 100)}</dd></div></dl></details>`, '', linkedButton('summary'));
  }
  const sankeyColors = { Local: 'var(--chart-blue)', BUMN: 'var(--chart-cyan)', Foreign: 'var(--orange)', Others: 'var(--chart-gray)' };
  const sankeyColor = code => sankeyColors[H.broker(code)?.type || 'Others'];
  const sankeyName = code => H.broker(code)?.name || 'Other brokers';
  const sankeyLabel = (code, side) => code + ' · ' + (side === 'buyer' ? 'Buyer' : 'Seller');

  function sankeyRail(nodes, side, height, basis) {
    return `<div class="ba-sankey-rail ${side}">${nodes.map(node => {
      const name = sankeyName(node.code);
      const position = (node.y + node.height / 2) / height * 100;
      return `<span class="ba-sankey-mark" aria-hidden="true"
          style="--node-color:${sankeyColor(node.code)};top:${node.y / height * 100}%;height:${node.height / height * 100}%"></span>
        <button type="button" class="ba-sankey-node" style="--node-color:${sankeyColor(node.code)};top:${position}%"
          data-ba-sankey-node="${side}:${node.code}" data-distribution-side="${side === 'buyer' ? 'b' : 's'}"
          data-broker="${node.code}" data-amount="${node.amount}" aria-pressed="false"
          aria-label="${esc(sankeyLabel(node.code, side) + ' · ' + name + ' · ' + full(node.amount) + ' ' + units(basis))}"
          title="${esc(name + ' · ' + full(node.amount) + ' ' + units(basis))}">
          <strong>${node.code}</strong><small>${compact(node.amount)}</small>
        </button>`;
    }).join('')}</div>`;
  }
  function sankeyPath({ from, to, height }) {
    return `M0 ${from} C44 ${from} 56 ${to} 100 ${to}
      L100 ${to + height} C56 ${to + height} 44 ${from + height} 0 ${from + height} Z`;
  }
  function sankeyRibbon(flow) {
    const { buyer, seller, value, lot } = flow;
    return `<path class="ba-sankey-ribbon" d="${sankeyPath(flow)}" style="--node-color:${sankeyColor(buyer.code)}"
      data-ba-sankey-flow data-buyer="${buyer.code}" data-seller="${seller.code}" data-value="${value}" data-lot="${lot}"></path>`;
  }
  const flowPrice = (value, lot) => lot ? value / (lot * 100) : null;
  function sankeyDetails(flows, basis) {
    const ordered = [...flows].sort((a, b) => basis === 'Volume' ? b.lot - a.lot : b.value - a.value);
    return `<details class="ba-method ba-sankey-details"><summary>Matched flows (${flows.length})</summary>
      <div class="table-wrap" tabindex="0" role="region" aria-label="Matched buyer and seller flows">
        <table class="data hub-table"><thead><tr><th>Buyer</th><th>Seller</th><th>Value (IDR)</th><th>Lots</th><th>Avg. Price</th></tr></thead>
          <tbody>${ordered.map(({ buyer, seller, value, lot }) => `<tr data-ba-sankey-row data-buyer="${buyer.code}" data-seller="${seller.code}">
            <td title="${esc(sankeyName(buyer.code))}">${buyer.code}</td><td title="${esc(sankeyName(seller.code))}">${seller.code}</td>
            <td>${valueCell(value, 'IDR')}</td><td>${valueCell(lot, 'lot')}</td><td>${avgCell(flowPrice(value, lot))}</td>
          </tr>`).join('')}</tbody></table>
      </div></details>`;
  }
  function distribution(s, current, days = scopeDays(current)) {
    const basis = v.distributionBasis;
    const { buyers, sellers, flows, total, height } = M.sankey(H.matchedBrokerPairs(s.code, days, current), basis);
    const controls = `<div class="hub-row ba-panel-filters">${seg('ba.distributionBasis', ['Value', 'Volume'], basis, 'aria-label="Distribution unit"')}<span class="ba-panel-note">${rangeLabel(days)}</span></div>`;
    const legend = Object.entries(sankeyColors).filter(([type]) => type !== 'Others' ||
      buyers.some(node => node.code === 'Others') || sellers.some(node => node.code === 'Others'))
      .map(([type, color]) => `<span><i style="background:${color}"></i>${uiText(type)}</span>`).join('');
    const chart = total ? `<div class="ba-sankey" data-ba-sankey data-total="${total}" data-basis="${basis}">
      <div class="ba-sankey-heading"><strong class="ba-buy">Buyers</strong><span>Gross ${valueCell(total, units(basis))} ${units(basis)}</span><strong class="ba-sell">Sellers</strong></div>
      <div class="ba-sankey-plot" role="group" aria-label="Matched gross flow from buyers to sellers">
        ${sankeyRail(buyers, 'buyer', height, basis)}
        <svg viewBox="0 0 100 ${height}" preserveAspectRatio="none" aria-hidden="true">${flows.map(sankeyRibbon).join('')}</svg>
        ${sankeyRail(sellers, 'seller', height, basis)}
      </div>
      <div class="ba-type-legend">${legend}</div>
      ${sankeyDetails(flows, basis)}
    </div>` : empty('No matched broker transactions', 'Try another date, market, or investor filter.');
    return card('Broker Distribution', panelFilters('distribution') + controls + chart, '', linkedButton('distribution'));
  }
  let sankeyTip, sankeyAnchor;
  function hideSankeyTip() {
    sankeyTip?.remove();
    sankeyTip = null;
    sankeyAnchor = null;
  }
  function showSankeyTip(ribbon, x, y) {
    if (sankeyAnchor !== ribbon) {
      hideSankeyTip();
      const { buyer, seller, value, lot } = ribbon.dataset;
      sankeyTip = document.createElement('div');
      sankeyTip.className = 'mk-heat-tooltip ba-sankey-tip';
      sankeyTip.setAttribute('role', 'tooltip');
      sankeyTip.innerHTML = `<div class="mk-heat-tooltip-head"><strong>${buyer} → ${seller}</strong></div>
        <dl><div><dt>Buyer</dt><dd title="${esc(sankeyName(buyer))}">${esc(sankeyName(buyer))}</dd></div>
        <div><dt>Seller</dt><dd title="${esc(sankeyName(seller))}">${esc(sankeyName(seller))}</dd></div>
        <div><dt>Gross value</dt><dd>${full(Number(value))} IDR</dd></div>
        <div><dt>Lots</dt><dd>${full(Number(lot))}</dd></div>
        <div><dt>Average price</dt><dd>${number(flowPrice(Number(value), Number(lot)), 2)} IDR</dd></div></dl>`;
      document.body.append(sankeyTip);
      sankeyAnchor = ribbon;
    }
    const right = document.documentElement.clientWidth - sankeyTip.offsetWidth - 8;
    const bottom = innerHeight - sankeyTip.offsetHeight - 8;
    sankeyTip.style.left = Math.max(8, Math.min(right, x + 12 <= right ? x + 12 : x - sankeyTip.offsetWidth - 12)) + 'px';
    sankeyTip.style.top = Math.max(8, Math.min(bottom, y + 12 <= bottom ? y + 12 : y - sankeyTip.offsetHeight - 12)) + 'px';
  }
  function highlightSankey(node) {
    const chart = node.closest('[data-ba-sankey]');
    const active = node.getAttribute('aria-pressed') !== 'true';
    const [side, code] = node.dataset.baSankeyNode.split(':');
    chart.toggleAttribute('data-highlight', active);
    for (const button of chart.querySelectorAll('[data-ba-sankey-node]')) {
      button.setAttribute('aria-pressed', String(active && button === node));
    }
    for (const flow of chart.querySelectorAll('[data-ba-sankey-flow], [data-ba-sankey-row]')) {
      flow.classList.toggle('is-related', active && flow.dataset[side] === code);
    }
  }
  document.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const ribbon = event.target.closest?.('[data-ba-sankey-flow]');
    if (ribbon) showSankeyTip(ribbon, event.clientX, event.clientY);
    else if (sankeyTip) hideSankeyTip();
  });
  document.addEventListener('click', event => {
    const node = event.target.closest?.('[data-ba-sankey-node]');
    if (node) { highlightSankey(node); return; }
    const ribbon = event.target.closest?.('[data-ba-sankey-flow]');
    if (ribbon) showSankeyTip(ribbon, event.clientX, event.clientY);
  });
  document.addEventListener('pointerdown', hideSankeyTip, true);
  document.addEventListener('scroll', hideSankeyTip, true);
  window.addEventListener('resize', hideSankeyTip);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !sankeyTip) return;
    hideSankeyTip();
    event.stopImmediatePropagation();
    event.preventDefault();
  }, true);

  let panelResize;
  function applyPanelHeight(panel, height) {
    const body = panel.querySelector('.ba-card-body');
    if (height === null) {
      panel.removeAttribute('data-ba-height');
      panel.style.removeProperty('--ba-card-height');
      body.removeAttribute('tabindex');
    } else {
      panel.setAttribute('data-ba-height', '');
      panel.style.setProperty('--ba-card-height', height + 'px');
      body.tabIndex = 0;
    }
    requestAnimationFrame(() => H.fillCharts());
  }
  function commitPanelHeight(grip, height) {
    const key = grip.dataset.baResize;
    if (height === null) delete panelHeights[key];
    else panelHeights[key] = height;
    write(heightKey, panelHeights);
  }
  function panelHeight(grip, delta) {
    const height = grip.closest('.ba-height-panel').getBoundingClientRect().height + delta;
    return Math.max(minPanelHeight, Math.min(maxPanelHeight, Math.round(height)));
  }
  function resetHeight(grip) {
    applyPanelHeight(grip.closest('.ba-height-panel'), null);
    commitPanelHeight(grip, null);
  }
  document.addEventListener('pointerdown', event => {
    const grip = event.target.closest?.('[data-ba-resize]');
    if (!grip || event.button !== 0) return;
    const panel = grip.closest('.ba-height-panel');
    panelResize = { grip, panel, start: event.clientY, pointer: event.pointerId,
      startHeight: panel.getBoundingClientRect().height, height: null };
    grip.setPointerCapture(event.pointerId);
    grip.focus({ preventScroll: true });
    event.preventDefault();
  });
  document.addEventListener('pointermove', event => {
    const drag = panelResize;
    if (!drag || drag.pointer !== event.pointerId || !drag.panel.isConnected) return;
    const delta = event.clientY - drag.start;
    if (Math.abs(delta) < 3 && drag.height === null) return;
    drag.height = Math.max(minPanelHeight, Math.min(maxPanelHeight, Math.round(drag.startHeight + delta)));
    applyPanelHeight(drag.panel, drag.height);
  });
  document.addEventListener('pointerup', event => {
    const drag = panelResize;
    if (!drag || drag.pointer !== event.pointerId) return;
    if (drag.height !== null && drag.panel.isConnected) commitPanelHeight(drag.grip, drag.height);
    panelResize = null;
  });
  document.addEventListener('pointercancel', event => {
    const drag = panelResize;
    if (!drag || drag.pointer !== event.pointerId) return;
    if (drag.panel.isConnected) applyPanelHeight(drag.panel, panelHeights[drag.grip.dataset.baResize] ?? null);
    panelResize = null;
  });
  document.addEventListener('dblclick', event => {
    const grip = event.target.closest?.('[data-ba-resize]');
    if (grip) resetHeight(grip);
  });
  document.addEventListener('keydown', event => {
    const grip = event.target.closest?.('[data-ba-resize]');
    if (!grip) return;
    if (event.key === 'Home' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      resetHeight(grip);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const height = panelHeight(grip, event.key === 'ArrowUp' ? -24 : 24);
      applyPanelHeight(grip.closest('.ba-height-panel'), height);
      commitPanelHeight(grip, height);
    }
  });

  function dailyCodes() {
    if (v.dailyBrokers.length) return v.dailyBrokers;
    const rows = brokerTotals(v.stock, [activeDay()], scope());
    rows.sort((a, b) => Math.abs(b.a.nVal) - Math.abs(a.a.nVal) || a.b.code.localeCompare(b.b.code));
    return rows.length ? [rows[0].b.code] : [];
  }
  function daily(s) {
    const current = scope(), end = activeDay(), first = firstDay(), latest = latestDay();
    const from = v.dailyFrom ? asDay(v.dailyFrom) : chartDays('1Y', latestDay())[0];
    const to = v.dailyTo ? asDay(v.dailyTo) : latestDay(), days = dayRange(from, to);
    const monthKey = day => H.isoDay(day).slice(0, 7);
    const months = [...new Set(dayRange(first, latest).map(monthKey))];
    const month = months.includes(v.dailyMonth) ? v.dailyMonth : monthKey(end);
    const monthStart = asDay(month + '-01'), year = Number(month.slice(0, 4)), monthNumber = Number(month.slice(5));
    const calendarDays = dayRange(monthStart, asDay(H.isoDay(new Date(Date.UTC(year, monthNumber, 0, 5)))));
    const active = dailyCodes();
    const aggregate = dates => M.totals(active.map(code => H.matchedBrokerTotals(code, s.code, dates, current)));
    const avg = a => M.netPrice(a.nVal, a.nLot);
    const selected = new Map(calendarDays.filter(day => day >= first && day <= latest).map(day => [H.isoDay(day), aggregate([day])]));
    const lead = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(dateFmt(monthStart, { weekday: 'short' }));
    const length = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    const cells = Array.from({ length }, (_, i) => {
      const key = H.isoDay(shiftDay(monthStart, i)), a = selected.get(key);
      if (!a || !a.bLot && !a.sLot) return `<div class="ba-cal-cell outside"><span>${i + 1}</span></div>`;
      return `<button class="ba-cal-cell has ${tone(a.nVal)} ${current.date === key ? 'chosen' : ''}" data-calendar-date="${key}" data-ba-focus-date="${key}" data-net-value="${a.nVal}" aria-label="${dateFmt(asDay(key))}, net value ${signed(a.nVal, 0)}, net lot ${signed(a.nLot, 0)}, average ${full(avg(a), 2)}"><span>${i + 1}</span><b>${valueCell(a.nVal, 'IDR', true)}</b><small>${valueCell(a.nLot, 'lot', true)} lot</small><small>Avg ${number(avg(a))}</small></button>`;
    }).join('');
    const monthTotal = M.totals([...selected.values()]);
    const monthPicker = `<div class="hub-row"><label class="hub-select"><span class="sr-only">Calendar month</span><select data-ba-month-part="month" aria-label="Calendar month">${months.filter(key => key.slice(0, 4) === month.slice(0, 4)).map(key => `<option value="${key}" ${key === month ? 'selected' : ''}>${dateFmt(asDay(key + '-01'), { month: 'long' })}</option>`).join('')}</select></label><label class="hub-select"><span class="sr-only">Calendar year</span><select data-ba-month-part="year" aria-label="Calendar year">${[...new Set(months.map(key => key.slice(0, 4)))].map(y => `<option ${Number(y) === year ? 'selected' : ''}>${y}</option>`).join('')}</select></label></div>`;
    const calendar = `<div class="ba-calendar-heading">${monthPicker}<span class="ba-panel-note">Select a day to update linked panels</span></div><div class="ba-calendar-scroll"><div class="ba-cal"><div class="ba-cal-dow">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => `<span>${x}</span>`).join('')}</div>${'<div class="ba-cal-cell blank" aria-hidden="true"></div>'.repeat(lead)}${cells}</div></div><dl class="mk-stats ba-cal-sum"><div><dt>Net Value</dt><dd data-calendar-total="value" data-value="${monthTotal.nVal}" class="${tone(monthTotal.nVal)}">${valueCell(monthTotal.nVal, 'IDR', true)}</dd></div><div><dt>Net Lot</dt><dd data-calendar-total="lot" data-value="${monthTotal.nLot}" class="${tone(monthTotal.nLot)}">${valueCell(monthTotal.nLot, 'lot', true)}</dd></div><div><dt>Avg Price</dt><dd data-calendar-total="avg">${avgCell(avg(monthTotal))}</dd></div></dl>`;
    const grouped = new Map();
    days.forEach(day => {
      const dow = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(dateFmt(day, { weekday: 'short' }));
      const key = v.dailyMode === 'Monthly' ? monthKey(day) : H.isoDay(v.dailyMode === 'Weekly' ? shiftDay(day, -dow) : day);
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(day);
    });
    const entries = [...grouped.values()].reverse(), page = paginate(entries, 'dailyPage');
    const table = `<div class="hub-row ba-panel-filters">${dateField('dailyFrom', 'From', H.isoDay(from), H.isoDay(to))}${dateField('dailyTo', 'To', H.isoDay(to), H.isoDay(latestDay()), H.isoDay(from))}${seg('ba.dailyMode', ['Daily', 'Weekly', 'Monthly'], v.dailyMode, 'aria-label="Daily table grouping"')}</div><div class="table-wrap"><table class="data hub-table"><thead><tr><th>Date</th><th>N.Val</th><th>N.Lot</th><th>Avg Price</th><th>Close Price</th><th title="(Close − Avg Price) ÷ Avg Price. Positive on a net sell means the close was above the average sell price.">Return</th></tr></thead><tbody>${page.rows.map(group => {
      const a = aggregate(group), date = group.at(-1), average = avg(a), close = H.closeOn(s.code, date), ret = average ? (close - average) / average * 100 : null;
      const label = v.dailyMode === 'Monthly' ? dateFmt(date, { month: 'short', year: 'numeric' }) : rangeLabel(group);
      return `<tr><td><button class="link-btn" data-ba-focus-date="${H.isoDay(date)}" title="Show ${dateFmt(date)} in linked panels">${label}</button></td><td class="${tone(a.nVal)}">${valueCell(a.nVal, 'IDR', true)}</td><td class="${tone(a.nLot)}">${valueCell(a.nLot, 'lot', true)}</td><td>${avgCell(average)}</td><td>${priceText(close)}</td><td class="${tone(ret)}">${ret === null ? '—' : signedPct(ret)}</td></tr>`;
    }).join('')}</tbody></table></div>${page.nav}`;
    const chips = active.map(code => `<span class="ba-legend"><span title="${esc(H.broker(code).name)}">${code}</span><button class="ba-chip-x" data-ba-daily-remove="${code}" aria-label="Remove ${code} from daily activity" ${active.length <= 1 ? 'disabled' : ''}>${icon('x')}</button></span>`).join('');
    return card('Broker Daily Activity', `${brokerPicker('daily', chips, false)}<div class="ba-daily-toolbar">${seg('ba.dailyView', ['Calendar', 'Table'], v.dailyView, 'aria-label="Daily activity view"')}</div>${v.dailyView === 'Calendar' ? calendar : table}`, 'ba-calendar-card');
  }
  function paginate(items, prop, size = 10) {
    const pages = Math.max(1, Math.ceil(items.length / size));
    const page = Math.min(Math.max(0, Number(v[prop]) || 0), pages - 1);
    const nav = pages < 2 ? '' : `<div class="ba-pagination"><button class="btn small" data-hub-set="ba.${prop}" data-value="${page - 1}" ${!page ? 'disabled' : ''}>Previous</button><span>${page + 1} / ${pages} · ${items.length} results</span><button class="btn small" data-hub-set="ba.${prop}" data-value="${page + 1}" ${page + 1 === pages ? 'disabled' : ''}>Next</button></div>`;
    return { rows: items.slice(page * size, (page + 1) * size), nav };
  }

  const ownershipScopes = ['All Scripless', 'Local', 'Foreign'];
  function ownership(s) {
    window.MAPSShareholders?.ensure();
    const provider = window.MAPSShareholders, source = provider?.status(), real = provider?.composition(s.code);
    const sourceDate = source?.date ? dateFmt(asDay(source.date)) : '';
    const scopeLabel = row => row.lf === 'L' ? 'Local' : row.lf === 'A' ? 'Foreign' : 'Unclassified';
    const reported = (real?.rows || []).filter(row => v.holdScope === 'All Scripless' || scopeLabel(row) === v.holdScope);
    const breakdown = {};
    reported.forEach(row => {
      const label = scopeLabel(row), category = row.type ? ' · ' + row.type : '';
      breakdown[label + category] = (breakdown[label + category] || 0) + (row.scripless || 0);
    });
    const slices = Object.entries(breakdown).filter(([, shares]) => shares > 0).sort((a, b) => b[1] - a[1]);
    const scopedTotal = slices.reduce((sum, [, amount]) => sum + amount, 0);
    const tabs = ['Shareholders', 'Holding', 'Holders #'];
    const title = { Shareholders: 'Shareholders Composition', Holding: 'Holding Composition', 'Holders #': 'Number of Shareholders' }[v.ownTab] || 'Shareholders Composition';
    const fund = window.MAPSInstruments?.get(s.code);
    const supported = !fund && !s.underlying && !/(?:-W\d*|-R)$/.test(s.code);
    const picker = sourceDate && supported ? `<div class="hub-row ba-panel-filters"><label class="hub-select"><span class="sr-only">Ownership month</span><select aria-label="Ownership month" title="One snapshot available"><option>${dateFmt(asDay(source.date), { month: 'long', year: 'numeric' })}</option></select></label>${select('ba.holdScope', ownershipScopes, v.holdScope, 'Ownership scope')}</div>` : '';
    const body = (() => {
      if (!supported) return empty('Ownership data unavailable', 'This instrument has no stock ownership records.');
      if (!provider?.loaded()) return source?.error ? `<div class="hub-empty" role="alert"><strong>Ownership data unavailable</strong><span>${esc(source.error)}</span><button class="btn" data-sh-retry>Try again</button></div>` : `<div class="hub-empty" role="status">Loading uploaded ownership</div>`;
      if (!real?.rows.length) return empty('No reported holders for ' + s.code, 'The uploaded snapshot has no ≥1% records for this stock.');
      if (v.ownTab === 'Holding') {
        const sums = ['Local', 'Foreign', 'Unclassified'].map((label, i) => {
          const amount = real.rows.reduce((sum, row) => sum + (scopeLabel(row) === label ? row.scripless || 0 : 0), 0);
          return { label, amount, color: [PALETTE[1], PALETTE[0], PALETTE[2]][i] };
        });
        const visible = sums.filter(x => x.amount && (v.holdScope === 'All Scripless' || x.label === v.holdScope));
        const total = visible.reduce((sum, item) => sum + item.amount, 0);
        const parts = visible.map(item => ({ ...item, pct: item.amount / total * 100 }));
        return `<p class="ba-source-note">Uploaded snapshot · ${sourceDate} · Reported scripless positions, holders ≥1%</p>${parts.length ? `<div class="ba-ownership-bar">${parts.map(p => `<span style="background:${p.color};width:${p.pct}%" title="${p.label} · ${fmt(p.pct, 2)}%"></span>`).join('')}</div><div class="ba-type-legend">${parts.map(p => `<span><i style="background:${p.color}"></i>${p.label} <b data-holding="${p.label}" data-value="${p.pct}">${fmt(p.pct, 2)}%</b></span>`).join('')}</div>` : empty('No reported scripless positions for this scope')}<p class="ba-panel-note">Monthly holding history is unavailable for this snapshot.</p>`;
      }
      if (v.ownTab === 'Holders #') return `<p class="ba-source-note">Uploaded snapshot · ${sourceDate} · Holders ≥1%</p><dl class="mk-stats ba-ownership-stats"><div><dt>Reported scripless holders</dt><dd>${fmt(reported.filter(row => row.scripless > 0).length)}</dd></div><div><dt>Change from prior month</dt><dd>—</dd></div></dl><p class="ba-panel-note">The source covers disclosed holders ≥1%. Total holder counts and monthly changes are unavailable.</p>`;
      const typeTable = slices.length ? `<div class="table-wrap"><table class="data hub-table"><thead><tr><th>Investor type</th><th>Scripless shares</th><th>% of reported</th><th>Monthly change</th></tr></thead><tbody>${slices.map(([label, shares]) => `<tr><td>${esc(label)}</td><td>${valueCell(shares, 'shares')}</td><td>${fmt(shares / scopedTotal * 100, 2)}%</td><td>—</td></tr>`).join('')}</tbody><tfoot><tr><th scope="row">Reported total</th><td>${valueCell(scopedTotal, 'shares')}</td><td>100%</td><td>—</td></tr></tfoot></table></div>` : empty('No reported scripless positions for this scope');
      return `<p class="ba-source-note">Uploaded snapshot · ${sourceDate} · Reported scripless positions, holders ≥1%</p>${typeTable}<details class="ba-method"><summary>Disclosed holders</summary><ul class="ba-holders">${reported.map(row => `<li><div class="ba-holder-identity"><strong>${esc(row.name)}</strong><small>${valueCell(row.shares, 'shares')} shares</small></div><span class="ba-bar"><i style="width:${Math.min(100, row.pct)}%"></i></span><b>${fmt(row.pct, 2)}%</b></li>`).join('')}</ul></details><button class="btn small" data-sh-open="${s.code}">Explore ownership network ${icon('arrow-right')}</button>`;
    })();
    const nav = `<div class="tabs hub-tabs ba-own-tabs" role="tablist" aria-label="Ownership views">${tabs.map(t => `<button role="tab" aria-selected="${t === v.ownTab}" class="tab ${t === v.ownTab ? 'active' : ''}" data-hub-set="ba.ownTab" data-value="${t}">${t}</button>`).join('')}</div>`;
    return card(title, nav + picker + body, '', '', 'ownership');
  }
  function insider(s) {
    const from = v.insiderFrom || H.isoDay(chartDays('1Y', latestDay())[0]), to = v.insiderTo || H.isoDay(latestDay());
    const known = MAPSMarkets.insiderRows().filter(row => row.code === s.code);
    const random = rng('insider:' + s.code), dates = demoDays(250, latestDay());
    const roles = ['Director', 'Commissioner', 'Shareholder ≥5%'];
    const sample = Array.from({ length: 18 }, (_, i) => {
      const action = ['Buy', 'Sell', 'Other'][Math.floor(random() * 3)], prev = 1 + random() * 14, change = random() * .4;
      const role = roles[i % roles.length], date = dates[dates.length - 1 - i * 13], qty = Math.round(change * 5e6);
      return { date, name: 'Demo ' + role.toLowerCase(), role, action, qty, prev, cur: prev + (action === 'Sell' ? -change : change), price: action === 'Other' ? null : H.closeOn(s.code, date), source: i % 3 ? 'IDX' : 'KSEI' };
    });
    const rows = [...known, ...sample].filter(row => H.isoDay(row.date) >= from && H.isoDay(row.date) <= to
      && (v.insiderSource === 'All' || row.source === v.insiderSource)
      && (v.insiderAction === 'All Action' || row.action === v.insiderAction)).sort((a, b) => b.date - a.date);
    const page = paginate(rows, 'insiderPage');
    const controls = `<div class="hub-row ba-panel-filters">${dateField('insiderFrom', 'From', from, to)}${dateField('insiderTo', 'To', to, H.isoDay(latestDay()), from)}${select('ba.insiderSource', ['All', 'IDX', 'KSEI'], v.insiderSource, 'Source', option => 'Source: ' + option)}${select('ba.insiderAction', ['All Action', 'Buy', 'Sell', 'Other'], v.insiderAction, 'Action')}</div>`;
    const content = rows.length ? `<div class="table-wrap"><table class="data hub-table"><thead><tr><th>Date</th><th>Name</th><th>Role</th><th>Action</th><th>Shares</th><th>Price</th><th>Before</th><th>After</th><th>Source</th></tr></thead><tbody>${page.rows.map(row => `<tr><td>${dateFmt(row.date)}</td><td>${esc(row.name)}</td><td>${esc(row.role || '—')}</td><td class="${row.action === 'Buy' ? 'ba-buy' : row.action === 'Sell' ? 'ba-sell' : ''}">${row.action}</td><td>${valueCell(row.qty, 'shares')}</td><td>${priceText(row.price)}</td><td>${fmt(row.prev, 2)}%</td><td>${fmt(row.cur, 2)}%</td><td>${row.source} (sample)</td></tr>`).join('')}</tbody></table></div>${page.nav}`
      : `${empty('No insider activity', v.insiderSource + ' · ' + v.insiderAction + ' · ' + dateFmt(asDay(from)) + ' – ' + dateFmt(asDay(to)))}<div class="ba-empty-action"><button class="btn small" data-ba-insider-reset>Reset filters</button></div>`;
    return card('Stock Insider', `${controls}<p class="ba-panel-note">Illustrative records</p>${content}`);
  }

  const transactionColors = new Map(), quadrantNames = ['Bought Low', 'Underwater', 'Sold Low', 'Sold High'];
  let transactionPoints = new Map(), chosenPoint = '', lastQuoteAt = null, quoteDirty = false;
  function transactionGroups(selected) {
    const groups = selected.map(code => M.topTransactions(rankings(code, activeDay()), Number(v.top)));
    const rows = v.shared && selected.length > 1 ? M.sharedTransactions(groups) : groups;
    const closed = sessionInfo().tone === 'closed' || !tradingDay(new Date());
    const closeDay = latestDay();
    return rows.map((list, i) => list.map(row => {
      const { a, s } = row, broker = selected[i], key = broker + '-' + s.code;
      const move = window.MAPSLive?.lastMove(s.code);
      const quotedAt = move ? new Date(move.at) : s.quoteAsOf ? new Date(s.quoteAsOf) : null;
      const hasLastPrice = Number.isFinite(s.price) && s.price > 0;
      const reference = M.netPrice(a.nVal, a.nLot);
      const last = hasLastPrice && closed && (!move || H.isoDay(quotedAt) !== H.isoDay(closeDay))
        ? H.closeOn(s.code, closeDay) : hasLastPrice ? s.price : null;
      const position = MAPSMarkets.isSuspended(s.code) ? null : M.pricePosition(a.nVal, reference, last);
      return { ...row, broker, key, reference, last, position, quotedAt: closed ? null : quotedAt };
    }));
  }
  function quoteStamp() {
    const status = sessionInfo();
    if (status.tone === 'closed' || !tradingDay(new Date())) return 'Last price · Sample close · ' + dateFmt(latestDay()) + ' · 16:15 WIB';
    if (!lastQuoteAt) return 'Last price · Sample snapshot';
    return 'Last price · ' + (Date.now() - +lastQuoteAt > 90000 ? 'Sample prices paused · ' : 'Sample update · ') + time(lastQuoteAt, true);
  }
  function scaleLimit(max) {
    const tenth = 10 ** Math.floor(Math.log10(max || 1));
    return ([1, 2, 4, 5, 8, 10].find(step => step * tenth >= max) || 10) * tenth;
  }
  function transactionPlot(groups, selected, colors) {
    const points = groups.flat().filter(row => row.position);
    transactionPoints = new Map(points.map(row => [row.key, row]));
    if (!points.length) return empty('No stocks can be plotted', 'The selected stocks need a valid average price and last price.');
    const max = scaleLimit(Math.max(...points.map(row => Math.abs(row.a.nVal))));
    const changes = points.map(row => row.position.change);
    const left = scaleLimit(Math.max(.1, ...changes)) * 1.04, right = scaleLimit(Math.max(.1, ...changes.map(change => -change))) * 1.04;
    const x = pc => (left - pc) / (left + right) * 100, y = value => 50 - M.plotY(value, max) * 46;
    const placed = [];
    const dots = [...points].sort((a, b) => Math.abs(b.a.nVal) - Math.abs(a.a.nVal)).map(row => {
      const px = x(row.position.change), py = y(row.a.nVal);
      const label = [0, -4, 4, -8, 8].find(offset => px > 3 && px < 93 && py + offset > 3 && py + offset < 97
        && !placed.some(([tx, ty]) => Math.abs(tx - px) < 7 && Math.abs(ty - py - offset) < 5));
      if (label !== undefined) placed.push([px, py + label]);
      const aria = `${row.s.code}, ${row.broker}, ${row.position.quadrant}, ${signedPct(row.position.change)}, net value ${signed(row.a.nVal, 0)}, net lot ${signed(row.a.nLot, 0)}, reference price ${number(row.reference, 2)}, last price ${number(row.last)}`;
      return `<button class="ba-tx-dot ${row.key === chosenPoint ? 'chosen' : ''}" data-ba-tx-point="${row.key}" data-quote-stock="${row.s.code}" data-quadrant="${row.position.quadrant}" aria-label="${aria}" aria-pressed="${row.key === chosenPoint}" style="--x:${px}%;--y:${py}%;--point:${colors[selected.indexOf(row.broker)]}">${label !== undefined ? `<span class="ba-point-label" style="--label-y:${label * 3}px" aria-hidden="true">${row.s.code}</span>` : ''}</button>`;
    }).join('');
    const ticks = [-1, -.75, -.5, -.25, 0, .25, .5, .75, 1].map(t => {
      const value = Math.sign(t) * t ** 2 * max;
      return `<span class="ba-plot-tick ${t === 0 ? 'zero' : ''}" style="--tick:${y(value)}%"><span>${compact(value)}</span></span>`;
    }).join('');
    const xTicks = [left / 1.04, 0, -right / 1.04].map(n => `<span style="--tick:${x(n)}%">${n === 0 ? '0%' : signedPct(n, Math.abs(n) < 1 ? 1 : 0)}</span>`).join('');
    const counts = quadrantNames.map((label, index) => `<div class="ba-quadrant-title ${index === 0 || index === 3 ? 'favorable' : 'unfavorable'}"><strong>${label}</strong><span>${groups.map((rows, i) => `<span title="${selected[i]}"><i style="background:${colors[i]}"></i>${selected[i]} <b>${rows.filter(row => row.position?.quadrant === label).length}</b></span>`).join('')}</span></div>`);
    const even = points.filter(row => row.position.change === 0).length, omitted = groups.flat().length - points.length;
    return `<div class="ba-tx-chart" aria-label="Net value versus last-price change"><div class="ba-plot-label">Net value (IDR)</div><div class="ba-tx-grid-info">${counts[0]}${counts[1]}</div><div class="ba-plot"><div class="ba-plot-field" style="--zero-x:${x(0)}%">${ticks}<span class="ba-plot-zero-x"></span>${dots}<div class="ba-plot-x-ticks">${xTicks}</div></div></div><div class="ba-plot-label ba-plot-label-x">Last price vs. reference price</div><div class="ba-tx-grid-info">${counts[2]}${counts[3]}</div></div>
      <div class="ba-tx-readout" role="status" data-ba-tx-readout data-key="${chosenPoint}">${pointReadout(transactionPoints.get(chosenPoint))}</div><p class="ba-panel-note">${points.length} points · ${even} at 0%${omitted ? ' · ' + omitted + ' unavailable or suspended' : ''}</p>`;
  }
  function pointReadout(row) {
    if (!row) return '<span>Focus or hover a point for details. Select it to highlight its row.</span>';
    const asOf = row.quotedAt && Number.isFinite(+row.quotedAt) ? ' · ' + dateFmt(row.quotedAt) + ' ' + time(row.quotedAt) : '';
    return `<strong>${row.s.code} · ${row.broker}</strong><span>${row.position.quadrant} ${signedPct(row.position.change)}</span><span>Net ${signed(row.a.nVal, 0)} · ${signed(row.a.nLot, 0)} lot</span><span>Ref ${number(row.reference, 2)} · Last ${number(row.last)}${asOf}</span><button class="link-btn" data-ba-open-stock="${row.s.code}" data-broker="${row.broker}">Stock Activity ${icon('arrow-up-right')}</button>`;
  }
  function transactionTable(groups, selected, shown) {
    const list = groups[selected.indexOf(shown)] || [];
    const group = H.broker(shown);
    if (!group) return empty('Select a broker');
    const sides = ['b', 's'].map(side => {
      const buy = side === 'b', id = 'transaction-' + side, prefix = buy ? 'B.' : 'S.';
      const rows = ordered(list, side, 'Net', id);
      const header = `<th class="${buy ? 'ba-buy' : 'ba-sell'}">${buy ? 'Buy' : 'Sell'}</th>${sortHead(id, 'value', prefix + 'Val')}<th>${prefix}Lot</th><th>${prefix}Avg</th>`;
      return { rows, header };
    });
    const rowCount = Math.max(...sides.map(side => side.rows.length));
    const cells = row => row ? `<td data-ba-tx-cell="${row.key}" class="${row.key === chosenPoint ? 'chosen' : ''}">${stockButton(row.s, shown, 'link-btn')}</td><td data-ba-tx-cell="${row.key}">${valueCell(row.value)}</td><td data-ba-tx-cell="${row.key}">${valueCell(row.lot, 'lot')}</td><td data-ba-tx-cell="${row.key}">${row.position ? avgCell(row.avg) : `<span title="${MAPSMarkets.isSuspended(row.s.code) ? 'Suspended' : row.last === null ? 'No last price' : 'Invalid net reference price'}">${avgCell(row.avg)}</span>`}</td>` : `<td class="ba-tx-empty-cell" colspan="4">—</td>`;
    const table = rowCount ? `<div class="table-wrap ba-rank-scroll ba-transaction-table" tabindex="0" role="region" aria-label="${shown} transactions" data-keep-scroll="ba-transaction-table"><table class="data hub-table"><thead><tr>${sides.map(side => side.header).join('')}</tr></thead><tbody>${Array.from({ length: rowCount }, (_, i) => `<tr>${sides.map(side => cells(side.rows[i], i)).join('')}</tr>`).join('')}</tbody></table></div>` : empty('No matching transactions');
    const tabs = selected.length > 1 ? `<div class="tabs hub-tabs ba-tx-broker-tabs" role="tablist" aria-label="Broker transaction table">${selected.map(code => `<button role="tab" class="tab ${shown === code ? 'active' : ''}" data-hub-set="ba.transactionBroker" data-value="${code}" aria-selected="${shown === code}" title="${esc(H.broker(code).name)}">${code}</button>`).join('')}</div>` : '';
    return `${tabs}<div class="ba-tx-table-meta"><strong>${group.code} · ${esc(group.name)}</strong><span>${list.length} stocks</span></div>${table}`;
  }
  function brokerTransaction() {
    const selected = selectedBrokers(), colors = colorsFor(transactionColors, selected), groups = transactionGroups(selected);
    const shown = selected.includes(v.transactionBroker) ? v.transactionBroker : selected[0];
    const chips = selected.map((code, i) => `<span class="ba-legend"><span title="${esc(H.broker(code).name)}"><i style="background:${colors[i]}"></i><b>${code}</b>${i === 0 ? esc(H.broker(code).name) : ''}</span><button class="ba-chip-x" data-ba-tx-remove="${code}" aria-label="Remove ${code} from comparison">${icon('x')}</button></span>`).join('');
    const controls = `<div class="ba-transaction-controls">${brokerPicker('transaction', chips, !selected.length)}<div class="hub-row">${select('ba.top', ['20', '50'], v.top, 'Top stocks', n => 'Top ' + n)}<label class="ba-shared" title="${selected.length < 2 ? 'Select at least two brokers to compare shared stocks' : 'Only stocks in the Top N of all selected brokers'}"><input type="checkbox" data-ba-shared ${v.shared ? 'checked' : ''} ${selected.length < 2 ? 'disabled' : ''}> Shared Stock</label></div></div>`;
    if (!selected.length) return controls + empty('Select a broker', 'Search by code or name to map its transactions.', 'users');
    const info = `<button class="icon-btn" data-ba-tx-info title="How to read the chart" aria-label="How to read the chart">${icon('info')}</button>`;
    const body = groups.some(list => list.length) ? transactionPlot(groups, selected, colors)
      : v.shared ? empty('No shared stocks', 'Try a larger Top N or turn off Shared Stock.') : noTrade();
    return `${controls}<div class="ba-tx-grid ${H.anyMax('ba') ? 'hub-maxed' : ''}">${card('Transaction Map', `<div class="ba-tx-stamps"><span>Transaction date · ${stamp(activeDay())}</span><span data-ba-quote-time>${quoteStamp()}</span></div><div data-ba-tx-chart>${body}</div>`, '', info, 'transaction-map')}${card('Broker Transactions', transactionTable(groups, selected, shown), '', '', 'transaction-table')}</div>`;
  }

  let routed = false;
  function stockActivity() {
    const s = H.stockBy(v.stock);
    if (!s) return stockHeader() + empty('Select a stock', 'Search by stock code or company name.', 'search');
    return `${stockHeader()}<div class="ba-grid ${H.anyMax('ba') ? 'hub-maxed' : ''}">
      ${brokerFlow(s, flowScope())}${brokerSummary(s, panelScope('summary'))}${distribution(s, panelScope('distribution'))}${daily(s)}${ownership(s)}${insider(s)}</div>`;
  }
  function page() {
    if (!routed && !document.querySelector('.ba-page')) { v.day = ''; v.from = ''; }
    routed = false;
    const nav = tabs.map(tab => `<button role="tab" aria-selected="${tab === v.tab}" class="tab ${tab === v.tab ? 'active' : ''}" data-hub-set="ba.tab" data-value="${tab}" tabindex="${tab === v.tab ? 0 : -1}">${uiText(tab)}${tab === 'Broker Transaction' ? '<span class="tag ba-new" aria-hidden="true">New</span>' : ''}</button>`).join('');
    const view = v.tab === 'Broker Activity' ? brokerActivity() : v.tab === 'Stock Activity' ? stockActivity() : brokerTransaction();
    return `<div class="hub-page ba-page">${MAPSWidgets.guideTabs()}<div class="content-page"><div class="tabs hub-tabs ba-main-tabs" role="tablist" aria-label="Broker Analysis">${nav}</div>${filterBar()}${view}</div></div>`;
  }
  function setDay(day, keepFrom = true) {
    v.day = day === H.isoDay(latestDay()) ? '' : day;
    if (!keepFrom || v.from > day) v.from = '';
    v.dailyMonth = '';
    v.buyPage = v.sellPage = 0;
    chosenPoint = '';
  }
  function setStock(code, broker) {
    if (!H.stockBy(code)) return;
    if (v.stock !== code && !v.flowLocked) v.flowBrokers = null;
    if (v.stock !== code) v.dailyBrokers = [];
    v.stock = code;
    stockHistory.selectedStock = code;
    write(stockHistoryKey, stockHistory);
    const selected = codes(broker);
    if (selected.length > 1) {
      if (!v.flowLocked) v.flowBrokers = selected.join(',');
      v.dailyBrokers = selected;
    } else if (selected.length) {
      if (!v.flowLocked) addFlow(selected[0]);
      v.dailyBrokers = [selected[0], ...dailyCodes().filter(code => code !== selected[0])].slice(0, 5);
    }
    v.dailyPage = 0;
    persist();
  }
  function setBroker(code) {
    if (v.broker === code) return;
    v.broker = code;
    v.compare = v.compare.filter(other => other !== code);
    v.series = null;
    v.buyPage = v.sellPage = 0;
    if (selectedBrokers().length < 2) v.shared = false;
    chosenPoint = '';
    persist();
  }
  function setSeries(list) {
    v.series = [...new Set(list)].slice(0, 6).join(',');
    H.rerender();
  }
  function addFlow(code) {
    const list = stockFlowCodes(v.stock, flowScope()).map(row => row.b.code);
    if (!list.includes(code) && list.length >= 5) {
      toast('The flow chart shows at most 5 brokers.');
      return;
    }
    v.flowBrokers = [...new Set([...list, code])].join(',');
  }
  function addDaily(code) {
    const list = dailyCodes();
    if (!list.includes(code) && list.length >= 5) {
      toast('Daily Activity shows at most 5 brokers.');
      return;
    }
    v.dailyBrokers = [...new Set([...list, code])];
    v.dailyPage = 0;
  }
  function route(tab) {
    H.clearMax('ba');
    v.pickerOpen = '';
    v.tab = tab;
    routed = true;
    state.page = 'broker';
    render();
    document.getElementById('workspace').scrollTop = 0;
  }
  function openStock(code, broker) {
    if (state.page !== 'broker') setDay(H.isoDay(latestDay()), false);
    setStock(code, broker);
    if (codes(broker).length) setDay(H.isoDay(activeDay()), false);
    route('Stock Activity');
  }
  function openBroker(code, context) {
    v.activityPeers = [];
    setBroker(code);
    v.series = null;
    if (context?.date) setDay(context.date, false);
    else if (state.page !== 'broker') setDay(H.isoDay(latestDay()), false);
    if (H.INVESTORS.includes(context?.investor)) v.investor = context.investor;
    if (H.MARKETS.includes(context?.market)) v.market = context.market;
    persist();
    route('Broker Activity');
  }
  v.$onChange = prop => {
    if (prop === 'tab') {
      const previous = document.querySelector('.ba-main-tabs .tab.active')?.dataset.value;
      if (previous === 'Broker Activity' && v.tab === 'Broker Transaction' && v.activityPeers.length) {
        v.compare = codes([...v.activityPeers, ...v.compare]).filter(code => code !== v.broker).slice(0, 4);
        persist();
      }
      v.pickerOpen = '';
      H.clearMax('ba');
      chosenPoint = '';
    }
    if (['market', 'investor', 'dailyMode'].includes(prop)) v.dailyPage = 0;
    if (['market', 'investor', 'net'].includes(prop)) v.buyPage = v.sellPage = 0;
    if (['insiderSource', 'insiderAction'].includes(prop)) v.insiderPage = 0;
    if (['top', 'market', 'investor', 'transactionBroker'].includes(prop)) chosenPoint = '';
    if (savedFields.includes(prop)) persist();
  };

  function highlightSeries(node, active) {
    const chart = node.closest('.ba-chart-panel, [data-ba-panel="broker-flow"]')?.querySelector('.hub-fit');
    chart?.querySelectorAll('[data-chart-series]').forEach(path => path.classList.toggle('ba-muted-line', active && path.dataset.chartSeries !== node.dataset.baHighlightSeries));
  }
  function renderReadout(row) {
    const readout = document.querySelector('[data-ba-tx-readout]');
    if (!readout || readout.dataset.key === (row?.key || '')) return;
    readout.dataset.key = row?.key || '';
    readout.innerHTML = pointReadout(row);
    icons();
  }
  function highlightPoint(key) {
    const chart = document.querySelector('[data-ba-tx-chart]');
    chart?.querySelectorAll('[data-ba-tx-point]').forEach(node => node.classList.toggle('highlighted', node.dataset.baTxPoint === key));
    document.querySelectorAll('[data-ba-tx-cell]').forEach(node => node.classList.toggle('highlighted', node.dataset.baTxCell === key));
    if (key || !chosenPoint) renderReadout(transactionPoints.get(key));
    else renderReadout(transactionPoints.get(chosenPoint));
  }
  const interactive = e => e.target.closest?.('[data-ba-highlight-series],[data-ba-tx-point],[data-ba-tx-cell]');
  function updateHighlight(e, active) {
    const node = interactive(e);
    if (!node || node.contains(e.relatedTarget)) return;
    if (node.dataset.baHighlightSeries) highlightSeries(node, active);
    else highlightPoint(active ? node.dataset.baTxPoint || node.dataset.baTxCell : '');
  }
  document.addEventListener('pointerover', e => updateHighlight(e, true));
  document.addEventListener('pointerout', e => updateHighlight(e, false));
  document.addEventListener('focusin', e => updateHighlight(e, true));
  document.addEventListener('focusout', e => updateHighlight(e, false));

  function selectPoint(key) {
    const row = transactionPoints.get(key);
    if (!row) return;
    chosenPoint = key;
    v.transactionBroker = row.broker;
    H.rerender();
    const table = document.querySelector('.ba-transaction-table'), cell = table?.querySelector('[data-ba-tx-cell="' + key + '"]');
    if (table && cell) table.scrollTop = Math.max(0, table.scrollTop + cell.getBoundingClientRect().top - table.getBoundingClientRect().top - 54);
    document.querySelector('[data-ba-tx-point="' + key + '"]')?.focus({ preventScroll: true });
  }
  function refreshMarketData(changed) {
    const plot = document.querySelector('[data-ba-tx-chart]'), marketTime = document.querySelector('[data-ba-quote-time]');
    if (!plot) return;
    if (changed.some(code => plot.querySelector('[data-quote-stock="' + code + '"]'))) {
      quoteDirty = true;
      lastQuoteAt = new Date();
    }
    if (!quoteDirty || plot.contains(document.activeElement) || plot.matches(':hover')) return;
    quoteDirty = false;
    const selected = selectedBrokers(), groups = transactionGroups(selected);
    plot.innerHTML = transactionPlot(groups, selected, colorsFor(transactionColors, selected));
    marketTime.textContent = quoteStamp();
    icons();
  }

  let pickerButton = '';
  function refreshList() {
    const list = document.getElementById('ba-broker-list'), input = document.querySelector('[data-ba-broker-input][aria-expanded="true"]');
    if (!list || !input) return;
    list.innerHTML = brokerList();
    icons();
    const hot = list.querySelector('.hot');
    if (hot) {
      input.setAttribute('aria-activedescendant', hot.id);
      if (hot.offsetTop < list.scrollTop || hot.offsetTop + hot.offsetHeight > list.scrollTop + list.offsetHeight) {
        const row = hot.getBoundingClientRect(), bounds = list.getBoundingClientRect();
        if (row.top < bounds.top) list.scrollTop += row.top - bounds.top;
        if (row.bottom > bounds.bottom) list.scrollTop += row.bottom - bounds.bottom;
      }
    } else input.removeAttribute('aria-activedescendant');
  }
  function focusPicker(kind) {
    const target = document.querySelector('[data-ba-broker-input="' + kind + '"]') || document.querySelector('[data-ba-picker="' + kind + '"]');
    restoringPickerFocus = true;
    target?.focus({ preventScroll: true });
    restoringPickerFocus = false;
  }
  function openPicker(kind, query = '', fromButton = false) {
    if (v.pickerOpen === kind) return;
    v.pickerOpen = kind;
    v.brokerQuery = query;
    pickerButton = fromButton ? kind : '';
    pickIndex = 0;
    H.rerender();
    focusPicker(kind);
    refreshList();
  }
  function closePicker(restore = false) {
    const kind = v.pickerOpen;
    v.pickerOpen = '';
    if (restore) {
      H.rerender();
      focusPicker(kind || pickerButton);
    }
  }
  function pickBroker(code) {
    const kind = v.pickerOpen;
    if (kind === 'flow') addFlow(code);
    else if (kind === 'daily') addDaily(code);
    else if (kind === 'broker' && v.broker) {
      if (activityBrokers().length >= 5) return;
      v.activityPeers = codes([...v.activityPeers, code]);
      v.series = null;
      v.buyPage = v.sellPage = 0;
    }
    else if (kind === 'transaction' && v.broker) {
      if (selectedBrokers().length >= 5) return;
      v.compare = [...new Set([...v.compare, code])];
      v.transactionBroker = code;
      chosenPoint = '';
    } else setBroker(code);
    persist();
    closePicker(true);
  }
  function updateDate(control) {
    const key = control.value, day = asDay(key), [id, field] = control.dataset.baDate.split(':');
    if (!key || !tradingDay(day) || key < control.min || key > control.max) {
      toast('Choose a trading day within the displayed range.');
      H.rerender();
      return;
    }
    if (!field && id === 'day') setDay(key);
    else if (field && stockLocal[id]) {
      stockLocal[id][field] = key;
      if (field === 'date' && stockLocal[id].from > key) stockLocal[id].from = '';
    } else {
      v[id] = key;
      if (id.startsWith('daily')) v.dailyPage = 0;
      if (id.startsWith('insider')) v.insiderPage = 0;
    }
    H.rerender();
    document.querySelector('[data-ba-date="' + control.dataset.baDate + '"]')?.focus({ preventScroll: true });
  }
  const stockMenu = [['Add to Watchlist', 'star', 'watch']];
  document.addEventListener('click', e => {
    const t = e.target, button = t.closest('button');
    if (!button) {
      if (v.pickerOpen && !t.closest('.ba-picker')) { closePicker(); H.rerender(); }
      return;
    }
    const d = button.dataset;
    if (d.baStockSearch !== undefined || d.baAddSeries !== undefined) { openStockSearch(d.baAddSeries !== undefined); return; }
    if (d.baClearStock !== undefined) {
      H.clearMax('ba');
      v.pickerOpen = '';
      v.stock = '';
      stockHistory.selectedStock = '';
      write(stockHistoryKey, stockHistory);
      H.rerender();
      document.querySelector('[data-ba-stock-search]')?.focus({ preventScroll: true });
      return;
    }
    if (d.baPickBroker) { pickBroker(d.baPickBroker); return; }
    if (d.baPicker) { openPicker(d.baPicker, '', true); return; }
    if (d.baBfilter) {
      v.brokerFilter = d.baBfilter;
      pickIndex = 0;
      for (const tab of button.parentElement.children) {
        tab.classList.toggle('active', tab === button);
        tab.setAttribute('aria-pressed', tab === button);
      }
      focusPicker(v.pickerOpen);
      refreshList();
      return;
    }
    if (d.baActivityRemove) {
      const remaining = activityBrokers().filter(code => code !== d.baActivityRemove);
      setBroker(remaining[0] || '');
      v.activityPeers = remaining.slice(1);
      v.series = null;
      v.buyPage = v.sellPage = 0;
      persist();
      H.rerender();
      focusPicker('broker');
      return;
    }
    if (d.baResetSeries !== undefined) { v.series = null; H.rerender(); return; }
    if (d.baRemoveSeries || d.baSeriesToggle) {
      const list = activityCodes(), code = d.baRemoveSeries || d.baSeriesToggle;
      if (!list.includes(code) && list.length >= 6) toast('The chart shows at most 6 stocks.');
      else {
        setSeries(list.includes(code) ? list.filter(stock => stock !== code) : [...list, code]);
        if (d.baSeriesToggle) document.querySelector('[data-ba-series-toggle="' + code + '"]')?.focus({ preventScroll: true });
      }
      return;
    }
    if (d.baOpenStock) { openStock(d.baOpenStock, d.broker); return; }
    if (d.baOpenBroker) { openBroker(d.baOpenBroker, d); return; }
    if (d.baRowMenu) {
      H.openMenu(d.baRowMenu, button, [
        { label: 'Open Stock Activity', icon: 'chart-network', run: () => openStock(d.baRowMenu, activityBrokers()) },
        { label: 'Open chart', icon: 'chart-candlestick', run: () => MAPSStockDetail.openSection(d.baRowMenu, 'Chart') }
      ], stockMenu);
      return;
    }
    if (d.baStep) {
      let day = shiftDay(activeDay(), Number(d.baStep));
      while (!tradingDay(day)) day = shiftDay(day, Number(d.baStep));
      if (day >= firstDay() && day <= latestDay()) setDay(H.isoDay(day));
      H.rerender();
      const next = document.querySelector('[data-ba-step="' + d.baStep + '"]');
      (next?.disabled ? document.querySelector('[data-ba-date="day"]') : next)?.focus({ preventScroll: true });
      return;
    }
    if (d.baLatest !== undefined || d.baFocusDate) {
      const currentMonth = v.dailyMonth;
      setDay(d.baFocusDate || H.isoDay(latestDay()), false);
      if (d.baFocusDate) v.dailyMonth = currentMonth || d.baFocusDate.slice(0, 7);
      H.rerender();
      return;
    }
    if (d.baSort) {
      const sort = sorts[d.baSort] || { key: 'value', direction: -1 };
      sorts[d.baSort] = { key: d.column, direction: sort.key === d.column ? -sort.direction : -1 };
      if (d.baSort === 'topbuy') v.buyPage = 0;
      if (d.baSort === 'topsell') v.sellPage = 0;
      H.rerender();
      document.querySelector('[data-ba-sort="' + d.baSort + '"][data-column="' + d.column + '"]')?.focus({ preventScroll: true });
      return;
    }
    if (d.baLink) {
      if (stockLocal[d.baLink]) delete stockLocal[d.baLink];
      else stockLocal[d.baLink] = scope();
      H.rerender();
      document.querySelector('[data-ba-link="' + d.baLink + '"]')?.focus({ preventScroll: true });
      return;
    }
    if (d.baFlowLock !== undefined) {
      if (!v.flowLocked) v.flowBrokers = stockFlowCodes(v.stock, flowScope()).map(row => row.b.code).join(',');
      v.flowLocked = !v.flowLocked;
      persist();
      H.rerender();
      return;
    }
    if (d.baFlowRemove || d.baIncludeBroker || d.baDailyRemove) {
      if (d.baFlowRemove) v.flowBrokers = stockFlowCodes(v.stock, flowScope()).map(row => row.b.code).filter(code => code !== d.baFlowRemove).join(',');
      if (d.baDailyRemove) v.dailyBrokers = dailyCodes().filter(code => code !== d.baDailyRemove);
      if (d.baIncludeBroker) { addFlow(d.baIncludeBroker); addDaily(d.baIncludeBroker); }
      persist();
      H.rerender();
      return;
    }
    if (d.baTxPoint) { selectPoint(d.baTxPoint); return; }
    if (d.baTxRemove) {
      v.compare = v.compare.filter(code => code !== d.baTxRemove);
      if (v.broker === d.baTxRemove) setBroker(v.compare[0] || '');
      if (selectedBrokers().length < 2) v.shared = false;
      chosenPoint = '';
      persist();
      H.rerender();
      return;
    }
    if (d.baTxInfo !== undefined) {
      modal('How to read the transaction map', '<div class="doc-section"><p>Above zero is net buy. Below zero is net sell. The vertical distance uses a square-root scale.</p><p>The left side shows a last price above the net reference price. The right side shows a lower price. Points at exactly 0% are counted separately.</p><p>Reference price uses net value ÷ (net lots × 100). Top N ranks stocks by absolute net value for the selected day. Shared Stock shows the intersection of those lists.</p><p>Favorable and unfavorable describe price movement relative to that reference. The chart cannot measure the broker’s actual profit or loss.</p></div>', btn('Close', 'close', 'primary'));
      return;
    }
    if (d.baInsiderReset !== undefined) {
      Object.assign(v, { insiderSource: 'All', insiderAction: 'All Action', insiderFrom: '', insiderTo: '', insiderPage: 0 });
      H.rerender();
      return;
    }
    if (v.pickerOpen && !t.closest('.ba-picker')) {
      closePicker();
      if (document.querySelector('.ba-pop')) H.rerender();
    }
  });
  document.addEventListener('change', e => {
    const t = e.target, d = t.dataset;
    if (d.baDate) { updateDate(t); return; }
    if (d.baLocalFilter && stockLocal[d.id]) { stockLocal[d.id][d.baLocalFilter] = t.value; H.rerender(); return; }
    if (d.baShared !== undefined) { v.shared = selectedBrokers().length > 1 && t.checked; chosenPoint = ''; H.rerender(); return; }
    if (d.baMonthPart) {
      const current = v.dailyMonth || H.isoDay(activeDay()).slice(0, 7);
      const start = H.isoDay(firstDay()).slice(0, 7), end = H.isoDay(latestDay()).slice(0, 7);
      const month = d.baMonthPart === 'year' ? t.value + current.slice(4) : t.value;
      v.dailyMonth = month < start ? start : month > end ? end : month;
      H.rerender();
    }
  });
  document.addEventListener('focusin', e => {
    const kind = e.target.dataset.baBrokerInput;
    if (kind && !restoringPickerFocus) openPicker(kind);
  });
  document.addEventListener('input', e => {
    const kind = e.target.dataset.baBrokerInput;
    if (!kind) return;
    v.brokerQuery = e.target.value;
    pickIndex = 0;
    if (v.pickerOpen !== kind) openPicker(kind, e.target.value);
    else refreshList();
  });
  document.addEventListener('keydown', e => {
    const tab = e.target.closest('.ba-main-tabs [role="tab"]');
    if (tab && ['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) {
      const i = tabs.indexOf(tab.dataset.value);
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      const replacement = '.ba-main-tabs [data-value="' + tabs[next] + '"]';
      e.preventDefault();
      document.querySelector(replacement)?.click();
      document.querySelector(replacement)?.focus();
      return;
    }
    const kind = e.target.dataset.baBrokerInput;
    if (!kind && !(e.key === 'Escape' && e.target.closest('.ba-pop'))) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!v.pickerOpen) { openPicker(kind); return; }
      const list = brokerMatches();
      pickIndex = (pickIndex + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % Math.max(1, list.length);
      refreshList();
    } else if (e.key === 'Enter' && v.pickerOpen) {
      e.preventDefault();
      const broker = brokerMatches()[pickIndex];
      if (broker) pickBroker(broker.code);
    } else if (e.key === 'Escape' && v.pickerOpen) {
      e.preventDefault();
      e.stopImmediatePropagation();
      closePicker(true);
    }
  }, true);

  function detail(code, kind, options = {}) {
    const s = H.stockBy(code);
    if (!s) return '';
    const previous = panelWidget;
    const days = H.periodRange(options.period || 'Latest').days;
    const current = { investor: options.investor || v.investor, market: options.market || v.market, date: H.isoDay(days.at(-1)), from: H.isoDay(days[0]) };
    panelWidget = true;
    try {
      if (kind === 'Broker Summary') return brokerSummary(s, current, days);
      if (kind === 'Broker Flow') return brokerFlow(s, current, days);
      if (kind === 'Broker Distribution') return distribution(s, current, days);
      if (kind === 'Insider') return insider(s);
      return '';
    } finally { panelWidget = previous; }
  }
  window.MAPSBroker = { page, openStock, openBroker, detail, refreshMarketData };
  window.MAPSWidgets?.register([
    { id: 'broker-summary', render: widget => '<div class="hub-widget">' + detail(widget.code, 'Broker Summary') + '</div>' },
    { id: 'broker-distribution', name: 'Broker Distribution', category: 'Analysis', icon: 'git-fork',
      description: 'Compare gross buying and selling by broker.', w: 5, h: 9, minW: 4, minH: 7,
      render: widget => '<div class="hub-widget">' + detail(widget.code, 'Broker Distribution') + '</div>' }
  ]);
})();
