'use strict';
(() => {
 const H=MAPSHub, tabs=['Chart','Broker Summary','Order Queue','Done Details','Insider','News','Profile','Corp Action','Key Stats','Analysis','Financial','Seasonality','Broker Flow','Broker Distribution','Inventory Analysis'];
 let savedCode;try{savedCode=localStorage.getItem('maps-detail-stock')}catch{}
 const ui={code:stocks.some(s=>s.code===savedCode)?savedCode:'BBCA',tab:'Chart',book:'Orderbook',account:'Assets',accountHidden:false,frame:'1D',analysis:'Daily',period:'Latest',investor:'All Investor',market:'Regular',paused:false,side:'All',hidden:false,corporateType:'All',corporateSample:false,seasonYears:4};
 const reportView=MAPSFundamentals.createReportView();let frozenTape=[];
 const by=code=>stocks.find(s=>s.code===code),stockLink=code=>`<button class="sd-stock-link" data-detail-stock="${code}">${esc(code)}</button>`;
 function open(code=ui.code,replace=false){window.MAPSStockPicker?.close();if(!by(code)){toast('Stock is not in the sample universe.');return}if(ui.code!==code){ui.corporateSample=false;ui.corporateType='All'}ui.code=code;ui.paused=false;frozenTape=[];try{localStorage.setItem('maps-detail-stock',code)}catch{}closeModal();window.MAPSFastTrade?.followStock(code);state.page='watchlist';const hash='#watchlist/'+encodeURIComponent(code);if(location.hash!==hash)history[replace?'replaceState':'pushState']({mapsPage:'watchlist',code},'',hash);H.rerender();document.getElementById('workspace').scrollTop=0}
 let recent=[];try{recent=JSON.parse(localStorage.getItem('maps-detail-recent')||'[]');if(!Array.isArray(recent))recent=[]}catch{}
 const stockTrigger=()=>MAPSStockPicker.trigger(ui.code,'Search issuer stock','data-sd-search');
 function searchStock(){MAPSStockPicker.open({id:'stock-detail',slot:document.querySelector('[data-sd-symbol-slot]'),label:'Issuer stock search',getCode:()=>ui.code,getRecent:()=>recent,setRecent:codes=>{recent=codes;try{localStorage.setItem('maps-detail-recent',JSON.stringify(codes))}catch{}},restore:stockTrigger,onSelect:(code,remember)=>{remember();open(code)}})}
 const quote=s=>`<strong data-live-px="${s.code}">${fmt(s.price)}</strong><span class="${H.tone(pct(s))}" data-sd-change="${s.code}">${H.signed(s.price-s.prev,0)} (${H.signedPct(pct(s))})</span>`;
 const table=(headers,rows,attributes='',tradeIds=null)=>`<div class="sd-table-wrap" ${attributes}><table class="data"><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((row,i)=>`<tr${tradeIds?` data-trade-id="${tradeIds[i]}"`:''}>${row.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('')||(tradeIds?'<tr data-trade-id="empty"><td colspan="5">No trades match this filter</td></tr>':'')}</tbody></table></div>`;
 function tabbar(group,items,current){return `<div class="sd-tabbar"><button class="icon-btn small" data-sd-scroll="-1" aria-label="Scroll ${group} tabs left">${icon('chevron-left')}</button><div class="sd-tabs" role="tablist" aria-label="${group}" data-keep-scroll="sd-tabs-${group}">${items.map(t=>`<button role="tab" aria-selected="${t===current}" class="${t===current?'active':''}" data-sd-tab="${group}" data-value="${t}">${t}</button>`).join('')}</div><button class="icon-btn small" data-sd-scroll="1" aria-label="Scroll ${group} tabs right">${icon('chevron-right')}</button></div>`}
 function tape(){const rows=ui.paused?frozenTape:MAPSLive.tape(ui.code,24);return rows.filter(t=>ui.side==='All'||t.side===ui.side).slice(0,30)}
 function tapeTable(done=false){const rows=tape();return rows.length||!done?table(done?['Time','Price','Buyer','Seller','Lot']:['Time','Price','Change','Action','Lot'],rows.map((t,i)=>{const tm=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(t.time);return done?[tm,fmt(t.price),H.brokers[i%H.brokers.length].code,H.brokers[(i+7)%H.brokers.length].code,fmt(t.lot)]:[tm,fmt(t.price),`<span class="${H.tone(t.price-by(ui.code).prev)}">${H.signedPct((t.price/by(ui.code).prev-1)*100)}</span>`,`<span class="${t.side==='Buy'?'up':'down'}">${t.side}</span>`,fmt(t.lot)]}), '',done?null:rows.map(t=>t.id)):H.empty('No trades match this filter')}
 function queue(){const s=by(ui.code);return table(['Order ID','Side','Price','Lot','Orders'],Array.from({length:18},(_,i)=>{const bid=i%2===0,price=MAPSDemoTrading.stepPrice(s.price,bid?-1:1);return [`DEMO-${s.code}-${String(i+1).padStart(3,'0')}`,`<span class="${bid?'up':'down'}">${bid?'Bid':'Ask'}</span>`,fmt(price),fmt(Math.round(H.rand(s.code+'q'+i,10,2000))),fmt(Math.round(H.rand(s.code+'f'+i,1,25)))]}))}
 function tradebook(){const agg=new Map();for(const t of tape()){if(!agg.has(t.price))agg.set(t.price,{buy:0,sell:0});agg.get(t.price)[t.side==='Buy'?'buy':'sell']+=t.lot}return table(['Price','Buy lot','Sell lot','Total'],[...agg].sort((a,b)=>b[0]-a[0]).map(([p,q])=>[fmt(p),`<span class="up">${fmt(q.buy)}</span>`,`<span class="down">${fmt(q.sell)}</span>`,fmt(q.buy+q.sell)]))}
 function book(){
  const s=by(ui.code);
  const lot=(level,base)=>window.MAPSLive?.lot(s.code,level,base)??base;
  let bidTotal=0,askTotal=0,bid=s.price,ask=s.price;
  const rows=Array.from({length:20},(_,i)=>{
   bid=bid>1?MAPSDemoTrading.stepPrice(bid,-1):null;
   if(i>0)ask=MAPSDemoTrading.stepPrice(ask,1);
   const bl=bid===null?0:lot(i,Math.round(H.rand(s.code+'bl'+i,500,8000)));
   const al=lot(i+20,Math.round(H.rand(s.code+'al'+i,500,8000)));
   bidTotal+=bl;askTotal+=al;
   return [bid===null?'—':bookFrequency(bl,i===0),bid===null?'—':fmt(bl),
    bid===null?'—':`<button class="up sd-price" data-sd-order="Sell" data-sd-price="${bid}">${fmt(bid)}</button>`,
    `<button class="down sd-price" data-sd-order="Buy" data-sd-price="${ask}">${fmt(ask)}</button>`,fmt(al),bookFrequency(al,i===0)];
  });
  return `<dl class="sd-book-stats">${[['Open',s.open??s.prev],['Prev',s.prev],['High',s.high??s.price],['Low',s.low??s.price],['Volume',s.volume],['Value',s.value]].map(([k,v])=>`<div><dt>${k}</dt><dd>${typeof v==='number'?fmt(v):esc(v??'—')}</dd></div>`).join('')}</dl><div class="sd-orderbook-rows">${table(['Freq','Lot','Bid','Ask','Lot','Freq'],rows,'tabindex="0" role="region" aria-label="Orderbook price levels" data-keep-scroll="sd-orderbook-rows"')}<div class="sd-depth"><span>Bid ${fmt(bidTotal)} lots</span><span>Ask ${fmt(askTotal)} lots</span></div></div>${bookDepth(Math.round(bidTotal/(bidTotal+askTotal)*100))}`}
 const brokerFilters=()=>`<div class="sd-filters"><label>Period<select data-sd-filter="period">${['Latest','Last 7D','This Month','Last 1M','Last 3M'].map(x=>`<option ${ui.period===x?'selected':''}>${x}</option>`).join('')}</select></label><label>Investor<select data-sd-filter="investor">${H.INVESTORS.map(x=>`<option ${ui.investor===x?'selected':''}>${x}</option>`).join('')}</select></label><label>Market<select data-sd-filter="market">${H.MARKETS.map(x=>`<option ${ui.market===x?'selected':''}>${x}</option>`).join('')}</select></label></div>`;
 function broker(kind){if(kind==='Inventory Analysis')return inventory();return brokerFilters()+MAPSBroker.detail(ui.code,kind,{period:ui.period,investor:ui.investor,market:ui.market})}
 function inventory(){const days=H.periodRange(ui.period==='Latest'?'Last 7D':ui.period).days,filters={investor:ui.investor,market:ui.market};const series=['YP','AK','CC'].map((code,i)=>{let net=0;return {code,color:H.PALETTE[i],values:days.map(d=>{const q=H.cell(code,ui.code,d,filters);net+=q.bLot-q.sLot;return net})}});return brokerFilters()+``+H.fitChart(series,{labels:days.map(d=>H.dateFmt(d,{day:'2-digit',month:'short'})),minH:200,zero:true,ariaLabel:'Broker net lot inventory',format:x=>H.compact(x)+' lot'})+table(['Broker','Net lot'],series.map(s=>[s.code,`<span class="${H.tone(s.values.at(-1))}">${H.compact(s.values.at(-1))}</span>`]))}
 function company(){const s=by(ui.code);return `<div class="sd-company-profile"><h2>${esc(s.name)}</h2>${MAPSFundamentals.detail(ui.code,'Profile')}</div>`}
 const corporateTypes=['All','Dividend','Stock Split','Reverse Split','Right Issue','Warrant','Bonus','RUPS','Tender Offer'];
 const chips=(label,values,selected,attr)=>`<div class="sd-filter-chips mk-category-chips" role="group" aria-label="${label}" data-keep-scroll="sd-chips-${attr}">${values.map(v=>`<button class="chip ${String(v)===String(selected)?'active':''}" aria-pressed="${String(v)===String(selected)}" ${attr}="${v}">${typeof v==='number'?v+' Years':v}</button>`).join('')}</div>`;
 function centeredEmpty(title,text,kind='inbox',action=''){return `<div class="sd-empty-state">${H.empty(title,text,kind)}${action}</div>`}
 function sampleEvents(){return [
  {values:{'Jenis Aksi':'RUPS','Event Date':'18 Jun 2026',Time:'10:00 WIB','Eligible Date':'26 May 2026',Venue:'Sample meeting venue — Jakarta'}},
  {values:{'Jenis Aksi':'RUPS','Event Date':'19 Jun 2025',Time:'10:00 WIB','Eligible Date':'27 May 2025',Venue:'Sample meeting venue — Jakarta'}},
  {values:{'Jenis Aksi':'Dividend','Cum Date':'12 May 2026','Ex Date':'13 May 2026','Recording Date':'15 May 2026','Payment Date':'29 May 2026','Dividend per share':'IDR 100 (sample)'}},
  ...['Stock Split','Reverse Split','Right Issue','Warrant','Bonus','Tender Offer'].map(type=>({values:{'Jenis Aksi':type,'Event Date':'20 Apr 2026',Keterangan:'Illustrative '+type.toLowerCase()+' event','Details':'Sample terms — not an issuer announcement'}}))
 ]}
 const eventKind=e=>{const raw=String(e.values['Jenis Aksi']||e.values.Type||'Corporate Action');return ({dividen:'Dividend',dividend:'Dividend','stock split':'Stock Split','reverse split':'Reverse Split','right issue':'Right Issue','rights issue':'Right Issue',warrant:'Warrant',bonus:'Bonus',rups:'RUPS','tender offer':'Tender Offer'})[raw.toLowerCase()]||raw};
 function corporate(){MAPSFundamentals.ensure(ui.code);const r=MAPSFundamentals.get(ui.code);if(!r&&!ui.corporateSample)return centeredEmpty('Loading corporate actions…','Retrieving company events.','calendar-days');
  const events=ui.corporateSample?sampleEvents():(r.events||[]),filtered=events.filter(e=>ui.corporateType==='All'||eventKind(e)===ui.corporateType),filters=chips('Corporate action type',corporateTypes,ui.corporateType,'data-sd-corporate-type');
  const sampleButton=`<button class="btn small" data-sd-corporate-sample>Preview sample events</button>`;
  return `<div class="sd-corporate-view">${filters}${ui.corporateSample?'<div class="sd-corporate-notice"><span>Sample events · not issuer announcements</span><button class="btn small" data-sd-corporate-sample>Use source data</button></div>':''}<div class="sd-corporate-results">${filtered.length?filtered.map(e=>{const fields=Object.entries(e.values).filter(([k])=>!['Jenis Aksi','Type','Keterangan'].includes(k));return `<section class="sd-action-card"><header><h3>${esc(eventKind(e))}</h3>${e.values.Keterangan?`<p>${esc(e.values.Keterangan)}</p>`:''}</header>${table(fields.map(([k])=>esc(k)),[fields.map(([,v])=>esc(v??'—'))])}</section>`}).join(''):centeredEmpty('No corporate actions available',events.length?'No '+ui.corporateType.toLowerCase()+' events for '+ui.code+'.':'The uploaded source has no events for '+ui.code,'calendar-days',!ui.corporateSample?sampleButton:'')}</div></div>`}

 function news(){const rows=(window.MAPS_NEWS_ARTICLES||[]).filter(a=>a.relatedStocks?.includes(ui.code));return (rows.length?rows.map(a=>`<article class="sd-event"><small>${MAPSNews.dateLabel(a.date)} · ${esc(a.category)}</small><h3><button class="sd-news-title" data-sd-article="${a.id}">${esc(a.title)}</button></h3><p>${esc(a.summary)}</p></article>`).join(''):H.empty('No related news','No demo article is tagged with '+ui.code,'newspaper'))}
 function seasonality(){const now=new Date(),parts=new Intl.DateTimeFormat('en',{timeZone:'Asia/Jakarta',year:'numeric',month:'numeric'}).formatToParts(now),year=Number(parts.find(p=>p.type==='year').value),month=Number(parts.find(p=>p.type==='month').value)-1,first=year-9,series=H.closes(ui.code,(9*12+month+1)*20+1),years=Array.from({length:ui.seasonYears},(_,i)=>year-i),months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const returns=y=>months.map((_,m)=>{if(y===year&&m>month)return null;const i=((y-first)*12+m)*20;return (series[i+20]/series[i]-1)*100});
  const rows=years.map(y=>{const values=returns(y);return {year:y,values,total:(values.filter(v=>v!==null).reduce((n,v)=>n*(1+v/100),1)-1)*100}});
  const cell=(value,label,prob=false)=>{const tone=value===null?'missing':value===0?'neutral':prob?(value>=50?'positive':'negative'):(value>0?'positive':'negative'),strength=prob?Math.abs(value-50)/50:Math.abs(value||0)/20;return `<td class="sd-heat-cell ${tone}" style="--heat:${Math.round(15+Math.min(1,strength)*50)}%" title="${esc(label)}"><span>${value===null?'—':prob?fmt(value,0)+'%':H.signed(value,2)+'%'}</span></td>`};
  const probability=i=>{const values=rows.map(r=>i===12?r.total:r.values[i]).filter(v=>v!==null);return values.length?values.filter(v=>v>0).length/values.length*100:null};
  return `<div class="sd-season-view">${chips('Seasonality year range',[4,5,6,7,8,9,10],ui.seasonYears,'data-sd-season-years')}<div class="sd-season-scroll" tabindex="0" role="region" aria-label="Monthly return heatmap"><table class="sd-season-table"><caption class="sr-only">${ui.code} illustrative monthly returns for the last ${ui.seasonYears} years</caption><thead><tr><th scope="col">Year</th>${months.map(m=>`<th scope="col">${m}</th>`).join('')}<th scope="col">Year</th></tr></thead><tbody>${rows.map(r=>`<tr><th scope="row">${r.year}${r.year===year?'<small>YTD</small>':''}</th>${r.values.map((v,i)=>cell(v,r.year+' '+months[i]+': '+(v===null?'not available':H.signedPct(v)))).join('')}${cell(r.total,r.year+' compounded return')}</tr>`).join('')}</tbody><tfoot><tr><th scope="row">Probability<small>Positive returns</small></th>${Array.from({length:13},(_,i)=>cell(probability(i),'Years with positive '+(months[i]||'annual')+' returns',true)).join('')}</tr></tfoot></table></div><div class="sd-season-legend"><span><i class="positive"></i>Positive</span><span><i class="negative"></i>Negative</span><span><i class="neutral"></i>Unchanged</span><span>— No period data</span></div></div>`}

 function detailContent(){switch(ui.tab){case 'Chart':return `<div class="wm-chart-toolbar"><span class="wm-tv-source">TradingView · IDX · EOD</span><div class="grow"></div>${['1D','1W','1M'].map(f=>`<button class="${ui.frame===f?'active':''}" data-sd-frame="${f}" aria-pressed="${ui.frame===f}">${f}</button>`).join('')}</div><div class="wm-tv-slot sd-chart" data-tv-chart="stock-detail" data-code="${ui.code}" data-frame="${ui.frame}"></div>`;case 'Broker Summary':case 'Broker Flow':case 'Broker Distribution':case 'Inventory Analysis':return broker(ui.tab);case 'Order Queue':return queue();case 'Done Details':return tapeTable(true);case 'Insider':return broker('Insider');case 'News':return news();case 'Profile':return company();case 'Corp Action':return corporate();case 'Key Stats':return MAPSFundamentals.widget(ui.code,'stock-detail');case 'Analysis':return MAPSTechnical.technical(ui.code,ui.analysis,'stock-detail-analysis');case 'Financial':return MAPSFundamentals.detail(ui.code,'Financial',reportView);case 'Seasonality':return seasonality()}}
 function account(){if(ui.account==='Assets'){const invested=state.holdings.reduce((n,h)=>n+h.avg*h.lot*100,0),value=state.holdings.reduce((n,h)=>n+stock(h.code).price*h.lot*100,0);return `<dl class="sd-account-stats">${[['Trading balance',money(state.cash)],['Invested',money(invested)],['Unrealized P&L',unrealizedPnl(value-invested,invested?(value-invested)/invested*100:0),H.tone(value-invested)],['Total equity',money(state.cash+value)]].map(([k,v,tone])=>`<div><dt>${k}</dt><dd${tone?` class="${tone}"`:''}>${v}</dd></div>`).join('')}</dl><div class="sd-table-wrap">${positionsTable()}</div>`}return ui.account==='Orders'?ordersTable():MAPSPerformance.history()}
 function runningTrade(){return `<div class="sd-tape-tools"><button class="btn small" data-sd-pause aria-pressed="${ui.paused}">${icon(ui.paused?'play':'pause')}${ui.paused?'Resume':'Pause'}</button><label>Action<select data-sd-filter="side"><option>All</option>${['Buy','Sell'].map(x=>`<option ${ui.side===x?'selected':''}>${x}</option>`).join('')}</select></label></div><div data-sd-tape>${tapeTable()}</div>`}
 const brokerCards=['Broker Summary','Broker Flow','Broker Distribution','Inventory Analysis'];
 function brokerCard(title){
  return `<section class="panel sd-broker-panel" aria-label="${title}"><div class="panel-header sd-tabbar"><h2 class="panel-title">${title}</h2></div><div class="sd-activity-content" data-keep-scroll="sd-card-${title}">${broker(title)}</div></section>`;
 }
 const tagData=window.MAPS_STOCK_DETAIL_TAGS;
 const notationMeaning={
  B:'Permohonan atau kondisi pailit, termasuk permohonan pembatalan perdamaian.',
  M:'Permohonan Penundaan Kewajiban Pembayaran Utang (PKPU).',
  E:'Laporan keuangan menunjukkan ekuitas negatif.',
  D:'Akuntan publik tidak menyatakan pendapat atas laporan keuangan.',
  L:'Laporan keuangan belum disampaikan.',
  A:'Akuntan publik memberikan opini tidak wajar.',
  S:'Laporan keuangan menunjukkan tidak ada pendapatan usaha.',
  C:'Perkara hukum dengan dampak material.',
  Q:'Regulator membatasi kegiatan usaha.',
  Y:'RUPST belum diselenggarakan dalam enam bulan setelah tahun buku berakhir.',
  F:'Sanksi atau perintah tertulis OJK untuk pelanggaran ringan.',
  G:'Sanksi atau perintah tertulis OJK untuk pelanggaran sedang.',
  V:'Sanksi atau perintah tertulis OJK untuk pelanggaran berat.',
  N:'Saham dengan hak suara multipel di luar Papan Ekonomi Baru.',
  K:'Saham dengan hak suara multipel di Papan Ekonomi Baru.',
  I:'Emiten di Papan Ekonomi Baru tanpa saham dengan hak suara multipel.',
  X:'Tercatat di Papan Pemantauan Khusus.',
  P:'Tidak memenuhi persyaratan minimum saham beredar publik (free float).'
 };
 const stockTypes={
  S:['Sharia','Stocks that can only be purchased with Sharia or Regular accounts.'],
  M:['Margin','Stocks that can only be purchased with Margin or Regular accounts.'],
  D:['Day Trade','Stocks that can only be purchased with Day Trade or Regular accounts.'],
  A:['Accelerate','Stocks priced below Rp50 that can only be purchased with a Regular account.']
 };
 function typesFor(s){
  return Object.keys(stockTypes).filter(code=>code==='A'?(s.livePivot??s.price)>0&&(s.livePivot??s.price)<50:tagData[code].codes.includes(s.code));
 }
 const issuerTagInfo={
  'Day Trade': ['Day Trade', 'Pengali Day Trade pada data demo MAPS.'],
  'Trading Limit': ['Trading Limit', 'Penanda Trading Limit pada data demo MAPS.'],
  'UMA': ['Unusual Market Activity', 'Penanda aktivitas pasar yang tidak biasa.'],
  'Suspended': ['Suspended', 'Perdagangan saham dihentikan sementara pada data demo MAPS.'],
  'Unsuspended': ['Unsuspended', 'Perdagangan saham dibuka kembali.'],
  'FCA Out': ['FCA Out', 'Saham keluar dari pemantauan dengan mekanisme Full Call Auction.']
 };
 function detailTags(s){
  const letters=[...(tagData.notation.byCode[s.code]||'')],types=typesFor(s);
  const infoTag=(value,kind,category)=>`<button type="button" class="${kind==='sector'?'tag stock-classification '+kind:'mk-board-tag '+kind} sd-clickable-tag" data-sd-issuer-tag="${category}" aria-haspopup="dialog" aria-label="${esc(category===value?category:category+' '+value)}">${['leverage','limit'].includes(kind)?icon('zap'):''}${esc(value)}</button>`;
  const issuer=window.MAPSMarkets?.issuerTags(s,['Day Trade','Trading Limit','UMA','Suspended','Unsuspended','FCA Out'],infoTag)||'';
  return `${infoTag(s.sector||'Equity','sector','Sector')}${issuer}
   ${letters.length?`<button type="button" class="mk-board-tag notation sd-clickable-tag" data-sd-notation aria-haspopup="dialog" aria-label="Notasi Khusus ${letters.join(', ')}">${letters.join(' • ')}</button>`:''}
   ${types.length?`<button type="button" class="sd-stock-types sd-clickable-tag" data-sd-stock-types aria-haspopup="dialog" aria-label="Stock Type: ${types.map(code=>stockTypes[code][0]).join(', ')}">${types.map(code=>`<span class="sd-type-letter" title="${stockTypes[code][0]}">${code}</span>`).join('')}</button>`:''}`;
 }
 function openSector(){
  const selected=by(ui.code),sector=selected.sector||'Equity';
  const members=stocks.filter(s=>(s.sector||'Equity')===sector).sort((a,b)=>a.code.localeCompare(b.code));
  const rows=members.map(s=>`<li><button type="button" class="stock-row sd-sector-stock" data-detail-stock="${s.code}" ${s.code===selected.code?'aria-current="true"':''}>
   <span class="stock-code">${H.logo(s)}<span><strong>${s.code}</strong><small title="${esc(s.name)}">${esc(s.name)}</small></span></span>
   <span class="wl-px"><b data-live-px="${s.code}">${fmt(s.price)}</b><small class="${H.tone(pct(s))}" data-live-chg="${s.code}">${H.signedPct(pct(s))}</small></span>
  </button></li>`).join('');
  portfolioDrawer(esc(sector),`<div data-sd-sector-directory>
   <p class="sd-sector-count">${fmt(members.length)} ${members.length===1?'stock':'stocks'}</p>
   <div class="wl-search-field sd-sector-search">${icon('search')}<input type="search" data-sd-sector-query aria-label="Search sector stocks" placeholder="Search ticker or company"><button type="button" class="icon-btn small" data-sd-sector-clear aria-label="Clear sector search" hidden>${icon('circle-x')}</button></div>
   <div class="sd-sector-results">
    <ul class="sd-sector-stocks" aria-label="Saham sektor ${esc(sector)}">${rows}</ul>
    <p class="sd-sector-empty muted" data-sd-sector-empty hidden>No matching stocks</p>
   </div>
  </div>`);
 }
 function openNotation(){
  const {byCode}=tagData.notation;
  const letters=[...(byCode[ui.code]||'')];
  if(!letters.length)return;
  modal('Notasi Khusus · '+ui.code,`<ul class="sd-type-legend sd-notation-legend">${letters.map(code=>`<li><strong class="mk-board-tag notation">${code}</strong><p>${esc(notationMeaning[code])}</p></li>`).join('')}</ul>`);
 }
 function openStockTypes(){
  const active=typesFor(by(ui.code));
  modal('Stock Type · '+ui.code,`<ul class="sd-type-legend">${active.map(code=>{
   const [name,description]=stockTypes[code];
   return `<li><strong class="sd-type-letter">${code}</strong><div><strong>${name}</strong><p>${description}</p></div></li>`;
  }).join('')}</ul>`);
 }
 function watchlistToggle(){
  const label=ui.hidden?'Show watchlist':'Hide watchlist';
  return `<button type="button" class="sd-watchlist-toggle" data-sd-hide aria-controls="sd-watchlist-panel" aria-expanded="${!ui.hidden}" aria-label="${label}" title="${label}">${icon(ui.hidden?'chevron-right':'chevron-left')}</button>`;
 }
 function page(){const s=by(ui.code)||stocks[0],watched=MAPSWatchlists.codesFor('all').includes(s.code);return `<div class="sd-page" data-sd-page data-detail-code="${s.code}"><header class="sd-heading"><div class="sd-stock-title">${H.logo(s)}<div><div class="sd-identity-row"><h1 class="sd-symbol-slot" data-sd-symbol-slot>${stockTrigger()}</h1><div class="sd-issuer-tags">${detailTags(s)}</div><button class="btn ${watched?'is-watched':''}" data-sd-watch aria-pressed="${watched}" title="${watched?'In your watchlist · manage watchlists':'Add to watchlist'}">${icon('star')}Watchlist</button></div><div class="sd-company-label">${esc(s.name)}</div></div></div><div class="sd-heading-quote">${quote(s)}</div><div class="sd-heading-actions"><button class="btn" data-sd-alert>${icon('bell')}Alert</button><button class="btn buy" data-sd-order="Buy">Buy</button><button class="btn sell" data-sd-order="Sell">Sell</button></div></header><div class="sd-grid ${ui.accountHidden?'sd-account-hidden':''} ${ui.hidden?'sd-list-hidden':''}"><aside id="sd-watchlist-panel" class="sd-watchlist" aria-label="Stock watchlist">${MAPSWatchlists.panel(ui.code)}${ui.hidden?'':watchlistToggle()}</aside><div class="sd-center">${ui.hidden?watchlistToggle():''}<section class="panel sd-detail-panel" aria-label="Issuer details">${tabbar('Details',tabs,ui.tab)}<div class="sd-detail-content ${ui.tab==='Chart'?'is-chart':''}" role="tabpanel" aria-label="${ui.tab}" data-keep-scroll="sd-detail-${ui.tab}" data-fund-code="${ui.code}">${detailContent()}</div></section><div class="sd-account-rail"><button type="button" class="sd-account-toggle" data-sd-account-toggle aria-controls="sd-account-card" aria-expanded="${!ui.accountHidden}" aria-label="${ui.accountHidden?'Show':'Hide'} Assets, Orders and History" title="${ui.accountHidden?'Show':'Hide'} Assets, Orders and History">${icon(ui.accountHidden?'chevron-up':'chevron-down')}</button></div><section id="sd-account-card" class="panel sd-account" ${ui.accountHidden?'hidden':''} aria-label="Account activity">${tabbar('Account',['Assets','Orders','History'],ui.account)}<div class="sd-account-content" data-keep-scroll="sd-account-${ui.account}">${account()}</div></section></div><aside class="sd-right" aria-label="Market cards" tabindex="0" data-keep-scroll="sd-market-cards"><section class="panel sd-book-panel">${tabbar('Market',['Orderbook','Order Queue','Done Details','Trade Book'],ui.book)}<div class="sd-market-content${ui.book==='Orderbook'?' is-orderbook':''}" data-sd-market data-keep-scroll="sd-book-${ui.book}">${ui.book==='Orderbook'?book():ui.book==='Order Queue'?queue():ui.book==='Done Details'?tapeTable(true):tradebook()}</div></section><section class="panel sd-activity-panel" aria-labelledby="sd-running-title"><div class="panel-header sd-tabbar"><h2 id="sd-running-title" class="panel-title">Running Trade</h2></div><div class="sd-activity-content">${runningTrade()}</div></section>${brokerCards.map(brokerCard).join('')}</aside></div></div>`}
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.detailStock){e.preventDefault();e.stopImmediatePropagation();open(d.detailStock);return}
  if(d.sdSectorClear!==undefined){
   const query=b.parentElement.querySelector('[data-sd-sector-query]');
   query.value='';query.focus();query.dispatchEvent(new Event('input',{bubbles:true}));return;
  }
  if(d.sdIssuerTag==='Sector'){openSector();return}
  if(d.sdIssuerTag){
   const [title,description]=issuerTagInfo[d.sdIssuerTag];
   modal(title+' · '+ui.code,`<p><strong>${esc(b.textContent.trim())}</strong></p><p>${esc(description)}</p>`);return;
  }
  if(d.sdNotation!==undefined){openNotation();return}
  if(d.sdStockTypes!==undefined){openStockTypes();return}
  if(d.sdSearch!==undefined){searchStock();return}
  if(d.sdCorporateType){ui.corporateType=d.sdCorporateType;H.rerender();return}
  if(d.sdCorporateSample!==undefined){ui.corporateSample=!ui.corporateSample;ui.corporateType='All';H.rerender();return}
  if(d.sdSeasonYears){ui.seasonYears=Number(d.sdSeasonYears);H.rerender();return}
  if(d.sdTab){const key={Details:'tab',Market:'book',Account:'account'}[d.sdTab];ui[key]=d.value;if(key==='account'&&ui.account==='Orders')state.orderTab='Orders';H.rerender();return}
  if(d.sdScroll){b.closest('.sd-tabbar').querySelector('.sd-tabs').scrollBy({left:Number(d.sdScroll)*220,behavior:'smooth'});return}
  if(d.sdFrame){ui.frame=d.sdFrame;H.rerender();return}
  if(d.sdOrder){MAPSPortfolio.open(ui.code,d.sdOrder);if(d.sdPrice){const field=document.querySelector('#portfolio-price');if(field){field.value=d.sdPrice;field.dispatchEvent(new Event('input',{bubbles:true}))}}return}
  if(d.sdWatch!==undefined){MAPSWatchlists.promptAdd(ui.code);return}
  if(d.sdAccountToggle!==undefined){ui.accountHidden=!ui.accountHidden;H.rerender();document.querySelector('[data-sd-account-toggle]')?.focus();window.dispatchEvent(new Event('resize'));return}
  if(d.sdHide!==undefined){ui.hidden=!ui.hidden;H.rerender();document.querySelector('[data-sd-hide]')?.focus({preventScroll:true});return}
  if(d.sdPause!==undefined){if(!ui.paused)frozenTape=structuredClone(MAPSLive.tape(ui.code,24));ui.paused=!ui.paused;H.rerender();return}
  if(d.sdAlert!==undefined){modal('Price alert · '+ui.code,`<p class="tiny muted">Local reminder only · no live monitoring.</p><div class="form-field"><label for="sd-alert-price">Target price · IDR</label><input id="sd-alert-price" type="number" min="1" value="${by(ui.code).price}"></div>`,`<button class="btn primary" data-sd-alert-save>Save alert</button>`);return}
  if(d.sdAlertSave!==undefined){const price=Number(document.querySelector('#sd-alert-price').value);if(!(price>0)){toast('Enter a positive price');return}state.alerts.push({code:ui.code,price});closeModal();toast('Local price alert saved');return}
  if(d.sdArticle){const a=MAPS_NEWS_ARTICLES.find(a=>a.id===d.sdArticle);if(a)modal(a.title,`<span class="tag demo">FICTIONAL ARTICLE</span>${a.body.map(p=>`<p>${esc(p)}</p>`).join('')}`,btn('Close','close',''));return} 
 });
 document.addEventListener('input',e=>{
  if(!e.target.matches('[data-sd-sector-query]'))return;
  const directory=e.target.closest('[data-sd-sector-directory]'),query=e.target.value.trim().toLowerCase();
  directory.querySelector('[data-sd-sector-clear]').hidden=!e.target.value;
  let visible=0;
  for(const row of directory.querySelectorAll('.sd-sector-stocks li')){
   const stock=by(row.querySelector('[data-detail-stock]').dataset.detailStock);
   row.hidden=!stock.code.toLowerCase().includes(query)&&!stock.name.toLowerCase().includes(query);
   if(!row.hidden)visible++;
  }
  directory.querySelector('[data-sd-sector-empty]').hidden=visible>0;
  directory.querySelector('.sd-sector-results').scrollTop=0;
 });
 document.addEventListener('change',e=>{if(e.target.dataset.sdFilter){ui[e.target.dataset.sdFilter]=e.target.value;H.rerender()}});
 document.addEventListener('click',e=>{const target=e.target.closest('[data-news-stock],[data-discovery-stock],[data-detail-stock]');if(target){const code=target.dataset.newsStock||target.dataset.discoveryStock||target.dataset.detailStock;e.preventDefault();e.stopImmediatePropagation();open(code);return}const frame=e.target.closest('[data-analysis-widget="stock-detail-analysis"][data-analysis-frame]');if(frame){e.preventDefault();e.stopImmediatePropagation();ui.analysis=frame.dataset.analysisFrame;H.rerender();return}const nav=e.target.closest('[data-page]');if(nav&&state.page==='watchlist'&&!['watchlist','settings'].includes(nav.dataset.page)&&location.hash.startsWith('#watchlist'))history.pushState({mapsPage:nav.dataset.page},'',location.pathname+location.search)},true);
 function route(){if(!window.MAPSDemoLogin?.isLoggedIn())return;const match=location.hash.match(/^#watchlist(?:\/([A-Z0-9]+))?$/);if(match){open(match[1]||ui.code,true)}else if(state.page==='watchlist'){state.page=history.state?.mapsPage||'trading';render()}}
 window.addEventListener('resize',afterRender);
 window.addEventListener('popstate',route);window.addEventListener('hashchange',route);
 let pending=!MAPSDemoLogin.isLoggedIn()&&initialStockDetailRoute?(by(initialStockDetailRoute[1])?initialStockDetailRoute[1]:ui.code):null;window.addEventListener('maps-demo-login',e=>{if(pending){e.preventDefault();const code=pending;pending=null;open(code,true)}});
 function afterRender(){window.MAPSDetailLayout?.mount();afterRenderTabs()}
 function afterRenderTabs(){document.querySelectorAll('.sd-page .sd-table-wrap,.sd-page .table-wrap').forEach(el=>{const host=el.closest('.sd-detail-content,.sd-market-content,.sd-activity-content,.sd-account-content');if(!host||el.closest('.sd-action-card')||el.closest('.sd-orderbook-rows'))return;const available=host.clientHeight-el.offsetTop-12;el.style.maxHeight=Math.max(110,available)+'px'});document.querySelectorAll('.sd-detail-content,.sd-market-content,.sd-activity-content,.sd-account-content').forEach(el=>el.classList.toggle('sd-has-empty',!!el.querySelector('.hub-empty,.empty')&&!el.querySelector('table,.fund-widget-metrics')));document.querySelectorAll('.sd-tabs').forEach(el=>{const sync=()=>{const left=el.previousElementSibling,right=el.nextElementSibling,fits=el.scrollWidth<=el.parentElement.clientWidth-24;left.hidden=fits||el.scrollLeft<2;right.hidden=fits||el.scrollLeft+el.clientWidth>=el.scrollWidth-2;left.disabled=left.hidden;right.disabled=right.hidden};el.onscroll=sync;sync()})}
 document.addEventListener('keydown',e=>{const tab=e.target.closest('.sd-tabs>[role="tab"]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const items=[...tab.parentElement.children],i=items.indexOf(tab),j=e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowRight'?1:-1)+items.length)%items.length,group=items[j].dataset.sdTab,value=items[j].dataset.value;items[j].click();document.querySelector(`.sd-tabs [data-sd-tab="${group}"][data-value="${value}"]`)?.focus()});
 window.MAPSStockDetail={open,page,reportView,afterRender,afterRenderTabs,refreshMarketData,code:()=>ui.code};
 if(MAPSDemoLogin.isLoggedIn()){if(!location.hash||location.hash==='#login')openHomePage();else route()}
 function refreshMarketData(){
  if(state.page!=='watchlist')return;
  const s=by(ui.code);
  document.querySelectorAll('[data-sd-change]').forEach(el=>{
   el.className=H.tone(pct(s));
   el.textContent=H.signed(s.price-s.prev,0)+' ('+H.signedPct(pct(s))+')';
  });
  const bookHost=document.querySelector('[data-sd-market]');
  if(ui.book==='Orderbook'&&bookHost)MAPSLive.syncBook(bookHost,book());

  const host=document.querySelector('[data-sd-tape] tbody');
  if(!host||ui.paused)return;
  const next=document.createElement('template');
  next.innerHTML=tapeTable();
  MAPSLive.syncTape(host,next.content.querySelector('tbody').innerHTML,host.closest('.sd-right'));
 }
})();
