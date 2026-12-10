'use strict';
(()=>{
const KEY='maps-workspaces-v2', clone=x=>structuredClone(x), uid=()=>crypto.randomUUID();
const catalog=[
{id:'watchlist',name:'Watchlist',category:'Trading',icon:'list-star',description:'Your saved symbols, prices and daily moves.',w:3,h:14,minW:2,minH:6},
{id:'chart',name:'Price chart',category:'Analysis',icon:'chart-candlestick',description:'TradingView Advanced Chart with drawing tools, indicators and its own stock selection.',w:6,h:9,minW:3,minH:5},
{id:'orderbook',name:'Orderbook',category:'Trading',icon:'align-horizontal-justify-center',description:'Bid and offer depth. Select a price for the order ticket.',w:3,h:6,minW:2,minH:5},
{id:'ticket',name:'Buy / Sell',category:'Trading',icon:'arrow-left-right',description:'Prepare and review a simulated limit order.',w:3,h:9,minW:3,minH:9},
{id:'orders',name:'Order List',category:'Trading',icon:'clipboard-list',description:'Orders, executions, positions and conditional rules.',w:6,h:6,minW:4,minH:4},
{id:'positions',name:'Portfolio',category:'Portfolio',icon:'briefcase-business',description:'Holdings, average cost and unrealized profit or loss.',w:7,h:6,minW:4,minH:4},
{id:'running',name:'Stock Running Trade',category:'Market',icon:'activity',description:'Illustrative transaction tape for the selected symbol.',w:4,h:7,minW:3,minH:4},
{id:'market-tape',name:'Running Trade',category:'Market',icon:'radio',description:'Browse the sample transaction tape across stocks and filter Buy or Sell.',w:3,h:12,minW:3,minH:4},
{id:'movers',name:'Ranking',category:'Market',icon:'trending-up',description:'Rank sample stocks by gainers, losers, value or volume.',w:4,h:7,minW:3,minH:4},
{id:'financials',name:'Fundamental',category:'Analysis',icon:'chart-no-axes-combined',description:'Uploaded fundamentals, valuation, profitability and source details.',w:4,h:6,minW:3,minH:4},
{id:'statements',name:'Financial Statements',category:'Analysis',icon:'file-spreadsheet',description:'Annual and quarterly uploaded financial statements.',w:12,h:8,minW:4,minH:6},
{id:'financial-comparison',name:'Compare Financial Statements',category:'Analysis',icon:'columns-2',description:'Compare two issuers across a common reporting period.',w:8,h:10,minW:5,minH:7},
{id:'broker-summary',name:'Broker Summary',category:'Analysis',icon:'gauge',description:'Top buyers and sellers for the selected stock.',w:7,h:10,minW:3,minH:7},
{id:'trade-book',name:'Trade Book',category:'Analysis',icon:'list-ordered',description:'Buy and sell volume by matched price for the selected stock.',w:5,h:8,minW:3,minH:5},
{id:'news',name:'Stock News',category:'Research',icon:'newspaper',description:'Read sample research while keeping the stock in context.',w:4,h:7,minW:3,minH:4},
{id:'allocation',name:'Stock allocation',category:'Portfolio',icon:'chart-pie',description:'Compare the market-value weights of sample holdings.',w:4,h:8,minW:3,minH:7},
{id:'technical',name:'Technical',category:'Analysis',icon:'chart-no-axes-combined',description:'Moving averages and technical indicators for the selected stock.',w:6,h:8,minW:4,minH:6},
{id:'discovery',name:'Search Stocks',category:'Analysis',icon:'list-filter',description:'Open EZ-Finder, Candle Search and Pattern Search.',w:4,h:6,minW:3,minH:4},
];
const def=t=>catalog.find(x=>x.id===t);
const external={};const noStock=t=>['watchlist','orders','positions','allocation','movers','discovery','market-tape'].includes(t)||!!def(t)?.stockless;
const widget=(type,x,y,w,h,code=null)=>({id:uid(),type,x,y,w,h,code,frame:'1D',ranking:'Top Gainers'});
const multiBookCount=10,compactBookCount=24;
const standardBookColumns=5,standardBookWidth=3,standardBookHeight=7;
const standardBookSlot=i=>widget('orderbook',(i%standardBookColumns)*standardBookWidth,Math.floor(i/standardBookColumns)*standardBookHeight,standardBookWidth,standardBookHeight);
const compactBookSlot=i=>widget('orderbook',(i%6)*2,Math.floor(i/6)*4,2,4);
const templates=[
{id:'classic',name:'Classic',description:'Follow all trades and choose a stock independently in every chart, orderbook, ticket and analysis panel.',make:()=>[widget('market-tape',0,0,3,18),...['first','second'].flatMap((classicSlot,i)=>[{...widget('chart',3,i*9,6,9),classicSlot},{...widget('orderbook',9,i*9,3,9),classicSlot},{...widget('ticket',12,i*9,3,9),classicSlot}]),widget('technical',0,18,9,8),widget('financials',9,18,6,8)]},
{id:'single-chart',name:'Chart',description:'A chart and orderbook for one stock.',make:()=>[widget('chart',0,0,9,16),widget('orderbook',9,0,3,16)]},
{id:'multi-chart',name:'Multi Chart',description:'Compare four stocks with independent stock selections.',make:()=>Array.from({length:4},(_,i)=>({...widget('chart',(i%2)*6,Math.floor(i/2)*8,6,8)})).concat(widget('orderbook',0,16,6,7))},
{id:'multi-book',name:'Multi Orderbook',description:'Monitor ten independently selected orderbooks in two rows of five.',visibleColumns:standardBookColumns*standardBookWidth,make:()=>Array.from({length:multiBookCount},(_,i)=>standardBookSlot(i))},
{id:'multi-book-compact',name:'Multi order book compact',description:'Monitor 24 orderbooks with ten price rows each in a grid that fits your screen.',make:()=>Array.from({length:compactBookCount},(_,i)=>compactBookSlot(i))},
{id:'single-stock',name:'Single Stock',description:'Give the chart more room with a book, ticket and order center.',make:()=>[widget('chart',0,0,9,10),widget('orderbook',9,0,3,6),widget('ticket',9,6,3,9),widget('orders',0,10,9,5)]},
{id:'fast-order',name:'Trading Desk',description:'Keep market depth, order entry and execution status together.',make:()=>[widget('watchlist',0,0,3,14),widget('orderbook',3,0,4,6),widget('ticket',7,0,5,9),widget('running',3,6,4,8),widget('orders',7,9,5,5)]},
{id:'research',name:'Research Desk',description:'Research one stock with a chart, fundamentals, technicals, financial comparisons and broker activity.',make:()=>[
 widget('chart',0,0,8,9),widget('financials',8,0,4,9),
 widget('statements',0,9,8,10),widget('technical',8,9,4,10),
 widget('financial-comparison',0,19,12,10),
 widget('broker-summary',0,29,7,10),widget('trade-book',7,29,5,10),
 widget('news',0,39,7,8),widget('orderbook',7,39,5,8)
]},
{id:'scalper-grid',name:'Scalper Grid',style:'Scalping',description:'Follow one linked stock setup beside the market tape and order center.',make:()=>[widget('chart',0,0,6,9),widget('running',6,0,3,9),widget('market-tape',9,0,3,17),widget('orderbook',0,9,3,8),widget('orders',3,9,6,8)]},
{id:'scalper-focus',name:'Scalper',style:'Scalping',description:'Focus on one stock with a large orderbook, transaction tape and chart.',make:()=>[widget('market-tape',0,0,3,18),widget('orderbook',3,0,4,18),widget('running',7,0,5,6),widget('chart',7,6,5,12)]},
{id:'scalper-fast-order',name:'Scalper Fast Order',style:'Scalping',description:'Keep one linked stock setup and a ready-to-review Buy / Sell ticket together.',make:()=>[widget('market-tape',0,0,3,16),widget('chart',3,0,5,8),widget('orderbook',3,8,2,8),widget('running',5,8,3,8),widget('ticket',8,0,4,16),widget('orders',0,16,12,6)]},
{id:'swing-multi-chart',name:'Swing Multi Chart',style:'Swing',description:'Compare four independent chart–orderbook pairs.',make:()=>Array.from({length:4},(_,i)=>i).flatMap(i=>{const x=(i%2)*6,y=Math.floor(i/2)*9;return [widget('chart',x,y,4,9),widget('orderbook',x+4,y,2,9)]}).concat(widget('market-tape',0,18,12,5))},
{id:'swing-dual-focus',name:'Swing',style:'Swing',description:'Analyze two independent chart–orderbook pairs. Buy or Sell directly from each book.',make:()=>Array.from({length:2},(_,i)=>i).flatMap(i=>[widget('chart',0,i*10,8,10),widget('orderbook',8,i*10,4,10)])}

];
const featuredTemplates=templates.filter(t=>!['multi-book-compact','scalper-grid','scalper-fast-order','swing-multi-chart'].includes(t.id));
// Retain removed note widgets as data, including notes in saved snapshots.
function migrateStatementLayout(layout){
 if(!layout||!Array.isArray(layout.widgets))return;
 const notes=layout.widgets.filter(w=>w.type==='notes');
 if(notes.length)layout.archivedNotes=[...(layout.archivedNotes||[]),...notes];
 layout.widgets=layout.widgets.filter(w=>w.type!=='notes');
 if(layout.statementLayoutVersion===1)return;
 const reports=layout.widgets.filter(w=>w.type==='statements').sort((a,b)=>a.y-b.y);
 let bottom=Math.max(0,...layout.widgets.filter(w=>w.type!=='statements').map(w=>w.y+w.h));
 for(const report of reports){Object.assign(report,{x:0,y:Math.max(bottom,report.y),w:12});bottom=report.y+report.h}
 layout.statementLayoutVersion=1;
}
function migrateResearchDesk(layout){
 if(layout?.template!=='research'||layout.widgets?.length!==4)return;
 const prior=[['chart',0,0,8,9],['financials',8,0,4,8],['statements',0,9,8,8],['orderbook',8,9,4,8]];
 if(!prior.every(([type,x,y,w,h])=>layout.widgets.some(p=>p.type===type&&p.x===x&&p.y===y&&p.w===w&&p.h===h)))return;
 const byType=new Map(layout.widgets.map(w=>[w.type,w]));
 layout.widgets=templates.find(t=>t.id==='research').make().map(w=>{
  const old=byType.get(w.type);
  return old?{...old,x:w.x,y:w.y,w:w.w,h:w.h}:w;
 });
 layout.statementLayoutVersion=1;
}
const BLUE_CHIP_CODES=['BMRI','BBCA','BBRI','BBNI','TLKM','ASII','UNTR','ICBP','INDF','KLBF'];
const MULTI_TEMPLATES=new Set(['multi-chart','multi-book','multi-book-compact','swing-multi-chart','swing-dual-focus']);
const isAdaptiveMultiBook=l=>l?.template==='multi-book-compact';
const isLegacyMultiBook=l=>l?.template==='multi-book'&&l.compactBooksVersion===3;
const isCompactBook=(l,w)=>(isAdaptiveMultiBook(l)||isLegacyMultiBook(l))&&w.type==='orderbook';
const geometryLimits=(l,w)=>isCompactBook(l,w)?{minW:2,minH:4}:def(w.type);
const isMulti=l=>MULTI_TEMPLATES.has(l.template);
const isClassic=l=>l?.template==='classic';
const CLASSIC_SLOTS=['first','second'];
function migrateClassicFocus(l){
 if(!isClassic(l)||l.classicFocusVersion===1)return;
 const old=l.widgets,charts=old.filter(w=>w.type==='chart'),valid=code=>stocks.some(s=>s.code===code);
 const first=valid(l.selectedStock)?l.selectedStock:l.stockLinkVersion===1&&valid(charts[0]?.code)?charts[0].code:'ADRO';
 const second=valid(charts[1]?.code)?charts[1].code:first==='BBCA'?'BBRI':'BBCA';
 const legacy={watchlist:[0,0,3,15],chart:[3,0,6,9],orderbook:[9,0,3,6],ticket:[9,6,3,9],orders:[3,9,6,6],technical:[0,15,8,8],financials:[8,15,4,8]};
 const standard=old.length===7&&old.every(w=>legacy[w.type]?.every((v,i)=>v===[w.x,w.y,w.w,w.h][i]));
 if(standard){
  l.classicArchivedWidgets=[...(l.classicArchivedWidgets||[]),...old.filter(w=>w.type==='watchlist').map(clone)];
  l.widgets=templates[0].make().map(next=>{const previous=next.classicSlot==='second'?null:old.find(w=>w.type===next.type);return previous?{...previous,...Object.fromEntries(['x','y','w','h'].map(k=>[k,next[k]])),...(next.classicSlot?{classicSlot:next.classicSlot}:{})}:next});
 }else{
  // Keep custom panels and their geometry; only add missing comparison sources.
  for(const type of ['chart','running']){
   const panels=l.widgets.filter(w=>w.type===type);
   for(const [i,slot] of CLASSIC_SLOTS.entries()){
    let w=panels.find(w=>w.classicSlot===slot)||panels[i];
    if(!w){const d=def(type);w=widget(type,0,0,d.w,d.h);l.widgets.push(w);settle(l,w.id,'add')}
    w.classicSlot=slot;
   }
  }
 }
 l.classicSlots=[{id:'first',code:first},{id:'second',code:second}];l.classicActiveSlot='first';l.classicFocusVersion=1;
}
// Upgrade two-tape Classic once, retaining custom geometry and each stock's draft.
function migrateClassicTrading(l){
 if(l.classicTradingVersion===2)return;
 const old=l.widgets,legacy=[['running',0,0,3,8],['chart',3,0,6,8],['running',0,8,3,7],['chart',3,8,6,7],['orderbook',9,0,3,6],['ticket',9,6,3,9],['technical',0,15,6,8],['financials',6,15,6,8],['orders',0,23,12,6]];
 const standard=old.length===legacy.length&&legacy.every(([type,x,y,w,h])=>old.some(p=>p.type===type&&p.x===x&&p.y===y&&p.w===w&&p.h===h));
 if(standard){const used=new Set();l.widgets=templates[0].make().map(next=>{const previous=old.find(w=>!used.has(w.id)&&w.type===next.type&&(next.classicSlot==='second'?w.classicSlot==='second':w.classicSlot!=='second'));if(!previous)return next;used.add(previous.id);return {...previous,x:next.x,y:next.y,w:next.w,h:next.h,classicSlot:next.classicSlot}})}
 else{const tapes=l.widgets.filter(w=>w.type==='running');if(!l.widgets.some(w=>w.type==='market-tape')&&tapes.length){const first=tapes.shift();first.type='market-tape';first.code=null;delete first.classicSlot;delete first.tapeStock}l.classicArchivedWidgets=[...(l.classicArchivedWidgets||[]),...tapes.map(clone)];l.widgets=l.widgets.filter(w=>!tapes.includes(w));if(!l.widgets.some(w=>w.type==='market-tape')){const d=def('market-tape'),w=widget(d.id,0,0,d.w,d.h);l.widgets.push(w);settle(l,w.id,'add')}}
 for(const type of ['chart','orderbook','ticket']){const panels=l.widgets.filter(w=>w.type===type),used=new Set();for(const slot of CLASSIC_SLOTS){let w=panels.find(w=>w.classicSlot===slot&&!used.has(w.id))||panels.find(w=>!w.classicSlot&&!used.has(w.id));if(!w){const d=def(type);w=widget(type,0,0,d.w,d.h);l.widgets.push(w);settle(l,w.id,'add')}w.classicSlot=slot;used.add(w.id)}}
 for(const w of l.widgets.filter(w=>w.type==='ticket')){const saved=sessions[l.id];if(!w.ticketDraft&&w.classicSlot===l.classicActiveSlot&&saved?.ticket&&saved.stock===l.selectedStock)w.ticketDraft={code:l.selectedStock,...saved.ticket}}
 l.classicTradingVersion=2;
}
const TICKET_FIELDS=['price','lot','side','expiry','market','type','ticketDirty','pinned','sizingPercent'];
function freshTicket(code){return {code,price:code?stock(code).price:0,lot:10,side:'Buy',expiry:'DAY',market:'Regular',type:'Limit',ticketDirty:false,pinned:false,sizingPercent:undefined}}
function classicDraft(w){if(!w.ticketDraft||w.ticketDraft.code!==w.code)w.ticketDraft=freshTicket(w.code);return w.ticketDraft}
function panelTicket(w){return isClassic(active())||!!w.ticketDraft}
function prepareRepeatedTickets(l){
 for(const w of l.widgets.filter(w=>w.type==='ticket'))if(!w.ticketDraft){
  if(!isClassic(l)&&w.code===state.stock)w.ticketDraft={code:w.code,...Object.fromEntries(TICKET_FIELDS.map(k=>[k,state[k]]))};
  else classicDraft(w);
 }
}
function withClassicTicket(w,fn){const before=Object.fromEntries(['stock',...TICKET_FIELDS].map(k=>[k,state[k]]));Object.assign(state,classicDraft(w),{stock:w.code});try{return fn()}finally{Object.assign(state,before)}}
function renderClassicTicket(w){return withClassicTicket(w,()=>ticket()).replace(/id="(order-form|ticket-[^"]+)"/g,(_,id)=>`id="${id}-${w.id}" data-ticket-field="${id}"`).replace(/for="(ticket-[^"]+)"/g,(_,id)=>`for="${id}-${w.id}"`)}
function syncClassicTicket(w){if(w.id===active().focusedPanel)Object.assign(state,classicDraft(w),{stock:w.code});persistLayouts()}
function classicTicketTotals(root,w){
 const d=classicDraft(w),price=ticketOrderPrice(w.code,d),gross=price*d.lot*100;
 for(const [key,value] of [['value',gross],['fee',gross*MAPSDemoTrading.fee(d.side)],['total',MAPSDemoTrading.orderTotal(gross,d.side)]]){
  const el=root.querySelector(`[data-ticket-field="ticket-${key}"]`);
  if(el)el.textContent=money(value);
 }
 paintTicketSizing(root,d,ticketSizingBasis(w.code,d,price));
 paintEstimatedSellProfit(root.querySelector('[data-ticket-field="ticket-profit"]'),estimatedSellProfit(w.code,price,d.lot));
}
function populateClassicStocks(l){
 migrateClassicFocus(l);migrateClassicTrading(l);
 const valid=code=>stocks.some(s=>s.code===code);
 if(l.classicIndependentVersion!==1){
  const removed=l.widgets.filter(w=>w.type==='orders');
  l.classicArchivedWidgets=[...(l.classicArchivedWidgets||[]),...removed.map(clone)];
  l.widgets=l.widgets.filter(w=>w.type!=='orders');l.classicIndependentVersion=1;
 }
 for(const w of l.widgets.filter(w=>def(w.type)&&!noStock(w.type))){
  if(!valid(w.code)){const saved=l.classicSlots?.find(s=>s.id===w.classicSlot)?.code;w.code=valid(saved)?saved:w.classicSlot==='second'?'BBCA':'ADRO'}
  w.group=w.id;w.linked=false;
 }
 if(!l.widgets.some(w=>w.id===l.focusedPanel&&!noStock(w.type)))l.focusedPanel=l.widgets.find(w=>w.type==='chart')?.id||l.widgets.find(w=>!noStock(w.type))?.id||null;
 if(!valid(l.selectedStock))l.selectedStock=l.widgets.find(w=>w.id===l.focusedPanel)?.code||'ADRO';
 l.stockLinkVersion=1;delete l.independentStocksVersion;
}

function migrateMultiBookDraft(l){
 if(l.template!=='multi-book'||!l.templateDraft||l.dirty||l.savedAt)return;
 const books=workspaceOrder(l);
 if(books.some(w=>w.type!=='orderbook'))return;
 const oldWideGrid=books.length===6&&[1,7].some(height=>books.every((w,i)=>
  w.x===(i%3)*4&&w.y===Math.floor(i/3)*height&&w.w===4&&w.h===height));
 const oldTallGrid=books.length===multiBookCount&&books.every((w,i)=>
  w.x===(i%2)*6&&w.y===Math.floor(i/2)*7&&w.w===6&&w.h===7);
 const oldCompactGrid=[18,24].includes(books.length)&&books.every((w,i)=>
  w.x===(i%6)*2&&w.y===Math.floor(i/6)*4&&w.w===2&&w.h===4);
 if(!oldWideGrid&&!oldTallGrid&&!oldCompactGrid)return;
 if(books.length>multiBookCount)l.archivedBookWidgets=[...(l.archivedBookWidgets||[]),...clone(books.slice(multiBookCount))];
 l.widgets=Array.from({length:multiBookCount},(_,i)=>{
  const slot=standardBookSlot(i),previous=books[i];
  return previous?{...previous,x:slot.x,y:slot.y,w:slot.w,h:slot.h}:slot;
 });
 l.visibleColumns=standardBookColumns*standardBookWidth;
 delete l.compactBooksVersion;
}
function populateStocks(l,session){
 migrateMultiBookDraft(l);
 if(isClassic(l)){populateClassicStocks(l);return}
 // Extension definitions arrive after this file; do not guess their stock requirements during restore.
 const valid=code=>stocks.some(s=>s.code===code),panels=l.widgets.filter(w=>def(w.type)&&!noStock(w.type)),pool=BLUE_CHIP_CODES.filter(valid);
 const tapeBookCode=w=>w.type==='orderbook'&&w.code===w.bookStockFromTape&&valid(w.code)?w.code:null;
 if(l.template==='multi-book'||isAdaptiveMultiBook(l)){
  const savedCodes=new Set(panels.map(w=>session?.symbols?.[w.id]||w.code).filter(valid));
  const unused=[...new Set([...pool,...stocks.map(s=>s.code)])].filter(code=>!savedCodes.has(code));
  for(const w of panels)if(!valid(session?.symbols?.[w.id]||w.code))w.code=unused.shift()||pool[0];
 }
 const fresh=l.stockLinkVersion!==1,multi=isMulti(l);
 if(!multi){
  // Repair independent-stock layouts once, then retain the user's selected stock on subsequent visits.
  const code=fresh?'AADI':(session?.stock||l.selectedStock||panels[0]?.code||'AADI');
  const selected=valid(code)?code:(pool[0]||stocks[0]?.code);
  for(const w of panels){w.group='A';w.linked=true;w.code=tapeBookCode(w)||selected}
  l.selectedStock=panels.length?selected:null;
 }else if(['multi-chart','swing-multi-chart','swing-dual-focus'].includes(l.template)){
  const byGroup=new Map();let charts=0,books=0;
  for(const w of panels){
   const idx=w.type==='chart'?charts++:w.type==='orderbook'?books++:0;
   w.group=w.group||String.fromCharCode(65+idx);w.linked=true;
   if(tapeBookCode(w))continue;
   if(!byGroup.has(w.group)){const saved=session?.symbols?.[w.id]||w.code;byGroup.set(w.group,valid(saved)?saved:pool[byGroup.size%pool.length])}
   w.code=byGroup.get(w.group);
  }
 }else{
  const groups=new Set();for(const [i,w] of panels.entries()){const saved=session?.symbols?.[w.id]||w.code;if(!w.group||groups.has(w.group)){let n=0;while(groups.has(String.fromCharCode(65+n)))n++;w.group=String.fromCharCode(65+n)}groups.add(w.group);w.linked=true;w.code=valid(saved)?saved:pool[i%pool.length]}
 }
 l.stockLinkVersion=1;delete l.independentStocksVersion;
 if(!l.widgets.some(w=>w.id===l.focusedPanel&&!noStock(w.type)))l.focusedPanel=(l.widgets.find(w=>w.type==='chart')||panels[0])?.id||null;
 if(multi)l.selectedStock=(l.widgets.find(w=>w.type==='ticket')||l.widgets.find(w=>w.id===l.focusedPanel))?.code||null;
}
function restoreTicket(l){
 if(!l)return;
 state.stock=l.selectedStock||null;
 const saved=sessions[l.id],focused=l.widgets.find(w=>w.id===l.focusedPanel&&w.type==='ticket');
 const ticket=focused||l.widgets.find(w=>w.type==='ticket'&&w.code===state.stock);
 const draft=ticket?.code===state.stock&&(isClassic(l)||ticket.ticketDraft)?classicDraft(ticket):saved?.stock===state.stock?saved.ticket:null;
 const details={...freshTicket(state.stock),...draft};
 for(const key of TICKET_FIELDS)state[key]=details[key];
}

let store;try{store=JSON.parse(localStorage.getItem(KEY)||'null')}catch{}
if(!store||!Array.isArray(store.layouts)){
 const classic={id:'classic-default',name:'Classic',template:'classic',builtin:true,widgets:templates[0].make(),locked:false,dirty:false,savedAt:Date.now()};
 store={layouts:[classic],open:[classic.id],active:classic.id,snapshots:{}};
}
store.layouts=store.layouts.filter(l=>l&&Array.isArray(l.widgets));store.open=(store.open||[]).filter(id=>store.layouts.some(l=>l.id===id));store.active=store.open.includes(store.active)?store.active:store.open.at(-1)||null;store.snapshots=store.snapshots||{};store.baselines=store.baselines||{};

let sessions={};try{sessions=JSON.parse(sessionStorage.getItem('maps-workspace-sessions')||'{}')||{}}catch{}
for (const layout of [...store.layouts, ...Object.values(store.snapshots), ...Object.values(store.baselines)]) {
 layout.selectedStock=MAPSInstruments.normalizeCode(layout.selectedStock);
 for (const widget of layout.widgets) {
  widget.code=MAPSInstruments.normalizeCode(widget.code);
  if (widget.tapeSource?.list==='demo-instruments') {
   widget.tapeSource={codes:MAPSInstruments.quotes().map(s=>s.code)};
  }
 }
}
for (const session of Object.values(sessions)) {
 const code=MAPSInstruments.normalizeCode(session.stock);
 if (code!==session.stock) {
  session.stock=code;
  delete session.ticket;
 }
 for (const [id,symbol] of Object.entries(session.symbols||{})) session.symbols[id]=MAPSInstruments.normalizeCode(symbol);
}
function recoverMultiTapeStocks(layout,session){
 if(!isMulti(layout)||!session?.tapeDrafts||session.multiTapeRecovered)return;
 const panels=layout.widgets.filter(w=>def(w.type)&&!noStock(w.type));
 const groups=new Map();
 for(const panel of panels){
  if(!groups.has(panel.group))groups.set(panel.group,[]);
  groups.get(panel.group).push(panel);
 }
 session.multiTapeRecovered=true;
 const collapsed=new Set(panels.map(panel=>panel.code));
 if(groups.size<2||collapsed.size!==1)return;
 const choices=[...new Set([...BLUE_CHIP_CODES,...stocks.map(s=>s.code)])];
 const snapshots=[store.snapshots[layout.id],store.baselines[layout.id]].filter(Boolean);
 const used=new Set();
 for(const group of groups.values()){
  const saved=snapshots.flatMap(snapshot=>group.map(panel=>snapshot.widgets.find(w=>w.id===panel.id)?.code));
  const valid=code=>!used.has(code)&&stocks.some(s=>s.code===code);
  const code=saved.find(valid)||choices.find(valid);
  if(!code)continue;
  used.add(code);
  for(const panel of group){
   if(panel.type==='ticket'&&panel.code!==code){
    const drafts=session.tapeDrafts[panel.id]||={};
    const previous=panel.ticketDraft?.code===panel.code?panel.ticketDraft:session.stock===panel.code?session.ticket:null;
    if(previous?.ticketDirty||previous?.pinned)drafts[panel.code]=clone(previous);
    panel.ticketDraft={...freshTicket(code),...drafts[code],code};
    delete drafts[code];
   }
   panel.code=code;
  }
 }
 session.symbols=Object.fromEntries(layout.widgets.map(w=>[w.id,w.code]));
 layout.selectedStock=(panels.find(w=>w.type==='ticket')||panels.find(w=>w.id===layout.focusedPanel)||panels[0]).code;
 session.stock=layout.selectedStock;
 session.ticket=panels.find(w=>w.type==='ticket'&&w.code===session.stock)?.ticketDraft||freshTicket(session.stock);
}
for(const l of store.layouts){
 populateStocks(l,sessions[l.id]);
 recoverMultiTapeStocks(l,sessions[l.id]);
}
for(const l of Object.values(store.snapshots))populateStocks(l);
for(const l of Object.values(store.baselines))populateStocks(l);
state.stock=store.layouts.find(l=>l.id===store.active)?.selectedStock||null;
if(state.page==='layouts'){state.page='trading';store.browsing=true}
let category='All widgets',search='',launcherTab='layouts',launcherSearch='',libraryFilter=store.layouts.find(l=>l.id===store.active)?.picker?'Templates':'All',librarySearch='',libraryStyle='All styles',maximized=null,lastStock=state.stock,pendingSymbol=null,pendingWorkspaceSave=null,history=new Map(),future=new Map();
const active=()=>store.layouts.find(l=>l.id===store.active), getWidget=id=>active()?.widgets.find(w=>w.id===id);
const persistLayouts=()=>{const l=active();if(l){if(!l.dirty)store.baselines[l.id]=clone(l);l.selectedStock=state.stock;sessions[l.id]={...sessions[l.id],stock:state.stock,symbols:Object.fromEntries(l.widgets.map(w=>[w.id,w.code])),ticket:Object.fromEntries(TICKET_FIELDS.map(key=>[key,state[key]]))}}try{sessionStorage.setItem('maps-workspace-sessions',JSON.stringify(sessions));localStorage.setItem(KEY,JSON.stringify(store))}catch{toast('Workspace storage is unavailable. Keep this tab open to retain edits.')}};
function checkpoint(l=active(),includeLayout=false){
 if(!l)return;
 const h=history.get(l.id)||[];
 h.push(includeLayout?{widgets:clone(l.widgets),layout:clone(l),session:clone(sessions[l.id])}:{widgets:clone(l.widgets)});
 history.set(l.id,h.slice(-30));future.set(l.id,[]);
}
function changed(){active().dirty=true;persistLayouts();render()}
function overlap(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function workspaceColumns(widgets,visibleColumns=12){return widgets.reduce((columns,w)=>Math.max(columns,Math.ceil(w.x+w.w)),visibleColumns)}
// Reorder like Markets, then place panels in reading order using their existing sizes.
function workspaceOrder(layout){return [...layout.widgets].sort((a,b)=>a.y-b.y||a.x-b.x)}
function activeOrderbook(layout){
 const books=workspaceOrder(layout).filter(w=>w.type==='orderbook');
 return books.find(w=>w.id===layout.activeOrderbook)||books[0];
}
function targetOrderbook(w){
 const layout=active();
 if(!layout||!w||w.type!=='orderbook'||layout.activeOrderbook===w.id)return;
 layout.activeOrderbook=w.id;for(const button of app.querySelectorAll('.header-orders [data-code]'))button.dataset.code=w.code||'';
 for(const panel of app.querySelectorAll('.wm-widget[data-widget-type="orderbook"]')){
  const selected=panel.dataset.widgetId===w.id;
  panel.classList.toggle('wm-book-target',selected);
  panel.querySelector('.wm-widget-header').setAttribute('aria-current',String(selected));
 }
 persistLayouts();
}
function reorderWorkspace(layout,id,to){
 const order=workspaceOrder(layout),from=order.findIndex(w=>w.id===id);if(from<0)return order.map(w=>({...w}));
 const [moving]=order.splice(from,1);order.splice(Math.max(0,Math.min(order.length,to)),0,moving);
 const placed=[],columns=workspaceColumns(layout.widgets,layout.visibleColumns);let x=0,y=0;
 for(const panel of order){while(x+panel.w>columns||placed.some(p=>overlap(p,{...panel,x,y}))){x++;if(x+panel.w>columns){x=0;y++}}placed.push({...panel,x,y});x+=panel.w;if(x>=columns){x=0;y++}}
 return placed;
}
function pixelGridPosition(offset,step){
 const whole=Math.round(offset/step);
 return Math.abs(offset-whole*step)<=.5?whole:Math.round(offset)/step;
}
function workspaceDrop(layout,id,x,y,overId,columns=workspaceColumns(layout.widgets,layout.visibleColumns),scale={x:100,y:50}){
 const original=layout.widgets,moving=original.find(w=>w.id===id),others=original.filter(w=>w.id!==id);
 const rect={...moving,x:Math.max(0,Math.min(columns-moving.w,x)),y:Math.max(0,y)},requested={x:rect.x,y:rect.y};
 if(isCompactBook(layout,moving))return {valid:true,kind:'move',rect,widgets:[...others.map(w=>({...w})),rect]};
 let dx=13,dy=13;
 for(const w of others){
  if(requested.y<w.y+w.h&&requested.y+rect.h>w.y)for(const px of [w.x-rect.w,w.x+w.w]){const distance=Math.abs(px-requested.x)*scale.x;if(px>=0&&px+rect.w<=columns&&distance<dx&&distance<=12){rect.x=px;dx=distance}}
  if(requested.x<w.x+w.w&&requested.x+rect.w>w.x)for(const py of [w.y-rect.h,w.y+w.h]){const distance=Math.abs(py-requested.y)*scale.y;if(py>=0&&distance<dy&&distance<=12){rect.y=py;dy=distance}}
 }
 return {valid:true,kind:rect.x!==requested.x||rect.y!==requested.y?'snap':'move',rect,widgets:[...others.map(w=>({...w})),rect]};
}
function resolveGeometry(layout,target,requested,mode='move',original=target){
 const d=geometryLimits(layout,target),others=layout.widgets.filter(p=>p.id!==target.id);
 const columns=Math.max(workspaceColumns(mode==='add'?others:[...others,original],layout.visibleColumns),isCompactBook(layout,target)&&mode==='resize'?Math.ceil(requested.x+requested.w):0);
 const w={x:requested.x,y:requested.y,w:Math.max(d.minW,Math.min(12,Math.round(requested.w))),h:Math.max(d.minH,Math.min(30,Math.round(requested.h)))};
 w.x=Math.max(0,Math.min(columns-w.w,w.x));w.y=Math.max(0,w.y);
 if(isCompactBook(layout,target)&&mode!=='add')return w;
 const vacant=r=>!others.some(p=>overlap(p,r));
 if(vacant(w))return w;
 if(mode==='resize'){
  const axes=['x','y','w','h'];
  let best={x:original.x,y:original.y,w:original.w,h:original.h};
  const steps=Math.max(1,...axes.map(k=>Math.round(Math.abs(w[k]-original[k]))));
  for(let i=1;i<=steps;i++){
   const candidate=Object.fromEntries(axes.map(k=>[k,original[k]+Math.round((w[k]-original[k])*i/steps)]));
   if(!vacant(candidate))break;
   best=candidate;
  }
  return best;
 }
 const bottom=Math.max(w.y,...others.map(p=>p.y+p.h),0)+w.h;
 let best=null,bestDistance=Infinity;
 for(let y=0;y<=bottom;y++)for(let x=0;x<=columns-w.w;x++){
  const candidate={...w,x,y};
  if(!vacant(candidate))continue;
  if(mode==='add')return candidate;
  const distance=4*(x-w.x)**2+(y-w.y)**2;
  if(distance<bestDistance){best=candidate;bestDistance=distance}
 }
 return best||{...w,y:bottom};
}
function settle(layout,priority,mode='move',original){const w=layout.widgets.find(p=>p.id===priority);if(w)Object.assign(w,resolveGeometry(layout,w,w,mode,original||w))}
function withContext(w,fn){const before={stock:state.stock,frame:state.frame};state.stock=w.code;state.frame=w.frame||'1D';try{return fn()}finally{Object.assign(state,before)}}
function nextNewTabName(){
 const openIds=new Set(store.open),names=new Set(store.layouts.filter(l=>openIds.has(l.id)).map(l=>String(l.name).toLowerCase()));
 let n=1;
 while(names.has('new tab '+n))n++;
 return 'New tab '+n;
}
function launch(id){
 const l=store.layouts.find(layout=>layout.id===id),opening=!store.open.includes(id);
 if(opening&&l.newTab)l.name=nextNewTabName();
 persistLayouts();
 store.active=id;store.browsing=false;
 if(opening)store.open.push(id);
 populateStocks(l);restoreTicket(l);state.page='trading';maximized=null;persistLayouts();render();
}
function miniature(widgets,visibleColumns){const columns=workspaceColumns(widgets,visibleColumns),height=Math.max(1,...widgets.map(w=>w.y+w.h));return `<div class="layout-mini" aria-hidden="true">${widgets.map(w=>`<div class="mini-panel mini-${w.type}" style="left:${w.x/columns*100}%;top:${w.y/height*100}%;width:${w.w/columns*100}%;height:${w.h/height*100}%"><span></span>${w.type==='chart'?'<svg viewBox="0 0 100 45" preserveAspectRatio="none"><path d="M0 36 L8 32 L15 34 L21 23 L29 28 L38 19 L46 22 L54 10 L61 15 L72 7 L79 12 L88 3 L100 6" fill="none" stroke="var(--orange)" stroke-width="1.5"/></svg>':Array.from({length:4},(_,i)=>`<i style="width:${45+i*12}%"></i>`).join('')}</div>`).join('')}</div>`}
function layoutCard(l,isTemplate){const widgets=isTemplate?l.make():l.widgets;return `<article class="layout-card" data-layout-card="${isTemplate?l.id:'saved'}"><button class="layout-preview" ${isTemplate?`data-wm-template="${l.id}"`:`data-wm-open="${l.id}"`} aria-label="Open ${esc(l.name)} workspace">${miniature(widgets,l.visibleColumns)}</button><div class="between"><button class="layout-name" ${isTemplate?`data-wm-template="${l.id}"`:`data-wm-open="${l.id}"`}>${esc(l.name)}</button>${isTemplate?`<span class="tag">${l.style||'Standard'}</span>`:`<button class="icon-btn small" data-wm-menu="${l.id}" aria-label="Manage ${esc(l.name)}">${icon('ellipsis')}</button>`}</div><p>${isTemplate?l.description:`${widgets.length} widgets · ${l.dirty?'Draft changes':l.savedAt?'Saved in this browser':'Unsaved workspace'}`}</p></article>`}
function gallery(){
 const q=librarySearch.trim().toLowerCase(),showTemplates=libraryFilter!=='Saved',showSaved=libraryFilter!=='Templates';
 const visibleTemplates=featuredTemplates.filter(t=>(libraryStyle==='All styles'||(t.style||'Standard')===libraryStyle)&&(t.name+' '+t.description+' '+(t.style||'Standard')).toLowerCase().includes(q));
 const savedLayouts=store.layouts.filter(l=>!l.picker&&l.savedAt),visibleSaved=savedLayouts.filter(l=>l.name.toLowerCase().includes(q));
 return `<div class="layout-library-tools"><div class="tabs" aria-label="Workspace library">${['All','Templates','Saved'].map(t=>`<button class="${libraryFilter===t?'active':''}" data-wm-library-filter="${t}" aria-pressed="${libraryFilter===t}">${t}${t==='Saved'?` <span class="count">${savedLayouts.length}</span>`:''}</button>`).join('')}</div></div>
 ${showTemplates?`<section class="layout-section"><div class="layout-style-filters" aria-label="Trading style">${['All styles','Standard','Scalping','Swing'].map(t=>`<button class="${libraryStyle===t?'active':''}" data-wm-style="${t}" aria-pressed="${libraryStyle===t}">${t}</button>`).join('')}<span class="tiny muted">${visibleTemplates.length} templates</span></div><div class="layout-card-grid">${visibleTemplates.map(t=>layoutCard(t,true)).join('')}</div>${!visibleTemplates.length?'<div class="empty"><strong>No matching templates</strong><p>Try a different name or trading style.</p></div>':''}</section>`:''}
 ${showSaved?`<section class="layout-section"><div class="between"><h2>Your workspaces</h2><span class="tiny muted">Stored in this browser</span></div><div class="layout-card-grid"><button class="new-layout-card" data-wm-action="new-canvas">${icon('plus')}<strong>New workspace</strong><span>Start with an empty canvas</span></button>${visibleSaved.map(l=>layoutCard(l,false)).join('')}</div>${!visibleSaved.length?'<p class="muted">'+(savedLayouts.length?'No saved workspace matches this search.':'No saved workspaces yet.')+'</p>':''}</section>`:''}`;
}
function launcherTrigger(){return `<button class="icon-btn wm-launcher-trigger" data-action="layout-launcher" aria-label="Workspaces and widgets" aria-haspopup="dialog" title="Templates and widgets">${icon('layout-grid-plus')}</button>`}
function workspaceSearch(){return `<div class="wm-search">${icon('search')}<input id="layout-search" type="search" value="${esc(librarySearch)}" placeholder="Search workspaces" aria-label="Search workspaces"></div>`}
function library(){return `${store.open.length?tabs():''}<div class="workspace-bar wm-library-header"><div class="workspace-title">${launcherTrigger()}<h1>Choose a workspace</h1></div><div class="wm-library-actions">${workspaceSearch()}<button class="btn primary" data-wm-action="new-canvas">${icon('plus')}New workspace</button></div></div><div class="content-page">${gallery()}</div>`}
function tabs(layout){return `<div class="workspace-tabs${layout?' wm-workspace-bar':''}"><div class="wm-tab-navigation"><div class="wm-tab-scroll"><div class="wm-tab-list" role="tablist" aria-label="Open workspaces">${store.open.map(id=>{const l=store.layouts.find(l=>l.id===id);const isActive=state.page==='trading'&&!store.browsing&&store.active===id;return `<div class="workspace-tab ${isActive?'active':''}"><button role="tab" aria-label="${esc(l.name)}" aria-selected="${isActive}" data-wm-open="${id}"${isActive?' title="Click to rename workspace"':''}><span class="workspace-tab-name">${esc(l.name)}</span></button><button class="tab-close" data-wm-close="${id}" aria-label="Close ${esc(l.name)} tab">${icon('x')}</button></div>`}).join('')}</div></div><button type="button" class="icon-btn wm-tab-overflow" aria-label="More workspace tabs" aria-haspopup="true" aria-expanded="false" aria-controls="wm-overflow-tabs" hidden><span></span>${icon('chevron-down')}</button><button class="icon-btn wm-new-tab" data-wm-action="new" aria-label="New workspace tab" title="New workspace tab">${icon('plus')}</button><div class="wm-tab-popover" id="wm-overflow-tabs" popover="auto"></div></div><div class="wm-tab-actions${layout?' workspace-actions':''}">${layout?workspaceTabActions(layout):workspaceLibraryButton()}${window.MAPSHub?MAPSHub.fullscreenButton(true):''}</div></div>`}
function workspaceLibraryButton(){
 const label=esc(uiText('Workspaces'));
 return `<button type="button" class="icon-btn wm-workspaces-trigger" data-wm-action="library" aria-label="${label}" title="${label}">${icon('layout-grid-plus')}</button>`;
}
function workspaceTabActions(l){return `${templates.some(t=>t.id===l.template)?`<button class="icon-btn" data-wm-reset="${l.id}" aria-label="Reset layout" title="Reset layout" ${l.locked?'disabled':''}>${icon('rotate-ccw')}</button>`:''}<button class="icon-btn ${l.locked?'wm-lock-active':''}" data-wm-action="lock" aria-label="${l.locked?'Unlock':'Lock'} workspace" title="${l.locked?'Unlock':'Lock'} workspace">${icon(l.locked?'lock-keyhole':'lock-keyhole-open')}</button>${workspaceLibraryButton()}<button class="btn orange" data-wm-action="catalog" aria-label="Add widget" title="Add widget" ${l.locked?'disabled':''}>${icon('plus')}<span>Add widget</span></button>`}
function emptyWorkspace(l){return `${tabs()}<div class="content-page wm-new-tab-page"><header class="wm-new-tab-intro"><div class="workspace-title">${launcherTrigger()}<h1>Set up your trading workspace</h1></div><div class="wm-library-actions">${workspaceSearch()}<button class="btn orange" data-wm-action="create-canvas">${icon('plus')}Create workspace</button></div></header>${gallery()}</div>`}
function workspace(){const l=active();if(!l||store.browsing)return library();if(l.picker||(!l.widgets.length&&!l.blankCanvas&&!l.template))return emptyWorkspace(l);return `${tabs(l)}${state.discoveryReturn?`<button class="btn discovery-return" data-action="discovery-return">${icon('arrow-left')}Back to screening results</button>`:''}<div class="wm-watch-dock">${window.MAPSWatchlists?.workspaceStrip()||''}</div>${l.widgets.length?`<div class="widget-canvas ${isClassic(l)?'wm-classic-canvas':''} ${isAdaptiveMultiBook(l)?'wm-adaptive-book-canvas':isLegacyMultiBook(l)?'wm-multi-book-canvas':l.template==='multi-book'&&l.visibleColumns?'wm-standard-book-canvas':''} ${l.locked?'locked':''} ${maximized?'has-maximized':''}" aria-label="Editable workspace" data-workspace-id="${l.id}" style="--wm-canvas-columns:${workspaceColumns(l.widgets,l.visibleColumns)}${l.visibleColumns?`;--wm-visible-columns:${l.visibleColumns}`:""}">${l.widgets.map((w,index)=>renderWidget(w,index+1)).join('')}</div>`:`<div class="wm-blank-canvas" role="region" aria-label="Empty workspace canvas"><div class="wm-blank-canvas-action"><strong>Your canvas is empty</strong><p>Add a widget to start building your workspace.</p><button class="btn orange" data-wm-action="catalog">${icon('plus')}Add widget</button></div></div>`}`}
let panelSearch=null;
function symbolTrigger(w){return MAPSStockPicker.trigger(w.code,'Search '+def(w.type).name+' stock',`data-wm-search="${w.id}"`)}
function closePanelSearch(focus=false){MAPSStockPicker.close(focus);panelSearch=null}
function openPanelSearch(id){
 const w=getWidget(id),slot=app.querySelector(`[data-symbol-slot="${id}"]`);if(!w||!slot)return;
 active().focusedPanel=w.id;
 panelSearch=MAPSStockPicker.open({id,slot,label:def(w.type).name+' stock search',getCode:()=>w.code,getRecent:()=>w.recentSymbols||[],setRecent:codes=>{w.recentSymbols=codes;persistLayouts()},restore:()=>symbolTrigger(w),onSelect:(code,remember)=>selectPanelStock(code,false,false,w.id,undefined,remember),onClose:()=>{panelSearch=null}});
}
function drawPanelSearch(){MAPSStockPicker.draw()}

function widgetGeometry(w){
 const column=Math.floor(w.x),row=Math.floor(w.y);
 return {
  'grid-column':`${column+1}/span ${w.w}`,
  'grid-row':`${row+1}/span ${w.h}`,
  '--wm-offset-x':w.x-column,
  '--wm-offset-y':w.y-row,
  '--widget-height':w.h*50-10+'px'
 };
}
function renderWidget(w,stack=0){const d=def(w.type),l=active();if(!d)return '';const source=isClassic(l)&&w.classicSlot,compact=isCompactBook(l,w),adaptive=isAdaptiveMultiBook(l),movable=!l.locked&&!adaptive;
 const book=w.type==='orderbook',bookTarget=book&&activeOrderbook(l)?.id===w.id,keyboardMove=movable&&!maximized;
 const headerKeys=[book?'Enter Space':'',keyboardMove?'ArrowUp ArrowDown ArrowLeft ArrowRight':''].filter(Boolean).join(' ');
 return `<section class="wm-widget panel ${maximized===w.id?'wm-maximized':''} ${bookTarget?'wm-book-target':''}" ${source?`data-classic-slot="${w.classicSlot}"`:isClassic(l)&&!noStock(w.type)?'data-classic-detail':''} data-widget-id="${w.id}" data-widget-type="${w.type}" ${compact?'data-compact-book':''} tabindex="-1" aria-label="${d.name} widget" style="--wm-stack:${stack};${adaptive?'':Object.entries(widgetGeometry(w)).map(([key,value])=>key+':'+value).join(';')}"><header class="wm-widget-header" ${adaptive?'':`data-wm-header="${w.id}"`} ${headerKeys?`tabindex="0" aria-keyshortcuts="${headerKeys}"`:''} ${book?`aria-current="${bookTarget}"`:''} aria-label="${d.name} panel header" title="${book?uiText('Use this Order Book for Watchlist'):adaptive?d.name:l.locked?'Workspace locked':'Drag header to move panel'}">${noStock(w.type)?`<h2>${d.name}</h2>`:''}${!noStock(w.type)?`<span class="wm-symbol-slot" data-symbol-slot="${w.id}">${symbolTrigger(w)}</span>`:''}<div class="grow"></div>${book||w.type==='ticket'?`<button class="icon-btn small" data-wm-book-orders="${w.id}" aria-label="Order List · ${esc(w.code||'')}" title="${book?'Order List':'Order List, Amend and Withdraw'}">${icon('list-checks')}</button>`:''}${w.type==='market-tape'||w.type==='orders'?tradeColumnsButton():''}${!l.locked?`<button class="icon-btn small" data-wm-dup-widget="${w.id}" aria-label="Duplicate ${d.name} widget" title="Duplicate widget">${icon('copy')}</button>`:''}<button class="icon-btn small" data-wm-max="${w.id}" aria-label="${maximized===w.id?'Restore':'Maximize'} ${d.name}" aria-pressed="${maximized===w.id}">${icon(maximized===w.id?'minimize-2':'maximize-2')}</button>${!l.locked?`<button class="icon-btn small wm-widget-close" data-wm-remove="${w.id}" aria-label="Remove ${d.name} widget">${icon('x')}</button>`:''}</header><div class="wm-widget-body" tabindex="0">${content(w)}</div>${movable?`<button class="wm-resize-handle" data-wm-resize="${w.id}" data-wm-edge="se" aria-label="Resize ${d.name} widget" title="Drag to resize; arrow keys adjust width and height">${icon('grip')}</button>${[['w','left'],['e','right'],['n','top'],['s','bottom'],['nw','top-left'],['ne','top-right'],['sw','bottom-left']].map(([edge,label])=>`<button class="wm-edge-handle edge-${edge}" data-wm-resize="${w.id}" data-wm-edge="${edge}" aria-label="Resize ${d.name} from ${label}" title="Resize ${label} edge"></button>`).join('')}`:''}</section>`}
function content(w){if(w.type==='market-tape')return marketTape(w);if(!w.code&&!noStock(w.type))return `<div class="empty wm-stock-empty">${icon('search')}<strong>Select a Stock</strong><p>Pilih saham yuk — choose from Watchlist or search.</p><button class="btn" data-wm-search="${w.id}">Find a stock</button></div>`;if(external[w.type])return external[w.type](w);if(w.type==='financials')return window.MAPSStockKeyStats&&stock(w.code)?`<div class="wm-keystats" data-wm-keystats="${w.id}">${MAPSStockKeyStats.panel(stock(w.code),w.keyStats||'net','wm-'+w.id)}</div>`:'';if(w.type==='financial-comparison')return window.MAPSFundamentals?.financialPanel(w.code,w.comparisonView||=MAPSFinancialStatements.createView(),w.id)||'';if(w.type==='trade-book')return '<div class="wm-trade-book"><h3>'+uiText('Trade Book')+'</h3>'+tradeBook(w.code)+'</div>';if(w.type==='statements')return window.MAPSFundamentals?`<div class="wm-financial">${MAPSFundamentals.financialPanel(w.code,w.statementView||=MAPSFinancialStatements.createView(),w.id,{statementsOnly:true})}</div>`:'';return withContext(w,()=>{const s=stock(w.code);switch(w.type){case 'technical':return window.MAPSDiscovery?.technical(w.code,w.analysisFrame||'Daily',w.id)||'';case 'discovery':return `<div class="panel-pad"><p>Find a stock and send it to this workspace.</p>${['EZ Finder','Candle','Graphic'].map(t=>`<button class="btn" data-discovery-tab="${t}">${t}</button>`).join('')}</div>`;case 'chart':if(MAPSInstruments.get(s.code)?.underlying)return MAPSInstruments.derivativeChart(s.code);return `<div class="wm-tv-slot" data-tv-chart="${w.id}" data-code="${esc(w.code)}" data-frame="${w.frame||'1D'}"></div>`;case 'watchlist':return watchlist();case 'orderbook':
   if(isAdaptiveMultiBook(active()))return orderbook(w.id,{rowCount:10});
   if(isCompactBook(active(),w))return orderbook(w.id,{sparse:true});
   return orderbook(w.id);
  case 'ticket':return panelTicket(w)?renderClassicTicket(w):ticket();case 'orders':return orderPanel();case 'positions':return `<div class="table-wrap">${positionsTable()}</div>`;case 'allocation':return allocation();case 'financials':return `<div class="wm-detail"><div class="between"><div><h3>${s.code}</h3><small>${s.sector}</small></div><span class="tag">IDX</span></div><div class="quote-price"><strong>${fmt(s.price)}</strong>${changeText(s)}</div>${[['Market cap',s.cap],['P/E (TTM)',s.pe===null?'—':fmt(s.pe,1)+'×'],['Price / book',fmt(s.pb,1)+'×'],['Return on equity',fmt(s.roe,1)+'%'],['Volume',s.volume],['Value',s.value]].map(([k,v])=>`<div class="stat-line"><span>${k}</span><strong>${v}</strong></div>`).join('')}</div>`;case 'news':return `<div class="wm-news-list">${newsList(w.code).map((title,i)=>`<button class="news-item" data-wm-article="${w.id},${i}"><small>${w.code} · SAMPLE RESEARCH</small><h3>${title}</h3><p class="tiny muted">Illustrative content · Company research</p></button>`).join('')}</div>`;case 'running':if(window.MAPSLive?.on())return liveRunning(s);return `<div class="wm-tape-caption">${tapeStockButton(s.code)} · sample tape, no live connection</div><table class="data"><thead><tr><th>Time</th><th>Price</th><th>Action</th><th>Lot</th><th>Value</th></tr></thead><tbody>${Array.from({length:24},(_,i)=>{const p=s.price+(i%3-1)*(s.price>5000?25:5),lot=5+i*7,buy=i%3!==1;return `<tr data-workspace-tape-row="${s.code}"><td>10:${44-Math.floor(i/6)}:${String(59-i%6*8).padStart(2,'0')}</td><td class="${buy?'up':'down'}">${fmt(p)}</td><td class="${buy?'up':'down'}">${buy?'Buy':'Sell'}</td><td>${lot}</td><td>${fmt(p*lot*100)}</td></tr>`}).join('')}</tbody></table>`;case 'movers':{let list=[...stocks];if(w.ranking==='Top Value')list=list.filter(s=>s.valueRaw!==null);if(w.ranking==='Top Volume')list=list.filter(s=>s.volumeRaw!==null);if(w.ranking==='Top Losers')list.sort((a,b)=>pct(a)-pct(b));else if(w.ranking==='Top Value')list.sort((a,b)=>magnitude(b.value)-magnitude(a.value));else if(w.ranking==='Top Volume')list.sort((a,b)=>magnitude(b.volume)-magnitude(a.volume));else list.sort((a,b)=>pct(b)-pct(a));return `<div class="wm-movers-filter"><select data-wm-ranking="${w.id}" aria-label="Market movers ranking">${['Top Gainers','Top Losers','Top Value','Top Volume'].map(t=>`<option ${w.ranking===t?'selected':''}>${t}</option>`).join('')}</select><small>Sample universe</small></div><table class="data"><thead><tr><th>Stock</th><th>Last</th><th>Change</th><th>Value</th></tr></thead><tbody>${list.slice(0,20).map(s=>`<tr><td><button data-stock="${s.code}">${s.code}</button></td><td>${fmt(s.price)}</td><td>${changeText(s)}</td><td>${s.value}</td></tr>`).join('')}</tbody></table>`}default:return ''}})}
function tapeValue(v){return window.MAPSHub?.compact?window.MAPSHub.compact(v):Math.abs(v)>=1e9?fmt(v/1e9,1)+'B':Math.abs(v)>=1e6?fmt(v/1e6,1)+'M':Math.abs(v)>=1e3?fmt(v/1e3,1)+'K':fmt(v)}
function tradeBook(code,rows=window.MAPSLive?.tape(code,24)||[]){
 const totals=new Map();
 for(const trade of rows){
  if(!totals.has(trade.price))totals.set(trade.price,{Buy:0,Sell:0});
  totals.get(trade.price)[trade.side]+=trade.lot;
 }
 const data=[...totals].sort(([a],[b])=>b-a).map(([price,lot])=>
  `<tr><td>${fmt(price)}</td><td class="up">${fmt(lot.Buy)}</td><td class="down">${fmt(lot.Sell)}</td><td>${fmt(lot.Buy+lot.Sell)}</td></tr>`
 ).join('');
 return `<div class="table-wrap wm-trade-book-table"><table class="data"><thead><tr>${['Price','Buy lot','Sell lot','Total'].map(title=>`<th scope="col">${uiText(title)}</th>`).join('')}</tr></thead><tbody>${data||`<tr><td colspan="4">${uiText('No trades available')}</td></tr>`}</tbody></table></div>`;
}
function liveRunning(s){const rows=MAPSLive.tape(s.code).slice(0,24);return `<div class="wm-tape-caption"><span class="live-dot" aria-hidden="true"></span>${tapeStockButton(s.code)} · simulated live tape</div><table class="data"><thead><tr><th>Time</th><th>Price</th><th>Action</th><th>Lot</th><th>Value</th></tr></thead><tbody>${rows.map(t=>`<tr data-trade-id="${t.id}" data-workspace-tape-row="${s.code}"><td>${new Date(t.time).toLocaleTimeString('en-GB',{timeZone:'Asia/Jakarta'})}</td><td class="${t.price>s.prev?'up':t.price<s.prev?'down':'flat'}">${fmt(t.price)}</td><td class="${t.side==='Buy'?'up':'down'}">${t.side}</td><td>${fmt(t.lot)}</td><td>${tapeValue(t.value)}</td></tr>`).join('')}</tbody></table>`}
function refreshRunningTapes(){
 const l=active();if(!l||state.page!=='trading'||document.querySelector('.wm-dragging'))return;
 for(const el of document.querySelectorAll('.wm-widget[data-widget-type="running"]')){
  const w=l.widgets.find(x=>x.id===el.dataset.widgetId),body=el.querySelector('.wm-widget-body tbody');
  if(!w?.code||!body||body.closest('[hidden]'))continue;
  const incoming=document.createElement('template');incoming.innerHTML=liveRunning(stock(w.code));
  const next=incoming.content.querySelector('tbody');if(next)MAPSLive.syncTape(body,next.innerHTML);
 }
}
function widgetTapeSource(w){return w.tapeSource||(w.tapeStock?{codes:[w.tapeStock]}:null)}
function widgetTapeCodes(w){
 const source=widgetTapeSource(w);
 return source?new Set(window.MAPSMarkets?.tapeSourceCodes(source)||source.codes||[]):null;
}
function widgetTapeFilter(w){return `<button class="icon-btn small" data-wm-tape-filter="${w.id}" aria-label="Filter Running Trade" title="Filter Running Trade">${icon('sliders-horizontal')}</button>`}
function widgetTapeSourceButton(w){
 const label=window.MAPSMarkets?.tapeSourceLabel(widgetTapeSource(w))||'All Stocks';
 return `<button class="btn small wm-tape-source" data-wm-tape-source="${w.id}" aria-haspopup="dialog" title="${esc(label)}">${icon('list-filter')}<span class="mk-src-label">${esc(label)}</span>${icon('chevron-down')}</button>`;
}
function liveTape(w){const codes=widgetTapeCodes(w),all=(w.tapePaused?w.tapePausedRows||[]:window.MAPSMarkets?.recentTrades?.()||[]).filter(t=>(!codes||codes.has(t.code))&&(!w.tapeSide||w.tapeSide===t.action)&&MAPSMarkets.passesTradeFilter(t,w.tapeFilter)).slice(0,40);return `<div class="wm-tape-filters"><button class="btn small" data-wm-tape-pause="${w.id}" aria-pressed="${!!w.tapePaused}">${icon(w.tapePaused?'play':'pause')}${w.tapePaused?'Resume':'Pause'}</button>${widgetTapeSourceButton(w)}${widgetTapeFilter(w)}<select data-wm-tape-side="${w.id}" aria-label="Market tape action">${['All','Buy','Sell'].map(v=>`<option value="${v==='All'?'':v}" ${(w.tapeSide||'')===(v==='All'?'':v)?'selected':''}>${v}</option>`).join('')}</select></div><div class="table-wrap"><table class="data" data-tape-table="workspace"><thead><tr><th>Time</th><th>Stock</th><th>Order</th><th>Price</th><th>Lot</th><th>Value</th><th>Market</th></tr></thead><tbody>${all.map(t=>`<tr data-trade-id="${t.id}" data-workspace-tape-row="${t.code}"><td>${new Date(t.time).toLocaleTimeString('en-GB',{timeZone:'Asia/Jakarta'})}</td><td>${tapeStockButton(t.code)}</td><td class="${t.action==='Buy'?'up':'down'}">${t.action}</td><td class="${t.chg>0?'up':t.chg<0?'down':'flat'}">${fmt(t.price)}</td><td>${fmt(t.lot)}</td><td>${tapeValue(t.value)}</td><td>${MAPSDemoTrading.marketCodes[t.market||'Regular']}</td></tr>`).join('')}</tbody></table></div>`}
function marketTape(w){if(window.MAPSMarkets?.recentTrades)return liveTape(w);
 const codes=widgetTapeCodes(w);
 const rows=[...stocks].sort((a,b)=>(b.valueRaw||0)-(a.valueRaw||0)||a.code.localeCompare(b.code)).slice(0,codes||w.tapeFilter?stocks.length:40).map((s,i)=>({s,i,buy:i%3!==1,lot:5+i*7})).filter(r=>(!codes||codes.has(r.s.code))&&(!w.tapeSide||w.tapeSide===(r.buy?'Buy':'Sell'))&&(!w.tapeFilter||window.MAPSMarkets?.passesTradeFilter({code:r.s.code,price:r.s.price,action:r.buy?'Buy':'Sell',lot:r.lot,value:r.s.price*r.lot*100,chg:pct(r.s),market:'Regular'},w.tapeFilter))).slice(0,40);
 return `<div class="wm-tape-filters"><button class="btn small" data-wm-tape-pause="${w.id}" aria-pressed="${!!w.tapePaused}">${icon(w.tapePaused?'play':'pause')}${w.tapePaused?'Resume':'Pause'}</button>${widgetTapeSourceButton(w)}${widgetTapeFilter(w)}<select data-wm-tape-side="${w.id}" aria-label="Market tape action">${['All','Buy','Sell'].map(v=>`<option value="${v==='All'?'':v}" ${(w.tapeSide||'')===(v==='All'?'':v)?'selected':''}>${v}</option>`).join('')}</select></div><div class="wm-tape-caption">Illustrative tape · ${rows.length} trades · no live connection</div><div class="table-wrap"><table class="data" data-tape-table="workspace"><thead><tr><th>Time</th><th>Stock</th><th>Order</th><th>Price</th><th>Lot</th><th>Value</th><th>Market</th></tr></thead><tbody>${rows.map(({s,i,buy,lot})=>`<tr data-workspace-tape-row="${s.code}"><td>10:${String(44-Math.floor(i/6)).padStart(2,'0')}:${String(59-i%6*8).padStart(2,'0')}</td><td>${tapeStockButton(s.code)}</td><td class="${buy?'up':'down'}">${buy?'Buy':'Sell'}</td><td>${fmt(s.price)}</td><td>${lot}</td><td>${tapeValue(s.price*lot*100)}</td><td>RG</td></tr>`).join('')}</tbody></table>${!rows.length?'<div class="empty"><strong>No sample trades match</strong><p>Choose another stock or action.</p></div>':''}</div>`;
}
function catalogCard(d){return `<button class="wm-widget-choice" data-wm-add="${d.id}" title="${esc(d.description)}" ${active()?.locked?'disabled':''}>${icon(d.icon==='list-star'?'star':d.icon)}<span>${esc(d.name)}</span></button>`}
function catalogResults(){const q=search.toLowerCase(),rows=catalog.filter(d=>(category==='All widgets'||d.category===category)&&(d.name+' '+d.description).toLowerCase().includes(q));return `<div class="widget-catalog-cards">${rows.map(catalogCard).join('')}</div>${!rows.length?'<div class="empty"><strong>No widgets match this search</strong><p>Try chart, orderbook, portfolio or another category.</p></div>':''}`}
function updateCatalog(reset=false){
 const el=overlay.querySelector('.wm-catalog-results');if(!el)return;
 const scroller=overlay.querySelector('.launcher-panel')||el,top=reset?0:scroller.scrollTop;
 el.innerHTML=catalogResults();scroller.scrollTop=top;
 overlay.querySelectorAll('[data-wm-category]').forEach(b=>{b.classList.toggle('active',b.dataset.wmCategory===category);b.setAttribute('aria-pressed',String(b.dataset.wmCategory===category))});
 icons();
}
function stopWidgetReveal(tile){
 tile.getAnimations().filter(animation=>animation.id==='widget-reveal').forEach(animation=>animation.cancel());
}
function revealWidget(id,{smooth=false}={}){
 const main=app.querySelector('#workspace'),tile=main?.querySelector(`[data-widget-id="${id}"]`);
 if(!tile)return;
 stopWidgetReveal(tile);
 const motion=smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const box=tile.getBoundingClientRect(),viewport=main.getBoundingClientRect();
 const left=main.scrollLeft+box.left-viewport.left-Math.max(12,(main.clientWidth-box.width)/2);
 const top=main.scrollTop+box.top-viewport.top-Math.max(12,(main.clientHeight-box.height)/2);
 const moving=Math.abs(main.scrollLeft-Math.max(0,Math.min(left,main.scrollWidth-main.clientWidth)))>24
  ||Math.abs(main.scrollTop-Math.max(0,Math.min(top,main.scrollHeight-main.clientHeight)))>24;
 main.scrollTo({left,top,behavior:motion?'smooth':'instant'});
 tile.focus({preventScroll:true});
 const highlight={boxShadow:'0 0 0 .5px var(--orange), inset 0 0 0 1px color-mix(in srgb,var(--orange) 35%,transparent)'};
 tile.animate([highlight,highlight,{boxShadow:'0 0 0 .5px transparent'}],
  {duration:1500,easing:'ease-out'}).id='widget-reveal';
 if(motion&&!maximized){
  tile.animate([{scale:1},{scale:.98,offset:.35},{scale:1}],
   {duration:420,delay:moving?250:0,easing:'ease-out'}).id='widget-reveal';
 }
}
function discoveryOrigin(widgetId){persistLayouts();return {layoutId:store.active,widgetId}}
function returnToDiscoveryWidget(origin){const l=store.layouts.find(l=>l.id===origin.layoutId);if(!l){toast('This workspace is no longer available.');return}const open=()=>{launch(l.id);revealWidget(origin.widgetId)};if(store.active!==l.id)beforeWorkspaceSwitch(open);else open()}
function openCatalog(){
 if(!active())newLayout(true);
 if(active().locked){toast('Unlock the workspace to add widgets.');return}
 openLauncher('widgets');
}
function widgetForLayout(l,d){
 const focus=getWidget(l.focusedPanel),slot=isClassic(l)&&['chart','orderbook','ticket'].includes(d.id)?[l.classicActiveSlot,...CLASSIC_SLOTS].find(slot=>!l.widgets.some(w=>w.type===d.id&&w.classicSlot===slot)):null;
 return {...widget(d.id,0,0,d.w,d.h),group:focus?.group||'A',code:isClassic(l)?l.selectedStock:focus?.code||l.selectedStock,...(slot?{classicSlot:slot}:{})};
}

function previewWidget(type){
 let l=active();const d=def(type);
 if(!d)return;
 if(!l){newLayout(true);l=active()}
 if(l.locked)return;
 const w=widgetForLayout(l,d),draft={...l,widgets:[...clone(l.widgets),w]};
 populateStocks(draft);
 const badge=!noStock(type)&&w.code?'<span class="wm-preview-symbol">'+esc(w.code)+'</span>':'';
 closeModal();
 modal(esc(d.name)+' preview',`<section class="wm-widget wm-widget-preview" data-wm-preview data-widget-type="${type}" data-widget-id="${w.id}" style="--widget-height:${w.h*50-10}px">
  <header class="wm-widget-header"><h2>${esc(d.name)}</h2>${badge}<div class="grow"></div>
   <button class="icon-btn small wm-widget-snap" data-wm-snap="${type}" data-wm-preview-layout="${l.id}" aria-label="Focus and place ${esc(d.name)} widget" title="Focus and place widget">${icon('focus')}</button>
   <button class="icon-btn small" data-action="close" aria-label="Close widget preview" title="Close preview">${icon('x')}</button>
  </header><div class="wm-widget-body" inert>${content(w)}</div></section>`,'',true);
 const dialog=overlay.querySelector('.modal');
 dialog.classList.add('wm-widget-preview-modal');
 if(type==='ticket')dialog.classList.add('wm-ticket-preview-modal');
 dialog.querySelector('[data-wm-snap]').focus({preventScroll:true});
 if(['financials','statements','financial-comparison'].includes(type)){
  MAPSFundamentals.ensure(w.code)?.then(()=>{
   if(!dialog.isConnected)return;
   dialog.querySelector('.wm-widget-body').innerHTML=content(w);
   icons();
  });
 }
}
function placeWidget(type,layoutId){
 const l=active(),d=def(type);
 if(!d||l?.id!==layoutId||l.locked){closeModal();return}
 const w=widgetForLayout(l,d),repeatedTicket=type==='ticket'&&l.widgets.some(p=>p.type==='ticket');
 if(isCompactBook(l,w)){w.w=2;w.h=4}
 if(repeatedTicket)prepareRepeatedTickets(l);
 closeModal();
 l.picker=false;l.blankCanvas=true;store.browsing=false;state.page='trading';maximized=null;
 checkpoint();
 l.widgets.push(w);
 settle(l,w.id,'add');populateStocks(l);
 if(repeatedTicket)classicDraft(w);
 if(type==='ticket')restoreTicket(l);
 if(!noStock(type))l.focusedPanel=w.id;
 changed();revealWidget(w.id,{smooth:true});
 toast(d.name+' added to '+l.name);
}
function launcherLayouts(){
 const q=launcherSearch.trim().toLowerCase(),saved=store.layouts.filter(l=>!l.picker&&l.savedAt&&l.name.toLowerCase().includes(q));
 const matching=featuredTemplates.filter(t=>(t.name+' '+t.description+' '+(t.style||'Standard')).toLowerCase().includes(q));
 return `<section class="launcher-section"><div class="between"><h3>Saved workspaces</h3><button class="launcher-browse" data-wm-action="library">Browse all</button></div>${saved.length?saved.map(l=>`<button class="launcher-saved" data-wm-open="${l.id}"><span class="launcher-layout-icon">${icon('panels-top-left')}</span><span class="grow"><strong>${esc(l.name)}</strong><small>${l.widgets.length} widgets</small></span>${icon('chevron-right')}</button>`).join(''):`<p class="launcher-empty">${q?'No saved workspaces match your search.':'Your saved workspaces will appear here.'}</p>`}</section>
 <section class="launcher-section"><h3>Templates <span>${matching.length}</span></h3><div class="launcher-templates">${matching.map(t=>`<button data-wm-template="${t.id}">${miniature(t.make())}<span><strong>${esc(t.name)}</strong><small>${esc(t.description)}</small></span></button>`).join('')}</div>${matching.length?'':'<div class="empty"><strong>No templates match your search</strong><p>Try chart, orderbook or a trading style.</p></div>'}</section>`;
}
function launcherWidgets(){
 return `${active()?.locked?'<p class="notice">This workspace is locked. Unlock it to add widgets.</p>':''}<div class="widget-catalog"><nav class="hub-chips wm-launcher-categories" aria-label="Widget categories">${['All widgets','Trading','Analysis','Market','Portfolio','Research'].map(c=>`<button class="chip ${category===c?'active':''}" data-wm-category="${c}" aria-pressed="${category===c}"><span>${c}</span><span>${c==='All widgets'?catalog.length:catalog.filter(d=>d.category===c).length}</span></button>`).join('')}</nav><div class="wm-catalog-results">${catalogResults()}</div></div>`;
}
function switchLauncherTab(tab,focus=false){
 const dialog=overlay.querySelector('.workspace-launcher-modal');if(!dialog)return;
 launcherTab=tab==='widgets'?'widgets':'layouts';
 const widgets=launcherTab==='widgets';
 dialog.classList.toggle('catalog-modal',widgets);
 dialog.querySelectorAll('[data-wm-launch-tab]').forEach(b=>{const selected=b.dataset.wmLaunchTab===launcherTab;b.classList.toggle('active',selected);b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1});
 const input=dialog.querySelector('.launcher-search input');
 input.id=widgets?'widget-search':'launcher-search';input.value=widgets?search:launcherSearch;
 input.placeholder=widgets?'Search widgets':'Search templates and workspaces';input.setAttribute('aria-label',input.placeholder);
 const panel=dialog.querySelector('.launcher-panel');
 panel.setAttribute('aria-labelledby','launcher-tab-'+launcherTab);panel.innerHTML=widgets?launcherWidgets():launcherLayouts();panel.scrollTop=0;
 icons();
 if(focus)dialog.querySelector(`[data-wm-launch-tab="${launcherTab}"]`).focus();
}
function toggleLauncherSearch(){
 const dialog=overlay.querySelector('.workspace-launcher-modal');if(!dialog)return;
 const open=!dialog.classList.contains('launcher-search-open');dialog.classList.toggle('launcher-search-open',open);
 dialog.querySelector('.launcher-tools').hidden=!open;
 const button=dialog.querySelector('[data-wm-launcher-search]');button.setAttribute('aria-expanded',String(open));
 if(open)dialog.querySelector('.launcher-search input').focus();
 else{search='';launcherSearch='';category='All widgets';switchLauncherTab(launcherTab);button.focus()}
}
function openLauncher(tab='layouts'){
 launcherSearch='';search='';category='All widgets';
 modal('Workspaces & widgets',`<div class="launcher-toolbar"><div class="tabs launcher-tabs" role="tablist" aria-label="Templates and widgets"><button id="launcher-tab-layouts" role="tab" aria-controls="launcher-panel" data-wm-launch-tab="layouts">${icon('layout-template')}Templates</button><button id="launcher-tab-widgets" role="tab" aria-controls="launcher-panel" data-wm-launch-tab="widgets">${icon('layout-grid')}Widgets</button></div><button class="icon-btn launcher-search-toggle" data-wm-launcher-search="toggle" aria-label="Search templates and widgets" aria-expanded="false" aria-controls="launcher-tools">${icon('search')}</button></div><div class="launcher-tools" id="launcher-tools" hidden><label class="wm-search launcher-search">${icon('search')}<input type="search" aria-label="Search templates and workspaces" placeholder="Search templates and workspaces"></label></div><div id="launcher-panel" class="launcher-panel" role="tabpanel" tabindex="0"></div>`,'',true);
 overlay.querySelector('.modal').classList.add('workspace-launcher-modal');switchLauncherTab(tab,true);
}

function editName(id=store.active,duplicate=false){const l=store.layouts.find(x=>x.id===id);modal(duplicate?'Duplicate workspace':'Rename workspace',`<p>${duplicate?'Create an independent copy of the widget configuration.':'Give this workspace a name you can find again.'}</p><div class="form-field"><label for="workspace-name">Workspace name</label><input id="workspace-name" maxlength="48" value="${esc(l.name+(duplicate?' copy':''))}"></div>`,btn('Cancel','close','')+`<button class="btn primary" data-wm-save-name="${id}" data-duplicate="${duplicate}">${duplicate?'Create copy':'Rename workspace'}</button>`);overlay.querySelector('#workspace-name').focus();overlay.querySelector('#workspace-name').select()}
function newLayout(blankCanvas=false){const l={id:uid(),newTab:true,picker:!blankCanvas,blankCanvas,templateDraft:true,widgets:[],dirty:false,savedAt:null,locked:false,statementLayoutVersion:1};store.layouts.push(l);librarySearch='';libraryStyle='All styles';libraryFilter='Templates';closeModal();launch(l.id)}
function manage(id){const l=store.layouts.find(x=>x.id===id);modal(esc(l.name),`<div class="layout-menu-actions"><button data-wm-open="${id}">${icon('panels-top-left')}Open workspace</button><button data-wm-rename="${id}">${icon('pencil')}Rename workspace</button><button data-wm-duplicate="${id}">${icon('copy')}Duplicate workspace</button><button data-wm-restore="${id}">${icon('undo-2')}Restore last saved layout</button>${templates.some(t=>t.id===l.template)?`<button data-wm-reset="${id}" ${l.locked?'disabled':''}>${icon('rotate-ccw')}Reset layout</button>`:''}<button data-wm-delete="${id}" class="up">${icon('trash-2')}Delete workspace</button></div><div class="notice">${l.dirty?'This workspace has unsaved changes.':'Saved in this browser.'} Closing its tab does not delete it.</div>`)}
function resetTemplate(id,confirmed=false){
 const l=store.layouts.find(layout=>layout.id===id),t=templates.find(template=>template.id===l?.template);
 if(!t||l.locked)return;
 if(!confirmed){
  modal('Reset layout?',`<p>Restore the default ${esc(t.name)} widgets and arrangement? This resets panel settings, stock selections and any unsent order drafts in this workspace.</p>`,btn('Cancel','close','')+`<button class="btn primary" data-wm-confirm-reset="${id}">Reset layout</button>`);
  return;
 }
 checkpoint(l,true);
 l.widgets=t.make();
 Object.assign(l,{visibleColumns:t.visibleColumns,dirty:true,stockLinkVersion:0,selectedStock:null,focusedPanel:null,
  classicFocusVersion:1,classicTradingVersion:2,classicIndependentVersion:1});
 delete l.classicSlots;
 delete l.classicActiveSlot;
 delete l.compactBooksVersion;
 delete sessions[id];
 populateStocks(l);
 if(l===active()){maximized=null;restoreTicket(l)}
 closeModal();persistLayouts();render();
 toast('Template layout restored. Press Ctrl/⌘ + Z to recover the previous layout.');
}
function saveWorkspace(l,name=l.name){l.name=name;l.templateDraft=false;l.newTab=false;l.savedAt=Date.now();l.dirty=false;store.snapshots[l.id]=clone(l);persistLayouts()}
function workspaceSaveDialog(l,next,allowSkip=true){
 pendingWorkspaceSave={id:l.id,next};
 modal('Save workspace',`<p>${allowSkip?(l.dirty?'Your workspace has changes. Save it before leaving, or exit without saving your changes.':'Save this workspace before closing its tab.'):'Choose a name for this workspace.'}</p><div class="form-field"><label for="workspace-name">Workspace name</label><input id="workspace-name" maxlength="48" value="${esc(l.name||templates.find(t=>t.id===l.template)?.name||'Untitled workspace')}"></div>`,btn('Cancel','close','')+(allowSkip?'<button class="btn" data-wm-action="skip-workspace-save">Exit without saving</button>':'')+'<button class="btn primary" data-wm-action="save-workspace-continue">Save workspace</button>');
 overlay.querySelector('#workspace-name').focus();overlay.querySelector('#workspace-name').select();
}
function beforeWorkspaceSwitch(next,l=active()){if(l?.dirty&&(l.widgets.length||l.blankCanvas)){workspaceSaveDialog(l,next);return}next()}
function closeWorkspace(id){
 closeModal();
 const layout=store.layouts.find(l=>l.id===id);
 store.open=store.open.filter(openId=>openId!==id);
 if(layout&&!layout.savedAt&&!store.snapshots[id]){
  store.layouts=store.layouts.filter(l=>l.id!==id);
  delete store.baselines[id];
  delete sessions[id];
  history.delete(id);
  future.delete(id);
 }
 if(store.active===id){
  if(store.open.length){launch(store.open.at(-1));return}
  store.active=null;
  store.browsing=false;
  state.page='trading';
 }
 persistLayouts();
 render();
}
function canSaveWorkspace(){const l=active();return state.page==='trading'&&!!l&&!store.browsing&&!l.picker}
function save(){if(!canSaveWorkspace())return;const l=active();if(l.templateDraft){workspaceSaveDialog(l,()=>{render();toast('Workspace saved in this browser.')},false);return}saveWorkspace(l);render();toast('“'+l.name+'” saved in this browser.')}
function focusPanel(target){
 const tile=target.closest?.('[data-widget-id]'),w=tile&&getWidget(tile.dataset.widgetId);
 if(!w)return;
 active().focusedPanel=w.id;
 document.querySelectorAll('.wm-keyboard-active').forEach(el=>el.classList.remove('wm-keyboard-active'));
 tile.classList.add('wm-keyboard-active');
}
document.addEventListener('contextmenu',e=>{
 const tab=e.target.closest('.workspace-tab [data-wm-open]');
 if(!tab)return;
 e.preventDefault();
 manage(tab.dataset.wmOpen);
});
const orderbookHeaderSelector='[data-widget-type="orderbook"] .wm-widget-header';
document.addEventListener('click',e=>{
 const header=e.target.closest(orderbookHeaderSelector);
 if(header&&!e.target.closest('button,input,select,textarea,a'))targetOrderbook(getWidget(header.closest('[data-widget-id]').dataset.widgetId));
},true);
document.addEventListener('keydown',e=>{
 if(!['Enter',' '].includes(e.key)||!e.target.matches(orderbookHeaderSelector))return;
 e.preventDefault();
 targetOrderbook(getWidget(e.target.closest('[data-widget-id]').dataset.widgetId));
});
document.addEventListener('pointerdown',e=>focusPanel(e.target),true);
document.addEventListener('focusin',e=>focusPanel(e.target),true);
window.addEventListener('blur',()=>requestAnimationFrame(()=>{if(document.activeElement?.tagName==='IFRAME')focusPanel(document.activeElement)}));
const bookCanvasSelector='#workspace > :is(.wm-multi-book-canvas,.wm-standard-book-canvas)';
function fitMultiBookCanvas(){
 const canvas=app.querySelector(bookCanvasSelector);
 if(!canvas||innerWidth<=900)return;
 const workspace=canvas.parentElement,style=getComputedStyle(canvas);
 const top=canvas.getBoundingClientRect().top-workspace.getBoundingClientRect().top+workspace.scrollTop;
 const standard=canvas.classList.contains('wm-standard-book-canvas');
 const rows=standard?standardBookHeight*2:16,gap=parseFloat(style.rowGap);
 const available=workspace.clientHeight-top-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
 const rowHeight=(available-(rows-1)*gap)/rows;
 canvas.style.setProperty('--wm-canvas-row',Math.max(20,standard?Math.min(34,rowHeight):rowHeight)+'px');
}
const multiBookSizeObserver=new ResizeObserver(fitMultiBookCanvas);
function afterRender(){
 multiBookSizeObserver.disconnect();
 const bookCanvas=app.querySelector(bookCanvasSelector);
 if(bookCanvas){
  fitMultiBookCanvas();
  const workspace=bookCanvas.parentElement;
  multiBookSizeObserver.observe(workspace);
  multiBookSizeObserver.observe(workspace.querySelector('.wm-watch-dock'));
 }
 const focused=active()?.focusedPanel;
 if(focused)app.querySelector(`[data-widget-id="${focused}"]`)?.classList.add('wm-keyboard-active');
 if(workspaceMove){const m=workspaceMove;workspaceMove=null;cleanupWorkspaceMove(m);}
 const search=panelSearch&&{id:panelSearch.id,value:panelSearch.input.value,query:panelSearch.query,index:panelSearch.index,start:panelSearch.input.selectionStart,end:panelSearch.input.selectionEnd};
 closePanelSearch();if(state.page==='trading')persistLayouts();document.body.classList.toggle('wm-has-maximized',!!maximized&&state.page==='trading');app.querySelectorAll('[data-wm-header]').forEach(header=>{header.onpointerdown=e=>{if(e.target.closest('button,input,select,textarea,a'))return;startDrag(e,header)};header.onkeydown=e=>{if(e.target===header)keyboardGeometry(e,header)}});app.querySelectorAll('[data-wm-resize]').forEach(handle=>{handle.onpointerdown=e=>startDrag(e,handle);handle.onkeydown=e=>keyboardGeometry(e,handle)});
 if(search&&state.page==='trading'&&!store.browsing&&!overlay.innerHTML&&getWidget(search.id)){openPanelSearch(search.id);if(panelSearch){panelSearch.query=search.query;panelSearch.index=search.index;panelSearch.input.value=search.value;panelSearch.input.setSelectionRange(search.start,search.end);drawPanelSearch()}}
}
function resizeBox(o,edge,dx,dy,d,columns=12){let x=o.x,y=o.y,right=o.x+o.w,bottom=o.y+o.h;if(edge.includes('w'))x=Math.max(o.x%1,right-12,Math.min(right-d.minW,o.x+dx));if(edge.includes('e'))right=Math.max(x+d.minW,Math.min(x+Math.floor(columns-x+1e-9),x+12,o.x+o.w+dx));if(edge.includes('n'))y=Math.max(o.y%1,Math.min(bottom-d.minH,o.y+dy));if(edge.includes('s'))bottom=y+Math.max(d.minH,Math.min(30,o.h+dy));return {x,y,w:right-x,h:bottom-y}}
let workspaceMove=null;
function canvasMetrics(grid){
 const css=getComputedStyle(grid),padX=parseFloat(css.paddingLeft),padY=parseFloat(css.paddingTop),gap=parseFloat(css.columnGap);
 return {padX,padY,gap,unit:parseFloat(css.gridTemplateColumns)+gap,row:parseFloat(css.gridAutoRows)+parseFloat(css.rowGap)};
}
function startDrag(e,handle){
 if(e.button!==0||active().locked||maximized||innerWidth<=900)return;
 if(handle.dataset.wmResize){startResize(e,handle);return}
 const id=handle.dataset.wmHeader,w=getWidget(id);if(!w)return;
 const el=handle.closest('.wm-widget');stopWidgetReveal(el);
 const box=el.getBoundingClientRect(),grid=el.parentElement,main=app.querySelector('#workspace');
 const canvas=grid.getBoundingClientRect();
 const original=workspaceOrder(active()).map(p=>({...p}));
 workspaceMove={id,layoutId:store.active,el,grid,main,handle,pointerId:e.pointerId,x:e.clientX,y:e.clientY,pointer:{x:e.clientX,y:e.clientY},pointerChanged:true,grabX:e.clientX-box.left,grabY:e.clientY-box.top,originX:box.left-canvas.left,originY:box.top-canvas.top,started:false,original,widgets:original,valid:false,...canvasMetrics(grid),extent:grid.offsetHeight,minHeight:grid.style.minHeight,columns:workspaceColumns(original,active().visibleColumns),initialColumns:grid.style.getPropertyValue('--wm-canvas-columns'),scrollStart:{left:main.scrollLeft,top:main.scrollTop}};
 handle.setPointerCapture(e.pointerId);
 e.preventDefault();e.stopPropagation();
}
function startResize(e,handle){
 const id=handle.dataset.wmResize,w=getWidget(id),tile=handle.closest('.wm-widget'),grid=tile.parentElement,edge=handle.dataset.wmEdge||'se',origin={...clone(w),clientX:e.clientX,clientY:e.clientY},{unit,row}=canvasMetrics(grid);
 let next={x:w.x,y:w.y,w:w.w,h:w.h},didMove=false;e.preventDefault();e.stopPropagation();handle.setPointerCapture(e.pointerId);tile.classList.add('wm-dragging');
 const layout=active(),limits=geometryLimits(layout,w),columns=workspaceColumns(layout.widgets,layout.visibleColumns);
 const move=ev=>{const dx=Math.round((ev.clientX-origin.clientX)/unit),dy=Math.round((ev.clientY-origin.clientY)/row);next=resolveGeometry(active(),w,resizeBox(origin,edge,dx,dy,limits,isCompactBook(layout,w)?columns+Math.max(0,dx):columns),'resize',origin);didMove=Object.keys(next).some(k=>next[k]!==w[k]);for(const [key,value] of Object.entries(widgetGeometry(next)))tile.style.setProperty(key,value)};
 const cleanup=()=>{handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',up);handle.removeEventListener('pointercancel',cancel);tile.classList.remove('wm-dragging')};
 const up=ev=>{move(ev);cleanup();if(didMove){checkpoint();Object.assign(w,next);changed()}else render()},cancel=()=>{cleanup();render()};handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',up);handle.addEventListener('pointercancel',cancel);
}
function updateWorkspaceDrag(m){
 const {x,y}=m.pointer,{unit,row,padX,padY,gap}=m;
 const grid=m.grid.getBoundingClientRect(),main=m.main.getBoundingClientRect();
 const dx=x-m.grabX-grid.left-m.originX,dy=y-m.grabY-grid.top-m.originY;
 m.el.style.transform=`translate3d(${dx}px,${dy}px,0)`;
 if(x<Math.max(grid.left,main.left)||x>Math.min(grid.right,main.left+m.main.clientWidth)||y<Math.max(grid.top,main.top)||y>main.top+m.main.clientHeight){
  m.valid=false;m.el.dataset.dropKind='outside';m.target=null;return;
 }
 const left=grid.left+padX,top=grid.top+padY;
 // Hit-test the original grid so crossing a panel cannot shuffle the desk.
 const over=m.original.find(w=>w.id!==m.id&&x>=left+w.x*unit&&x<left+(w.x+w.w)*unit-gap&&y>=top+w.y*row&&y<top+(w.y+w.h)*row-gap);
 const column=pixelGridPosition(x-m.grabX-left,unit),line=pixelGridPosition(y-m.grabY-top,row);
 const target=`${column}:${line}:${over?.id||''}:${m.columns}`;
 if(m.target===target){
  if(m.snapOffset)m.el.style.transform=`translate3d(${dx+m.snapOffset.x}px,${dy+m.snapOffset.y}px,0)`;
  return;
 }
 m.target=target;
 const next=workspaceDrop({template:active().template,widgets:m.original},m.id,column,line,over?.id,m.columns,{x:unit,y:row}),r=next.rect;
 m.valid=next.valid;m.widgets=next.widgets;m.el.dataset.dropKind=next.kind;
 m.snapOffset=next.kind==='snap'?{x:(r.x-column)*unit,y:(r.y-line)*row}:null;
 if(m.snapOffset)m.el.style.transform=`translate3d(${dx+(r.x-column)*unit}px,${dy+(r.y-line)*row}px,0)`;
 extendWorkspaceDrag(m,padY+(r.y+r.h+3)*row);
}
function extendWorkspaceDrag(m,height){
 if(height<=m.extent)return;
 m.extent=height;
 m.grid.style.minHeight=height+'px';
}
function edgeProximity(position,start,end,edge){
 return position>end-edge?(position-end+edge)/edge:position<start+edge?(position-start-edge)/edge:0;
}
function dragScrollDelta(m,key,proximity,elapsed){
 const remainder=proximity?(m[key]||0)+Math.sign(proximity)*proximity**2*elapsed:0;
 const delta=Math.trunc(remainder);
 m[key]=remainder-delta;
 return delta;
}
function scrollWorkspaceDrag(m,time){
 if(workspaceMove!==m)return;
 const r=m.main.getBoundingClientRect(),p=m.pointer,edge=64;
 const right=r.left+m.main.clientWidth,bottom=r.top+m.main.clientHeight;
 const elapsed=Math.min(32,time-(m.lastFrame??time));
 m.lastFrame=time;
 const left=m.main.scrollLeft,top=m.main.scrollTop;
 let grew=false;
 if(p.x>=r.left&&p.x<=right&&p.y>=r.top&&p.y<=bottom){
  const x=edgeProximity(p.x,r.left,right,edge),y=edgeProximity(p.y,r.top,bottom,edge);
  if(x>0&&m.main.scrollWidth-m.main.clientWidth-left<edge){
   m.columns+=3;
   m.grid.style.setProperty('--wm-canvas-columns',m.columns);
   grew=true;
  }
  if(y>0&&m.main.scrollHeight-m.main.clientHeight-top<edge)extendWorkspaceDrag(m,m.extent+m.row*3);
  m.main.scrollLeft+=dragScrollDelta(m,'remainderX',x,elapsed);
  m.main.scrollTop+=dragScrollDelta(m,'remainderY',y,elapsed);
 }
 if(m.pointerChanged||grew||m.main.scrollLeft!==left||m.main.scrollTop!==top){
  m.pointerChanged=false;
  updateWorkspaceDrag(m);
 }
 m.frame=requestAnimationFrame(time=>scrollWorkspaceDrag(m,time));
}
function cleanupWorkspaceMove(m){
 cancelAnimationFrame(m.frame);m.el.style.removeProperty('transform');delete m.el.dataset.dropKind;
 m.grid.style.minHeight=m.minHeight;
 m.grid.style.setProperty('--wm-canvas-columns',m.initialColumns);
 m.el.classList.remove('wm-dragging','wm-reorder-lifted');document.body.classList.remove('mk-moving');
 if(m.handle.hasPointerCapture(m.pointerId))m.handle.releasePointerCapture(m.pointerId);
}
function finishWorkspaceMove(commit){
 const m=workspaceMove;if(!m)return;const offset={left:m.main.scrollLeft,top:m.main.scrollTop};workspaceMove=null;cleanupWorkspaceMove(m);
 if(commit&&m.valid&&store.active===m.layoutId&&JSON.stringify(m.widgets.map(w=>[w.id,w.x,w.y]))!==JSON.stringify(m.original.map(w=>[w.id,w.x,w.y]))){
  checkpoint();
  const layout=active();
  layout.widgets=m.widgets;
  layout.dirty=true;
  m.grid.style.setProperty('--wm-canvas-columns',workspaceColumns(layout.widgets,layout.visibleColumns));
  const tiles=new Map([...m.grid.children].map(tile=>[tile.dataset.widgetId,tile]));
  layout.widgets.forEach((widget,index)=>{
   const tile=tiles.get(widget.id);
   if(!tile)return;
   for(const [key,value] of Object.entries(widgetGeometry(widget)))tile.style.setProperty(key,value);
   tile.style.setProperty('--wm-stack',index+1);
  });
  persistLayouts();
  m.main.scrollTo(offset);
 }
 else if(m.started)m.main.scrollTo(m.scrollStart);
}
document.addEventListener('pointermove',e=>{
 const m=workspaceMove;if(!m||e.pointerId!==m.pointerId)return;if(!m.el.isConnected||store.active!==m.layoutId){finishWorkspaceMove(false);return}
 if(!m.started){
  if(Math.hypot(e.clientX-m.x,e.clientY-m.y)<6)return;
  m.started=true;
  m.el.classList.add('wm-dragging','wm-reorder-lifted');
  document.body.classList.add('mk-moving');
  m.frame=requestAnimationFrame(time=>scrollWorkspaceDrag(m,time));
 }
 m.pointer={x:e.clientX,y:e.clientY};
 m.pointerChanged=true;
});
document.addEventListener('pointerup',e=>{
 const m=workspaceMove;if(!m||e.pointerId!==m.pointerId)return;
 if(m.started){m.pointer={x:e.clientX,y:e.clientY};updateWorkspaceDrag(m)}
 finishWorkspaceMove(true);
});
document.addEventListener('pointercancel',e=>{if(workspaceMove?.pointerId===e.pointerId)finishWorkspaceMove(false)});
document.addEventListener('lostpointercapture',e=>{if(workspaceMove?.pointerId===e.pointerId)finishWorkspaceMove(false)});
window.addEventListener('blur',()=>finishWorkspaceMove(false));
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||overlay.innerHTML)return;
 if(workspaceMove){e.preventDefault();finishWorkspaceMove(false)}
});
function keyboardGeometry(e,handle){
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||active().locked||maximized)return;e.preventDefault();e.stopPropagation();
 const id=handle.dataset.wmHeader||handle.dataset.wmResize,w=getWidget(id),resize=!!handle.dataset.wmResize,dx=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0,dy=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0,original=clone(w);
 if(!w)return;
 if(resize){checkpoint();Object.assign(w,resizeBox(w,handle.dataset.wmEdge||'se',dx,dy,geometryLimits(active(),w),workspaceColumns(active().widgets,active().visibleColumns)+(isCompactBook(active(),w)?Math.max(0,dx):0)));settle(active(),id,'resize',original)}else if(isCompactBook(active(),w)){checkpoint();w.x=Math.max(0,w.x+dx);w.y=Math.max(0,w.y+dy)}else{const order=workspaceOrder(active()),i=order.findIndex(w=>w.id===id),to=i+(dx||dy);if(to<0||to>=order.length)return;checkpoint();active().widgets=reorderWorkspace(active(),id,to)}
 changed();app.querySelector(`[${resize?'data-wm-resize':'data-wm-header'}="${id}"]${resize?`[data-wm-edge="${handle.dataset.wmEdge||'se'}"]`:''}`)?.focus();
}
const wmActions={
 library(){closeModal();store.browsing=true;maximized=null;state.page='trading';persistLayouts();render()},new:()=>newLayout(),'new-canvas':()=>newLayout(true),catalog:openCatalog,save,
 'create-canvas'(){const l=active();if(!l)return;l.picker=false;l.blankCanvas=true;l.templateDraft=true;l.dirty=false;store.browsing=false;persistLayouts();render()},
 'skip-workspace-save'(){const pending=pendingWorkspaceSave;pendingWorkspaceSave=null;if(!pending)return;const l=store.layouts.find(l=>l.id===pending.id);if(l){const baseline=store.snapshots[l.id]||store.baselines[l.id];if(baseline)Object.assign(l,clone(baseline));else{l.widgets=clone(history.get(l.id)?.[0]?.widgets||templates.find(t=>t.id===l.template)?.make()||[]);populateStocks(l)}l.dirty=false;history.delete(l.id);future.delete(l.id);delete sessions[l.id];if(l.id===store.active)restoreTicket(l);persistLayouts()}closeModal();pending.next()},
 'save-workspace-continue'(){const name=overlay.querySelector('#workspace-name')?.value.trim(),pending=pendingWorkspaceSave,l=pending&&store.layouts.find(l=>l.id===pending.id);if(!name){overlay.querySelector('#workspace-name')?.focus();return}if(!l)return;saveWorkspace(l,name);pendingWorkspaceSave=null;closeModal();pending.next()},
 'confirm-symbol'(){const fn=pendingSymbol;pendingSymbol=null;closeModal();fn?.()},
 lock(){maximized=null;active().locked=!active().locked;persistLayouts();render();toast(active().locked?'Workspace locked. Widgets stay in place.':'Workspace unlocked. Move, resize or add widgets.')},
 undo(){const l=active();if(!l||store.browsing)return;const h=history.get(l.id)||[];if(!h.length)return;const f=future.get(l.id)||[];f.push(clone(l.widgets));future.set(l.id,f);const previous=h.pop();history.set(l.id,h);
  if(previous.layout){
   for(const key of Object.keys(l))if(!(key in previous.layout))delete l[key];
   Object.assign(l,previous.layout);
   sessions[l.id]=previous.session;
   maximized=null;restoreTicket(l);
  }else{l.widgets=previous.widgets;if(isClassic(l))populateStocks(l)}
  changed();toast('Workspace change undone.')},
 'finish-remove'(){const id=overlay.querySelector('[data-remove-id]')?.dataset.removeId;if(id){closeModal();removeWidget(id,true)}},
 'delete-confirm'(){
  const id=overlay.querySelector('[data-delete-layout]')?.dataset.deleteLayout;
  if(!store.layouts.some(l=>l.id===id))return;
  store.layouts=store.layouts.filter(l=>l.id!==id);store.open=store.open.filter(openId=>openId!==id);
  delete store.snapshots[id];delete store.baselines[id];delete sessions[id];history.delete(id);future.delete(id);
  if(store.active===id){
   store.active=store.open.at(-1)||null;
   if(active())restoreTicket(active());
   else Object.assign(state,{stock:null,price:0,lot:10,side:'Buy',expiry:'DAY',market:'Regular',type:'Limit',ticketDirty:false,pinned:false});
  }
  maximized=null;store.browsing=true;libraryFilter='Saved';state.page='trading';
  persistLayouts();closeModal();render();toast('Workspace deleted from this browser.');
 }
};
function removeWidget(id,confirmed=false){if(active().locked)return;const w=getWidget(id);if(!w)return;if(w.type==='ticket'&&(panelTicket(w)?classicDraft(w).ticketDirty:state.ticketDirty)&&!confirmed){modal('Remove order ticket?',`<p>Your ticket has unsent changes. Removing this widget does not submit an order.</p><span data-remove-id="${id}"></span>`,btn('Keep ticket','close','')+`<button class="btn primary" data-wm-action="finish-remove">Remove widget</button>`);return}checkpoint();active().widgets=active().widgets.filter(w=>w.id!==id);if(maximized===id)maximized=null;changed();toast(def(w.type).name+' removed. Press Ctrl/⌘ + Z to restore it.')}
document.addEventListener('click',e=>{
 const control=e.target.closest('button,a,input,select');
 const tape=control?.closest('[data-workspace-tape-stock]')||(!control&&e.target.closest('[data-workspace-tape-row]'));
 if(tape){
  e.preventDefault();
  e.stopImmediatePropagation();
  const key=tape.dataset.workspaceTapeStock||tape.dataset.workspaceTapeRow;
  const table=tape.closest('[data-widget-id],[data-mk-panel],[data-mk-embedded-tape]');
  const widgetId=table?.dataset.widgetId;
  const price=Number(tape.closest('[data-mk-trade-price]')?.dataset.mkTradePrice);
  if(state.page==='markets'&&!widgetId&&table?.dataset.mkPanel==='rt'&&price>0){
   window.MAPSPortfolio?.open(key,'Buy',false,price);
   return;
  }
  const scrollSelector=tape.closest('.table-wrap')?'.table-wrap':'.wm-widget-body';
  const scroll=widgetId?tape.closest(scrollSelector):null;
  const position=widgetId&&scroll?[scroll.scrollLeft,scroll.scrollTop]:null;
  const tradeId=tape.closest('[data-trade-id]')?.dataset.tradeId;
  if(widgetId)selectWorkspaceTapeStock(key);
  else selectTapeStock(key);
  const container=widgetId?document.querySelector(`[data-widget-id="${widgetId}"]`):table?.dataset.mkPanel?document.querySelector(`[data-mk-panel="${table.dataset.mkPanel}"]`):document.querySelector('[data-mk-embedded-tape]');
  const row=tradeId?container?.querySelector(`[data-trade-id="${CSS.escape(tradeId)}"]`):null;
  const next=row?.querySelector('[data-workspace-tape-stock]')||container?.querySelector(`[data-workspace-tape-stock="${CSS.escape(key)}"]`);
  if(position)container?.querySelector(scrollSelector)?.scrollTo(...position);
  if(control)next?.focus({preventScroll:true});
  return;
 }
 const el=e.target.closest('button');if(!el)return;
 const data=el.dataset,isWM=Object.keys(data).some(k=>k.startsWith('wm'));
 if(!isWM){
  const tile=el.closest('[data-widget-id]');if(!tile)return;
  const w=getWidget(tile.dataset.widgetId);
  if(data.stock){e.preventDefault();e.stopImmediatePropagation();window.MAPSStockDetail?MAPSStockDetail.open(data.stock):selectStock(data.stock);return}
  if(w?.type==='orderbook'&&w.code&&data.bookOrderSide){
   e.preventDefault();e.stopImmediatePropagation();
   window.MAPSPortfolio?.open(w.code,data.bookOrderSide,false,Number(data.price));
  }
  return;
 }
 e.preventDefault();e.stopImmediatePropagation();
 if(data.wmBookOrders){const w=getWidget(data.wmBookOrders);if(w?.code)openBookOrders(w.code);return}
 if(data.wmTapeFilter){const w=getWidget(data.wmTapeFilter);if(w)MAPSMarkets.openTradeFilter(w.tapeFilter,filter=>{w.tapeFilter=filter;changed()});return}
 if(data.wmTapeSource){
  const w=getWidget(data.wmTapeSource);if(!w)return;
  MAPSMarkets.openTapeSource(widgetTapeSource(w),source=>{
   w.tapeSource=source;delete w.tapeStock;changed();
   app.querySelector(`[data-wm-tape-source="${w.id}"]`)?.focus({preventScroll:true});
  });return;
 }
 if(data.wmTapePause){const w=getWidget(data.wmTapePause);w.tapePaused=!w.tapePaused;if(w.tapePaused){w.tapePausedLive=true;w.tapePausedRows=clone(window.MAPSMarkets?.recentTrades?.()||[])}else{delete w.tapePausedRows;delete w.tapePausedLive}persistLayouts();render();return}
 if(data.wmStyle){libraryStyle=data.wmStyle;render();return}
 if(data.wmReset||data.wmConfirmReset){resetTemplate(data.wmReset||data.wmConfirmReset,!!data.wmConfirmReset);return}
 if(data.wmRestore){const id=data.wmRestore,l=store.layouts.find(l=>l.id===id),snapshot=store.snapshots[id];if(!snapshot){toast('Save this workspace before restoring it.');return}l.widgets=clone(snapshot.widgets);l.selectedStock=snapshot.selectedStock||l.widgets.find(w=>w.code)?.code;if(isClassic(l)){l.classicSlots=clone(snapshot.classicSlots);l.classicActiveSlot=snapshot.classicActiveSlot}populateStocks(l);if(l.id===store.active)restoreTicket(l);l.dirty=true;closeModal();persistLayouts();render();return}

 if(data.wmSearch){openPanelSearch(data.wmSearch);return}
 if(data.wmAction){wmActions[data.wmAction]?.();return}
 if(data.wmTemplate){applyTemplate(data.wmTemplate);return}
 if(data.wmOpen){
  if(el.matches('.workspace-tab [role="tab"][aria-selected="true"]')){
   editName(data.wmOpen);
   return;
  }
  closeModal();
  if(active()?.templateDraft&&store.active!==data.wmOpen)beforeWorkspaceSwitch(()=>launch(data.wmOpen));
  else launch(data.wmOpen);
  return;
 }
 if(data.wmDupWidget){MAPSWidgets.duplicateWidget(data.wmDupWidget);return}if(data.wmClose){
  const l=store.layouts.find(l=>l.id===data.wmClose),close=()=>closeWorkspace(data.wmClose);
  if(l?.templateDraft&&!l.picker&&(l.widgets.length||l.blankCanvas))workspaceSaveDialog(l,close);
  else beforeWorkspaceSwitch(close,l);
  return;
 }
 if(data.wmMenu){manage(data.wmMenu);return}if(data.wmRename){editName(data.wmRename);return}if(data.wmDuplicate){editName(data.wmDuplicate,true);return}
 if(data.wmSaveName){let name=overlay.querySelector('#workspace-name').value.trim();if(!name){overlay.querySelector('#workspace-name').focus();return}const l=store.layouts.find(l=>l.id===data.wmSaveName);if(data.duplicate==='true'){const copy=clone(l);copy.id=uid();copy.builtin=false;copy.name=name;copy.savedAt=null;copy.dirty=true;copy.widgets.forEach(w=>w.id=uid());delete copy.focusedPanel;populateStocks(copy);store.layouts.push(copy);closeModal();launch(copy.id)}else{l.name=name;l.newTab=false;l.dirty=true;persistLayouts();closeModal();render()}return}
 if(data.wmDelete){const l=store.layouts.find(l=>l.id===data.wmDelete);if(!l)return;modal('Delete workspace?',`<p>Delete “${esc(l.name)}” from this browser? The sample account and orders are not affected.</p><span data-delete-layout="${l.id}"></span>`,btn('Keep workspace','close','')+`<button class="btn danger" data-wm-action="delete-confirm">Delete workspace</button>`);return}
 if(data.wmLauncherSearch){toggleLauncherSearch();return}
 if(data.wmLaunchTab){switchLauncherTab(data.wmLaunchTab,true);return}
 if(data.wmLibraryFilter){libraryFilter=data.wmLibraryFilter;render();return}
 if(data.wmCategory){category=data.wmCategory;updateCatalog(true);return}
 if(data.wmAdd){previewWidget(data.wmAdd);return}
 if(data.wmSnap){placeWidget(data.wmSnap,data.wmPreviewLayout);return}
 if(data.wmRemove){removeWidget(data.wmRemove);return}if(data.wmMax){toggleWorkspaceMax(data.wmMax);return}
 if(data.wmArticle){const [id,i]=data.wmArticle.split(','),w=getWidget(id);modal(w.code+' research',`<span class="tag demo">ILLUSTRATIVE ARTICLE</span><h2 style="margin:18px 0">${newsList(w.code)[Number(i)]}</h2><p>Sample research content for ${stock(w.code).name}. The widget keeps its selected symbol while you read. No current company or market claims are made.</p>`,btn('Back to workspace','close',''));return}
},true);
function classicTicketEvent(e){
 const root=e.target.closest('[data-widget-type="ticket"]');if(!root)return;
 const w=getWidget(root.dataset.widgetId);if(!w||!panelTicket(w))return;const d=classicDraft(w),el=e.target.closest('button,input,select,form');if(!el)return;const field=el.dataset.ticketField;
 if(e.type==='submit'&&field==='order-form'){e.preventDefault();e.stopImmediatePropagation();withClassicTicket(w,()=>orderPreview(root));if(state.pendingOrder&&overlay.innerHTML){state.orderOrigin='classic-ticket';state.orderTicketId=w.id}return}
 if(field==='ticket-type'){
  e.stopImmediatePropagation();
  if(e.type==='change'){delete d.sizingPercent;d.type=el.value;d.ticketDirty=true;syncClassicTicket(w);render();document.getElementById('ticket-type-'+w.id)?.focus({preventScroll:true})}
  return;
 }
 const applyPercent=(percent)=>{
  setTicketSizing(d,ticketSizingBasis(w.code,d),percent);
  root.querySelector('[data-ticket-field="ticket-lot"]').value=d.lot;
  root.querySelector('[data-ticket-field="ticket-error"]')?.classList.remove('visible');
  d.ticketDirty=true;
  syncClassicTicket(w);
  classicTicketTotals(root,w);
 };
 if(field==='ticket-cash-percent'&&e.type==='input'){e.stopImmediatePropagation();applyPercent(el.value);return}
 if((e.type==='input'||e.type==='change')&&['ticket-price','ticket-lot','ticket-expiry'].includes(field)){e.stopImmediatePropagation();if(field!=='ticket-expiry')delete d.sizingPercent;d[field.slice(7)]=['ticket-price','ticket-lot'].includes(field)?Number(el.value):el.value;d.ticketDirty=true;root.querySelector('[data-ticket-field="ticket-error"]')?.classList.remove('visible');syncClassicTicket(w);classicTicketTotals(root,w);return}
 if(e.type!=='click')return;

 if(el.dataset.side){e.preventDefault();e.stopImmediatePropagation();delete d.sizingPercent;d.side=el.dataset.side;d.ticketDirty=true;syncClassicTicket(w);render()}
 else if(el.dataset.percent){e.preventDefault();e.stopImmediatePropagation();applyPercent(el.dataset.percent)}
 else if(el.dataset.step){
  e.preventDefault();
  e.stopImmediatePropagation();
  const [key,dir]=el.dataset.step.split(',');
  delete d.sizingPercent;
  d[key]=key==='price'?MAPSDemoTrading.stepPrice(Number(d.price),Number(dir)):Math.max(1,Number(d.lot)+Number(dir));
  d.ticketDirty=true;
  root.querySelector(`[data-ticket-field="ticket-${key}"]`).value=d[key];
  syncClassicTicket(w);
  classicTicketTotals(root,w);
 }
}
for(const event of ['click','input','change','submit'])document.addEventListener(event,classicTicketEvent,true);
document.addEventListener('change',e=>{const el=e.target;if(el.dataset.wmTapeSide){const w=getWidget(el.dataset.wmTapeSide);w.tapeSide=el.value;changed()}if(el.dataset.wmRanking){getWidget(el.dataset.wmRanking).ranking=el.value;changed()}},true);
document.addEventListener('keydown',e=>{const tab=e.target.closest('[data-wm-launch-tab]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();e.stopPropagation();switchLauncherTab(e.key==='Home'?'layouts':e.key==='End'?'widgets':tab.dataset.wmLaunchTab==='layouts'?'widgets':'layouts',true)});
document.addEventListener('input',e=>{const el=e.target;if(el.id==='widget-search'){search=el.value;updateCatalog(true)}if(el.id==='launcher-search'){launcherSearch=el.value;const panel=overlay.querySelector('.launcher-panel');if(panel){panel.innerHTML=launcherLayouts();panel.scrollTop=0;icons()}}if(el.id==='layout-search'){librarySearch=el.value;const p=el.selectionStart;render();const input=app.querySelector('#layout-search');input.focus();input.setSelectionRange(p,p)}},true);
document.addEventListener('input',e=>{if(e.target.id==='ticket-price'||e.target.id==='ticket-lot')persistLayouts()});

document.addEventListener('keydown',e=>{if(e.defaultPrevented)return;if(e.key==='Escape'&&maximized&&!overlay.innerHTML){e.preventDefault();toggleWorkspaceMax(maximized)}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&state.page==='trading'&&!overlay.innerHTML&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)){e.preventDefault();wmActions.undo()}},true);
function toggleWorkspaceMax(id){
 maximized=maximized===id?null:id;
 render();
 if(!maximized)revealWidget(id);
 app.querySelector(`[data-wm-max="${id}"]`)?.focus({preventScroll:true});
}
function applyTemplate(type){
 const t=templates.find(t=>t.id===type);if(!t)return;
 const open=()=>{let l=active();if(!l||store.browsing||l.widgets.length){l=store.layouts.find(l=>l.templateDraft&&l.template===type&&!l.dirty&&!l.savedAt);if(!l){l={id:uid(),name:t.name,template:t.id,visibleColumns:t.visibleColumns,templateDraft:true,blankCanvas:true,widgets:t.make(),dirty:false,savedAt:null,locked:false,statementLayoutVersion:1,fundamentalVersion:1};populateStocks(l);store.layouts.push(l)}}else{l.template=t.id;l.visibleColumns=t.visibleColumns;l.templateDraft=l.newTab||/^untitled/i.test(l.name);if(l.templateDraft)l.name=t.name;l.newTab=false;l.picker=false;l.blankCanvas=true;l.widgets=t.make();delete l.compactBooksVersion;l.dirty=false;populateStocks(l)}closeModal();launch(l.id)};
 if(active()?.templateDraft&&active().template===type&&!store.browsing){closeModal();return}
 beforeWorkspaceSwitch(open);
}
function ensureWidget(type){const l=active();if(!l)return;l.picker=false;l.blankCanvas=true;store.browsing=false;let w=l.widgets.find(w=>w.type===type);if(!w){const d=def(type);const focus=getWidget(l.focusedPanel);w={...widget(type,0,0,d.w,d.h),group:focus?.group||'A',code:focus?.code||l.selectedStock};l.widgets.push(w);populateStocks(l);settle(l,w.id,'add');l.dirty=true;if(type==='ticket')restoreTicket(l)}l.focusedPanel=w.id;persistLayouts()}
function selectPanelStock(code,force=false,confirmed=false,id,price,onSelected){
 if(!stocks.some(s=>s.code===code))return;
 if(!active()){
  const classic=store.layouts.find(l=>l.builtin);
  if(classic)launch(classic.id);else newLayout(true);
 }
 const l=active();store.browsing=false;
 let w=[getWidget(id),getWidget(l.focusedPanel),l.widgets.find(w=>w.type==='chart'),l.widgets.find(w=>!noStock(w.type))].find(w=>w&&!noStock(w.type));
 if(!w){ensureWidget('chart');w=getWidget(l.focusedPanel)}
 if(isClassic(l)){selectClassicStock(code,w.id,confirmed,price,onSelected,force);return}
 const peers=isMulti(l)?l.widgets.filter(p=>!noStock(p.type)&&p.group===w.group):l.widgets.filter(p=>!noStock(p.type));
 const tickets=peers.filter(p=>p.type==='ticket'),ticket=tickets.find(p=>p.id===w.id)||tickets[0];
 if(ticket&&ticket.code!==code&&(state.ticketDirty||state.pinned||tickets.some(p=>p.ticketDraft&&(p.ticketDraft.ticketDirty||p.ticketDraft.pinned)))&&!confirmed){pendingSymbol=()=>selectPanelStock(code,force,true,w.id,price,onSelected);modal('Change stock?',`<p>Your order ticket has unsent changes or is pinned. Switching setup ${w.group||'A'} to ${code} resets its ticket and updates all matching panels.</p>`,btn('Keep '+ticket.code,'close','')+`<button class="btn primary" data-wm-action="confirm-symbol">Switch to ${code}</button>`);return}
 const changedCode=peers.some(p=>p.code!==code);for(const p of peers)p.code=code;l.focusedPanel=w.id;
 if(ticket){state.stock=code;if(changedCode)Object.assign(state,{price:stock(code).price,lot:10,side:'Buy',expiry:'DAY',market:'Regular',type:'Limit',ticketDirty:false,pinned:false});if(Number.isFinite(price)){state.price=price;state.type='Limit';state.ticketDirty=true}if(panelTicket(ticket)){const draft=classicDraft(ticket);if(Number.isFinite(price)){draft.price=price;draft.type='Limit';draft.ticketDirty=true}Object.assign(state,draft,{stock:code})}}
 else if(!l.widgets.some(p=>p.type==='ticket'))state.stock=code;
 onSelected?.();if(force)state.page='trading';changed();
}
function selectClassicStock(code,id,confirmed=false,price,onSelected,force=false){
 const l=active(),w=getWidget(id);if(!isClassic(l)||!w||noStock(w.type)||!stocks.some(s=>s.code===code))return;
 const changedCode=w.code!==code;
 if(changedCode&&w.type==='ticket'&&(classicDraft(w).ticketDirty||classicDraft(w).pinned)&&!confirmed){pendingSymbol=()=>selectClassicStock(code,id,true,price,onSelected,force);modal('Change ticket stock?',`<p>Your ${w.code} ticket has unsent changes. Switching to ${code} resets only this ticket. Other panels and drafts keep their choices.</p>`,btn('Keep '+w.code,'close','')+`<button class="btn primary" data-wm-action="confirm-symbol">Switch to ${code}</button>`);return}
 w.code=code;w.group=w.id;w.linked=false;l.focusedPanel=w.id;l.selectedStock=code;state.stock=code;
 if(w.type==='ticket'){const d=classicDraft(w);if(Number.isFinite(price)){d.price=price;d.type='Limit';d.ticketDirty=true}Object.assign(state,d,{stock:code})}
 onSelected?.();if(force)state.page='trading';changed();
}

function openClassic(){
 let layout=store.layouts.find(l=>l.builtin&&l.template==='classic')||store.layouts.find(l=>l.template==='classic');
 if(!layout){
  layout={id:uid(),name:'Classic',template:'classic',builtin:true,widgets:templates[0].make(),locked:false,dirty:false,savedAt:Date.now()};
  store.layouts.push(layout);migrateStatementLayout(layout);
 }
 launch(layout.id);
}
function selectWorkspaceTapeStock(code){
 const layout=active();
 if(!layout||!stocks.some(s=>s.code===code))return;
 const book=activeOrderbook(layout);
 if(!book){toast(uiText('Add an Order Book widget to select a stock from Running Trade.'));return}
 if(book.code===code)return;
 book.code=code;
 book.bookStockFromTape=code;
 changed();
}
function selectTapeStock(code){
 if(!stocks.some(s=>s.code===code))return;
 persistLayouts();
 let updated=0;
 for(const layout of store.layouts){
  if(isMulti(layout))continue;
  const panels=layout.widgets.filter(w=>!noStock(w.type));
  if(!panels.length)continue;
  updated++;
  const session=sessions[layout.id]||={};
  const previousStock=session.stock,previousTicket=session.ticket;
  const drafts=session.tapeDrafts||={};
  for(const panel of panels){
   if(panel.code===code)continue;
   if(panel.type==='ticket'){
    const previous=panel.ticketDraft?.code===panel.code?panel.ticketDraft:!isClassic(layout)&&session.stock===panel.code?session.ticket:null;
    const byStock=drafts[panel.id]||={};
    if(panel.code&&(previous?.ticketDirty||previous?.pinned))byStock[panel.code]=clone(previous);
    panel.ticketDraft={...freshTicket(code),...byStock[code],code};
    delete byStock[code];
   }
   panel.code=code;
  }
  layout.selectedStock=code;
  session.stock=code;
  session.symbols=Object.fromEntries(layout.widgets.map(w=>[w.id,w.code]));
  const ticket=panels.find(w=>w.id===layout.focusedPanel&&w.type==='ticket')||panels.find(w=>w.type==='ticket');
  session.ticket=ticket?.ticketDraft||(previousStock===code?previousTicket:null)||freshTicket(code);
 }
 if(!updated){toast('Multi workspaces keep their stock selections.');return}
 if(active()&&!isMulti(active()))restoreTicket(active());
 persistLayouts();
 render();
 toast(code+' selected. Multi workspace stocks stay the same.');
}
function tapeStockButton(code){
 return `<button type="button" class="link-btn" data-workspace-tape-stock="${esc(code)}" title="${uiText('Select in active Order Book')}">${esc(code)}</button>`;
}
function refreshMarketTape(){
 for(const tile of app.querySelectorAll('[data-widget-type="market-tape"]')){
  const widget=getWidget(tile.dataset.widgetId),body=tile.querySelector('tbody');
  if(!widget||widget.tapePaused||!body||body.closest('[hidden]')||document.querySelector('.wm-dragging'))continue;
  const template=document.createElement('template');
  template.innerHTML=liveTape(widget);
  const incoming=template.content.querySelector('tbody');
  if(incoming)MAPSLive.syncTape(body,incoming.innerHTML);
 }
}
function selectWatchlistStock(code,confirmed=false,onSelected){
 const layout=active();
 if(state.page!=='trading'||!layout||!stocks.some(s=>s.code===code))return;
 const ordered=workspaceOrder(layout);
 const book=activeOrderbook(layout);
 const fallback=ordered.find(w=>w.type==='chart'||w.type==='ticket');
 const panels=book
  ? ordered.filter(w=>w.id===book.id||(!noStock(w.type)&&(isClassic(layout)?!!book.classicSlot&&w.classicSlot===book.classicSlot:w.group===book.group)))
  : (fallback?[fallback]:[]);
 if(!panels.length){toast('Add an Order Book, Chart or Order widget to use this watchlist.');return}
 const updates=panels.filter(w=>w.code!==code),ticket=updates.find(w=>w.type==='ticket');
 if(!updates.length){onSelected?.();return}
 const draft=ticket&&(panelTicket(ticket)?classicDraft(ticket):state);
 if(draft&&(draft.ticketDirty||draft.pinned)&&!confirmed){
  pendingSymbol=()=>{if(active()===layout)selectWatchlistStock(code,true,onSelected)};
  modal('Change ticket stock?',`<p>Switching to ${code} resets the current Order draft.</p>`,btn('Keep '+ticket.code,'close','')+`<button class="btn primary" data-wm-action="confirm-symbol">Switch to ${code}</button>`);
  return;
 }
 for(const panel of updates)panel.code=code;
 if(ticket){
  if(panelTicket(ticket))classicDraft(ticket);
  else Object.assign(state,{stock:code,price:stock(code).price,lot:10,side:'Buy',expiry:'DAY',market:'Regular',type:'Limit',ticketDirty:false,pinned:false});
 }
 changed();
 onSelected?.();
}
function openBookOrders(code){
 const rows=state.orders.filter(o=>o.code===code);
 modal('Order List · '+esc(code),ordersTable(true,{rows,tab:'Orders',selectable:false,emptyMessage:'<p class="muted">No orders for this stock.</p>'}),btn('Close','close',''),true);
}
// Key Stats widget: Net Income / EPS / Revenue switch, same panel as the stock page
document.addEventListener('click',e=>{const b=e.target.closest('[data-wm-keystats] [data-sk-mode]');if(!b)return;e.stopPropagation();const w=getWidget(b.closest('[data-wm-keystats]').dataset.wmKeystats);if(!w)return;w.keyStats=b.dataset.skMode;render();document.querySelector(`[data-wm-keystats="${w.id}"] [data-sk-mode="${w.keyStats}"]`)?.focus({preventScroll:true})},true);
window.MAPSWidgets={tradeBook,refreshRunningTapes,activeBookCode:()=>active()?activeOrderbook(active())?.code:null,selectWatchlistStock,refreshMarketTape,completeTicketOrder(id){const w=getWidget(id);if(w?.type==='ticket'){Object.assign(classicDraft(w),{lot:0,ticketDirty:false,sizingPercent:undefined});syncClassicTicket(w)}delete state.orderTicketId},openClassic,liveRefresh(codes){const l=active();if(!l||store.browsing||document.querySelector('.wm-dragging'))return;document.querySelectorAll('.wm-widget').forEach(el=>{const w=l.widgets.find(x=>x.id===el.dataset.widgetId);if(!w)return;const body=el.querySelector('.wm-widget-body');if(!body||body.hidden)return;if(w.type==='ticket'&&codes.includes(w.code)){if(panelTicket(w)&&classicDraft(w).type==='Market')classicTicketTotals(el,w);else if(!panelTicket(w)&&state.type==='Market')withContext(w,updateTicket);return}if(w.type==='chart'&&w.code&&codes.includes(w.code)){const p=body.querySelector('.wm-stock-price'),s=stock(w.code);if(p){p.innerHTML=fmt(s.price)+' '+changeText(s);MAPSLive.flash(p,MAPSLive.lastMove(w.code)?.dir||0)}return}if(w.type==='running'&&w.code){const incoming=document.createElement('template');incoming.innerHTML=liveRunning(stock(w.code));MAPSLive.syncTape(body.querySelector('tbody'),incoming.content.querySelector('tbody').innerHTML);return}if(w.code&&w.type==='orderbook'){MAPSLive.syncBook(body,content(w));return}if(w.type==='movers'){MAPSLive.patch(body,content(w))}});icons()},register(defs){defs.forEach(d=>{const {render:r,...meta}=d;if(!def(d.id))catalog.push(meta);if(!external[d.id])external[d.id]=r});for(const l of store.layouts)populateStocks(l);if(state.page==='trading'&&active()?.widgets.some(w=>external[w.type]))render()},duplicateWidget(id){const l=active(),w=l?.widgets.find(x=>x.id===id),d=w&&def(w.type);if(!w||l.locked)return;checkpoint();if(w.type==='ticket')prepareRepeatedTickets(l);const copy={...clone(w),id:uid(),y:w.y+w.h};l.widgets.push(copy);populateStocks(l);settle(l,copy.id,'add');l.dirty=true;persistLayouts();render();revealWidget(copy.id);toast(d.name+' duplicated')},workspace,library,afterRender,discoveryOrigin,returnToDiscoveryWidget,guideContent:workspaceGuideContent,guideTabs:tabs,selectStock:selectPanelStock,reportChanged(redraw=true){active().dirty=true;persistLayouts();if(redraw)render();else{const button=app.querySelector('.wm-workspace-bar [data-wm-action="save"]');if(button)button.title=workspaceSaveStatus(active())}},ensureTicket(){ensureWidget('ticket')},ensureTechnical(){ensureWidget('technical')},setAnalysisFrame(id,frame){const w=getWidget(id);if(w){w.analysisFrame=frame;changed()}}};
actions['layout-launcher']=()=>openLauncher();
actions.layout=wmActions.library;actions.customize=openCatalog;
function workspaceGuideContent(){return '<div class="doc-section"><h3>Workspaces and widgets</h3><p>Workspace price charts use the TradingView Advanced Chart Widget, including its indicators and drawing tools. IDX chart data comes from TradingView as end-of-day (EOD) data, not real-time intraday prices. Prices may differ from MAPS simulated quotes and orders. TradingView branding stays visible. Use the panel header to select a stock; the chart follows that selection. Click a panel’s stock code to search by symbol or company name. Results show the stock logo, ticker and company. Recent Search is saved separately for each panel; Clear All clears only that panel’s history. Use arrow keys and Enter to select, or Escape to close. Classic shows all-stocks Running Trade, two charts, two orderbooks, two Buy / Sell tickets, Technical and Fundamental. Every panel has an independent stock picker. The two rows initially use ADRO and BBCA; analysis panels start with ADRO. There is no shared stock focus or default Order Center in Classic. Changing one panel leaves all other stocks and drafts unchanged. Only replacing a ticket’s own stock asks before resetting its unsent draft. Panel choices survive save, restore and reload. Single-stock desks start with AADI. Changing any stock panel, the watchlist or global search updates every stock panel in that setup. Multi-chart and Multi-orderbook have independent comparison panels; Swing layouts link each chart and orderbook pair. Other groups and workspace tabs stay independent during panel selection. Select a symbol in Running Trade to update stock panels in Classic and other workspaces outside multi layouts. Each multi workspace keeps its own stocks. Returning to a symbol via Running Trade restores its unsent ticket drafts. Unsent order drafts require confirmation before changing a setup through its own stock picker. Click Bid to open a Sell form or Offer to open a Buy form, with the stock and price from the orderbook. Selected stocks and layouts persist in this browser; ticket drafts survive same-session reloads. </p><p>Workspace combines the desk and template browser. The + control opens a new tab with templates and Create workspace. Create workspace opens an empty canvas with Add widget. The New workspace button in Browse workspaces opens that canvas directly. Only the active new tab shows an orange dot; named workspace tabs do not. With no open workspace or no widgets, it shows saved workspaces and templates. Choose a template or add a widget to begin. Browse workspaces returns to the gallery without closing tabs. The icon before the workspace title opens one popup for Templates and Widgets. Switch tabs in place and search saved workspaces, templates or widget categories. Add Widget opens the Widgets tab in that same popup. The compact picker shows each widget by icon and name. Search also reveals category chips. Widgets may be added more than once. Choosing a widget opens its preview popup. Click its orange Focus icon to place it automatically. Close the preview or press Escape to cancel. Stock Discovery opens EZ Finder, Candle or Graphic with a Back to workspace button; result orders open directly over the screener. Drag any non-interactive area of a panel header to move it. A keyboard move handle appears on hover or focus. Each widget has maximize, remove and eight edge/corner resize controls. Move and resize handles support arrow keys. Drag into empty canvas space to position the widget precisely. The dots are visual guides. The widget follows your cursor and keeps that position on release. Other panels stay in place during the drag. Panels can overlap and stay where you drop them without shifting other panels. Within 12 pixels of a facing edge of a nearby panel, the moving panel snaps into place. The moved panel appears on top of overlapping panels. Dropping outside the canvas cancels the move. Hold near the canvas edge to scroll while dragging. The canvas extends down or to the right as you drag and makes room when you add widgets. Escape cancels a drag. Arrow keys on the move handle shift one position; Undo restores the previous arrangement. Adding widgets uses free space and resizing stops at occupied boundaries. Save stores the workspace locally; unsaved drafts survive refresh. When leaving an edited template, Cancel stays in place, Exit without saving discards the edits, and Save workspace saves with an editable name before continuing. Closing a tab keeps its saved workspace in the library. Unsaved drafts are discarded when closed. Rename, duplicate and delete are available in Workspace options. Use Ctrl/⌘ Shift S to save and Ctrl/⌘ Z to undo workspace changes. Cloud sync and sharing are not connected.</p></div>'}
// Add Fundamental alongside the default Classic Technical panel once. Preserve custom geometry.
for(const l of store.layouts){if(!(l.builtin||l.template==='classic')||l.fundamentalVersion===1)continue;
 if(!l.widgets.some(p=>p.type==='financials')){const t=l.widgets.find(p=>p.type==='technical'),f=widget('financials',8,t?.y||15,4,8,l.selectedStock||null);
  if(t&&t.x===0&&t.w===12&&!l.widgets.some(p=>p.id!==t.id&&overlap(p,f))){t.w=8;f.y=t.y;f.h=t.h;l.widgets.push(f)}else{l.widgets.push(f);settle(l,f.id,'add')}
 }l.fundamentalVersion=1;
}
Object.assign(window.MAPSWidgets,{
 saveActive:save,canSaveActive:canSaveWorkspace,
 keyboardContext(){
  if(state.page!=='trading'||store.browsing)return null;
  const w=getWidget(maximized||active()?.focusedPanel);
  return w?{id:w.id,code:noStock(w.type)?null:w.code,name:def(w.type)?.name}:null;
 },
 maximizeActive(){
  const context=this.keyboardContext();
  if(!context){toast('Select a workspace panel first.');return}
  toggleWorkspaceMax(context.id);
 }
});
for(const layout of [...store.layouts,...Object.values(store.snapshots)]){
 migrateResearchDesk(layout);
 migrateStatementLayout(layout);
}
for(const l of store.layouts)populateStocks(l);restoreTicket(active());lastStock=state.stock;
persistLayouts();render();
})();
