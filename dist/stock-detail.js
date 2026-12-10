'use strict';
(() => {
 const marketTabs=['Orderbook','Running Trade'];
 const H=MAPSHub, tabs=['Chart','Key Stats','Trade Book','Broker Summary','Technical','Financial','Comparison','Corporate Action','Analyst','Insider','News','Historical Price','Profile','Seasonality'];
 const detailTabLabels={'Order Queue':'Stock Order Detail','Done Details':'Stock Trade History','Profile':'Company Profile','Corp Action':'Corporate Action','Financial':'Financial Statements','News':'Stock News','Insider':'Insider Activity'};
 const sections={
  'Trade Book':['Trade Book','Order Queue','Done Details'],
  'Broker Summary':['Broker Summary','Broker Flow','Broker Distribution','Inventory Analysis'],
  Profile:['Company Profile','Shareholders']
 };
 const createDetailView=()=>({tab:'Chart',marketTab:'Orderbook',analysis:'Daily',period:'Latest',investor:'All Investor',market:'Regular',side:'All',corporateType:'Semua',sections:{},profile:MAPSStockProfile.view(),keyStats:'net',seasonality:MAPSStockSeasonality.view(),comparison:MAPSStockComparison.view(),report:MAPSFinancialStatements.createView()});
 const tabsLabel=(group,value)=>group==='Details'?value:(detailTabLabels[value]||value);
 const hsc=window.MAPSHSC;
 const hscCodes=new Set(hsc?.members.map(([code])=>code));
 let savedCode;try{savedCode=MAPSInstruments.normalizeCode(localStorage.getItem('maps-detail-stock'))}catch{}
 const ui={...createDetailView(),code:stocks.some(s=>s.code===savedCode)?savedCode:'BBCA',hidden:false};
 let favoritePanelSlots=[];
 const by=code=>stocks.find(s=>s.code===MAPSInstruments.normalizeCode(code)),stockLink=code=>`<button class="sd-stock-link" data-detail-stock="${code}">${esc(code)}</button>`;
 function open(code=ui.code,replace=false){code=MAPSInstruments.normalizeCode(code);window.MAPSStockPicker?.close();if(!by(code)){toast('Stock is not in the sample universe.');return}if(ui.code!==code){ui.corporateType='Semua';ui.profile=MAPSStockProfile.view();ui.keyStats='net';ui.seasonality=MAPSStockSeasonality.view()}ui.code=code;ui.frozenTape=null;try{localStorage.setItem('maps-detail-stock',code)}catch{}closeModal();window.MAPSFastTrade?.followStock(code);state.page='watchlist';const hash='#watchlist/'+encodeURIComponent(code);if(location.hash!==hash)history[replace?'replaceState':'pushState']({mapsPage:'watchlist',code},'',hash);H.rerender();document.getElementById('workspace').scrollTop=0;document.querySelector('.sd-detail-panel .sd-detail-content').scrollTop=0}
 let recent=[];try{recent=JSON.parse(localStorage.getItem('maps-detail-recent')||'[]');recent=Array.isArray(recent)?MAPSInstruments.normalizeCodes(recent):[]}catch{}
 function setRecent(codes){recent=codes;try{localStorage.setItem('maps-detail-recent',JSON.stringify(codes))}catch{}}
 function stockTrigger(){
  const s=by(ui.code)||stocks[0];
  return `<button type="button" class="wm-symbol-trigger sd-stock-search-trigger" data-sd-search aria-label="Search issuer stock (${esc(s.code)})" aria-haspopup="listbox" aria-expanded="false">${H.logo(s)}<span>${esc(s.code)}</span>${icon('pencil')}<span class="sd-company-label">${esc(s.name)}</span></button>`;
 }
 function searchStock(){MAPSStockPicker.open({id:'stock-detail',slot:document.querySelector('[data-sd-symbol-slot]'),label:'Issuer stock search',getCode:()=>ui.code,getRecent:()=>recent,setRecent,restore:stockTrigger,onSelect:(code,remember)=>{remember();open(code)}})}
 const quote=s=>`<strong data-live-px="${s.code}">${fmt(s.price)}</strong><span class="${H.tone(pct(s))}" data-sd-change="${s.code}">${H.signed(s.price-s.prev,0)} (${H.signedPct(pct(s))})</span>`;
 const table=(headers,rows,attributes='',tradeIds=null)=>`<div class="sd-table-wrap" ${attributes}><table class="data"><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((row,i)=>`<tr${tradeIds?` data-trade-id="${tradeIds[i]}"`:''}>${row.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('')||(tradeIds?'<tr data-trade-id="empty"><td colspan="5">No trades match this filter</td></tr>':'')}</tbody></table></div>`;
 function tabbar(group,items,current,key='',label=group){return `<div class="sd-tabbar"><button class="icon-btn small" data-sd-scroll="-1" aria-label="Scroll ${group} tabs left">${icon('chevron-left')}</button><div class="sd-tabs" role="tablist" aria-label="${label}" data-keep-scroll="sd-tabs-${key}${group}">${items.map(t=>`<button role="tab" aria-selected="${t===current}" class="${t===current?'active':''}" data-sd-tab="${group}" data-value="${t}">${uiText(tabsLabel(group,t))}</button>`).join('')}</div><button class="icon-btn small" data-sd-scroll="1" aria-label="Scroll ${group} tabs right">${icon('chevron-right')}</button></div>`}
 function tape(view=ui){const rows=view.frozenTape||MAPSLive.tape(view.code,24);return rows.filter(t=>view.side==='All'||t.side===view.side).slice(0,30)}
 const tradeTime=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 function tapeTable(done=false,view=ui){const rows=tape(view),previous=by(view.code).prev;return rows.length||!done?table(done?['Time','Price','Buyer','Seller','Lot']:['Time','Price','Change','Action','Lot'],rows.map((t,i)=>{const tm=tradeTime.format(t.time);return done?[tm,fmt(t.price),H.brokers[i%H.brokers.length].code,H.brokers[(i+7)%H.brokers.length].code,fmt(t.lot)]:[`${tm}`,`<span class="${H.tone(t.price-previous)}">${fmt(t.price)}</span>`,`<span class="${H.tone(t.price-previous)}">${H.signedPct((t.price/previous-1)*100)}</span>`,`<span class="${t.side==='Buy'?'up':'down'}">${t.side}</span>`,fmt(t.lot)]}), '',done?null:rows.map(t=>t.id)):H.empty('No trades match this filter')}
 function queue(view=ui){const s=by(view.code),own=state.orders.filter(o=>o.code===s.code&&['Open','Partial'].includes(o.status)&&o.lot>(o.filled||0));return table(['Order #','Side','Price','Lot','Order count'],[...own.map(o=>[`${esc(o.id)} <span class="book-queue-own-tag">My order</span>`,`<span class="${o.side==='Buy'?'up':'down'}">${o.side}</span>`,fmt(o.price),fmt(o.lot-(o.filled||0)),'1']),...Array.from({length:18},(_,i)=>{const bid=i%2===0,price=MAPSDemoTrading.stepPrice(s.price,bid?-1:1);return [`DEMO-${s.code}-${String(i+1).padStart(3,'0')}`,`<span class="${bid?'up':'down'}">${bid?'Bid':'Offer'}</span>`,fmt(price),fmt(Math.round(H.rand(s.code+'q'+i,10,2000))),fmt(Math.round(H.rand(s.code+'f'+i,1,25)))]})],'data-book-queue-stock')}

 function book(s,scrollKey){
  const {rows,buyLots,sellLots,depth}=bookLadder(s,(price,side)=>`<button class="sd-price" data-sd-order-code="${s.code}" data-sd-order="${side==='bid'?'Sell':'Buy'}" data-sd-price="${price}">${fmt(price)}</button>`);
  return `${bookSummary(s)}<div class="sd-orderbook-rows"><div class="sd-table-wrap" tabindex="0" role="region" aria-label="Orderbook price levels" data-keep-scroll="${esc(scrollKey)}"><table class="data"><thead>${bookHead()}</thead><tbody>${rows}</tbody></table></div><div class="sd-depth"><span>Bid ${fmt(buyLots)} lots</span><span>Offer ${fmt(sellLots)} lots</span></div></div>${bookDepth(depth)}`;
 }
 const brokerFilters=view=>`<div class="sd-filters"><label>Period<select data-sd-filter="period">${['Latest','Last 7D','This Month','Last 1M','Last 3M'].map(x=>`<option ${view.period===x?'selected':''}>${x}</option>`).join('')}</select></label><label>Investor<select data-sd-filter="investor">${H.INVESTORS.map(x=>`<option ${view.investor===x?'selected':''}>${x}</option>`).join('')}</select></label><label>Market<select data-sd-filter="market">${H.MARKETS.map(x=>`<option ${view.market===x?'selected':''}>${x}</option>`).join('')}</select></label></div>`;
 function broker(kind,view=ui){if(kind==='Inventory Analysis')return inventory(view);return brokerFilters(view)+MAPSBroker.detail(view.code,kind,{period:view.period,investor:view.investor,market:view.market})}
 function inventory(view){const days=H.periodRange(view.period==='Latest'?'Last 7D':view.period).days,filters={investor:view.investor,market:view.market};const series=['YP','AK','CC'].map((code,i)=>{let net=0;return {code,color:H.PALETTE[i],values:days.map(d=>{const q=H.cell(code,view.code,d,filters);net+=q.bLot-q.sLot;return net})}});return brokerFilters(view)+``+H.fitChart(series,{labels:days.map(d=>H.dateFmt(d,{day:'2-digit',month:'short'})),minH:200,zero:true,ariaLabel:'Broker net lot inventory',format:x=>H.compact(x)+' lot'})+table(['Broker','Net lot'],series.map(s=>[s.code,`<span class="${H.tone(s.values.at(-1))}">${H.compact(s.values.at(-1))}</span>`]))}
 function refreshProfiles(){
  if(document.querySelector('[data-stock-profile]'))H.rerender();
 }
 function company(view){return MAPSStockProfile.panel(by(view.code),view.profile,refreshProfiles)}
 const chips=(label,values,selected,attr)=>`<div class="sd-filter-chips mk-category-chips" role="group" aria-label="${label}" data-keep-scroll="sd-chips-${attr}">${values.map(v=>`<button class="chip ${String(v)===String(selected)?'active':''}" aria-pressed="${String(v)===String(selected)}" ${attr}="${v}">${typeof v==='number'?v+' Years':v}</button>`).join('')}</div>`;
 function historicalPrice(view){
  const frame=view.history||'Daily',frames=['Hourly','Daily','Weekly','Monthly'];
  let rows;
  if(frame==='Hourly'){
   rows=tape(view).map(t=>[H.dateFmt(t.time,{hour:'2-digit',minute:'2-digit',second:'2-digit'}),t.price,by(view.code).prev,t.lot]);
  }else{
   const days=H.periodRange('1Y').days,groups=new Map();
   days.forEach(day=>{
    const iso=H.isoDay(day);
    const key=frame==='Monthly'?iso.slice(0,7):frame==='Weekly'?Math.floor((Date.parse(iso)+3*86400000)/604800000):iso;
    groups.set(key,{day,price:H.closeOn(view.code,day)});
   });
   const grouped=[...groups.values()];
   rows=grouped.map((point,i)=>[H.dateFmt(point.day),point.price,grouped[i-1]?.price,null]).reverse().slice(0,40);
  }
  return `<div class="sd-history">${chips('Historical price period',frames,frame,'data-sd-history')}<p class="tiny muted">${uiText('Simulated price history')}</p>${table([frame==='Hourly'?'Time':'Date','Close','Change (%)','Lot'],rows.map(([date,price,prev,lot])=>[date,fmt(price),prev>0?`<span class="${H.tone(price-prev)}">${H.signedPct((price/prev-1)*100)}</span>`:'—',lot===null?'—':fmt(lot)]))}</div>`;
 }
 function detailContent(view,key){
  const section=sections[view.tab],active=section&&(view.sections[view.tab]||section[0]);
  const options=section?tabbar(view.tab+' views',section,active,key):'';
  let body='';
  switch(active||view.tab){
   case 'Analyst':body=window.MAPSResearch?.stockResearch(view.code)||MAPSFundamentals.analystPanel(view.code);break;
   case 'Chart':
    if(MAPSInstruments.get(view.code)?.underlying)return MAPSInstruments.derivativeChart(view.code);
    return `<div class="wm-tv-slot sd-chart" data-tv-chart="${key||'stock-detail'}" data-code="${view.code}"></div>`;
   case 'Trade Book':body=MAPSWidgets.tradeBook(view.code,tape(view));break;
   case 'Broker Summary':case 'Broker Flow':case 'Broker Distribution':case 'Inventory Analysis':body=broker(active,view);break;
   case 'Insider':body=MAPSStockInsider.panel(by(view.code),key);break;
   case 'Order Queue':body=queue(view);break;
   case 'Done Details':body=tapeTable(true,view);break;
   case 'News':body=MAPSNews.stockPanel(view.code,key||'main');break;
   case 'Company Profile':body=company(view);break;
   case 'Shareholders':body=`<div data-sh-code="${esc(view.code)}">${MAPSShareholders.panel(view.code,{showSource:false})}</div>`;break;
   case 'Corporate Action':body=MAPSStockCorporateActions.panel(view.code,view.corporateType,key||'sd-main');break;
   case 'Technical':body=MAPSTechnical.technical(view.code,view.analysis,'stock-detail-analysis');break;
   case 'Financial':body=MAPSFundamentals.detail(view.code,'Financial',view.report);break;
   case 'Key Stats':body=MAPSStockKeyStats.panel(by(view.code),view.keyStats,key||'sd-main');break;
   case 'Comparison':body=MAPSStockComparison.panel(view.code,view.comparison,key);break;
   case 'Historical Price':body=historicalPrice(view);break;
   case 'Seasonality':body=MAPSStockSeasonality.panel(by(view.code),view.seasonality,key||'sd-main');break;
  }
  return options+body;
 }
 function issuerDetails(view,key='',label='Details'){
  const title=detailTabLabels[view.tab]||view.tab;
  const body=view.code?detailContent(view,key):`<div class="sd-favorite-placeholder">${H.empty('No stock selected','','chart-candlestick')}</div>`;
  return tabbar('Details',tabs,view.tab,key,label)+`<div class="sd-detail-content ${view.tab==='Chart'?'is-chart':''}" role="tabpanel" aria-label="${title}" data-keep-scroll="${key}sd-detail-${view.tab}"${view.code?` data-fund-code="${view.code}"`:''}>${body}</div>`;
 }
 function openSection(code,tab){
  const locations={
   'Analyst Recommendations':['Analyst'],
   'Fundamental':['Financial','income'],'Key Stats':['Key Stats'],'Laporan keuangan':['Financial','income'],
   'Compare Financial Statements':['Financial','income'],
   'Pemegang saham':['Profile','Shareholders'],'Profil':['Profile','Company Profile']
  };
  const [next,section]=locations[tab]||[tabs.includes(tab)?tab:'Financial','income'];
  if(next==='Financial')ui.report.kind=section;
  else if(section)ui.sections[next]=section;
  if(next==='Key Stats'&&ui.tab!==next)ui.keyStats='net';
  if(next==='Corporate Action'&&ui.tab!==next)ui.corporateType='Semua';
  if(next==='Seasonality'&&ui.tab!==next){ui.seasonality.snapshot=null;ui.seasonality.rows=null}
  ui.tab=next;
  open(code);
  document.querySelector('.sd-detail-panel .sd-tabs[aria-label="Details"] .active')?.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 function runningTrade(view){
  const paused=Boolean(view.frozenTape);
  return `<div class="sd-tape-tools"><button class="btn small" data-sd-pause aria-pressed="${paused}">${icon(paused?'play':'pause')}${paused?'Resume':'Pause'}</button><label>Action<select data-sd-filter="side">${['All','Buy','Sell'].map(side=>`<option ${view.side===side?'selected':''}>${side}</option>`).join('')}</select></label></div><div data-sd-tape="${view.code}">${tapeTable(false,view)}</div>`;
 }
 function marketWidget(view,key,label='Market'){
  const orderbook=view.marketTab==='Orderbook';
  const body=!view.code?`<div class="sd-favorite-placeholder">${H.empty('No stock selected','','list')}</div>`
   :orderbook?book(by(view.code),key+'-orderbook-rows'):runningTrade(view);
  return `<section class="panel sd-market-panel">
   <header class="sd-market-heading">${tabbar('Market',marketTabs,view.marketTab,key,label)}${view.code?`<span class="sd-market-identity">${H.logo(by(view.code))}<span class="sd-market-symbol">${esc(view.code)}</span></span>`:''}</header>
   <div class="${orderbook?'sd-market-content is-orderbook':'sd-activity-content'}" role="tabpanel" aria-label="${uiText(view.marketTab)}"${orderbook&&view.code?` data-sd-market="${view.code}"`:''}>${body}</div>
  </section>`;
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
  'FCA': ['FCA', 'Saham tercatat di Papan Pemantauan Khusus dengan mekanisme Full Call Auction.'],
  'FCA Out': ['FCA Out', 'Saham keluar dari pemantauan dengan mekanisme Full Call Auction.']
 };
 function detailSector(s){
  const underlying=MAPSInstruments.get(s.code)?.underlying||s.underlying;
  return (underlying&&by(underlying)?.sector)||s.sector||'Equity';
 }
 function detailNotation(code){return window.MAPSMarkets?.notationLetters(code)||[...(tagData.notation.byCode[code]||'')]}
 function detailTags(s){
  const letters=detailNotation(s.code),types=typesFor(s);
  const instrument=MAPSInstruments.get(s.code),sector=detailSector(s);
  const instrumentTag=instrument?.type!==sector?MAPSInstruments.tag(s.code):'';
  const infoTag=(value,kind,category)=>`<button type="button" class="${kind==='sector'?'tag stock-classification '+kind:'mk-board-tag '+kind} sd-clickable-tag${kind==='notation'&&value.length===1?' is-square':''}" data-sd-issuer-tag="${category}" aria-haspopup="dialog" aria-label="${esc(category===value?category:category+' '+value)}">${['leverage','limit'].includes(kind)?icon('zap'):''}${esc(value)}</button>`;
  const issuer=window.MAPSMarkets?.issuerTags(s,['Day Trade','Trading Limit','UMA','Suspended','Unsuspended','FCA Out'],infoTag)||'';
  return `${window.MAPSMarkets?.corporateBadge(s.code)||''}${instrumentTag}${s.sector==='Call Warrant'&&sector!==s.sector?'<span class="instrument-tag">Call Warrant</span>':''}${infoTag(sector,'sector','Sector')}${hscCodes.has(s.code)?infoTag('HSC','sector','HSC'):''}${issuer}${letters.includes('X')?infoTag('FCA','notation','FCA'):''}
   ${letters.map(letter=>`<button type="button" class="mk-board-tag notation is-square sd-clickable-tag" data-sd-notation aria-haspopup="dialog" aria-label="Notasi Khusus ${esc(letter)}">${esc(letter)}</button>`).join('')}
   ${types.length?`<button type="button" class="sd-stock-types sd-clickable-tag" data-sd-stock-types aria-haspopup="dialog" aria-label="Stock Type: ${types.map(code=>stockTypes[code][0]).join(', ')}">${types.map(code=>`<span class="sd-type-letter" title="${stockTypes[code][0]}">${code}</span>`).join('')}</button>`:''}`;
 }
 function directorySearch(label){return `<div class="wl-search-field sd-sector-search">${icon('search')}<input type="search" data-sd-sector-query aria-label="Search ${label} stocks" placeholder="Search ticker or company"><button type="button" class="icon-btn small" data-sd-sector-clear aria-label="Clear ${label} search" hidden>${icon('circle-x')}</button></div>`;}
 function openSector(){
  const selected=by(ui.code),sector=detailSector(selected);
  const members=stocks.filter(s=>(s.sector||'Equity')===sector).sort((a,b)=>a.code.localeCompare(b.code));
  const rows=members.map(s=>`<li data-directory-code="${s.code}" data-directory-name="${esc(s.name)}"><button type="button" class="stock-row sd-sector-stock" data-detail-stock="${s.code}" ${s.code===selected.code?'aria-current="true"':''}>
   <span class="stock-code">${H.logo(s)}<span><strong>${s.code}</strong><small title="${esc(s.name)}">${esc(s.name)}</small></span></span>
   <span class="wl-px"><b data-live-px="${s.code}">${fmt(s.price)}</b><small class="${H.tone(pct(s))}" data-live-chg="${s.code}">${H.signedPct(pct(s))}</small></span>
  </button></li>`).join('');
  portfolioDrawer(esc(sector),`<div data-sd-sector-directory>
   <p class="sd-sector-count">${fmt(members.length)} ${members.length===1?'stock':'stocks'}</p>
   ${directorySearch('sector')}
   <div class="sd-sector-results">
    <ul class="sd-sector-stocks" aria-label="Saham sektor ${esc(sector)}">${rows}</ul>
    <p class="sd-sector-empty muted" data-sd-sector-empty hidden>No matching stocks</p>
   </div>
  </div>`);
 }
 function hscDirectory({showSource=true}={}){
  if(!hsc)return '';
  const members=[...hsc.members].sort((a,b)=>b[2]-a[2]||a[0].localeCompare(b[0]));
  const rows=members.map(([code,name,concentration])=>{
   const stock=by(code);
   const symbol=stock?`<button type="button" class="sd-stock-link" data-detail-stock="${code}" ${code===ui.code?'aria-current="true"':''}>${code}</button>`:code;
   return `<tr data-directory-code="${code}" data-directory-name="${esc(name)}"><td>${symbol}</td><td>${esc(name)}</td><td>${concentration.toFixed(3)}%</td>
    <td>${stock?`<span data-live-px="${code}">${fmt(stock.price)}</span>`:'—'}</td>
    <td>${stock?`<span class="${H.tone(pct(stock))}" data-sd-change="${code}">${H.signed(stock.price-stock.prev,0)} (${H.signedPct(pct(stock))})</span>`:'—'}</td></tr>`;
  }).join('');
  return `<div class="sd-hsc" data-sd-sector-directory>
   ${showSource?`<p class="sd-sector-count">${fmt(members.length)} stocks · <a href="${hsc.source}" target="_blank" rel="noopener noreferrer">IDX / KSEI, 11 Nov 2026</a></p>`:''}
   ${directorySearch('HSC')}
   <div class="sd-hsc-results sd-sector-results" tabindex="0" role="region" aria-label="High Shareholding Concentration stocks">
    <table class="data"><thead><tr><th scope="col">Symbol</th><th scope="col">Company</th>
     <th scope="col" aria-sort="descending"><button type="button" data-sd-hsc-sort>Concentration <span aria-hidden="true">↓</span></button></th>
     <th scope="col">Price</th><th scope="col">Change (%)</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="sd-sector-empty muted" data-sd-sector-empty role="status" hidden>No matching stocks</p>
   </div>
  </div>`;
 }
 function openHsc(){
  portfolioDrawer('High Shareholding Concentration',hscDirectory());
 }
 function openNotation(){
  const letters=detailNotation(ui.code);
  if(!letters.length)return;
  modal('Notasi Khusus · '+ui.code,`<ul class="sd-type-legend sd-notation-legend">${letters.map(code=>`<li><strong class="mk-board-tag notation">${code}</strong><p>${esc(notationMeaning[code]||'Deskripsi notasi belum tersedia.')}</p></li>`).join('')}</ul>`);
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
 function topbar(){
  const s=by(ui.code)||stocks[0],watched=MAPSWatchlists.codesFor('all').includes(s.code);
  return `<div class="sd-heading"><div class="sd-stock-title"><div class="sd-identity-row"><h1 class="sd-symbol-slot" data-sd-symbol-slot>${stockTrigger()}</h1><div class="sd-issuer-tags">${detailTags(s)}</div><button class="btn ${watched?'is-watched':''}" data-sd-watch aria-pressed="${watched}" title="${watched?'In your watchlist · manage watchlists':'Add to watchlist'}">${icon('star')}${uiText('Watchlist')}</button></div></div><div class="sd-heading-quote">${quote(s)}</div></div>`;
 }
 const favoriteLists=()=>MAPSWatchlists.lists().filter(list=>list.favorite&&!list.virtual);
 function favoriteSections(){
  const favorites=favoriteLists();
  const byId=new Map(favorites.map(list=>[list.id,list]));
  favoritePanelSlots=favoritePanelSlots.filter(slot=>byId.has(slot.sourceId));
  for(const list of favorites){
   if(favoritePanelSlots.some(slot=>slot.sourceId===list.id))continue;
   const id=favoritePanelSlots.some(slot=>slot.id===list.id)?'slot-'+crypto.randomUUID():list.id;
   favoritePanelSlots.push({id,sourceId:list.id,listId:list.id,detail:createDetailView()});
  }
  return favoritePanelSlots.map(slot=>{
   const list=byId.get(slot.listId)||favorites[0];
   slot.listId=list.id;
   const id=esc(list.id),key='sd-favorite-'+esc(slot.id),rows=MAPSWatchlists.sorted(list);
   const stock=rows.find(s=>s.code===slot.stockCode)||rows.find(s=>s.code===ui.code)||rows[0];
   slot.stockCode=stock?.code;
   if(slot.detail.code!==stock?.code){
    slot.detail.code=stock?.code;
    slot.detail.frozenTape=null;
    slot.detail.corporateType='Semua';
    slot.detail.profile=MAPSStockProfile.view();
    slot.detail.keyStats='net';
    slot.detail.seasonality=MAPSStockSeasonality.view();
   }
   return `<section class="sd-favorite-grid" data-sd-favorite="${id}" data-sd-favorite-slot="${esc(slot.id)}" aria-labelledby="${key}-title">
    <div class="panel wl-panel sd-favorite-list">
     <header class="panel-header">
      <button type="button" class="icon-btn small sd-favorite-unstar" data-wl-fav="${id}" aria-pressed="true" aria-label="Unfavorite ${esc(list.name)}" title="Remove from favorites">${icon('star')}</button>
      <h2 class="panel-title${favorites.length>1?' sr-only':''}" id="${key}-title" title="${esc(list.name)}">${esc(list.name)}</h2>
      ${favorites.length>1?`<select class="panel-title sd-favorite-switch" data-sd-favorite-switch aria-label="Switch favorite watchlist for ${esc(list.name)}">${favorites.map(option=>`<option value="${esc(option.id)}" ${option.id===list.id?'selected':''}>${esc(option.name)}</option>`).join('')}</select>`:''}
      <span class="muted sd-favorite-count">${fmt(rows.length)} Stock</span>
      ${MAPSWatchlists.addStockButton(slot.id,list.name)}
     </header>
     ${MAPSWatchlists.favoriteAddMenu(list,slot.id)}
     <div class="watch-rows" data-keep-scroll="${key}-rows-${id}">${MAPSWatchlists.favoriteRows(list,rows,stock?.code,slot.id)}</div>
    </div>
    <div class="panel sd-favorite-chart">
     ${issuerDetails(slot.detail,key,esc(list.name+(stock?' · '+stock.code:'')+' details'))}
    </div>
    <aside class="sd-right sd-favorite-market" aria-label="${esc(list.name)} market cards" tabindex="0" data-keep-scroll="${key}-market-cards">
     ${marketWidget(slot.detail,key,esc(list.name+' market'))}
    </aside>
    <div class="sd-favorite-resize" data-sd-favorite-resize role="separator" aria-orientation="horizontal" aria-label="Resize ${esc(list.name)} panels" tabindex="0"></div>
   </section>`;
  }).join('');
 }
 const favoriteSlot=section=>section&&favoritePanelSlots.find(slot=>slot.id===section.dataset.sdFavoriteSlot);
 const viewFor=element=>favoriteSlot(element.closest('[data-sd-favorite]'))?.detail||ui;
 function setFavoriteStock(section,code){
  const slot=favoriteSlot(section);
  if(!slot)return false;
  slot.stockCode=code;
  return true;
 }
 function selectFavoriteStock(section,code){
  if(!setFavoriteStock(section,code))return;
  const titleId=section.getAttribute('aria-labelledby');
  H.rerender();
  const updated=document.getElementById(titleId)?.closest('[data-sd-favorite]');
  if(updated)updated.querySelector('.sd-detail-content').scrollTop=0;
  updated?.querySelector('.wl-row.active')?.focus({preventScroll:true});
 }
 function switchFavoriteWatchlist(select){
  const section=select.closest('[data-sd-favorite]'),slot=favoriteSlot(section);
  if(!slot||slot.listId===select.value||!favoriteLists().some(list=>list.id===select.value))return;
  slot.listId=select.value;
  slot.stockCode=undefined;
  H.rerender();
  const updated=document.getElementById(section.getAttribute('aria-labelledby'))?.closest('[data-sd-favorite]');
  if(updated)updated.querySelector('.sd-detail-content').scrollTop=0;
  updated?.querySelector('[data-sd-favorite-switch]')?.focus({preventScroll:true});
 }
 function removeFavoriteSlot(section){
  const slot=favoriteSlot(section);
  if(!slot)return;
  const source=favoritePanelSlots.find(panel=>panel.sourceId===slot.listId);
  if(source)source.sourceId=slot.sourceId;
  favoritePanelSlots=favoritePanelSlots.filter(panel=>panel!==slot);
 }
 function page(){
  const s=by(ui.code)||stocks[0],stats=ui.tab==='Key Stats',marketHidden=stats&&ui.statsMarketHidden;
  const marketLabel=marketHidden?'Show market panel':'Hide market panel';
  const marketToggle=stats?`<button type="button" class="sd-watchlist-toggle sk-market-toggle" data-sk-market aria-controls="sd-market-panel" aria-expanded="${!marketHidden}" aria-label="${marketLabel}" title="${marketLabel}">${icon(marketHidden?'chevron-left':'chevron-right')}</button>`:'';
  return `<div class="sd-page" data-sd-page data-detail-code="${s.code}"><div class="sd-grid ${ui.hidden?'sd-list-hidden':''} ${marketHidden?'sk-market-hidden':''}">
   <aside id="sd-watchlist-panel" class="sd-watchlist" aria-label="Stock watchlist">${MAPSWatchlists.panel(ui.code)}${ui.hidden?'':watchlistToggle()}</aside>
   <div class="sd-center">${ui.hidden?watchlistToggle():''}<section class="panel sd-detail-panel" aria-label="Issuer details">${issuerDetails(ui)}</section>${marketToggle}</div>
   <aside id="sd-market-panel" class="sd-right" aria-label="Market cards" tabindex="0" data-keep-scroll="sd-market-cards">${marketWidget(ui,'sd-main')}</aside>
  </div>${favoriteSections()}</div>`;
 }
 document.addEventListener('click',e=>{
  const summary=e.target.closest('[data-sp-holder]');
  if(summary)viewFor(summary).profile.expanded.set(summary.dataset.spHolder,!summary.parentElement.open);
 });
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.detailStock){e.preventDefault();e.stopImmediatePropagation();open(d.detailStock);return}
  if(d.sdSectorClear!==undefined){
   const query=b.parentElement.querySelector('[data-sd-sector-query]');
   query.value='';query.focus();query.dispatchEvent(new Event('input',{bubbles:true}));return;
  }
  if(d.sdIssuerTag==='Sector'){openSector();return}
  if(d.sdIssuerTag==='HSC'){openHsc();return}
  if(d.sdHscSort!==undefined){
   const heading=b.closest('th'),ascending=heading.getAttribute('aria-sort')==='descending';
   const body=b.closest('table').tBodies[0];
   body.append(...Array.from(body.rows).reverse());
   heading.setAttribute('aria-sort',ascending?'ascending':'descending');
   b.querySelector('span').textContent=ascending?'↑':'↓';
   return;
  }
  if(d.sdIssuerTag){
   const [title,description]=issuerTagInfo[d.sdIssuerTag];
   modal(title+' · '+ui.code,`<p><strong>${esc(b.textContent.trim())}</strong></p><p>${esc(description)}</p>`);return;
  }
  if(d.sdNotation!==undefined){openNotation();return}
  if(d.sdStockTypes!==undefined){openStockTypes();return}
  if(d.sdSearch!==undefined){searchStock();return}
  if(d.spControl){
   const root=b.closest('.sd-detail-content'),key=root.dataset.keepScroll;
   viewFor(b).profile[d.spControl]=d.spValue;
   H.rerender();
   document.querySelector(`[data-keep-scroll="${CSS.escape(key)}"] [data-sp-control="${d.spControl}"][data-sp-value="${CSS.escape(d.spValue)}"]`)?.focus({preventScroll:true});
   return;
  }
  if(d.spOwnershipRetry!==undefined){MAPSStockProfile.retry(refreshProfiles);refreshProfiles();return}
  if(d.spInvestorMap!==undefined){
   const key=b.closest('.sd-detail-content').dataset.keepScroll;
   viewFor(b).sections.Profile='Shareholders';
   H.rerender();
   const panel=document.querySelector(`[data-keep-scroll="${CSS.escape(key)}"]`);
   panel.scrollTop=0;
   panel.querySelector('[data-value="Shareholders"]')?.focus({preventScroll:true});
   return;
  }
  if(d.sdCorporateType){
   const key=b.closest('.sd-detail-content').dataset.keepScroll;
   viewFor(b).corporateType=d.sdCorporateType;
   H.rerender();
   document.querySelector(`[data-keep-scroll="${CSS.escape(key)}"] [data-sd-corporate-type="${CSS.escape(d.sdCorporateType)}"]`)?.focus({preventScroll:true});
   return;
  }
  if(d.skMode){
   const key=b.closest('.sd-detail-content').dataset.keepScroll;
   viewFor(b).keyStats=d.skMode;
   H.rerender();
   document.querySelector(`[data-keep-scroll="${CSS.escape(key)}"] [data-sk-mode="${d.skMode}"]`)?.focus({preventScroll:true});
   return;
  }
  if(d.skYears){
   const scroller=b.closest('.sk-card').querySelector('.sk-quarter-scroll');
   scroller.scrollBy({left:Number(d.skYears)*Math.max(65,scroller.clientWidth-100)});
   return;
  }
  if(d.skHistory!==undefined){
   const scroller=b.closest('.sk-card').querySelector('.sk-history-scroll');
   scroller.scrollBy({top:scroller.clientHeight*.8});
   return;
  }
  if(d.skMarket!==undefined){
   ui.statsMarketHidden=!ui.statsMarketHidden;
   H.rerender();
   document.querySelector('[data-sk-market]')?.focus({preventScroll:true});
   return;
  }
  if(d.sdTab){
   const view=viewFor(b);
   if(d.sdTab==='Details'){
    if(d.value==='Key Stats'&&view.tab!==d.value)view.keyStats='net';
    if(d.value==='Corporate Action'&&view.tab!==d.value)view.corporateType='Semua';
    if(d.value==='Seasonality'&&view.tab!==d.value){
     view.seasonality.snapshot=null;
     view.seasonality.rows=null;
    }
    view.tab=d.value;
   }
   else if(d.sdTab==='Market')view.marketTab=d.value;
   else view.sections[view.tab]=d.value;
   const tabKey=b.parentElement.dataset.keepScroll;
   H.rerender();
   if(d.sdTab==='Details'&&d.value==='Seasonality'){
    const tablist=document.querySelector(`.sd-tabs[data-keep-scroll="${CSS.escape(tabKey)}"]`);
    tablist?.scrollTo({left:tablist.scrollWidth,behavior:'instant'});
   }
   return;
  }
  if(d.sdHistory){viewFor(b).history=d.sdHistory;H.rerender();return}
  if(d.sdScroll){b.closest('.sd-tabbar').querySelector('.sd-tabs').scrollBy({left:Number(d.sdScroll)*220,behavior:'smooth'});return}
  if(d.sdFavoriteStock){selectFavoriteStock(b.closest('[data-sd-favorite]'),d.sdFavoriteStock);return}
  if(d.sdOrder){MAPSPortfolio.open(d.sdOrderCode||ui.code,d.sdOrder);if(d.sdPrice){const field=document.querySelector('#portfolio-price');if(field){field.value=d.sdPrice;field.dispatchEvent(new Event('input',{bubbles:true}))}}return}
  if(d.sdWatch!==undefined){MAPSWatchlists.promptAdd(ui.code);return}
  if(d.sdHide!==undefined){ui.hidden=!ui.hidden;H.rerender();document.querySelector('[data-sd-hide]')?.focus({preventScroll:true});return}
  if(d.sdPause!==undefined){
   const view=viewFor(b);
   view.frozenTape=view.frozenTape?null:structuredClone(MAPSLive.tape(view.code,24));
   H.rerender();
   return;
  }
  if(d.sdAlert!==undefined){modal('Price alert · '+ui.code,`<p class="tiny muted">Local reminder only · no live monitoring.</p><div class="form-field"><label for="sd-alert-price">Target price · IDR</label><input id="sd-alert-price" type="number" min="1" value="${by(ui.code).price}"></div>`,`<button class="btn primary" data-sd-alert-save>Save alert</button>`);return}
  if(d.sdAlertSave!==undefined){const price=Number(document.querySelector('#sd-alert-price').value);if(!(price>0)){toast('Enter a positive price');return}state.alerts.push({code:ui.code,price});closeModal();toast('Local price alert saved');return}
 });
 document.addEventListener('input',e=>{
  if(!e.target.matches('[data-sd-sector-query]'))return;
  const directory=e.target.closest('[data-sd-sector-directory]'),query=e.target.value.trim().toLowerCase();
  directory.querySelector('[data-sd-sector-clear]').hidden=!e.target.value;
  let visible=0;
  for(const row of directory.querySelectorAll('[data-directory-code]')){
   const {directoryCode,directoryName}=row.dataset;
   row.hidden=!directoryCode.toLowerCase().includes(query)&&!directoryName.toLowerCase().includes(query);
   if(!row.hidden)visible++;
  }
  directory.querySelector('[data-sd-sector-empty]').hidden=visible>0;
  directory.querySelector('.sd-sector-results').scrollTop=0;
 });
 document.addEventListener('click',e=>{
  if(!e.target.matches('[data-season-range]'))return;
  const filter=e.target.closest('.sd-season-filter'),years=Number(e.target.value);
  const stats=viewFor(e.target).seasonality;
  if(stats.years===years){
   filter.open=false;
   filter.querySelector('summary').focus({preventScroll:true});
  }
 });
 document.addEventListener('change',e=>{
  if(e.target.matches('[data-season-range]')){
   const key=e.target.closest('.sd-detail-content').dataset.keepScroll;
   viewFor(e.target).seasonality.years=Number(e.target.value);
   H.rerender();
   document.querySelector(`[data-keep-scroll="${CSS.escape(key)}"] .sd-season-filter summary`)?.focus({preventScroll:true});
   return;
  }
  if(e.target.hasAttribute('data-sd-favorite-switch')){switchFavoriteWatchlist(e.target);return}
  if(e.target.dataset.sdFilter){viewFor(e.target)[e.target.dataset.sdFilter]=e.target.value;H.rerender()}
 });
 document.addEventListener('click',e=>{const target=e.target.closest('[data-news-stock],[data-discovery-stock],[data-detail-stock]');if(target){const code=target.dataset.newsStock||target.dataset.discoveryStock||target.dataset.detailStock;e.preventDefault();e.stopImmediatePropagation();open(code);return}const frame=e.target.closest('[data-analysis-widget="stock-detail-analysis"][data-analysis-frame]');if(frame){e.preventDefault();e.stopImmediatePropagation();viewFor(frame).analysis=frame.dataset.analysisFrame;H.rerender();return}const nav=e.target.closest('[data-page]');if(nav&&state.page==='watchlist'&&!['watchlist','settings'].includes(nav.dataset.page)&&location.hash.startsWith('#watchlist'))history.pushState({mapsPage:nav.dataset.page},'',location.pathname+location.search)},true);
 function route(){if(!window.MAPSDemoLogin?.isLoggedIn())return;const match=location.hash.match(/^#watchlist(?:\/([A-Z0-9-]+))?$/);if(match){open(match[1]||ui.code,true)}else if(state.page==='watchlist'){state.page=history.state?.mapsPage||'trading';render()}}
 window.addEventListener('resize',afterRender);
 window.addEventListener('popstate',route);window.addEventListener('hashchange',route);
 let pending=!MAPSDemoLogin.isLoggedIn()&&initialStockDetailRoute?(by(initialStockDetailRoute[1])?initialStockDetailRoute[1]:ui.code):null;window.addEventListener('maps-demo-login',e=>{if(pending){e.preventDefault();const code=pending;pending=null;open(code,true)}});
 function afterRender(){window.MAPSDetailLayout?.mount();afterRenderTabs()}
 function afterRenderTabs(){document.querySelectorAll('.sd-page .sd-table-wrap,.sd-page .table-wrap').forEach(el=>{const host=el.closest('.sd-detail-content,.sd-market-content,.sd-activity-content');if(!host||el.closest('.sd-orderbook-rows'))return;const available=host.clientHeight-el.offsetTop-12;el.style.maxHeight=Math.max(110,available)+'px'});document.querySelectorAll('.sd-detail-content,.sd-market-content,.sd-activity-content').forEach(el=>el.classList.toggle('sd-has-empty',!!el.querySelector('.hub-empty,.empty')&&!el.querySelector('table,.fund-widget-metrics')));document.querySelectorAll('.sd-tabs').forEach(el=>{const sync=()=>{const left=el.previousElementSibling,right=el.nextElementSibling,fits=el.scrollWidth<=el.parentElement.clientWidth-24;left.hidden=fits||el.scrollLeft<2;right.hidden=fits||el.scrollLeft+el.clientWidth>=el.scrollWidth-2;left.disabled=left.hidden;right.disabled=right.hidden};el.onscroll=sync;sync()})}
 document.addEventListener('keydown',e=>{const tab=e.target.closest('.sd-tabs>[role="tab"]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const items=[...tab.parentElement.children],i=items.indexOf(tab),j=e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowRight'?1:-1)+items.length)%items.length,key=tab.parentElement.dataset.keepScroll,value=items[j].dataset.value;items[j].click();document.querySelector(`.sd-tabs[data-keep-scroll="${CSS.escape(key)}"] [data-value="${value}"]`)?.focus()});
 window.MAPSStockDetail={get activeCode(){return ui.code},open,openSection,page,topbar,searchStock,hscDirectory,get reportView(){return ui.report},reportViewFor:element=>viewFor(element).report,afterRender,afterRenderTabs,refreshMarketData,refreshTapes,removeFavoriteSlot,setFavoriteStock,code:()=>ui.code};
 if(MAPSDemoLogin.isLoggedIn()){
  const reload=performance.getEntriesByType('navigation')[0]?.type==='reload';
  const dashboardRoute=/^#(?:watchlist|research)(?:\/|$)/.test(location.hash);
  if(!location.hash||location.hash==='#login'||(reload&&dashboardRoute&&state.reloadToSideMenuHome))openHomePage();
  else route();
 }
 function refreshTapes(){
  if(state.page!=='watchlist')return;
  document.querySelectorAll('.sd-right [data-sd-tape] tbody').forEach(host=>{
   const column=host.closest('.sd-right'),view=viewFor(column);
   if(!view.code||view.frozenTape)return;
   const next=document.createElement('template');
   next.innerHTML=tapeTable(false,view);
   const body=next.content.querySelector('tbody');
   if(body)MAPSLive.syncTape(host,body.innerHTML,column);
  });
 }
 function refreshMarketData(){
  document.querySelectorAll('[data-sd-change]').forEach(el=>{
   const s=by(el.dataset.sdChange);
   if(!s)return;
   el.className=H.tone(pct(s));
   el.textContent=H.signed(s.price-s.prev,0)+' ('+H.signedPct(pct(s))+')';
  });
  if(state.page!=='watchlist')return;
  MAPSStockComparison.refresh();
  MAPSStockKeyStats.refresh();
  document.querySelectorAll('.sd-right').forEach(column=>{
   if(column.classList.contains('sd-favorite-market')){
    const bounds=column.getBoundingClientRect();
    if(bounds.bottom<=0||bounds.top>=innerHeight)return;
   }
   const view=viewFor(column);
   if(!view.code)return;
   const bookHost=column.querySelector('[data-sd-market]');
   if(bookHost){
    const scrollKey=bookHost.querySelector('[data-keep-scroll]').dataset.keepScroll;
    MAPSLive.syncBook(bookHost,book(by(view.code),scrollKey));
    return;
   }
   if(view.frozenTape)return;
   const host=column.querySelector('[data-sd-tape] tbody');
   const next=document.createElement('template');
   next.innerHTML=tapeTable(false,view);
   MAPSLive.syncTape(host,next.content.querySelector('tbody').innerHTML,column);
  });
 }
})();
