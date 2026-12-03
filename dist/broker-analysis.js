'use strict';
/*
 * Broker Analysis (reference: mapping-fitur-broker-analysis-desktop.md, BA01–BA16).
 * Two directions over one broker × stock × day cube (MAPSHub.cell): Broker Activity
 * (broker first) and Stock Activity (stock first). Shared filters use the same
 * definitions everywhere so charts, rankings and summaries never contradict each other.
 */
(() => {
  const H = window.MAPSHub, M = window.MAPSBrokerModel;
  const { compact, signedPct, tone, rand, rng, seg, select, demoTag, empty, dateFmt, PALETTE, logo } = H;
  const PRESETS = ['Latest', 'Prev Day', 'Last 7D', 'This Month', 'Prev Month', 'Last 1M', 'Last 3M', 'Last 6M', 'Year to Date', 'Last 1Y'];

  const v = H.view('ba', {
    tab: 'Broker Activity', period: 'Latest', basis: 'Value', investor: 'All Investor', market: 'Regular', net: 'Net',
    broker: 'YP', brokerFilter: 'All', brokerQuery: '', pickerOpen: '', series: null, hidden: '',
    stock: 'BBCA', flowBrokers: 'YP,AK,CC', dailyBroker: 'YP', dailyMonth: '', dailyPage: 0, dailyMode: 'Daily', dailyView: 'Calendar', ownTab: 'Shareholders', ownerMonth: 0, holdScope: 'All', insiderSource: 'All', insiderAction: 'All Action'
  });
  v.$onChange = prop => {
    if (prop === 'broker') { v.series = null; v.hidden = ''; }
    if (['period', 'stock', 'dailyBroker', 'dailyMode', 'investor', 'market'].includes(prop)) v.dailyPage = 0;
    if (prop === 'period') v.dailyMonth = '';
    if (prop === 'tab') { v.pickerOpen = ''; H.clearMax('ba'); if(v.tab==='Broker Activity'&&!H.broker(v.broker)){v.broker='YP';v.series=null;v.hidden='';} }
  };
  const filters = () => ({ investor: v.investor, market: v.market });
  const metric = (a, side) => v.basis === 'Value' ? a[side + 'Val'] : a[side + 'Lot'];
  const priceText = value => value===null||!Number.isFinite(value)?'—':fmt(value);
  const unit = x => v.basis === 'Value' ? compact(x) : compact(x) + ' lot';

  // ---------- shared filter bar ----------
  function filterBar() {
    const range = H.periodRange(v.period);
    return `<div class="ba-filters"><div class="hub-row ba-period">${icon('calendar-days')}${select('ba.period', PRESETS, v.period, 'Period')}<span class="ba-range" title="Normalised trading days">${range.label} · ${range.days.length} trading day${range.days.length > 1 ? 's' : ''}</span></div>
      <div class="hub-row ba-filter-options">${seg('ba.net', ['Net', 'Gross'], v.net, 'aria-label="Ranking mode"')}${seg('ba.basis', ['Value', 'Volume'], v.basis, 'aria-label="Calculation basis"')}${select('ba.investor', H.INVESTORS, v.investor, 'Investor', value => uiText(value === 'All Investor' ? 'All Investors' : value))}${select('ba.market', H.MARKETS, v.market, 'Market', orderMarketLabel)}</div></div>`;
  }

  // ---------- Broker Activity ----------
  function rankings(brokerCode, days) {
    return H.active().map(s => ({ s, a: H.aggregate(brokerCode, s.code, days, filters()) }));
  }
  // Broker picker: an always-visible search field (as in the reference) with a results popover.
  // Typing filters the list in place (no page re-render), arrows move, Enter picks, Escape closes.
  let pickIndex = 0, restoringPickerFocus = false;
  function brokerMatches() {
    const q = v.brokerQuery.trim().toLowerCase();
    return H.brokers.filter(x => (v.brokerFilter === 'All' || x.type === v.brokerFilter) && (!q || (x.code + ' ' + x.name).toLowerCase().includes(q)));
  }
  function brokerList() {
    const list = brokerMatches(); pickIndex = Math.min(pickIndex, Math.max(0, list.length - 1));
    return list.map((x, i) => `<li role="option" id="ba-opt-${x.code}" aria-selected="${i === pickIndex}" class="${i === pickIndex ? 'hot' : ''}"><button type="button" data-ba-pick-broker="${x.code}"><span class="ba-radio ${x.code === v.broker ? 'on' : ''}" aria-hidden="true"></span><b>${x.code}</b><span class="ba-broker-name">${esc(x.name)}</span><small class="tag">${x.type}</small></button></li>`).join('') || `<li class="ba-noresult">${empty('No broker found', 'Try a broker code such as YP or a name.', 'search-x')}</li>`;
  }
  function brokerPicker() {
    const b = H.broker(v.broker), open = v.pickerOpen === 'broker';
    const pop = open ? `<div class="ba-pop" role="dialog" aria-label="Select Broker"><div class="hub-row ba-pop-head"><strong>Select Broker</strong><div class="hub-seg">${['All', 'Local', 'BUMN', 'Foreign'].map(f => `<button type="button" data-ba-bfilter="${f}" class="${f === v.brokerFilter ? 'active' : ''}" aria-pressed="${f === v.brokerFilter}">${f}</button>`).join('')}</div></div><ul class="ba-pop-list" role="listbox" id="ba-broker-list" aria-label="Brokers">${brokerList()}</ul></div>` : '';
    return `<div class="ba-picker">${b ? `<span class="chip active">${b.code} · ${esc(b.name)}<button class="ba-chip-x" data-ba-clear-broker aria-label="Clear broker">${icon('x')}</button></span>` : ''}<label class="pf-search ba-search">${icon('search')}<input id="ba-broker-q" type="search" placeholder="Search Broker" autocomplete="off" value="${esc(v.brokerQuery)}" role="combobox" aria-expanded="${open}" aria-controls="ba-broker-list" aria-autocomplete="list" aria-activedescendant="${open&&brokerMatches().length?'ba-opt-'+brokerMatches()[pickIndex].code:''}" aria-label="Search broker by code or name"></label>${pop}</div>`;
  }
  function brokerActivity() {
    if (!v.broker) return `${brokerPicker()}${empty('Select a broker', 'Search a broker code or name above to see the stocks it bought and sold.', 'users')}`;
    const range = H.periodRange(v.period), rows = rankings(v.broker, range.days);
    const isNet = v.net === 'Net';
    const buyKey = r => isNet ? metric(r.a, 'b') - metric(r.a, 's') : metric(r.a, 'b');
    const sellKey = r => isNet ? metric(r.a, 's') - metric(r.a, 'b') : metric(r.a, 's');
    const topBuy = [...rows].sort((a, b) => buyKey(b) - buyKey(a)).filter(r => buyKey(r) > 0).slice(0, 10);
    const topSell = [...rows].sort((a, b) => sellKey(b) - sellKey(a)).filter(r => sellKey(r) > 0).slice(0, 10);
    if (v.series === null) v.series = [...topBuy.slice(0, 3), ...topSell.slice(0, 2)].map(r => r.s.code).join(',');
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
    const add = symbols.length < 8 ? `<span class="ba-stock-picker" data-ba-series-slot>${MAPSStockPicker.trigger('','Add symbol to chart','data-ba-add-series')}</span>` : '<span class="hub-note">Maximum 8 series</span>';
    const sideTable = (list, side) => {
      const mid = side === 'b' ? 'topbuy' : 'topsell';
      return `<section class="panel ba-rank ${H.isMax('ba', mid) ? 'is-max' : ''}"><div class="panel-header"><h2 class="panel-title ${side === 'b' ? 'up' : 'down'}">Top ${side === 'b' ? 'Buy' : 'Sell'}</h2><div class="hub-row"><span class="hub-note">${isNet ? 'Ranked by net' : 'Ranked by gross'} ${v.basis.toLowerCase()} · ${rows.length} active stocks</span>${H.maxButton('ba', mid, 'Top ' + (side === 'b' ? 'Buy' : 'Sell'))}</div></div><div class="table-wrap"><table class="data hub-table"><thead><tr><th>Code</th><th>Last 7D</th><th>${isNet?'Net Value':side==='b'?'Buy Value':'Sell Value'}</th><th>${isNet?'Net Lots':side==='b'?'Buy Lots':'Sell Lots'}</th><th>Freq</th><th>${side==='b'?'Avg Buy Price':'Avg Sell Price'}</th><th><span class="sr-only">Chart and actions</span></th></tr></thead><tbody>${list.length ? list.map(r => {
        const last7 = H.periodRange('Last 7D').days.map(d => { const c = H.cell(v.broker, r.s.code, d, filters()); return metric(c, 'b') - metric(c, 's'); });
        const on = symbols.includes(r.s.code);
        return `<tr data-hub-row="${r.s.code}"><td>${H.symbolCell(r.s)}</td><td>${H.sparkline(last7.reduce((acc, x) => (acc.push((acc.at(-1) || 0) + x), acc), []))}</td><td>${compact(isNet?r.a[side+'Val']-r.a[(side==='b'?'s':'b')+'Val']:r.a[side+'Val'])}</td><td>${compact(isNet?r.a[side+'Lot']-r.a[(side==='b'?'s':'b')+'Lot']:r.a[side+'Lot'])}</td><td>${fmt(r.a[side + 'Freq'])}</td><td>${priceText(r.a[side + 'Avg'])}</td><td class="ba-actions"><button class="icon-btn small ${on ? 'is-on' : ''}" data-ba-series-toggle="${r.s.code}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Show'} ${r.s.code} on chart" title="${on ? 'Shown on chart' : 'Show on chart'}">${icon(on ? 'eye' : 'eye-off')}</button><button class="icon-btn small" data-hub-stock="${r.s.code}" aria-label="${r.s.code} actions">${icon('ellipsis')}</button></td></tr>`;
      }).join('') : `<tr><td colspan="7">${empty('No ' + (side === 'b' ? 'buy' : 'sell') + ' activity')}</td></tr>`}</tbody></table></div></section>`;
    };
    return `${brokerPicker()}
      <section class="panel ba-chart-panel ${H.isMax('ba', 'chart') ? 'is-max' : ''}"><div class="panel-header"><h2 class="panel-title">Broker Transaction Detail · ${v.broker}</h2><div class="hub-row"><button class="btn small" data-ba-reset-series>Reset chart</button>${seg('ba.period', ['Latest', 'Last 7D', 'Last 1M', 'Last 3M', 'Year to Date', 'Last 1Y'].filter(Boolean), v.period, 'aria-label="Quick period"')}${H.maxButton('ba', 'chart', 'Broker transaction chart')}</div></div>
      <div class="ba-chart">${visible.length ? H.fitChart(visible, { minH: 120, labels, zero: true, ariaLabel: 'Cumulative net ' + v.basis.toLowerCase() + ' by symbol', format: unit }) : empty(symbols.length?'All series hidden':'No symbols selected',symbols.length?'Turn a symbol back on below.':'Add a symbol below to compare its activity.')}</div>
      <div class="ba-legends">${legend}${add}</div></section>
      <div class="ba-two ${H.anyMax('ba') ? 'hub-maxed' : ''}">${sideTable(topBuy, 'b')}${sideTable(topSell, 's')}</div>`;
  }

  // ---------- Stock Activity ----------
  const stockHistoryKey='maps-broker-stock-search-v1';
  let stockHistory={};try{stockHistory=JSON.parse(localStorage.getItem(stockHistoryKey)||'{}')||{};if(typeof stockHistory!=='object'||Array.isArray(stockHistory))stockHistory={}}catch{}
  if(stocks.some(s=>s.code===stockHistory.selectedStock))v.stock=stockHistory.selectedStock;
  function openStockSearch(mode){
    const add=mode==='series',slot=app.querySelector(add?'[data-ba-series-slot]':'[data-ba-stock-slot]'),attr=add?'data-ba-add-series':'data-ba-stock-search',label=add?'Add symbol to chart':'Search Broker stock';
    MAPSStockPicker.open({id:'broker-'+mode,slot,label,caption:add?'Broker Transaction Detail':'Broker Transaction by Stock',getCode:()=>add?'':v.stock,getRecent:()=>Array.isArray(stockHistory[mode])?stockHistory[mode]:[],setRecent:codes=>{stockHistory[mode]=codes;try{localStorage.setItem(stockHistoryKey,JSON.stringify(stockHistory))}catch{toast('Recent searches could not be saved.')}},restore:()=>MAPSStockPicker.trigger(add?'':v.stock,label,attr),filter:add?s=>!(v.series||'').split(',').includes(s.code):null,onSelect:(code,remember)=>{remember();if(add)setSeries([...(v.series||'').split(',').filter(Boolean),code]);else{v.stock=code;stockHistory.selectedStock=code;try{localStorage.setItem(stockHistoryKey,JSON.stringify(stockHistory))}catch{}v.$onChange('stock');H.rerender()}}});
  }
  document.addEventListener('click',e=>{if(e.target.closest('[data-ba-stock-search]'))openStockSearch('stock');else if(e.target.closest('[data-ba-add-series]'))openStockSearch('series')});
  function stockHeader(s) {
    return `<div class="ba-stock-head">${logo(s)}<div><div class="hub-row"><strong>${s.code}</strong><span class="tag">${esc(s.sector)}</span></div></div><div class="ba-stock-price">${H.changeCell(s)}<small>Simulated quote · broker history below is fixed</small></div><span class="ba-stock-picker" data-ba-stock-slot>${MAPSStockPicker.trigger(s.code,'Search Broker stock','data-ba-stock-search')}</span><button class="btn small" data-hub-stock="${s.code}">${icon('ellipsis')}Actions</button></div>`;
  }
  function brokerTotals(code, days) {
    return H.brokers.map(b => ({ b, a: H.aggregate(b.code, code, days, filters()) }));
  }
  function brokerFlow(s, days) {
    const selected = [...new Set(v.flowBrokers.split(',').filter(code => H.broker(code)))];
    const intraday = days.length === 1, times = ['09:00','09:30','10:00','10:30','11:00','11:30','12:00','13:30','14:00','14:30','15:00','15:30','16:00'];
    const labels = intraday ? times : days.map(d => dateFmt(d, {day:'2-digit',month:'short'}));
    const rows = selected.map((code,i) => ({code,b:H.broker(code),color:PALETTE[(i+1)%PALETTE.length],a:H.aggregate(code,s.code,days,filters())}));
    const series = rows.map(row => { const cells=days.map(d=>H.cell(row.code,s.code,d,filters())); const values=intraday?M.intraday(metric(row.a,'b')-metric(row.a,'s'),times.length, times.map((_,i)=>rand(s.code+row.code+i,0.2,1))):M.cumulative(cells,v.basis);return {code:row.code,color:row.color,values}; });
    const all = brokerTotals(s.code,days), totals=M.totals(all.map(r=>r.a)), gross=totals.bVal+totals.sVal;
    const charts = `<div class="ba-flow"><div class="ba-axis-label">Cumulative net ${v.basis==='Volume'?'lot':'value'}</div>${series.length?H.fitChart(series,{minH:175,zero:true,labels,ariaLabel:'Cumulative broker flow',format:unit}):empty('Add a broker to compare flow')}</div>`;
    const amounts = `<div class="ba-flow-table"><div class="hub-row ba-sub"><strong>Selected-period totals</strong><span class="hub-note">${H.periodRange(v.period).label}</span></div><div class="table-wrap"><table class="data hub-table ba-flow-totals"><thead><tr><th>Broker</th><th>Buy Val</th><th>Sell Val</th><th>Net Val</th><th>Net Lot</th><th>B.Avg</th><th>S.Avg</th><th>Share</th></tr></thead><tbody>${rows.map(row=>`<tr data-flow-broker="${row.code}"><td><span class="ba-flow-code"><i style="background:${row.color}"></i><button class="link-btn" data-ba-open-broker="${row.code}" title="${esc(row.b.name)}">${row.code}</button></span></td><td>${compact(row.a.bVal)}</td><td>${compact(row.a.sVal)}</td><td class="${tone(row.a.nVal)}" data-net-value="${row.a.nVal}">${row.a.nVal>0?'+':''}${compact(row.a.nVal)}</td><td class="${tone(row.a.nLot)}" data-net-lot="${row.a.nLot}">${row.a.nLot>0?'+':''}${compact(row.a.nLot)}</td><td>${priceText(row.a.bAvg)}</td><td>${priceText(row.a.sAvg)}</td><td>${gross?fmt((row.a.bVal+row.a.sVal)/gross*100,1):'0'}%</td></tr>`).join('')}</tbody><tfoot><tr><td>All ${all.length}</td><td>${compact(totals.bVal)}</td><td>${compact(totals.sVal)}</td><td colspan="4"></td><td>100%</td></tr></tfoot></table></div></div>`;
    const chips=rows.map(row=>`<span class="ba-legend"><span><i style="background:${row.color}"></i>${row.code} <b class="${tone(metric(row.a,'b')-metric(row.a,'s'))}">${unit(metric(row.a,'b')-metric(row.a,'s'))}</b></span><button class="ba-chip-x" data-ba-flow-remove="${row.code}" aria-label="Remove ${row.code}">${icon('x')}</button></span>`).join('');
    const add=selected.length<6?`<label class="hub-select"><span class="sr-only">Add broker</span><select data-ba-flow-add aria-label="Add broker"><option value="">+ Broker</option>${H.brokers.filter(b=>!selected.includes(b.code)).map(b=>`<option value="${b.code}">${b.code} · ${esc(b.name)}</option>`).join('')}</select></label>`:'<span class="hub-note">6 brokers selected</span>';
    return card('Broker Flow',`<div class="ba-flow-wrap"><div class="ba-flow-main">${charts}<div class="ba-legends">${chips}${add}</div></div>${amounts}</div>`,'ba-wide');
  }
  function ranked(s,days,limit=5){const rows=brokerTotals(s.code,days);return {rows,buy:M.rank(rows,'b',v.basis,v.net,limit),sell:M.rank(rows,'s',v.basis,v.net,limit)};}
  function brokerSummary(s, days, showMethod=true) {
    const {rows,buy,sell}=ranked(s,days,5), grossBuy=M.rank(rows,'b',v.basis,'Gross',5),grossSell=M.rank(rows,'s',v.basis,'Gross',5);
    const total=rows.reduce((n,r)=>n+metric(r.a,'b'),0),top5=grossBuy.reduce((n,r)=>n+r.amount,0)-grossSell.reduce((n,r)=>n+r.amount,0);
    const score=total?Math.max(-1,Math.min(1,top5/total/0.3)):0,label=score<=-0.5?'Big Distribution':score<-.15?'Distribution':score<=.15?'Neutral':score<.5?'Accumulation':'Big Accumulation';
    const table=(list,side)=>`<div><h3 class="${side==='b'?'up':'down'} ba-sub">${v.net==='Net'?'Net ':''}${side==='b'?'Buyers':'Sellers'}</h3><table class="data hub-table ba-summary-table"><thead><tr><th>Broker</th><th>${v.net==='Net'?'Net ':''}${v.basis==='Value'?'Value':'Lot'}</th><th>${side==='b'?'Buy':'Sell'} avg</th></tr></thead><tbody>${list.map(r=>`<tr data-summary-side="${side}" data-broker="${r.b.code}" data-amount="${r.amount}"><td><button class="link-btn ba-type-${r.b.type}" data-ba-open-broker="${r.b.code}" title="${esc(r.b.name)}">${r.b.code}</button></td><td>${compact(r.amount)}</td><td>${priceText(r.a[side+'Avg'])}</td></tr>`).join('')||'<tr><td colspan="3">No matching activity</td></tr>'}</tbody></table></div>`;
    return card('Broker Summary',`<div class="ba-gauge" role="meter" aria-valuemin="-1" aria-valuemax="1" aria-valuenow="${score.toFixed(2)}" aria-label="Broker Action" aria-valuetext="${label}"><div class="ba-gauge-bar"><i style="left:${(score+1)*50}%"></i></div><div class="ba-gauge-labels"><span>Distribution</span><span>Neutral</span><span>Accumulation</span></div></div><div class="ba-two compact">${table(buy,'b')}${table(sell,'s')}</div>${showMethod?`<details class="ba-method"><summary>How this is calculated</summary><p>Rankings use ${v.net.toLowerCase()} ${v.basis.toLowerCase()} for the selected dates and filters. Net buyers and sellers exclude non-positive amounts. Average prices use the gross side, not net value ÷ net lot.</p><p>The gauge compares gross top-five buy and sell ${v.basis.toLowerCase()} as a share of total buy ${v.basis.toLowerCase()}, with ±30% at the ends. It stays unchanged when Net/Gross ranking is switched.</p></details>`:''}`);
  }
  function distribution(s, days) {
    const {buy,sell}=ranked(s,days), max=Math.max(1,...buy.concat(sell).map(r=>r.amount));
    const color=type=>type==='Foreign'?'#e05c60':type==='BUMN'?'#2fb380':'#4789e5';
    const list=(rows,side)=>`<div class="ba-distribution-side"><h3 class="ba-sub ${side==='b'?'up':'down'}">${v.net==='Net'?'Net ':''}${side==='b'?'Buyers':'Sellers'}</h3><ol>${rows.map(r=>`<li data-distribution-side="${side}" data-broker="${r.b.code}" data-amount="${r.amount}"><button class="link-btn" data-ba-open-broker="${r.b.code}" title="${esc(r.b.name)}">${r.b.code}</button><div class="ba-distribution-track"><span style="width:${r.amount/max*100}%;background:${color(r.b.type)}"></span></div><strong>${unit(r.amount)}</strong></li>`).join('')||'<li>No matching activity</li>'}</ol></div>`;
    return card('Broker Distribution',`<p class="ba-context">Top 5 · ${v.net} ${v.basis==='Volume'?'lot':'value'} · ${H.periodRange(v.period).label}</p><div class="ba-distribution">${list(buy,'b')}${list(sell,'s')}</div><div class="ba-type-legend"><span><i style="background:#4789e5"></i>Local</span><span><i style="background:#2fb380"></i>BUMN</span><span><i style="background:#e05c60"></i>Foreign</span></div>`);
  }
  function daily(s, days) {
    const b=H.broker(v.dailyBroker)||H.brokers[0], monthKey=d=>H.isoDay(d).slice(0,7), months=[...new Set(days.map(monthKey))];
    const month=months.includes(v.dailyMonth)?v.dailyMonth:months.at(-1), monthDays=days.filter(d=>monthKey(d)===month), [year,m]=month.split('-').map(Number), first=new Date(year,m-1,1,12);
    const lead=(first.getDay()+6)%7,count=new Date(year,m,0).getDate(), cellsByDate=new Map(days.map(d=>[H.isoDay(d),H.cell(b.code,s.code,d,filters())]));
    const stats=M.totals(monthDays.map(d=>cellsByDate.get(H.isoDay(d))));
    const cells=[...Array(lead).fill('<div class="ba-cal-cell blank" aria-hidden="true"></div>'),...Array.from({length:count},(_,i)=>{const date=new Date(year,m-1,i+1,12),key=H.isoDay(date),a=cellsByDate.get(key);return `<div class="ba-cal-cell ${a?'has '+tone(metric(a,'b')-metric(a,'s')):'outside'}" data-calendar-date="${key}" ${a?`data-net-value="${a.bVal-a.sVal}" data-net-lot="${a.bLot-a.sLot}"`:''}><span>${i+1}</span>${a?`<b>${unit(metric(a,'b')-metric(a,'s'))}</b><small>${compact(a.bLot-a.sLot)} lot</small>`:''}</div>`;})].join('');
    const groups=new Map();
    days.forEach(d=>{const key=v.dailyMode==='Daily'?H.isoDay(d):v.dailyMode==='Weekly'?H.isoDay(new Date(+d-((d.getDay()+6)%7)*864e5)):monthKey(d);let g=groups.get(key);if(!g){g={first:d,last:d,entries:[],previous:H.closeOn(s.code,H.tradingDays(2,d)[0])};groups.set(key,g)}g.entries.push(cellsByDate.get(H.isoDay(d)));g.last=d;g.close=H.closeOn(s.code,d)});
    const all=[...groups.values()].reverse(),size=10,pages=Math.max(1,Math.ceil(all.length/size)),page=Math.min(Math.max(0,Number(v.dailyPage)||0),pages-1),rows=all.slice(page*size,page*size+size);
    const label=g=>v.dailyMode==='Monthly'?dateFmt(g.first,{month:'short',year:'numeric'}):dateFmt(g.first,{day:'2-digit',month:'short'})+(v.dailyMode==='Weekly'?' – '+dateFmt(g.last,{day:'2-digit',month:'short'}):'');
    const brokerSel=`<label class="hub-select"><span class="sr-only">Daily activity broker</span><select data-hub-select="ba.dailyBroker" aria-label="Daily activity broker">${H.brokers.map(x=>`<option value="${x.code}" ${x.code===b.code?'selected':''}>${x.code}</option>`).join('')}</select></label>`;
    const monthSelect=months.length>1?`<label class="hub-select"><span class="sr-only">Calendar month</span><select data-hub-select="ba.dailyMonth" aria-label="Calendar month">${months.map(key=>{const [y,m]=key.split('-').map(Number);return `<option value="${key}" ${key===month?'selected':''}>${dateFmt(new Date(y,m-1,1,12),{month:'short',year:'numeric'})}</option>`}).join('')}</select></label>`:`<strong>${dateFmt(first,{month:'long',year:'numeric'})}</strong>`;
    const calendar=`<div class="ba-calendar-heading">${monthSelect}<span class="hub-note">${monthDays.length} selected trading days</span></div><div class="ba-cal" aria-label="Selected-period daily activity"><div class="ba-cal-dow">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>`<span>${x}</span>`).join('')}</div>${cells}</div><dl class="mk-stats ba-cal-sum"><div><dt>Net value</dt><dd data-calendar-total="value" data-value="${stats.nVal}" class="${tone(stats.nVal)}">${compact(stats.nVal)}</dd></div><div><dt>Net lot</dt><dd data-calendar-total="lot" data-value="${stats.nLot}" class="${tone(stats.nLot)}">${compact(stats.nLot)}</dd></div><div><dt>Gross weighted avg</dt><dd data-calendar-total="avg" data-value="${stats.avg??''}">${stats.avg===null?'—':fmt(Math.round(stats.avg))}</dd></div></dl>`;
    const table=`${seg('ba.dailyMode',['Daily','Weekly','Monthly'],v.dailyMode,'aria-label="Daily table grouping"')}<div class="table-wrap"><table class="data hub-table"><thead><tr><th>Date</th><th>Net val</th><th>Net lot</th><th>Avg price</th><th>Close</th><th>Return</th></tr></thead><tbody>${rows.map(g=>{const t=M.totals(g.entries),ret=(g.close-g.previous)/g.previous*100;return `<tr><td>${label(g)}</td><td class="${tone(t.nVal)}">${compact(t.nVal)}</td><td class="${tone(t.nLot)}">${compact(t.nLot)}</td><td>${t.avg===null?'—':fmt(Math.round(t.avg))}</td><td>${fmt(g.close)}</td><td class="${tone(ret)}">${signedPct(ret)}</td></tr>`}).join('')}</tbody></table></div><div class="ba-pagination"><button class="btn small" data-hub-set="ba.dailyPage" data-value="${page-1}" ${!page?'disabled':''}>Previous</button><span>${page+1} / ${pages} · ${all.length} periods</span><button class="btn small" data-hub-set="ba.dailyPage" data-value="${page+1}" ${page>=pages-1?'disabled':''}>Next</button></div>`;
    return card('Broker Daily Activity',`<div class="ba-daily-toolbar">${seg('ba.dailyView',['Calendar','Table'],v.dailyView,'aria-label="Daily activity view"')}<span class="ba-context">${esc(b.name)}</span></div>${v.dailyView==='Calendar'?calendar:table}`,'ba-calendar-card',brokerSel);
  }
  function ownership(s) {
    window.MAPSShareholders?.ensure();
    const source=window.MAPSShareholders?.status(), real=window.MAPSShareholders?.composition(s.code);
    let comp;
    if(!window.MAPSShareholders?.loaded()) comp=card('Shareholders Composition',source?.error?`<div class="hub-empty" role="alert"><strong>Ownership data unavailable</strong><span>${esc(source.error)}</span><button class="btn" data-sh-retry>Try again</button></div>`:empty('Loading uploaded ownership','The uploaded snapshot is loading.'));
    else if(!real?.rows.length) comp=card('Shareholders Composition',empty('No reported holders for '+s.code,'The uploaded snapshot has no ≥1% records for this stock.'));
    else comp=card('Shareholders Composition',`<p class="ba-source-note"><span class="tag">UPLOADED SNAPSHOT</span>${source?.date?dateFmt(new Date(source.date+'T12:00:00')):'27 Feb 2026'} · holders ≥1% · independent of trading filters</p><ul class="ba-holders">${real.rows.map(h=>`<li><div class="ba-holder-identity"><strong>${esc(h.name)}</strong><small>${compact(h.shares,2)} shares</small></div><span class="ba-bar"><i style="width:${Math.min(100,h.pct)}%"></i></span><b>${fmt(h.pct,2)}%</b></li>`).join('')}${real.rest>0?`<li><div class="ba-holder-identity"><strong>Public / below 1%</strong><small>Remainder of the reported snapshot</small></div><span class="ba-bar"><i style="width:${real.rest}%"></i></span><b>${fmt(real.rest,2)}%</b></li>`:''}</ul>${real.reported>100?'<p class="hub-note">Reported positions exceed 100%; the source may include overlapping records. Values have not been normalized.</p>':''}<button class="btn small" data-sh-open="${s.code}">Explore ownership network ${icon('arrow-right')}</button>`);
    const months=Array.from({length:12},(_,i)=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth()-12+i,1,12)});
    const hist=months.map((_,i)=>30+Math.sin(i/2+H.hash(s.code)%7)*4+rand('hold'+s.code+i,-1,1));
    const allSeries=[{code:'Foreign',values:hist,color:'#e05c60'},{code:'Local',values:hist.map(x=>100-x),color:'#4789e5'}],series=allSeries.filter(x=>v.holdScope==='All'||x.code===v.holdScope);
    const hold=card('Holding Composition',`<p class="ba-source-note"><span class="tag">DEMO HISTORY</span>Month-end ${dateFmt(new Date(months.at(-1).getFullYear(),months.at(-1).getMonth()+1,0,12))} · independent of trading filters</p><div class="ba-holding-values">${allSeries.map(x=>`<div><span>${x.code}</span><strong style="color:${x.color}" data-holding="${x.code}" data-value="${x.values.at(-1)}">${fmt(x.values.at(-1),1)}%</strong></div>`).join('')}</div>${H.fitChart(series,{minH:230,labels:months.map(d=>dateFmt(d,{month:'short'})),domain:[0,100],ariaLabel:'Illustrative local and foreign ownership',format:x=>fmt(x,0)+'%'})}`,'',seg('ba.holdScope',['All','Local','Foreign'],v.holdScope,'aria-label="Holding investor scope"'));
    let count=Math.round(rand('sh'+s.code,4e4,9e5));const counts=months.slice(-7).reverse().map((d,i)=>{const c=count;count=Math.round(count*(1-rand('shc'+s.code+i,-.04,.05)));return {d,c}});
    const num=card('Number of Shareholders',`<p class="ba-source-note"><span class="tag">DEMO HISTORY</span>Illustrative monthly counts · not supplied in the uploaded ownership file</p><table class="data hub-table ba-holder-counts"><thead><tr><th>Month-end</th><th>Shareholders</th><th>Change</th></tr></thead><tbody>${counts.slice(0,6).map((x,i)=>{const ch=x.c-counts[i+1].c;return `<tr><td>${dateFmt(new Date(x.d.getFullYear(),x.d.getMonth()+1,0,12))}</td><td>${fmt(x.c)}</td><td class="${tone(ch)}">${ch>0?'+':''}${fmt(ch)}</td></tr>`}).join('')}</tbody></table>`);
    return {comp,hold,num};
  }
  function insider(s) {
    const r = rng('si' + s.code), days = H.periodRange(v.period).days;
    const rows = Array.from({ length: 6 }, (_, i) => { const action = r() > 0.45 ? 'Buy' : 'Sell', prev = r() * 15, ch = Math.min(action==='Sell'?prev:100-prev,r()*0.6), shares=Math.round(rand('shares'+s.code,4e9,1.2e11)); return { date: days[Math.max(0,days.length-1-Math.floor(i*days.length/6))], name: ['Direktur (demo)', 'Komisaris (demo)', 'Pemegang saham ≥5% (demo)'][i % 3], action, ch, prev, cur: Math.max(0, prev + (action === 'Buy' ? ch : -ch)), qty: Math.round(shares*ch/100), price: Math.round(s.price * (1 + (r() - 0.5) * 0.1)), broker: H.brokers[Math.floor(r() * H.brokers.length)].code, type: r() > 0.6 ? 'Foreign' : 'Domestic', source: r() > 0.5 ? 'IDX' : 'KSEI' }; })
      .filter(x => (v.insiderSource === 'All' || x.source === v.insiderSource) && (v.insiderAction === 'All Action' || x.action === v.insiderAction));
    return card('Stock Insider', rows.length ? `<div class="table-wrap"><table class="data hub-table"><thead><tr><th>Date</th><th>Name</th><th>Changes</th><th>Previous</th><th>Current</th><th>Price</th><th>Broker</th><th>Type</th><th>Action</th><th>Source</th></tr></thead><tbody>${rows.map(x => `<tr><td>${dateFmt(x.date)}</td><td>${x.name}</td><td class="${x.action === 'Buy' ? 'up' : 'down'}">${x.action === 'Buy' ? '+' : '−'}${fmt(x.ch, 3)}%<small> ${compact(x.qty)} sh</small></td><td>${fmt(x.prev, 3)}%</td><td>${fmt(x.cur, 3)}%</td><td>${fmt(x.price)}</td><td>${x.broker}</td><td>${x.type}</td><td class="${x.action === 'Buy' ? 'up' : 'down'}">${x.action}</td><td><span class="tag">${x.source}</span></td></tr>`).join('')}</tbody></table></div>` : empty('No insider activity', 'Try another source or action.'), '', select('ba.insiderSource', ['All', 'IDX', 'KSEI'], v.insiderSource, 'Source') + select('ba.insiderAction', ['All Action', 'Buy', 'Sell'], v.insiderAction, 'Action'));
  }
  const cardId = title => title.toLowerCase().replace(/[^a-z]+/g, '-');
  const card = (title, body, cls = '', extra = '') => { const id = ownMode ? 'ownership' : cardId(title); return `<section data-ba-panel="${id}" class="panel ba-card ${cls} ${H.isMax('ba', id) ? 'is-max' : ''}"><div class="panel-header"><h2 class="panel-title">${title}</h2><div class="hub-row">${extra}${panelWidget ? '' : H.maxButton('ba', id, title)}</div></div><div class="ba-card-body">${body}</div></section>`; };
  let panelWidget = false, ownMode = false;
  function stockActivity() {
    const s = H.stockBy(v.stock) || stocks[0], days = H.periodRange(v.period).days;
    ownMode = true; const own = ownership(s), ins = insider(s); ownMode = false;
    const tabs = ['Shareholders', 'Holding', 'Holders #', 'Insider'];
    const ownCard = ({ Shareholders: own.comp, Holding: own.hold, 'Holders #': own.num, Insider: ins }[v.ownTab] || own.comp)
      .replace('<div class="ba-card-body">', `<div class="tabs hub-tabs ba-own-tabs">${tabs.map(t => `<button class="tab ${t === v.ownTab ? 'active' : ''}" data-hub-set="ba.ownTab" data-value="${t}">${t}</button>`).join('')}</div><div class="ba-card-body">`);
    return `${stockHeader(s)}<div class="ba-grid ${H.anyMax('ba') ? 'hub-maxed' : ''}">${brokerFlow(s, days)}${brokerSummary(s, days)}${distribution(s, days)}${daily(s,days)}${ownCard}</div>`;
  }

  function page() {
    return `<div class="hub-page ba-page">${MAPSWidgets.guideTabs()}<div class="content-page">
      <div class="tabs hub-tabs ba-main-tabs" role="tablist">${['Broker Activity', 'Stock Activity'].map(t => `<button role="tab" aria-selected="${t === v.tab}" class="tab ${t === v.tab ? 'active' : ''}" data-hub-set="ba.tab" data-value="${t}">${uiText(t==='Broker Activity'?'Broker Transaction Detail':'Broker Transaction by Stock')}</button>`).join('')}</div>
      ${filterBar()}${v.tab === 'Broker Activity' ? brokerActivity() : stockActivity()}</div></div>`;
  }

  // ---------- events ----------
  const setSeries = list => { v.series = [...new Set(list)].slice(0, 8).join(','); H.rerender(); };
  document.addEventListener('click', e => {
    const t = e.target;
    if(t.closest('[data-ba-reset-series]')){v.series=null;v.hidden='';H.rerender();return;}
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
    if (e.target.matches('[data-ba-flow-add]') && e.target.value) { const list = v.flowBrokers.split(',').filter(Boolean); if (list.length >= 6) { toast('Compare at most 6 brokers.'); return; } v.flowBrokers = [...list, e.target.value].join(','); H.rerender(); }
  });
  function refreshList() { const ul = document.getElementById('ba-broker-list'); if (ul) { ul.innerHTML = brokerList(); icons(); ul.querySelector('.hot')?.scrollIntoView({ block: 'nearest' }); document.getElementById('ba-broker-q')?.setAttribute('aria-activedescendant',brokerMatches().length?'ba-opt-'+brokerMatches()[pickIndex].code:''); } }
  function openPicker() {
    if (v.pickerOpen === 'broker') return;
    const q = document.getElementById('ba-broker-q'), pos = q?.selectionStart ?? 0;
    v.pickerOpen = 'broker'; pickIndex = 0; H.rerender();
    const n = document.getElementById('ba-broker-q'); n?.focus(); n?.setSelectionRange(pos, pos);
  }
  function pickBroker(code) { v.broker = code; v.brokerQuery = ''; v.pickerOpen = ''; v.series = null; v.hidden = ''; pickIndex = 0; H.rerender(); }
  document.addEventListener('focusin', e => { if (e.target.id === 'ba-broker-q'&&!restoringPickerFocus) openPicker(); });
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
    else if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); v.pickerOpen = ''; H.rerender(); restoringPickerFocus=true;document.getElementById('ba-broker-q')?.focus();restoringPickerFocus=false; }
  });

  function openStock(code) { H.clearMax('ba'); v.pickerOpen=''; v.tab = 'Stock Activity'; v.stock = code; state.page = 'broker'; render(); document.getElementById('workspace').scrollTop = 0; }
  function openBroker(code) { H.clearMax('ba'); v.pickerOpen=''; v.tab = 'Broker Activity'; v.broker = code; v.series = null; v.hidden = ''; state.page = 'broker'; render(); document.getElementById('workspace').scrollTop = 0; }
  function detail(code,kind,options={}){const backup={...v},wasWidget=panelWidget;Object.assign(v,options,{stock:code});panelWidget=true;try{const s=H.stockBy(code),days=H.periodRange(v.period).days;if(kind==='Broker Summary')return brokerSummary(s,days,false);if(kind==='Broker Flow')return brokerFlow(s,days);if(kind==='Broker Distribution')return distribution(s,days);if(kind==='Insider')return insider(s);if(kind==='Inventory Analysis')return daily(s,days);return ''}finally{Object.assign(v,backup);panelWidget=wasWidget}}
  window.MAPSBroker = { page, openStock, openBroker, detail };
  window.MAPSWidgets?.register([
    { id: 'broker-summary', name: 'Broker Summary', category: 'Analysis', icon: 'gauge', description: 'Broker Action gauge with top buyers and sellers for the panel stock.', w: 4, h: 10, minW: 3, minH: 7, render: w => { panelWidget = true; try { return `<div class="hub-widget">${brokerSummary(H.stockBy(w.code), H.periodRange(v.period).days)}</div>`; } finally { panelWidget = false; } } },
    { id: 'broker-distribution', name: 'Broker Distribution', category: 'Analysis', icon: 'git-fork', description: 'Flow from the top buying brokers to the top selling brokers.', w: 5, h: 9, minW: 4, minH: 7, render: w => { panelWidget = true; try { return `<div class="hub-widget">${distribution(H.stockBy(w.code), H.periodRange(v.period).days)}</div>`; } finally { panelWidget = false; } } }
  ]);
})();
