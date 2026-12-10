'use strict';
const initialStockDetailRoute=location.hash.match(/^#watchlist(?:\/([A-Z0-9-]+))?$/);
const stocks=[
{code:'BBCA',name:'Bank Central Asia',sector:'Banking',price:9325,prev:9175,open:9200,high:9375,low:9150,volume:'84.21M',value:'781.4B',pe:23.8,pb:4.7,roe:21.4,cap:'1,149T'},
{code:'BBRI',name:'Bank Rakyat Indonesia',sector:'Banking',price:4520,prev:4590,open:4600,high:4620,low:4500,volume:'182.7M',value:'829.1B',pe:11.2,pb:2.2,roe:19.6,cap:'678T'},
{code:'BMRI',name:'Bank Mandiri',sector:'Banking',price:6250,prev:6125,open:6150,high:6300,low:6100,volume:'96.43M',value:'601.2B',pe:10.8,pb:2.1,roe:20.1,cap:'583T'},
{code:'TLKM',name:'Telkom Indonesia',sector:'Telecom',price:2860,prev:2820,open:2830,high:2890,low:2810,volume:'67.82M',value:'193.5B',pe:12.1,pb:2.1,roe:17.2,cap:'283T'},
{code:'ASII',name:'Astra International',sector:'Industrials',price:5100,prev:5175,open:5150,high:5200,low:5075,volume:'23.15M',value:'118.4B',pe:6.4,pb:0.9,roe:14.1,cap:'206T'},
{code:'ANTM',name:'Aneka Tambang',sector:'Materials',price:1580,prev:1535,open:1540,high:1595,low:1530,volume:'215.6M',value:'338.9B',pe:14.7,pb:1.3,roe:8.8,cap:'38T'},
{code:'ICBP',name:'Indofood CBP',sector:'Consumer',price:11200,prev:11100,open:11125,high:11300,low:11050,volume:'8.91M',value:'99.4B',pe:15.4,pb:2.6,roe:16.9,cap:'131T'},
{code:'GOTO',name:'GoTo Gojek Tokopedia',sector:'Technology',price:72,prev:74,open:74,high:75,low:71,volume:'1.24B',value:'90.3B',pe:null,pb:1.1,roe:-8.2,cap:'86T'}];
const extraSamples=[['BBNI','Bank Negara Indonesia','Banking',4920,4800],['BRIS','Bank Syariah Indonesia','Banking',2640,2590],['BBTN','Bank Tabungan Negara','Banking',1460,1430],['UNVR','Unilever Indonesia','Consumer',2380,2410],['INDF','Indofood Sukses Makmur','Consumer',6825,6750],['CPIN','Charoen Pokphand Indonesia','Consumer',5125,5050],['JPFA','Japfa Comfeed Indonesia','Consumer',1680,1640],['KLBF','Kalbe Farma','Healthcare',1645,1620],['MIKA','Mitra Keluarga','Healthcare',2780,2730],['HEAL','Medikaloka Hermina','Healthcare',1320,1290],['AMMN','Amman Mineral Internasional','Materials',8950,8800],['MDKA','Merdeka Copper Gold','Materials',2420,2360],['INCO','Vale Indonesia','Materials',4090,4020],['PGAS','Perusahaan Gas Negara','Energy',1560,1520],['AKRA','AKR Corporindo','Energy',1510,1480],['ADRO','Alamtri Resources Indonesia','Energy',2380,2420],['PTBA','Bukit Asam','Energy',2760,2800],['ITMG','Indo Tambangraya Megah','Energy',25100,25500],['UNTR','United Tractors','Industrials',24800,25200],['SMGR','Semen Indonesia','Materials',3890,3950],['INTP','Indocement Tunggal Prakarsa','Materials',6750,6875],['EXCL','XL Axiata','Telecom',2190,2240],['ISAT','Indosat','Telecom',2280,2340],['TOWR','Sarana Menara Nusantara','Telecom',760,785],['TBIG','Tower Bersama','Telecom',1920,1970],['BUKA','Bukalapak.com','Technology',124,128],['EMTK','Elang Mahkota Teknologi','Media',540,560],['SCMA','Surya Citra Media','Media',164,170],['ACES','Aspirasi Hidup Indonesia','Retail',770,795],['MAPI','Mitra Adiperkasa','Retail',1520,1560],['ERAA','Erajaya Swasembada','Retail',440,455],['BSDE','Bumi Serpong Damai','Property',1040,1070]];
extraSamples.forEach(([code,name,sector,price,prev],i)=>stocks.push({code,name,sector,price,prev,open:prev,high:Math.ceil(Math.max(price,prev)*1.012),low:Math.floor(Math.min(price,prev)*.989),volume:(12.4+i*3.7).toFixed(1)+'M',value:(28.6+i*17.3).toFixed(1)+'B',pe:8.2+i*.43,pb:1.1+i*.04,roe:9.2+i*.35,cap:(25+i*11)+'T'}));
const marketDataState=window.MAPSMarketData.applyUniverse(stocks,window.MAPS_MARKET_UNIVERSE,window.MAPSMarketData.activate(stocks,window.MAPS_YAHOO_SNAPSHOT));
stocks.push(...MAPSInstruments.quotes());
const callWarrantSamples = [
 ['BMRI','HDCQ7A',55,54], ['BBRI','HDCQ7A',12,12], ['BBNI','HDCQ7A',23,22],
 ['BBCA','HDCQ7A',4,5], ['MBMA','DRCH7A',18,17], ['HEAL','BQCZ6A',7,8],
 ['AADI','ZPCZ6A',6,6], ['ANTM','HDCH7A',35,32], ['ASII','HDCH7A',14,15],
 ['TLKM','DRCQ7A',26,24], ['ADRO','HDCH7A',31,30], ['ICBP','DRCQ7A',42,44]
];
for(const [underlying,series,price,prev] of callWarrantSamples){
 const code=underlying+series;
 if(stocks.some(s=>s.code===code))continue;
 stocks.push({code,name:`Call Waran ${underlying} ${series.slice(0,2)}`,underlying,sector:'Call Warrant',
  price,prev,open:prev,high:Math.max(price,prev),low:Math.min(price,prev),
  volume:'—',value:'—',cap:'—',pe:null,pb:null,roe:null,valueRaw:null,volumeRaw:null,source:'Instrument demo'});
}
const seedStockPositions=[
 {code:'BBCA',lot:80,avg:5175,previousAvg:8825},
 {code:'BMRI',lot:100,avg:3675,previousAvg:5900},
 {code:'TLKM',lot:150,avg:2000,previousAvg:3000},
 {code:'ASII',lot:50,avg:4875}
];
const seedHoldings=seedStockPositions.map(({code,lot,avg})=>({code,lot,avg}));
seedHoldings.push(...MAPSInstruments.initialHoldings());
const seedOrders=[{id:'MP-10482',code:'BBCA',side:'Buy',price:9275,lot:10,filled:0,status:'Open',time:'10:42:18',type:'Limit',expiry:'DAY'},{id:'MP-10479',code:'BMRI',side:'Sell',price:6300,lot:20,filled:8,status:'Partial',time:'10:38:04',type:'Limit',expiry:'DAY'},{id:'MP-10471',code:'TLKM',side:'Buy',price:2840,lot:25,filled:25,status:'Filled',time:'10:31:52',type:'Limit',expiry:'DAY'}];
const loadScreen=()=>{try{return JSON.parse(localStorage.getItem('maps-saved-screen')||'null')}catch{return null}};
const readSaved=()=>{try{return JSON.parse(localStorage.getItem('maps-studio-v1')||'{}')}catch{return {}}};
const saved=MAPSInstruments.migrateEtfAccount(readSaved()||{});
const sideMenuPages=new Map([
 ['watchlist',['star','Watchlist']],
 ['trading',['panels-top-left','Workspace']],
 ['markets',['chart-candlestick','Markets']],
 ['portfolio',['briefcase-business','Portfolio']],
 ['screener',['search-check','Screener']],
 ['broker',['chart-network','Broker']],
 ['research',['file-search','Research']],
 ['stream',['messages-square','Stream']],
 ['news',['newspaper','News']],
 ['chat',['message-circle','Chat']],
 ['eipo',['rocket','E-IPO']]
]);
const defaultSideMenuOrder=[...sideMenuPages.keys()];
const savedSideMenuOrder=Array.isArray(saved.sideMenuOrder)?saved.sideMenuOrder.filter(id=>sideMenuPages.has(id)):[];
if(!savedSideMenuOrder.length&&sideMenuPages.has(saved.homePage))savedSideMenuOrder.push(saved.homePage);
const sideMenuOrder=[...new Set([...savedSideMenuOrder,...defaultSideMenuOrder])];
const reloadToSideMenuHome=saved.reloadToSideMenuHome===true||sideMenuOrder[0]!==defaultSideMenuOrder[0];
const storedHoldings=saved.holdings?.map(position=>{
 const seed=seedStockPositions.find(({code,lot,previousAvg})=>
  code===position.code&&lot===position.lot&&previousAvg===position.avg);
 if(!seed||saved.executions?.some(execution=>execution.code===position.code))return position;
 return {...position,avg:seed.avg};
})||structuredClone(seedHoldings);
if(saved.holdings&&!saved.instrumentDemoSeeded) {
 const known=new Set(storedHoldings.map(h=>h.code));
 storedHoldings.push(...MAPSInstruments.initialHoldings().filter(h=>!known.has(h.code)));
}
const state={page:'trading',sideMenuOrder,reloadToSideMenuHome,sidebarCollapsed:!!saved.sidebarCollapsed,language:saved.language==='id'?'id':'en',trending:saved.trending||'Top Gainers',stock:null,theme:saved.theme||'dark',orders:saved.orders||structuredClone(seedOrders),holdings:storedHoldings,exercises:Array.isArray(saved.exercises)?saved.exercises:[],cash:saved.cash??48750000,executions:saved.executions||[],realized:saved.realized||0,orderTab:'Orders',quoteTab:'Chart',frame:'1D',chartMode:'Candles',ma:true,volume:true,side:'Buy',market:'Regular',price:9325,lot:10,expiry:'DAY',ticketDirty:false,selected:new Set(),portfolioTab:'My Portfolio',preset:'Momentum',watchlist:'My watchlist',layout:saved.layout||'Classic',compact:saved.compact||false,pinned:false,conditional:saved.conditional||[{id:'CR-208',code:'BBCA',side:'Sell',trigger:8900,lot:20,status:'Active'},{id:'CR-205',code:'TLKM',side:'Buy',trigger:2800,lot:25,status:'Paused'}],lastSaved:saved.layout?'Layout restored':'Layout saved',orderFilter:'All',orderQuery:'',screenSector:'All sectors',screenMinRoe:0,screenMaxPe:100,customRules:false,alerts:[]};
const indonesianUI = {
 "Settings": "Pengaturan",
 "Language": "Bahasa",
 "Choose the display language for MAPS.": "Pilih bahasa tampilan MAPS.",
 "Hotkeys": "Pintasan",
 "Appearance": "Tampilan",
 "Side menu": "Menu samping",
 "Workspace": "Ruang kerja",
 "Help & data": "Bantuan & data",
 "Settings categories": "Kategori pengaturan",
 "Markets": "Pasar",
 "Watchlist": "Daftar pantau",
 "Portfolio": "Portofolio",
 "Screener": "Penyaring saham",
 "Broker": "Broker",
 "Research": "Riset",
 "Stream": "Linimasa",
 "News": "Berita",
 "Chat": "Obrolan",
 "Learning Center": "Pusat Belajar",
 "Light": "Terang",
 "Dark": "Gelap",
 "Main navigation": "Navigasi utama",
 "Expand side menu": "Buka menu samping",
 "Collapse side menu": "Ciutkan menu samping",
 "Close dialog": "Tutup dialog",
 "Color theme": "Tema warna",
 "Choose how MAPS looks on this device.": "Pilih tampilan MAPS di perangkat ini.",
 "General": "Umum",
 "Trade": "Transaksi",
 "Hotkey category": "Kategori pintasan",
 "Reset hotkeys": "Atur ulang pintasan",
 "Navigation": "Navigasi",
 "Trading": "Perdagangan",
 "Search stocks": "Cari saham",
 "Search actions": "Cari tindakan",
 "Show keyboard shortcuts": "Tampilkan pintasan keyboard",
 "Maximize / restore panel": "Perbesar / pulihkan panel",
 "Save workspace": "Simpan ruang kerja",
 "Open Buy window": "Buka form beli",
 "Open Sell window": "Buka form jual",
 "Open Orders window": "Buka daftar pesanan",
 "Find actions, pages and workspaces.": "Cari tindakan, halaman, dan ruang kerja.",
 "Use the active workspace panel.": "Gunakan panel ruang kerja aktif.",
 "Save this workspace in your browser.": "Simpan ruang kerja ini di browser.",
 "Home page": "Halaman awal",
 "Menu order": "Urutan menu",
 "Reset order": "Atur ulang urutan",
 "Workspace layout": "Tata letak ruang kerja",
 "Open a template or a saved workspace.": "Buka templat atau ruang kerja tersimpan.",
 "Browse workspaces": "Jelajahi ruang kerja",
 "Workspaces": "Ruang kerja",
 "Price alerts": "Notifikasi harga",
 "Manage your saved stock alerts.": "Kelola notifikasi saham tersimpan.",
 "Manage alerts": "Kelola notifikasi",
 "Guides for workspaces, trading and tools.": "Panduan ruang kerja, perdagangan, dan alat.",
 "Open Learning Center": "Buka Pusat Belajar",
 "Market data": "Data pasar",
 "View source": "Lihat sumber",
 "Demo data": "Data demo",
 "Reset sample account": "Atur ulang akun demo",
 "Restore sample orders, holdings and cash.": "Pulihkan pesanan, kepemilikan, dan saldo demo.",
 "Reset account": "Atur ulang akun",
 "Search Stocks": "Cari saham",
 "Research Desk": "Meja riset",
 "Fast Order": "Transaksi cepat",
 "Account management": "Kelola akun",
 "Demo portfolio": "Portofolio demo",
 "Regular account": "Akun reguler",
 "Running stocks": "Saham berjalan",
 "Trending Stocks": "Saham tren",
 "My Portfolio": "Portofolio Saya",
 "Orders & history": "Pesanan & riwayat",
 "History": "Riwayat",
 "Performance": "Kinerja",
 "Projected settlement cash": "Proyeksi saldo penyelesaian",
 "Portfolio Scenario": "Skenario portofolio",
 "Hide portfolio values": "Sembunyikan nilai portofolio",
 "Show portfolio values": "Tampilkan nilai portofolio",
 "All Assets": "Semua aset",
 "Stocks": "Saham",
 "Stocks Only": "Hanya saham",
 "Bonds": "Obligasi",
 "Mutual Funds": "Reksa dana",
 "Bonds & Mutual Funds Only": "Hanya obligasi & reksa dana",
 "Empty Portfolio": "Portofolio kosong",
 "Portfolio Value": "Nilai portofolio",
 "Total Investment": "Total investasi",
 "Unrealized P&L": "Laba/rugi belum terealisasi",
 "Available Cash": "Dana tersedia",
 "Holdings": "Kepemilikan",
 "Market Value": "Nilai pasar",
 "Investment": "Investasi",
 "Realized P&L": "Laba/rugi terealisasi",
 "Portfolio allocation": "Alokasi portofolio",
 "Recent executions": "Transaksi terbaru",
 "Account activity": "Aktivitas akun",
 "Order List": "Daftar pesanan",
 "Orders": "Pesanan",
 "Executions": "Transaksi",
 "Exercise": "Pelaksanaan",
 "New order": "Pesanan baru",
 "Filter": "Filter",
 "Withdraw selected": "Tarik yang dipilih",
 "Buy": "Beli",
 "Sell": "Jual",
 "Amend": "Ubah",
 "Withdraw": "Tarik",
 "Save": "Simpan",
 "Cancel": "Batal",
 "Reset filters": "Atur ulang filter",
 "Stocks & Rankings": "Saham & Peringkat",
 "Trending": "Tren",
 "Movers": "Penggerak pasar",
 "Rights, Warrants & ETFs": "HMETD, Waran & ETF",
 "Calendar": "Kalender",
 "Today": "Hari ini",
 "Economic": "Ekonomi",
 "Dividend": "Dividen",
 "World Market Data": "Data Pasar Global",
 "Market Overview": "Ringkasan pasar",
 "Running Trade": "Transaksi berjalan",
 "Orderbook": "Buku pesanan",
 "Order Queue": "Antrean pesanan",
 "Done Details": "Detail transaksi",
 "Trade Book": "Buku transaksi",
};
const englishTradingTerms = new Set("Buy|Sell|Amend|Withdraw|Withdraw selected|Trades|Trade|Trading|Fast Order|Order|Orders|Order List|Order Queue|Orderbook|Order Type|Order ID|Order ticket|Bid|Offer|Bid Vol|Offer Vol|Lot|Qty|Price|Last|Last Price|Avg|Avg. price|Avg price|Balance lot|Trading Limit|Day Trade|Call Warrant|Put Warrant|Warrant|Right Issue|ETF|Market Running Trade|Broker Summary|Broker Flow|Broker Distribution|Inventory Analysis|Top Buy|Top Sell|Limit|Market Order|Limit Order|Limit If Touched|Fill and Kill (FAK)|Trade Book|Done Details|Running Trade|Executions|Exercise|Recent executions|Trade Summary|Unrealized P&L|Realized P&L|Net Amount|Available Cash|Trading Balance|Market Value|Market value|Holdings|Portfolio Value|Total Investment|Portfolio allocation|Portfolio Allocation|Open|Done|Filled|Partial|Amended|Withdrawn|Rejected|Suspended|Unsuspended|Volume|Freq|Value|High|Low|Prev|Prev. close".split("|"));
const uiText = label => state.language === "id" && !englishTradingTerms.has(label) ? window.MAPSTranslations?.get(label) ?? (Object.hasOwn(indonesianUI,label) ? indonesianUI[label] : label) : label;
const app=document.querySelector('#app'), overlay=document.querySelector('#overlay');
const stock=(code=state.stock)=>stocks.find(s=>s.code===code)||stocks[0];
const fmt=(v,d=0)=>v===null||v===undefined||!Number.isFinite(Number(v))?'—':Number(v).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const money=v=>'Rp'+fmt(v);
const fmtTradePrice=v=>fmt(v,Number.isInteger(v)?0:2);
const pct=s=>(s.price-s.prev)/s.prev*100;
const signed=v=>(v>=0?'+':'')+fmt(v,2)+'%';
const unrealizedPnl=(value,returnPct,emphasize=true)=>{
 const currency=(value<0?'-':value>0?'+':'')+'Rp';
 const amount=fmt(Math.abs(value)), percent=`(${signed(returnPct)})`;
 return emphasize
  ? `<span class="pnl-unit">${currency}</span><span class="pnl-amount">${amount}</span> <span class="pnl-percent">${percent}</span>`
  : `${currency}${amount} ${percent}`;
};
const cls=v=>v>=0?'up':'down';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(name)=>`<i data-lucide="${name}" aria-hidden="true"></i>`;
const ib=(name,action,title,extra='')=>`<button class="icon-btn" data-action="${action}" aria-label="${title}" title="${title}" ${extra}>${icon(name)}</button>`;
const changeText=s=>`<span class="${cls(pct(s))}">${signed(pct(s))}</span>`;
const orderStatus=s=>({Partial:'Open',Filled:'Done'}[s]||s);
const status=(s,label=orderStatus(s))=>`<span class="status ${s}">${label}</span>`;
const detailLine=(a,b)=>`<div><span>${a}</span><span>${b}</span></div>`;
const holding=(code=state.stock)=>state.holdings.find(h=>h.code===code);
const available=(code=state.stock)=>Math.max(0,Math.round(MAPSDemoTrading.available(state,code)*100)/100);
const reserved=()=>MAPSDemoTrading.reserved(state);
const buyingPower=()=>Math.max(0,state.cash-reserved());
// Fixed fictional identity for demo-only fields absent from the account model.
const demoAccount=Object.freeze({name:'Demo portfolio',clientId:'DEMO-0001',email:'demo.portfolio@maps.example',type:'Regular account',status:'Active'});
function accountOverview(){return `<div class="modal-summary"><h3>Regular account</h3><p class="tiny muted">Design preview · browser-local account</p></div><div class="modal-details">${detailLine('Cash',money(state.cash))}${detailLine('Reserved buy value',money(reserved()))}${detailLine('Buying power',money(buyingPower()))}</div><div class="notice">No credentials or real financial account are connected.</div>`}
function persist(){try{localStorage.setItem('maps-studio-v1',JSON.stringify({sideMenuOrder:state.sideMenuOrder,reloadToSideMenuHome:state.reloadToSideMenuHome,sidebarCollapsed:state.sidebarCollapsed,trending:state.trending,language:state.language,theme:state.theme,orders:state.orders,holdings:state.holdings,instrumentDemoSeeded:true,exercises:state.exercises,cash:state.cash,executions:state.executions,realized:state.realized,layout:state.layout,compact:state.compact,conditional:state.conditional}))}catch{toast('Browser storage is unavailable. Changes last for this session.')}}
function toast(msg){const el=document.querySelector('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>el.classList.remove('show'),3600)}
function icons() {
 if (!window.lucide) return;
 const registry = window.mapsIconRegistry ||= {...lucide.icons, LayoutGridPlus: lucide.icons.Grid2X2Plus};
 lucide.createIcons({icons: registry, attrs: {'stroke-width': 1.7}});
 MAPSMaterialSharp(state.page);
}
function closeModal(){overlay.innerHTML='';document.removeEventListener('keydown',trapFocus);if(window.lastFocus?.isConnected)window.lastFocus.focus({preventScroll:true})}
function trapFocus(e){if(e.key==='Escape'){closeModal();return}if(e.key!=='Tab')return;const els=[...overlay.querySelectorAll('button,input,select,a[href],[tabindex="0"]')].filter(x=>!x.disabled&&!x.closest('[inert]')&&x.getClientRects().length);if(!els.length)return;const first=els[0],last=els[els.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}
function modal(title,body,actions='',wide=false){window.lastFocus=document.activeElement;overlay.innerHTML=`<div class="modal-backdrop"><section class="modal ${wide?'wide':''}" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header class="modal-header"><h2 id="modal-title">${title}</h2>${ib('x','close',uiText('Close dialog'))}</header><div class="modal-body">${body}</div>${actions?`<footer class="modal-actions">${actions}</footer>`:''}</section></div>`;icons();overlay.querySelector('input,button,select')?.focus();document.addEventListener('keydown',trapFocus);bindChart()}
function btn(label,action,c='primary',extra=''){return `<button class="btn ${c}" data-action="${action}" ${extra}>${uiText(label)}</button>`}
function railLogoContent(){return `<span class="rail-wordmark"><img src="assets/maps-logo.png" alt="MAPS" width="63" height="21"></span><span class="rail-toggle-icon" aria-hidden="true">${icon(state.sidebarCollapsed?'panel-left-open':'panel-left-close')}</span>`}
function nav(){return `<aside class="rail"><button class="rail-logo" data-action="toggle-sidebar" aria-label="${state.sidebarCollapsed?'Expand':'Collapse'} side menu" aria-expanded="${!state.sidebarCollapsed}" aria-controls="main-navigation" title="${state.sidebarCollapsed?'Expand':'Collapse'} side menu">${railLogoContent()}</button><nav class="rail-nav" id="main-navigation" aria-label="Main navigation">${state.sideMenuOrder.map(p=>{const [i,l]=sideMenuPages.get(p);return `<button class="nav-item ${state.page===p?'active':''}" data-page="${p}" aria-label="${l}" title="${l}" ${state.page===p?'aria-current="page"':''}>${icon(i)}<span>${l}</span></button>`}).join('')}</nav><div class="rail-bottom"><button class="nav-item ${state.page==='guide'?'active':''}" data-action="docs" aria-label="Learning Center" title="Learning Center" ${state.page==='guide'?'aria-current="page"':''}>${icon('book-open')}<span>Learning Center</span></button><button class="nav-item ${state.page==='settings'?'active':''}" data-page="settings" aria-label="Settings" title="Settings">${icon('settings-2')}<span>Settings</span></button><button class="nav-item" data-action="theme" aria-label="Switch to ${state.theme==='dark'?'light':'dark'} mode">${icon(state.theme==='dark'?'sun':'moon')}<span>${state.theme==='dark'?'Light':'Dark'}</span></button></div></aside>`}

function openHomePage(){
 const home=state.sideMenuOrder[0];
 if(home==='watchlist'){window.MAPSStockDetail?.open(undefined,true);return}
 history.replaceState({mapsPage:home},'',location.pathname+location.search);
 state.page=home;
 state.selected.clear();
 render();
}
function magnitude(v){if(v===null||v===undefined||v==='—')return -Infinity;let n=parseFloat(v.replace(',',''));return n*(v.endsWith('T')?1e12:v.endsWith('B')?1e9:v.endsWith('M')?1e6:1)}

function trendingStrip(){
 const mode=state.trending,hidden=mode==='Hide',global=['Indices','Commodities'].includes(mode);
 let rows=stocks.slice();
 if(mode==='Top Gainers')rows=rows.filter(s=>pct(s)>0).sort((a,b)=>pct(b)-pct(a));
 else if(mode==='Top Losers')rows=rows.filter(s=>pct(s)<0).sort((a,b)=>pct(a)-pct(b));
 else if(mode==='Top Value')rows=rows.filter(s=>s.valueRaw!==null).sort((a,b)=>magnitude(b.value)-magnitude(a.value));
 else if(mode==='Top Volume')rows=rows.filter(s=>s.volumeRaw!==null).sort((a,b)=>magnitude(b.volume)-magnitude(a.volume));
 rows=rows.slice(0,20);
 const stocksHtml=(dup)=>rows.map(s=>`<button class="trending-stock" data-open-stock="${s.code}" ${dup?'tabindex="-1"':''}><strong>${s.code}</strong><span data-live-px="${s.code}">${fmt(s.price)}</span>${changeText(s)}</button>`).join('');
 const snapshot=window.MAPS_GLOBAL_MARKETS;
 const indonesia=[
  {name:'LQ45',ticker:'IDX:LQ45',value:788.46,prevClose:782.72,sample:true},
  {name:'IDX30',ticker:'IDX:IDX30',value:414.62,prevClose:412.88,sample:true},
  {name:'IDX80',ticker:'IDX:IDX80',value:123.41,prevClose:123.78,sample:true},
  {name:'Jakarta Islamic Index',ticker:'IDX:JII',value:513.16,prevClose:510.32,sample:true}
 ];
 const indices=snapshot?.indices||[];
 const local=indices.filter(q=>q.region==='Indonesia');
 const quotes=mode==='Indices'?[...local,...indonesia.filter(q=>!local.some(item=>item.ticker===q.ticker)),...indices.filter(q=>q.region!=='Indonesia')]:snapshot?.commodities;
 const globalHtml=()=>quotes?.map(q=>{const idx=mode==='Indices',name=q.ticker==='IDX:COMPOSITE'?'IHSG':q.name,base=idx?q.value:q.price,key=q.ticker==='IDX:COMPOSITE'?'ihsg':'gl:'+q.ticker;return `<span class="trending-stock"${q.sample?` title="${uiText('Simulated index quote')}"`:''}><strong>${esc(name)}</strong><span class="hub-num" data-mk-global-quote="${esc(key)}" data-base="${base}" data-prev="${q.prevClose}" data-dp="2"><strong>${fmt(base,2)}</strong><small class="${cls(base-q.prevClose)}">${signed((base/q.prevClose-1)*100)}</small></span></span>`}).join('')||'';
 const cards=duplicate=>(global?globalHtml():stocksHtml(duplicate))||'<span class="ranking-unavailable">No quotes available.</span>';
 const options=['Top Gainers','Top Losers','Top Value','Top Volume','Indices','Commodities','Hide'];
 return `<div class="market-strip trending-strip ${hidden?'is-hidden':''}"><div class="trending-control"><span class="trending-title">${icon('activity')}Market Ticker</span><select id="trending-select" aria-label="Market Ticker">${options.map(t=>`<option value="${t}" ${mode===t?'selected':''}>${uiText(t)}</option>`).join('')}</select></div>${hidden?'':`<div class="trending-tickers" aria-label="${mode}"><div class="ticker-track"><div class="ticker-group">${cards(false)}</div><div class="ticker-group" aria-hidden="true">${cards(true)}</div></div></div>`}<div id="footer-market-session">${footerSession()}</div></div>`;
}
const globalSearchLabel='Search Stocks';
const globalSearchRecentKey='maps-global-stock-recent-v1';
function headerSearchTrigger(){
 return `<button type="button" class="header-stock-search" data-action="search" aria-label="${esc(uiText(globalSearchLabel))}" aria-haspopup="listbox" aria-expanded="false">${icon('search')}<span>${uiText('Search')}</span></button>`;
}
function openGlobalSearch(){
 const slot=app.querySelector('[data-global-search-slot]');
 if(!slot){if(state.page==='watchlist')window.MAPSStockDetail?.searchStock();return}
 const input=slot.querySelector('input');
 if(input){input.focus();return;}
 if(overlay.innerHTML)closeModal();
 MAPSStockPicker.open({
  slot,inputId:'symbol-search',label:uiText(globalSearchLabel),placeholder:uiText('Search'),
  caption:'Global search',emptyRecent:'No recent stock searches.',getCode:()=>'',
  getRecent:()=>{
   try{const recent=JSON.parse(localStorage.getItem(globalSearchRecentKey));return Array.isArray(recent)?MAPSInstruments.normalizeCodes(recent):[]}
   catch{return []}
  },
  setRecent:codes=>{try{localStorage.setItem(globalSearchRecentKey,JSON.stringify(codes))}catch{}},
  restore:headerSearchTrigger,
  onSelect:(code,remember)=>{
   remember();
   slot.dispatchEvent(new Event('maps-global-stock-selected',{bubbles:true}));
   if(window.MAPSStockDetail)MAPSStockDetail.open(code);else selectStock(code);
  }
 });
 slot.dispatchEvent(new Event('maps-global-stock-opened',{bubbles:true}));
}
function topbarContent(){
 if(state.page==='watchlist'&&window.MAPSStockDetail)return MAPSStockDetail.topbar();
 return `<div class="header-search"><div data-global-search-slot>${headerSearchTrigger()}</div></div>${state.page==='markets'?window.MAPSMarkets?.topbarActions()||'':''}`;
}
function headerOrderCode(){return state.page==='watchlist'?window.MAPSStockDetail?.activeCode:state.page==='trading'?window.MAPSWidgets?.activeBookCode?.()||state.stock:state.stock}
function shell(){return `<div class="app-shell ${state.sidebarCollapsed?'sidebar-collapsed':''}">${nav()}<div class="main-shell"><header class="topbar${state.page==='watchlist'?' topbar-stock':' topbar-workspace'}">${topbarContent()}<div class="top-actions"><div class="header-orders" role="group" aria-label="Order shortcuts"><button class="btn small buy" data-action="portfolio-buy" data-code="${esc(headerOrderCode()||'')}">Buy</button><button class="btn small sell" data-action="portfolio-sell" data-code="${esc(headerOrderCode()||'')}">Sell</button><button class="btn small orange" data-action="fast-trade" aria-label="Fast Order" title="Fast Order" data-code="${esc(headerOrderCode()||'')}"><span class="header-fast-icon">${icon('zap')}</span><span class="header-fast-label">Fast Order</span></button></div><button class="account-trigger" id="account-trigger" data-action="account" aria-label="${uiText('Account management')}" aria-expanded="false" aria-controls="account-dropdown"><span class="avatar">D</span><span class="account-text"><strong>${uiText(demoAccount.name)}</strong>${uiText(demoAccount.type)}</span>${icon('chevron-down')}</button></div></header><main id="workspace" aria-label="${uiText(sideMenuPages.get(state.page)?.[1]||'MAPS')}" tabindex="-1">${page()}</main><footer class="market-footer" aria-label="${uiText('Running stocks')}">${trendingStrip()}</footer></div></div>`}
let workspaceTabsObserver;
function bindWorkspaceTabOverflow(scroller){
 workspaceTabsObserver?.disconnect();
 if(!scroller)return;
 const nav=scroller.parentElement,list=scroller.firstElementChild;
 const overflow=nav.querySelector('.wm-tab-overflow'),newTab=nav.querySelector('.wm-new-tab');
 const popover=nav.querySelector('.wm-tab-popover');
 const gap=parseFloat(getComputedStyle(nav).columnGap)||0;
 const clippedTabs=()=>{
  const bounds=scroller.getBoundingClientRect();
  return [...list.children].filter(tab=>{
   const item=tab.getBoundingClientRect();
   return item.left<bounds.left-1||item.right>bounds.right+1;
  });
 };
 function sync(){
  overflow.hidden=list.offsetWidth+newTab.offsetWidth+gap<=nav.clientWidth+1;
  if(overflow.hidden){if(popover.matches(':popover-open'))popover.hidePopover();return}
  const count=clippedTabs().length;
  overflow.firstElementChild.textContent='+'+count;
  overflow.setAttribute('aria-label',`More workspace tabs (${count})`);
 }
 function keepActiveInView(){
  sync();
  const active=list.querySelector('.workspace-tab.active');
  if(!active)return;
  const item=active.getBoundingClientRect(),bounds=scroller.getBoundingClientRect();
  if(item.left<bounds.left||item.width>bounds.width)scroller.scrollLeft+=item.left-bounds.left;
  else if(item.right>bounds.right)scroller.scrollLeft+=item.right-bounds.right;
 }
 overflow.addEventListener('click',()=>{
  if(popover.matches(':popover-open')){popover.hidePopover();return}
  popover.replaceChildren(...clippedTabs().map(tab=>{
   const source=tab.querySelector('[data-wm-open]');
   const option=document.createElement('button');
   option.type='button';
   option.dataset.wmOpen=source.dataset.wmOpen;
   option.textContent=source.getAttribute('aria-label');
   return option;
  }));
  popover.showPopover();
  const item=overflow.getBoundingClientRect();
  popover.style.top=item.bottom+4+'px';
  popover.style.left=Math.max(8,Math.min(item.left,innerWidth-popover.offsetWidth-8))+'px';
  popover.querySelector('button')?.focus({preventScroll:true});
 });
 popover.addEventListener('toggle',()=>overflow.setAttribute('aria-expanded',String(popover.matches(':popover-open'))));
 scroller.addEventListener('scroll',sync,{passive:true});
 workspaceTabsObserver=new ResizeObserver(keepActiveInView);
 workspaceTabsObserver.observe(nav);
 workspaceTabsObserver.observe(list);
 keepActiveInView();
}
function render(){
 window.MAPSResearch?.clearRoute();
 window.MAPSNews?.beforeRender();
 const previous=document.getElementById('workspace'),canvas=previous?.querySelector('[data-workspace-id]');
 const tabScroll=app.querySelector('.wm-tab-scroll');
 const panelScrollBody=panel=>panel.querySelector('.orderbook .book-rows')||panel.querySelector('.wm-widget-body');
 const scroll=canvas?{id:canvas.dataset.workspaceId,top:previous.scrollTop,left:previous.scrollLeft,panels:[...canvas.querySelectorAll('[data-widget-id]')].map(el=>[el.dataset.widgetId,panelScrollBody(el)?.scrollTop||0])}:null;
 window.MAPSTradingView?.beforeRender();
 document.documentElement.lang=state.language;document.body.dataset.theme=state.theme;app.innerHTML=shell();
 const header=app.querySelector('.topbar-workspace');
 if(header&&window.MAPSWidgets){
  const search=header.querySelector('.header-search');
  const strip=app.querySelector('#workspace .workspace-tabs');
  if(strip)search.after(strip);else search.insertAdjacentHTML('afterend',MAPSWidgets.guideTabs());
 }
 icons();bindChart();
 if(window.MAPSWidgets)MAPSWidgets.afterRender();if(window.MAPSGuide)MAPSGuide.afterRender();
 window.MAPSTradingView?.afterRender();window.MAPSStockDetail?.afterRender();
 window.MAPSResearch?.afterRender();
 window.MAPSNews?.afterRender();
 const next=document.getElementById('workspace');
 const nextTabs=app.querySelector('.wm-tab-scroll');
 if(nextTabs)nextTabs.scrollLeft=tabScroll?.scrollLeft||0;
 bindWorkspaceTabOverflow(nextTabs);
 if(scroll&&next.querySelector('[data-workspace-id]')?.dataset.workspaceId===scroll.id){
  next.scrollTo({top:scroll.top,left:scroll.left,behavior:'instant'});
  for(const [id,top] of scroll.panels){const panel=next.querySelector(`[data-widget-id="${id}"]`);const body=panel&&panelScrollBody(panel);if(body)body.scrollTop=top}
 }
}
function sessionInfo(date=new Date()){const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',weekday:'short',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(date).map(p=>[p.type,p.value]));const sec=Number(parts.hour)*3600+Number(parts.minute)*60+Number(parts.second),fri=parts.weekday==='Fri',weekend=['Sat','Sun'].includes(parts.weekday),breakAt=fri?41400:43200,resume=fri?50400:48600;let label='Session Closed',phase='Outside trading hours',next='Next weekday · 08:45 WIB',tone='closed';if(!weekend){if(sec<31500)next='Pre-open · 08:45 WIB';else if(sec<32400){label='Session Open';phase='Pre-opening';next='Session I · 09:00 WIB';tone='open'}else if(sec<breakAt){label='Session Open';phase='Session I';next='Break · '+(fri?'11:30':'12:00')+' WIB';tone='open'}else if(sec<resume){label='Session Break';phase='Midday break';next='Resumes · '+(fri?'14:00':'13:30')+' WIB';tone='break'}else if(sec<57000){label='Session Open';phase='Session II';next='Pre-close · 15:50 WIB';tone='open'}else if(sec<57720){label='Session Open';phase='Closing auction';next='Post-close · 16:02 WIB';tone='open'}else if(sec<58500){label='Session Open';phase='Post-closing';next='Closes · 16:15 WIB';tone='open'}}return {label,phase,next,tone,clock:parts.hour+':'+parts.minute+':'+parts.second+' WIB',weekday:parts.weekday}}
function footerSessionInfo(date=new Date()){
 const q=sessionInfo(date),parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(date).map(p=>[p.type,p.value]));
 const wall=new Date(Date.UTC(+parts.year,+parts.month-1,+parts.day,+parts.hour,+parts.minute,+parts.second)),target=new Date(wall),sec=wall.getUTCHours()*3600+wall.getUTCMinutes()*60+wall.getUTCSeconds(),fri=q.weekday==='Fri';
 let event='The market will reopen in';
 if(q.tone==='break')target.setUTCHours(fri?14:13,fri?0:30,0,0);
 else if(q.tone==='open'){event='Next session change in';const next=sec<32400?32400:sec<(fri?41400:43200)?(fri?41400:43200):sec<57000?57000:sec<57720?57720:58500;target.setUTCHours(0,0,next,0)}
 else{target.setUTCHours(8,45,0,0);if(target<=wall)target.setUTCDate(target.getUTCDate()+1);while([0,6].includes(target.getUTCDay()))target.setUTCDate(target.getUTCDate()+1)}
 const remaining=Math.max(0,Math.floor((target-wall)/1000)),countdown=[Math.floor(remaining/3600),Math.floor(remaining/60)%60,remaining%60].map(n=>String(n).padStart(2,'0')).join(':');
 const stamp=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',month:'short',day:'2-digit',year:'numeric'}).format(date);
 const status=q.phase==='Pre-opening'?'pre-open':q.tone;
 const short={'pre-open':'Pre-open',open:'Open',break:'Break',closed:'Closed'}[status];
 return {...q,status,short,event,countdown,stamp,clock:q.clock.replace(' WIB','')};
}
function footerSession(q=footerSessionInfo()){
 return `<div class="footer-session" data-session-status="${q.status}"><button class="footer-session-trigger" data-action="market-hours" aria-describedby="footer-session-details" aria-label="Market ${q.short}. Jakarta time. View market schedule"><span class="footer-session-dot" aria-hidden="true"></span><time data-footer-clock>${q.clock}</time></button><div class="footer-session-popover" id="footer-session-details" role="tooltip"><strong>Market ${q.short}</strong><p>${q.event} <span data-footer-countdown>${q.countdown}</span></p><div>Jakarta (GMT +7) <span data-footer-date>${q.stamp}</span> <time data-footer-clock>${q.clock}</time></div></div></div>`;
}
function updateFooterSession(){const host=document.querySelector('#footer-market-session');if(!host)return;const q=footerSessionInfo();if(host.firstElementChild?.dataset.sessionStatus!==q.status){const focused=host.contains(document.activeElement);host.innerHTML=footerSession(q);if(focused)host.querySelector('.footer-session-trigger').focus({preventScroll:true});return}host.querySelectorAll('[data-footer-clock]').forEach(el=>el.textContent=q.clock);host.querySelector('[data-footer-countdown]').textContent=q.countdown;host.querySelector('[data-footer-date]').textContent=q.stamp}
function legacyWorkspaceBar(title='Trading workspace'){return `<div class="workspace-bar"><div class="workspace-title"><h1>${title}</h1></div><div class="workspace-actions"><button class="btn layout-btn" data-action="layout">${icon('layout-template')}${state.layout}${icon('chevron-down')}</button><button class="btn" data-action="customize">${icon('sliders-horizontal')}<span>Customize</span></button></div></div>`}
function page(){if(state.page==='watchlist'&&window.MAPSStockDetail)return MAPSStockDetail.page();if(state.page==='layouts'||state.page==='matrix')state.page='trading';if(state.page==='trading')return trading();if(state.page==='portfolio')return portfolio();if(state.page==='screener')return screener();if(state.page==='research')return research();if(state.page==='news')return MAPSNews.page();if(state.page==='markets'&&window.MAPSMarkets)return MAPSMarkets.page();if(state.page==='broker'&&window.MAPSBroker)return MAPSBroker.page();if(state.page==='stream'&&window.MAPSCommunity)return MAPSCommunity.stream();if(state.page==='chat'&&window.MAPSCommunity)return MAPSCommunity.chat();if(state.page==='eipo'&&window.MAPSEipo)return MAPSEipo.page();if(state.page==='guide')return MAPSGuide.page();return settings()}
function trading(){if(window.MAPSWidgets)return MAPSWidgets.workspace();return `${legacyWorkspaceBar()}<div class="workspace-content"><div class="trade-grid ${state.layout==='Focus'?'focus':''}">${state.layout!=='Focus'?watchlist():''}${quote()}<div class="book-ticket">${orderbook()}${ticket()}</div>${orderPanel()}</div></div>`}
function watchlist(){if(window.MAPSWatchlists)return MAPSWatchlists.panel();let list=state.watchlist==='Banks'?stocks.filter(s=>s.sector==='Banking'):state.watchlist==='Top movers'?[...stocks].sort((a,b)=>pct(b)-pct(a)).slice(0,20):stocks.filter(s=>(window.MAPSDiscovery?.watchCodes()||stocks.slice(0,8).map(s=>s.code)).includes(s.code));return `<section class="panel watchlist"><div class="panel-header"><h2 class="panel-title">Watchlist</h2><div class="flex">${ib('plus','add-stock','Add stock to watchlist')}</div></div><div class="watch-controls"><select id="watchlist-select" aria-label="Watchlist">${['My watchlist','Banks','Top movers'].map(x=>`<option ${state.watchlist===x?'selected':''}>${x}</option>`).join('')}</select></div><div class="watch-labels"><span>Symbol</span><span>Last</span><span>Change</span></div><div class="watch-rows">${list.map(s=>`<button class="stock-row ${state.stock===s.code?'active':''}" data-stock="${s.code}" aria-label="Select ${s.code}, ${s.name}"><span class="stock-code"><strong>${s.code}</strong></span><span>${fmt(s.price)}</span>${changeText(s)}</button>`).join('')}</div><div class="watch-foot"><div class="between"><span class="tiny muted">Market breadth · sample</span><span class="tiny">532 stocks</span></div><div class="buy-sell-ratio" style="margin:12px 0 7px"><span style="width:63%"></span></div><div class="between tiny"><span class="up">↑ 336 advancing</span><span class="down">↓ 196 declining</span></div><div class="mini-news"><div class="between"><span class="muted">ON YOUR RADAR</span>${icon('arrow-up-right')}</div><p>Banking sector leads the morning session</p><small>Illustrative market brief · 10:30</small></div></div></section>`}
function quote(){const s=stock();return `<section class="panel quote-panel" style="${state.layout==='Focus'?'grid-column:1':''}"><div class="quote-header"><div><div class="symbol-name"><span class="stock-monogram${window.MAPSLogos?.has(s.code)?' has-logo':''}">${s.code.slice(0,2)}${window.MAPSLogos?.img(s.code)||''}</span><div><div class="flex"><h2>${s.code}</h2><span class="tag">IDX</span></div></div></div><div class="quote-price"><strong>${fmt(s.price)}</strong><span class="${cls(pct(s))}">${s.price>=s.prev?'+':''}${fmt(s.price-s.prev)} (${signed(pct(s))})</span></div></div><dl class="quote-stats"><div><dt>Open</dt><dd>${fmt(s.open)}</dd></div><div><dt>High</dt><dd>${fmt(s.high)}</dd></div><div><dt>Low</dt><dd>${fmt(s.low)}</dd></div><div><dt>Volume</dt><dd>${s.volume}</dd></div><div><dt>Value</dt><dd>${s.value}</dd></div><div><dt>Prev. close</dt><dd>${fmt(s.prev)}</dd></div></dl></div><div class="tabs" role="tablist" aria-label="Stock information">${['Chart','Overview','Financials','News'].map(t=>`<button role="tab" aria-selected="${state.quoteTab===t}" class="${state.quoteTab===t?'active':''}" data-quote-tab="${t}">${t}</button>`).join('')}<div class="grow"></div><div class="mobile-context"><select id="mobile-symbol" aria-label="Selected stock">${stocks.map(x=>`<option ${state.stock===x.code?'selected':''}>${x.code}</option>`).join('')}</select></div>${ib(state.pinned?'pin-off':'pin','pin',state.pinned?'Unpin symbol':'Pin symbol')}</div>${state.quoteTab==='Chart'?`<div class="chart-tools">${['1D','1W','1M','3M','1Y'].map(f=>`<button class="${state.frame===f?'active':''}" data-frame="${f}">${f}</button>`).join('')}<span class="split"></span><button data-action="chart-mode" aria-label="Change chart type">${icon(state.chartMode==='Candles'?'chart-candlestick':'chart-line')}</button><button data-action="indicators" class="flex">${icon('chart-no-axes-combined')}<span>Indicators</span></button><div class="grow"></div>${ib('expand','expand-chart','Expand chart')}</div><div class="chart-wrap"><div class="chart-legend"><span style="color:var(--orange)">${state.ma?'MA 20':'Price'} ${fmt(series(s,({'1D':200,'1W':220,'1M':240,'3M':260,'1Y':280})[state.frame]||200).slice(-20).reduce((a,v)=>a+v.c,0)/20,0)}</span>${state.volume?'<span class="muted">Volume</span>':''}</div>${chart(s)}<div class="chart-crosshair"></div></div>`:stockTab(s)}</section>`}
function series(s,n=52){const vals=[];let close=s.price*.972;for(let j=0;j<n;j++){let move=(Math.sin(j*.83+s.code.charCodeAt(2))*.0028+Math.cos(j*.37)*.0017+.00065)*s.price;let open=close;close=open+move;vals.push({o:open,c:close,h:Math.max(open,close)+s.price*(.0005+Math.abs(Math.sin(j))*0.0016),l:Math.min(open,close)-s.price*(.0005+Math.abs(Math.cos(j))*0.0013),v:8+Math.abs(Math.sin(j*.63))*26+(j%11===0?24:0)})}const adjust=s.price-vals[n-1].c;return vals.map(v=>({...v,o:v.o+adjust,c:v.c+adjust,h:v.h+adjust,l:v.l+adjust}))}
function chart(s,large=false,width=800,height=large?460:310,frame=state.frame){const W=Math.max(220,Math.round(width)),H=Math.max(160,Math.round(height)),left=25,right=60,top=32,bottom=34,vol=state.volume?46:0;const history=series(s,({ '1D':200,'1W':220,'1M':240,'3M':260,'1Y':280 })[frame]||200),count=Math.min(history.length,Math.max(18,Math.floor((W-left-right)/11))),data=history.slice(-count);const lo=Math.min(...data.map(x=>x.l))*.997,hi=Math.max(...data.map(x=>x.h))*1.003;const h=H-top-bottom-vol,y=v=>top+(hi-v)/(hi-lo)*h;const dx=(W-left-right)/data.length,x=i=>left+dx*(i+.5);let body='';for(let j=0;j<5;j++){let v=hi-(hi-lo)*j/4;body+=`<line x1="${left}" y1="${y(v)}" x2="${W-right}" y2="${y(v)}" stroke="var(--grid)"/><text x="${W-right+9}" y="${y(v)+3}" fill="var(--secondary)" font-size="9">${fmt(Math.round(v/5)*5)}</text>`}for(let j=0;j<5;j++){let xx=left+j*(W-left-right)/4;body+=`<line x1="${xx}" y1="${top}" x2="${xx}" y2="${H-bottom}" stroke="var(--grid)"/><text x="${xx}" y="${H-13}" fill="var(--secondary)" font-size="9">${frame==='1D'?['09:00','09:30','10:00','10:30','11:00'][j]:['01','07','14','21','28'][j]}</text>`}let line='';data.forEach((v,j)=>{const color=v.c>=v.o?'var(--up)':'var(--down)',xx=x(j);if(state.chartMode==='Candles')body+=`<line x1="${xx}" y1="${y(v.h)}" x2="${xx}" y2="${y(v.l)}" stroke="${color}"/><rect x="${xx-dx*.27}" y="${y(Math.max(v.o,v.c))}" width="${dx*.54}" height="${Math.max(1.5,Math.abs(y(v.o)-y(v.c)))}" fill="${color}" rx=".4"/>`;line+=(j?'L':'M')+xx+','+y(v.c)+' ';if(state.volume)body+=`<rect x="${xx-dx*.27}" y="${H-bottom-v.v*.7}" width="${dx*.54}" height="${v.v*.7}" fill="${color}" opacity=".45"/>`});if(state.chartMode==='Line')body+=`<path d="${line}" fill="none" stroke="var(--up)" stroke-width="2"/>`;if(state.ma){let ma='';data.forEach((v,j)=>{let avg=data.slice(Math.max(0,j-19),j+1).reduce((a,z)=>a+z.c,0)/Math.min(j+1,20);ma+=(j?'L':'M')+x(j)+','+y(avg)+' '});body+=`<path d="${ma}" fill="none" stroke="var(--orange)" stroke-width="1.3" opacity=".85"/>`}body+=`<line x1="${left}" x2="${W-right}" y1="${y(s.price)}" y2="${y(s.price)}" stroke="var(--up)" stroke-dasharray="3 4" opacity=".6"/><rect x="${W-right}" y="${y(s.price)-9}" width="52" height="18" rx="3" fill="var(--up)"/><text x="${W-right+26}" y="${y(s.price)+3}" fill="#19191a" text-anchor="middle" font-size="10">${fmt(s.price)}</text>`;return `<svg class="price-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" data-symbol="${s.code}" data-large="${large}" data-frame="${frame}" role="img" aria-label="${s.code} illustrative ${frame} price chart with price and time axes">${body}</svg>`}
var chartResizeObserver;
function bindChart(){chartResizeObserver?.disconnect();chartResizeObserver=new ResizeObserver(entries=>{for(const entry of entries){const w=entry.target,svg=w.querySelector('.price-chart');if(!svg)continue;const box=w.getBoundingClientRect(),style=getComputedStyle(w),width=box.width-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight),height=box.height-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);if(width<1||height<1)continue;const old=svg.viewBox.baseVal;if(Math.abs(old.width-width)<1&&Math.abs(old.height-height)<1)continue;svg.outerHTML=chart(stock(svg.dataset.symbol),svg.dataset.large==='true',width,height,svg.dataset.frame)}});document.querySelectorAll('.chart-wrap').forEach(w=>{chartResizeObserver.observe(w);w.onpointermove=e=>{const t=w.querySelector('.chart-crosshair'),svg=w.querySelector('.price-chart');if(!t||!svg)return;const rect=svg.getBoundingClientRect(),ratio=Math.max(0,Math.min(1,(e.clientX-rect.left-25)/Math.max(1,rect.width-85))),s=stock(svg.dataset.symbol),history=series(s,({'1D':200,'1W':220,'1M':240,'3M':260,'1Y':280})[svg.dataset.frame||state.frame]||200),count=Math.min(history.length,Math.max(18,Math.floor((rect.width-85)/11))),data=history.slice(-count),v=data[Math.min(data.length-1,Math.floor(ratio*data.length))];t.textContent=`${s.code} · O ${fmt(v.o,0)} H ${fmt(v.h,0)} L ${fmt(v.l,0)} C ${fmt(v.c,0)}`;t.style.display='block'};w.onpointerleave=()=>{const t=w.querySelector('.chart-crosshair');if(t)t.style.display='none'}})}
function stockTab(s){if(state.quoteTab==='Overview')return `<div class="stock-info-tab"><div class="between"><h3>Company overview</h3><span class="tag">${s.sector}</span></div><p>${s.name} · Indonesia Stock Exchange. This panel demonstrates how company context and key metrics stay connected to the selected symbol.</p><div class="key-stats">${[['Market cap',s.cap],['P/E (TTM)',s.pe??'—'],['Price / book',s.pb===null?'—':fmt(s.pb,1)+'×'],['Return on equity',s.roe===null?'—':fmt(s.roe,1)+'%'],['Previous close',fmt(s.prev)],['Trading unit','IDR / share']].map(([k,v])=>`<div class="stat-line"><span>${k}</span><strong>${v}</strong></div>`).join('')}</div><p class="tiny muted">All metrics are illustrative, not current company disclosures.</p></div>`;if(state.quoteTab==='Financials')return `<div class="stock-info-tab"><div class="between"><h3>Financial statements</h3><span class="tiny muted">Illustrative · IDR billion</span></div><table class="data"><thead><tr><th>Income statement</th><th>FY 2023</th><th>FY 2024</th><th>FY 2025</th></tr></thead><tbody>${[['Revenue',83210,88750,94120],['Operating income',38120,42900,46800],['Net income',32100,36400,40800],['EPS (IDR)',260,295,331]].map(r=>`<tr>${r.map((v,i)=>`<td style="${!i?'text-align:left':''}">${typeof v==='number'?fmt(v):v}</td>`).join('')}</tr>`).join('')}</tbody></table><div class="notice">Sample statements demonstrate table hierarchy. Actual reporting periods and values require an approved data source.</div></div>`;return `<div class="stock-info-tab">${newsList(s.code).map((x,i)=>`<button class="news-item" data-article="${i}"><span class="tiny muted">${s.code} · RESEARCH PREVIEW</span><p>${x}</p><small>Illustrative research · 11 Nov 2026</small></button>`).join('')}</div>`}
function bookDepth(buy=58){return `<footer class="book-depth"><div class="buy-sell-ratio${buy===0?' is-sell-only':buy===100?' is-buy-only':''}" style="--buy-depth:${buy}%" aria-hidden="true"></div><div class="book-total"><span class="up">${buy}% Buy depth</span><span class="down">${100-buy}% Sell depth</span></div></footer>`}
function bookFrequency(lot,isBest=false){
 const frequency=Math.round(lot/80);
 return `<span data-book-frequency="${frequency}"${isBest?' data-book-best':''}>${isBest&&sessionInfo().tone==='closed'?'-':fmt(frequency)}</span>`;
}
let orderBookSessionTone;
function updateBookSession(){
 const {tone}=sessionInfo();
 if(tone===orderBookSessionTone)return;
 orderBookSessionTone=tone;
 document.documentElement.dataset.orderBookSession=tone;
 document.querySelectorAll('[data-book-frequency]').forEach(cell=>{
  cell.textContent=tone==='closed'&&cell.hasAttribute('data-book-best')?'-':fmt(Number(cell.dataset.bookFrequency));
 });
}
function orderBookLevels(s,side,count,sparse){
 const isBid=side==='bid',direction=isBid?-1:1,seed=s.code.charCodeAt(isBid?0:1);
 const length=sparse?count-(seed%4):count;
 let price=s.price;
 const levels=[];
 for(let i=0;i<length;i++){
  const steps=i===0?(isBid?1:0):sparse&&((seed+i)%5===0)?(2+seed%3):1;
  let next=price;
  for(let j=0;j<steps;j++)next=MAPSDemoTrading.stepPrice(next,direction);
  if(isBid&&next>=price)break;
  price=next;
  const lot=isBid
   ? window.MAPSLive?.lot(s.code,i,1280+i*361)??1280+i*361
   : window.MAPSLive?.lot(s.code,i+9,810+i*479)??810+i*479;
  levels.push({price,lot:Math.max(lot,bookOwnOrders(s.code,price,isBid?'Buy':'Sell').reduce((sum,o)=>sum+o.lot-(o.filled||0),0))});
 }
 return levels;
}
function bookPriceTone(s,price){
 const open=s.open??s.prev;
 return price===open?'book-open-price':price>open?'up':'down';
}
const tableColumns={
 tape:[['time','Time'],['stock','Code'],['action','Buy / Sell'],['price','Price'],['lot','Lot'],['value','Value'],['market','Market']],
 orders:[['price','Price'],['quantity','Quantity (lots)'],['status','Status'],['number','Order #']]
};
const hiddenColumns={};
const columnStorage={tape:'maps-tape-hidden-columns',orders:'maps-order-hidden-columns'};
for(const [table,options] of Object.entries(tableColumns)){
 let saved=[];try{saved=JSON.parse(localStorage.getItem(columnStorage[table])||'[]')}catch{}
 hiddenColumns[table]=options.map(([id])=>id).filter(id=>Array.isArray(saved)&&saved.includes(id));
 if(hiddenColumns[table].length===options.length)hiddenColumns[table]=[];
 document.documentElement.dataset[table+'Hidden']=hiddenColumns[table].join(' ');
}
function tradeColumnsButton(){
 return `<button type="button" class="icon-btn" data-tape-columns-edit aria-label="Table Settings" title="Table Settings" aria-haspopup="dialog">${icon('settings-2')}</button>`;
}
document.addEventListener('click',event=>{
 const trigger=event.target.closest('[data-tape-columns-edit]');
 if(!trigger)return;
 trigger.focus({preventScroll:true});
 const groups=Object.entries(tableColumns).map(([table,options])=>`<fieldset class="tape-column-options" data-table-column-options="${table}"><legend>${uiText(table==='tape'?'Running Trade':'Order List')}</legend>${options.map(([id,label])=>`<label><input type="checkbox" value="${id}" ${hiddenColumns[table].includes(id)?'':'checked'}>${uiText(label)}</label>`).join('')}</fieldset>`).join('');
 modal('Table Settings',`<div class="table-settings">${groups}</div>`,btn('Close','close',''));
 for(const options of overlay.querySelectorAll('[data-table-column-options]')){
  const table=options.dataset.tableColumnOptions;
  function sync(){
   const inputs=[...options.querySelectorAll('input')],checked=inputs.filter(input=>input.checked);
   inputs.forEach(input=>{input.disabled=checked.length===1&&input.checked});
   hiddenColumns[table]=inputs.filter(input=>!input.checked).map(input=>input.value);
   document.documentElement.dataset[table+'Hidden']=hiddenColumns[table].join(' ');
  }
  sync();
  options.addEventListener('change',()=>{sync();try{localStorage.setItem(columnStorage[table],JSON.stringify(hiddenColumns[table]))}catch{toast('Column preferences last for this session.')}});
 }
},true);
function bookLimits(prev){
 if(!(prev>0))return {};
 const up=prev<=200?.35:prev<=5000?.25:.20;
 const down=prev>=15?.07:null;
 const upper=prev<=10?prev+1:prev*(1+up);
 const lower=down===null?prev-1:prev*(1-down);
 const upTick=MAPSDemoTrading.tick(upper),downTick=MAPSDemoTrading.tick(lower);
 return {ARA:Math.floor((upper+1e-8)/upTick)*upTick,ARB:Math.max(1,Math.ceil((lower-1e-8)/downTick)*downTick)};
}
function openBookLimits(s,side){
 const base=s.prev;
 if(!(base>0))return;
 const levels=(direction)=>{
  const rows=[];
  let previous=base;
  for(let i=0;i<8;i++){
   const price=bookLimits(previous)[direction];
   if(!Number.isFinite(price)||price===previous)break;
   rows.push({price,change:price-previous,percent:(price-previous)/previous*100,cumulative:(price-base)/base*100});
   previous=price;
  }
  return rows;
 };
 const rows=[...levels('ARA').reverse(),{price:base,change:0,percent:0,cumulative:0},...levels('ARB')];
 const selected=bookLimits(base)[side];
 const signed=(value,digits=0)=>(value>0?'+':'')+fmt(value,digits);
 portfolioDrawer('ARA/ARB '+esc(s.code),`<p class="book-limit-caption muted">Indicative levels from previous close</p>
  <ol class="book-limit-levels">${rows.map(({price,change,percent,cumulative})=>`<li class="${change>0?'up':change<0?'down':'muted'}" ${price===selected&&change?'aria-current="true"':''}>
   <strong>${money(price)}</strong><span>${signed(change)} (${signed(percent,2)}%)</span>
   ${change?`<span class="book-limit-cumulative" aria-label="Cumulative change ${signed(cumulative,2)} percent">${change>0?'↗':'↘'} ${fmt(Math.abs(cumulative),2)}%</span>`:'<span class="book-limit-cumulative">Prev</span>'}
  </li>`).join('')}</ol>`);
 const current=overlay.querySelector('.book-limit-levels [aria-current="true"]');
 current?.scrollIntoView({block:'nearest'});
}
function bookSummary(s){
 const limits=bookLimits(s.prev);
 const avg=s.volumeRaw>0&&s.valueRaw>0?s.valueRaw/s.volumeRaw:null;
 const format=v=>typeof v==='number'?fmt(v):esc(v??'—');
 const limit=side=>`<button type="button" data-book-limit="${side}" data-limit-stock="${s.code}" aria-label="View ${side} details for ${s.code}">${format(limits[side])}</button>`;
 const stats=[['Open',format(s.open),'book-open-price'],['Prev',format(s.prev)],['Lot',s.volumeRaw==null?'—':MAPSMarketData.compact(Math.floor(s.volumeRaw/100))],['High',format(s.high)],['ARA',limit('ARA'),'up'],['Val',format(s.value)],['Low',format(s.low)],['ARB',limit('ARB'),'down'],['Avg',format(avg)]];
 return `<div class="book-summary" role="group" aria-label="Order Book summary">${[0,1,2].map(column=>`<dl>${stats.filter((_,index)=>index%3===column).map(([label,value,tone])=>`<dt>${label}</dt><dd class="${tone||''}">${value}</dd>`).join('')}</dl>`).join('')}</div>`;
}
function bookOwnOrders(code,price,side,market='Regular'){
 return state.orders.filter(o=>o.code===code&&o.price===price&&o.side===side&&(o.market||'Regular')===market&&['Open','Partial'].includes(o.status)&&o.lot>(o.filled||0));
}
function bookDoneLots(code){
 const done=new Map();
 for(const t of window.MAPSLive?.tape(code,100)||[]){
  const sides=done.get(t.price)||{Buy:0,Sell:0};sides[t.side]+=t.lot;done.set(t.price,sides);
 }
 return done;
}
function bookDoneCell(done,price,side){
 const lot=done.get(price)?.[side]||0;
 return `<td class="book-done ${side==='Buy'?'up':'down'}">${lot?`<span title="Recent matched ${side.toLowerCase()} lots">${fmt(lot)}</span>`:'<span class="muted">—</span>'}</td>`;
}
function bookHead(){return '<tr><th>Freq</th><th>B. Done</th><th>B. Lot</th><th>Bid</th><th>Offer</th><th>S. Lot</th><th>S. Done</th><th>Freq</th></tr>'}
function bookLot(s,price,lot,side,depth,market='Regular'){
 const own=bookOwnOrders(s.code,price,side,market), ownLots=own.reduce((sum,o)=>sum+o.lot-(o.filled||0),0);
 lot=Math.max(lot,ownLots);
 const dot=own.length?`<span class="book-own-dot" title="My order · ${fmt(ownLots)} lots" aria-label="My order, ${fmt(ownLots)} lots"></span>`:'';
 return `<span class="book-lot-level ${side==='Buy'?'book-buy-lot':'book-sell-lot'}"><span class="book-level-line ${side==='Buy'?'up':'down'}" style="width:${Math.min(100,depth)}%" aria-hidden="true"></span><button type="button" class="book-lot-link" data-book-queue="${s.code}" data-queue-price="${price}" data-queue-lot="${lot}" data-queue-side="${side}" data-queue-market="${market}" ${own.length?'title="My order · '+fmt(ownLots)+' lots"':''} aria-label="View ${s.code} ${side} queue at ${fmt(price)}, ${fmt(lot)} lots${own.length?'; My order: '+fmt(ownLots)+' lots':''}">${dot}${fmt(lot)}</button></span>`;
}
document.addEventListener('wheel',event=>{
 if(event.ctrlKey||event.shiftKey||!event.deltaY||Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
 const panel=event.target.closest('.orderbook,[data-widget-type="orderbook"],.sd-book-panel,.po-market-content,.ft-main-l');
 const ladder=panel?.querySelector('.book-rows,.sd-orderbook-rows>.sd-table-wrap,.po-market-table:has(.po-book),.ft-ladder-scroll');
 if(!ladder||ladder.scrollHeight<=ladder.clientHeight)return;
 event.preventDefault();
 const unit=event.deltaMode===1?16:event.deltaMode===2?ladder.clientHeight:1;
 ladder.scrollTop+=event.deltaY*unit;
},{capture:true,passive:false});
let bookQueuePanel,bookQueueTrigger,bookQueueLevel,bookQueueRecent=[];
const bookQueueClock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
// The simulated market queue belongs to a price level, not to the popup.
const bookQueueEpochs=new Map();
function bookQueueTimestamp(order,now){
 const recorded=Date.parse(order.queuePriorityAt||order.submittedAt||'');
 if(Number.isFinite(recorded))return recorded;
 // Legacy demo orders only have WIB HH:mm:ss; anchor them to the most recent day.
 const seconds=value=>String(value).split(':').reduce((n,v)=>n*60+Number(v),0);
 const orderSeconds=seconds(order.time),nowSeconds=seconds(bookQueueClock.format(now));
 if(!Number.isFinite(orderSeconds))return now;
 const difference=(nowSeconds-orderSeconds+86400)%86400;
 return Math.floor(now/1000)*1000-difference*1000;
}
function bookQueuePriority(old,price,lot){
 // Increasing size or changing the price loses priority; reducing size at the same price retains it.
 if(price===old.price&&lot<=old.lot)return {};
 return {queuePriorityAt:new Date().toISOString()};
}
function bookQueueRows({code,price,lot,side,market,time}){
 const own=bookOwnOrders(code,price,side,market);
 const now=Number.isFinite(time)?time:Date.now();
 const key=JSON.stringify([code,price,side,market]);
 const historical=state.orders.filter(o=>o.code===code&&o.price===price&&o.side===side&&(o.market||'Regular')===market);
 const earliest=historical.length?Math.min(...historical.map(o=>bookQueueTimestamp(o,now))):now;
 const epoch=Math.min(bookQueueEpochs.get(key)??earliest,earliest);
 bookQueueEpochs.set(key,epoch);
 let remaining=Math.max(0,lot-own.reduce((sum,o)=>sum+o.lot-(o.filled||0),0));
 const seed=[...code].reduce((sum,c)=>sum+c.charCodeAt(0),price);
 const orders=[];
 // Existing market orders precede the first local order; subsequent demo arrivals
 // join later and keep their timestamps when depth changes or the popup is reopened.
 const existingCount=5+seed%6;
 const marketTimes=Array.from({length:existingCount+3},(_,i)=>epoch+(i<existingCount?-(existingCount-i)*11000:(i-existingCount+1)*15000)).filter(t=>t<=now);
 for(let i=0;remaining>0&&i<marketTimes.length;i++){
  const open=i===marketTimes.length-1?remaining:Math.min(remaining,Math.max(1,Math.floor(remaining*(9+(seed+i*7)%19)/100)));
  const filled=i===0&&open>10?Math.floor(open/3):0;
  orders.push({id:345000+seed+i,timestamp:marketTimes[i],time:bookQueueClock.format(marketTimes[i]),lot:open+filled,filled});
  remaining-=open;
 }
 orders.push(...own.map(o=>{const timestamp=bookQueueTimestamp(o,now);return {...o,timestamp,time:bookQueueClock.format(timestamp),own:true}}));
 orders.sort((a,b)=>a.timestamp-b.timestamp||Number(!!a.own)-Number(!!b.own));
 let queued=0;
 return orders.map((o,index)=>{
  const open=o.lot-(o.filled||0),before=queued;
  queued+=open;
  return `<tr${o.own?' class="book-queue-own"':''}><td>${index+1}${o.own?' <span class="book-queue-own-tag">My order</span>':''}</td><td>${esc(o.time)}</td><td class="book-queue-action ${side==='Buy'?'is-buy':'is-sell'}">${side}</td><td>${fmt(price)}</td><td>${o.filled?'Partial Match':'Open'}</td><td>${fmt(open)}</td><td>${fmt(o.lot)}</td><td>${fmt(before)}</td><td>${esc(MAPSDemoTrading.marketCodes[market]||'RG')}</td><td>${esc(o.id)}</td></tr>`;
 }).join('')||'<tr><td colspan="10">No open orders at this price.</td></tr>';
}
function refreshBookQueue(){
 if(!bookQueuePanel)return;
 const level=bookQueueLevel;
 const {code,price,side,market}=level;
 const selector=`[data-book-queue="${CSS.escape(code)}"][data-queue-price="${price}"][data-queue-side="${side}"][data-queue-market="${CSS.escape(market)}"]`;
 const trigger=bookQueueTrigger?.matches(selector)&&bookQueueTrigger.isConnected?bookQueueTrigger:document.querySelector(selector);
 const lot=trigger?Number(trigger.dataset.queueLot):level.lot;
 if(lot!==level.lot)level.lot=lot;
 level.time=Date.now();
 const scroll=bookQueuePanel.querySelector('.book-queue-scroll');
 const follow=scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight<8;
 const rows=bookQueueRows(level);
 if(rows!==level.rows){
  scroll.querySelector('tbody').innerHTML=rows;
  level.rows=rows;
  if(follow)scroll.scrollTop=scroll.scrollHeight;
 }
}
function bookQueueContent(code,price,lot,side,market){
 bookQueueLevel={code,price,lot,side,market,time:Date.now()};
 const label=uiText(globalSearchLabel);
 const stockTrigger=()=>MAPSStockPicker.trigger(code,label,'data-book-queue-search');
 bookQueuePanel.querySelector('.book-queue-body').innerHTML=`<div class="book-queue-symbol">${stockTrigger()}</div><div class="book-queue-scroll" tabindex="0" role="region" aria-label="Orders at this price"><table class="data book-queue-table"><thead><tr>${['Queue','Time','Action','Price','Status','Open','Lot','Queue Lot','Board','Order ID'].map(text=>`<th scope="col">${text}</th>`).join('')}</tr></thead><tbody></tbody></table></div>`;
 refreshBookQueue();
 const slot=bookQueuePanel.querySelector('.book-queue-symbol');
 slot.addEventListener('click',event=>{
  if(!event.target.closest('[data-book-queue-search]'))return;
  MAPSStockPicker.open({slot,label,placeholder:label,getCode:()=>code,restore:stockTrigger,
   getRecent:()=>bookQueueRecent,setRecent:recent=>{bookQueueRecent=recent},
   onSelect:(next,remember)=>{
    remember();
    if(next!==code){
     const level=orderBookLevels(stock(next),side==='Buy'?'bid':'ask',1,false)[0];
     bookQueueContent(next,level?.price??stock(next).price,level?.lot??0,side,market);
    }
    bookQueuePanel.querySelector('[data-book-queue-search]').focus({preventScroll:true});
   }});
 });
 icons();
}
function placeBookQueue(left,top){
 const panel=bookQueuePanel;
 panel.style.left=Math.max(0,Math.min(left,innerWidth-panel.offsetWidth))+'px';
 panel.style.top=Math.max(0,Math.min(top,innerHeight-panel.offsetHeight))+'px';
}
function closeBookQueue(){
 MAPSStockPicker.close();
 bookQueuePanel.remove();bookQueuePanel=null;
 if(bookQueueTrigger?.isConnected)bookQueueTrigger.focus({preventScroll:true});
 bookQueueTrigger=null;bookQueueLevel=null;
}
function resizeBookQueue(handle){
 let start=null;
 const edge=handle.dataset.queueResize;
 function resize(rect,dx,dy){
  const panel=bookQueuePanel;
  panel.classList.add('is-sized');
  if(edge!=='bottom')panel.style.width=Math.min(innerWidth,Math.max(Math.min(700,innerWidth),rect.width+dx))+'px';
  if(edge!=='right')panel.style.height=Math.min(innerHeight,Math.max(Math.min(210,innerHeight),rect.height+dy))+'px';
  placeBookQueue(rect.left,rect.top);
 }
 handle.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;
  start={rect:bookQueuePanel.getBoundingClientRect(),x:event.clientX,y:event.clientY};
  handle.setPointerCapture(event.pointerId);
 });
 handle.addEventListener('pointermove',event=>{if(start)resize(start.rect,event.clientX-start.x,event.clientY-start.y)});
 handle.addEventListener('lostpointercapture',()=>{start=null});
 handle.addEventListener('keydown',event=>{
  const dx=event.key==='ArrowRight'?20:event.key==='ArrowLeft'?-20:0;
  const dy=event.key==='ArrowDown'?20:event.key==='ArrowUp'?-20:0;
  if(!dx&&!dy)return;
  event.preventDefault();
  resize(bookQueuePanel.getBoundingClientRect(),dx,dy);
 });
}
function openBookQueue(button){
 const {bookQueue:code,queuePrice,queueLot,queueSide:side,queueMarket:market}=button.dataset;
 if(!bookQueuePanel){
  bookQueuePanel=document.createElement('section');
  bookQueuePanel.className='book-queue-dialog';
  bookQueuePanel.setAttribute('role','dialog');
  bookQueuePanel.setAttribute('aria-labelledby','book-queue-title');
  bookQueuePanel.innerHTML=`<header class="book-queue-header"><h2 id="book-queue-title" tabindex="0" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight" title="Drag or use arrow keys to move">Order Queue</h2><button type="button" class="icon-btn" data-queue-close aria-label="Close Order Queue">${icon('x')}</button></header><div class="book-queue-body"></div>`;
  document.body.append(bookQueuePanel);
  bookQueuePanel.insertAdjacentHTML('beforeend',`<span data-queue-resize="right" aria-hidden="true"></span><span data-queue-resize="bottom" aria-hidden="true"></span><button type="button" data-queue-resize="corner" aria-label="Resize Order Queue with arrow keys" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight" title="Resize Order Queue"></button>`);
  bookQueuePanel.querySelectorAll('[data-queue-resize]').forEach(resizeBookQueue);
  const header=bookQueuePanel.querySelector('.book-queue-header');
  let drag=null;
  header.addEventListener('pointerdown',event=>{
   if(event.button!==0||event.target.closest('button'))return;
   const rect=bookQueuePanel.getBoundingClientRect();
   drag={id:event.pointerId,x:event.clientX-rect.left,y:event.clientY-rect.top};
   header.setPointerCapture(event.pointerId);
  });
  header.addEventListener('pointermove',event=>{
   if(drag?.id===event.pointerId)placeBookQueue(event.clientX-drag.x,event.clientY-drag.y);
  });
  header.addEventListener('lostpointercapture',()=>{drag=null});
  bookQueuePanel.addEventListener('keydown',event=>{
   if(event.key==='Escape'){event.stopPropagation();closeBookQueue();return}
   if(event.target.id!=='book-queue-title')return;
   const delta={ArrowLeft:[-20,0],ArrowRight:[20,0],ArrowUp:[0,-20],ArrowDown:[0,20]}[event.key];
   if(!delta)return;
   event.preventDefault();
   const rect=bookQueuePanel.getBoundingClientRect();
   placeBookQueue(rect.left+delta[0],rect.top+delta[1]);
  });
  bookQueuePanel.querySelector('[data-queue-close]').addEventListener('click',closeBookQueue);
  placeBookQueue((innerWidth-bookQueuePanel.offsetWidth)/2,innerHeight*.16);
 }
 bookQueueTrigger=button;
 MAPSStockPicker.close();
 bookQueueContent(code,Number(queuePrice),Number(queueLot),side,market);
 placeBookQueue(bookQueuePanel.offsetLeft,bookQueuePanel.offsetTop);
 bookQueuePanel.querySelector('[data-book-queue-search]').focus({preventScroll:true});
}
window.addEventListener('resize',()=>{if(bookQueuePanel)placeBookQueue(bookQueuePanel.offsetLeft,bookQueuePanel.offsetTop)});
document.addEventListener('click',event=>{
 const limit=event.target.closest('[data-book-limit]');
 if(limit){
  event.preventDefault();event.stopImmediatePropagation();
  const s=stock(limit.dataset.limitStock),side=limit.dataset.bookLimit;
  limit.focus({preventScroll:true});
  openBookLimits(s,side);
  return;
 }
 const lot=event.target.closest('[data-book-queue]');
 if(lot){event.preventDefault();event.stopImmediatePropagation();openBookQueue(lot)}
},true);
function bookLadder(s,priceButton,{rowCount=20,sparse=false}={}){
 const bids=orderBookLevels(s,'bid',rowCount,sparse),asks=orderBookLevels(s,'ask',rowCount,sparse);
 const done=bookDoneLots(s.code);
 const peak=Math.max(1,...bids.map(level=>level.lot),...asks.map(level=>level.lot));
 const buyLots=bids.reduce((sum,level)=>sum+level.lot,0),sellLots=asks.reduce((sum,level)=>sum+level.lot,0);
 const rows=Array.from({length:Math.max(bids.length,asks.length)},(_,i)=>{
  const bid=bids[i],ask=asks[i];
  const left=bid?`<td class="book-frequency">${bookFrequency(bid.lot,i===0)}</td>${bookDoneCell(done,bid.price,'Buy')}<td>${bookLot(s,bid.price,bid.lot,'Buy',bid.lot/peak*100)}</td><td class="${bookPriceTone(s,bid.price)}">${priceButton(bid.price,'bid')}</td>` :'<td></td><td></td><td></td><td></td>';
  const right=ask?`<td class="${bookPriceTone(s,ask.price)}">${priceButton(ask.price,'ask')}</td><td>${bookLot(s,ask.price,ask.lot,'Sell',ask.lot/peak*100)}</td>${bookDoneCell(done,ask.price,'Sell')}<td class="book-frequency">${bookFrequency(ask.lot,i===0)}</td>` :'<td></td><td></td><td></td><td></td>';
  return `<tr>${left}${right}</tr>`;
 }).join('');
 return {rows,bids,asks,buyLots,sellLots,peak,done,depth:Math.round(buyLots/(buyLots+sellLots)*100)};
}
function orderbook(widgetId='',options={}){
 const s=stock(),{rows,depth}=bookLadder(s,(price,side)=>`<button data-price="${price}" data-book-order-side="${side==='bid'?'Sell':'Buy'}">${fmt(price)}</button>`,options);
 return `<section class="panel orderbook"><div class="panel-header"><h2 class="panel-title">Orderbook</h2><div class="flex"><span class="tiny muted">RG</span></div></div>${bookSummary(s)}<div class="book-rows"${widgetId?` data-keep-scroll="wm-book-${widgetId}"`:''}><table class="book-table"><thead>${bookHead()}</thead><tbody>${rows}</tbody></table></div>${bookDepth(depth)}</section>`;
}
const orderMarketLabels={'All Market':'All Markets',Regular:'Regular Board',Nego:'Negotiated Board',Tunai:'Cash Market'};
const orderMarketLabel=(market='Regular')=>uiText(orderMarketLabels[market]||market);
const orderValidityLabel=validity=>uiText(({DAY:'Day',SESSION1:'Session 1',GTC:'Good Till Canceled (GTC)'})[validity]||validity);
const orderValidityOptions=value=>['DAY','SESSION1','GTC'].map(id=>`<option value="${id}" ${value===id?'selected':''}>${orderValidityLabel(id)}</option>`).join('');
const submitOrderLabel=side=>uiText(side==='Buy'?'Submit buy order':'Submit sell order');
function orderMarketSelect(id,value='Regular',attributes=''){return `<select id="${id}" aria-label="Market" ${attributes}>${MAPSDemoTrading.markets.map(m=>`<option value="${m}" ${m===value?'selected':''}>${orderMarketLabel(m)}</option>`).join('')}</select>`}
function estimatedSellProfit(code,price,lot){
 const position=holding(code);
 if(!position||!Number.isFinite(position.avg)||!(price>0)||!(lot>0))return null;
 return (price*(1-MAPSDemoTrading.fee('Sell'))-position.avg)*lot*100;
}
function estimatedSellProfitText(value){return value===null?'—':(value>=0?'+':'−')+money(Math.abs(value))}
function paintEstimatedSellProfit(element,value){
 if(!element)return;
 element.textContent=estimatedSellProfitText(value);
 element.className=value===null?'':cls(value);
}
function ticketOrderPrice(code,draft){return draft.type==='Market'?MAPSDemoTrading.marketPrice(stocks,{code,side:draft.side}):draft.price}
function ticketSizingBasis(code,draft,price=ticketOrderPrice(code,draft)){
 if(!code)return 0;
 if(draft.side==='Sell')return Math.max(0,available(code));
 return Number.isFinite(price)&&price>0?buyingPower()/MAPSDemoTrading.orderTotal(price*100,'Buy'):0;
}
function ticketSizingPercent(draft,basis){
 return draft.sizingPercent??Math.min(100,Math.max(1,Math.round((basis?draft.lot/basis:0)*100)));
}
function setTicketSizing(draft,basis,value){
 draft.sizingPercent=Math.min(100,Math.max(1,Number(value)));
 draft.lot=Math.min(100000,Math.floor(basis*draft.sizingPercent/100));
}
function orderSizingSlider(id,percent,marker,disabled=false){
 return `<input id="${id}" class="order-sizing-range" type="range" min="1" max="100" step="1" value="${percent}" style="--sizing-progress:${(percent-1)/99}" aria-valuetext="${percent}%" ${marker} ${disabled?'disabled':''}>`;
}
function paintOrderSizingSlider(slider,percent){
 slider.value=percent;
 slider.style.setProperty('--sizing-progress',(percent-1)/99);
 slider.setAttribute('aria-valuetext',percent+'%');
}
function ticketSizing(id,draft,basis){
 const percent=ticketSizingPercent(draft,basis),disabled=basis<1;
 return `<div class="ticket-sizing">
  <div class="ticket-sizing-label"><label for="${id}">${draft.side==='Buy'?'Cash allocation':'Available lots'}</label><output for="${id}" data-sizing-output>${percent}%</output></div>
  ${orderSizingSlider(id,percent,'data-sizing-range',disabled)}
  <div class="qty-shortcuts">${[25,50,75,100].map(n=>`<button type="button" data-percent="${n}" aria-pressed="${percent===n}" ${disabled?'disabled':''}>${n===100?'Max':n+'%'}</button>`).join('')}</div>
 </div>`;
}
function paintTicketSizing(root,draft,basis){
 const slider=root.querySelector('[data-sizing-range]');
 if(!slider)return;
 const percent=ticketSizingPercent(draft,basis);
 paintOrderSizingSlider(slider,percent);
 slider.disabled=basis<1;
 root.querySelector('[data-sizing-output]').textContent=percent+'%';
 root.querySelectorAll('[data-percent]').forEach(button=>{
  button.disabled=slider.disabled;
  button.setAttribute('aria-pressed',String(Number(button.dataset.percent)===percent));
 });
}
function orderBalance(cash){
 return `<div class="ticket-balances"><div class="ticket-meta"><span class="muted">Max Cash</span><span>${money(cash)}</span></div><div class="ticket-meta"><span class="muted">Max Limit</span><span title="Separate limit unavailable for the demo account">—</span></div></div>`;
}
const feeLabel=side=>'Est. fee ('+new Intl.NumberFormat('en',{maximumFractionDigits:4}).format(MAPSDemoTrading.fee(side)*100)+'%)';
function ticket(){const s=stock(),isMarket=state.type==='Market',price=ticketOrderPrice(s.code,state),profit=state.side==='Sell'?estimatedSellProfit(s.code,price,state.lot):null;return `<section class="panel ticket"><div class="panel-header"><h2 class="panel-title">Order ticket</h2><span class="tag demo">SIMULATED</span></div><form id="order-form" class="ticket-body"><div class="side-toggle" role="group" aria-label="Order action">${['Buy','Sell'].map(x=>`<button type="button" class="${state.side===x?'active '+x.toLowerCase():''}" data-side="${x}" aria-pressed="${state.side===x}">${x}</button>`).join('')}</div><div class="ticket-options"><div class="ticket-meta"><label for="ticket-type" class="muted">Order Type</label><select id="ticket-type"><option value="Limit" ${isMarket?'':'selected'}>Limit Order</option><option value="Market" ${isMarket?'selected':''}>Market Order</option></select></div><div class="ticket-meta"><label for="ticket-expiry" class="muted">Validity</label><select id="ticket-expiry" ${isMarket?'disabled':''}>${isMarket?'<option value="FAK">Fill and Kill (FAK)</option>':`${orderValidityOptions(state.expiry)}`}</select></div></div><div class="field-row ticket-input-row${isMarket?' ticket-market-fields':''}"><div class="form-field"><label for="ticket-lot">Quantity (lots)</label><div class="stepper"><button type="button" data-step="lot,-1" aria-label="Decrease quantity">${icon('minus')}</button><input id="ticket-lot" type="number" min="1" max="100000" step="1" value="${state.lot}" required><button type="button" data-step="lot,1" aria-label="Increase quantity">${icon('plus')}</button></div></div>${isMarket?'':`<div class="form-field"><label for="ticket-price">Price</label><div class="stepper"><button type="button" data-step="price,-1" aria-label="Decrease price">${icon('minus')}</button><input id="ticket-price" type="number" min="1" step="1" value="${state.price}" required><button type="button" data-step="price,1" aria-label="Increase price">${icon('plus')}</button></div></div>`}</div>${ticketSizing('ticket-cash-percent',state,ticketSizingBasis(s.code,state,price))}${state.side==='Buy'?orderBalance(buyingPower()):`<div class="ticket-meta"><span class="muted">Available quantity</span><span>${fmt(available())} lots</span></div>`}<div class="ticket-total"><div class="between"><span class="muted">${isMarket?'Estimated order value':'Order value'}</span><span id="ticket-value">${money(price*state.lot*100)}</span></div><div class="between"><span class="muted">${feeLabel(state.side)}</span><span id="ticket-fee">${money(price*state.lot*100*MAPSDemoTrading.fee(state.side))}</span></div>${state.side==='Sell'?`<div class="between"><span class="muted">Estimated profit / loss</span><span id="ticket-profit" class="${profit===null?'':cls(profit)}">${estimatedSellProfitText(profit)}</span></div>`:''}<div class="between grand"><span>Estimated ${state.side==='Buy'?'total':'proceeds'}</span><strong id="ticket-total">${money(MAPSDemoTrading.orderTotal(price*state.lot*100,state.side))}</strong></div></div><p id="ticket-error" class="ticket-error" role="alert"></p><button class="btn full ${state.side.toLowerCase()}" type="submit">${state.side} ${s.code}</button></form></section>`}
function filteredOrders(tab=state.orderTab,filter=state.orderFilter,query=state.orderQuery){const rows=tab==='Executions'?[...state.executions.map(e=>({id:e.orderId,code:e.code,side:e.side,price:e.price,lot:e.lot,filled:e.lot,status:'Filled',time:new Date(e.time).toLocaleTimeString('en-GB',{timeZone:'Asia/Jakarta'})})),...seedOrders.filter(o=>o.filled>0)]:tab==='Positions'?[]:state.orders;return rows.filter(o=>(filter==='All'||orderStatus(o.status)===filter)&&o.code.includes(query.toUpperCase()))}
function orderPanel(){if(state.orderTab==='Exercise')state.orderTab='Orders';const pos=state.orderTab==='Positions',cond=state.orderTab==='Conditional';return `<section class="panel orders-panel" style="${state.layout==='Focus'?'grid-column:1':''}"><div class="tabs" role="tablist" aria-label="Trading activity">${['Orders','Executions','Positions','Conditional'].map(t=>`<button class="${state.orderTab===t?'active':''}" role="tab" aria-selected="${state.orderTab===t}" data-order-tab="${t}">${t}${t==='Orders'?`<span class="count">${state.orders.filter(o=>['Open','Partial'].includes(o.status)).length}</span>`:''}</button>`).join('')}<div class="grow"></div>${ib('filter','order-filter','Filter orders')}${ib('rotate-cw','refresh','Refresh sample data')}</div><div class="table-wrap">${cond?conditionalTable():pos?positionsTable(true):ordersTable()}</div><div class="order-footer">${state.selected.size?`<span>${state.selected.size} selected</span>`:''}${state.selected.size?`<button class="row-action" data-action="withdraw-selected">Withdraw selected</button>`:cond?`<button data-action="new-conditional">+ Create rule</button>`:`<button data-action="order-center">View Order List ${icon('arrow-up-right')}</button>`}</div></section>`}
function orderRowShortcuts(order,dock){
 if(!['Open','Partial'].includes(order.status))return '';
 const id=esc(order.id),code=esc(order.code);
 const amend=dock?`data-dock-amend="${id}"`:`data-action="amend-direct" data-id="${id}"`;
 const buttonClass=dock?'order-list-action':'icon-btn';
 return `<span class="order-row-shortcuts">
  <button type="button" class="${buttonClass}" ${amend} title="Amend" aria-label="Amend ${code} order">${dock?'Amend':icon('pencil')}</button>
  <button type="button" class="${buttonClass}" data-action="withdraw-direct" data-id="${id}" title="Withdraw" aria-label="Withdraw ${code} order">${dock?'Withdraw':icon('circle-x')}</button>
 </span>`;
}
const orderListStatusLabels={Filled:'Filled',Amended:'Replaced',Withdrawn:'Cancelled'};
function ordersTable(full=false,{rows=filteredOrders(),tab=state.orderTab,selectable=tab==='Orders',orderList=false,pickedOrderId,showActions=true,emptyMessage}={}){
 if(!rows.length)return emptyMessage||`<div class="empty">${icon('clipboard-list')}<strong>No ${tab==='Executions'?'executions':'orders'} match this view</strong><p>Change your filters or create a sample order from the ticket.</p>${btn('Reset filters','reset-filter','')}</div>`;
 const eligible=rows.filter(o=>['Open','Partial'].includes(o.status));
 const allSelected=eligible.length>0&&eligible.every(o=>state.selected.has(o.id));
 const actions=tab==='Orders'&&showActions,actionColumn=orderList&&actions;
 const stockHeader=`<th scope="col" class="order-stock-column">${orderList?'Stock':'Symbol'}</th>`;
 const timeHeader=`<th scope="col" class="order-time-column">${selectable?`<input type="checkbox" id="select-all-orders" aria-label="Select all eligible orders" ${allSelected?'checked':''} ${eligible.length?'':'disabled'}>`:'Time'}</th>`;
 return `<table class="data${orderList?' order-list-table':''}" data-orders-table><thead><tr>
  ${timeHeader}${stockHeader}
  <th scope="col" class="order-side-column">${orderList?'Buy / Sell':full?'Side':'Order'}</th>
  <th scope="col" class="order-price-column" data-order-col="price">${orderList?'Price / share':'Price'}</th>
  <th scope="col" data-order-col="quantity">${orderList?'Quantity (lots)':'Qty'}</th>
  <th scope="col" class="order-status-column" data-order-col="status">Status</th>
  ${actionColumn?'<th scope="col" class="order-actions-column">Actions</th>':''}
  ${full?'<th scope="col" data-order-col="number">Order ID</th>':''}
 </tr></thead><tbody>${rows.map(o=>{
  const id=esc(o.id),code=esc(o.code);
  const orderAttributes=orderList?`data-dock-order-row="${id}"${o.id===pickedOrderId?' aria-current="true"':''}`:'';
  const stockLink=orderList?`data-dock-order-pick aria-label="View ${code} ${esc(o.side)} order details"`:`data-detail-stock="${code}"`;
  const stockCell=`<td class="symbol-cell"><span class="symbol-with-logo">${window.MAPSHub?MAPSHub.logo({code:o.code}):''}<button type="button" class="sd-stock-link" ${stockLink}>${code}</button></span></td>`;
  const timeCell=`<td class="order-time-column">${selectable?`<input type="checkbox" data-select-order="${id}" aria-label="Select ${id}" ${state.selected.has(o.id)?'checked':''} ${!['Open','Partial'].includes(o.status)?'disabled':''}>`:esc(o.time??'')}</td>`;
  const shortcuts=actions?orderRowShortcuts(o,orderList):'';
  const price=fmtTradePrice(o.price);
  return `<tr ${orderAttributes}>
   ${timeCell}${stockCell}
   <td class="order-side-column"><span class="order-side-cell"><span class="${o.side==='Buy'?'up':'down'}">${esc(o.side)}</span>${actionColumn?'':shortcuts}</span></td>
   <td class="order-price-column" data-order-col="price">${orderList&&price!=='—'?'Rp'+price:price}</td>
   <td data-order-col="quantity">${fmt(tab==='Executions'?o.filled:o.lot)}</td>
   <td class="order-status-column" data-order-col="status">${status(o.status,orderList?orderListStatusLabels[o.status]:undefined)}</td>
   ${actionColumn?`<td class="order-actions-column">${shortcuts}</td>`:''}
   ${full?`<td class="muted" data-order-col="number">${id}</td>`:''}
  </tr>`;
 }).join('')}</tbody></table>`;
}
function positionsTable(compact=false,holdings=state.holdings,pickForOrder=false,hideValues=false){
 const displayValue=value=>hideValues?'•••':value;
 return `<table class="data holdings-table"><thead><tr><th>Stock</th><th>Last</th><th>Avg. price</th><th>Balance lot</th>${compact?'':'<th>Market value</th><th>Invested</th>'}<th>Unrealized P&L</th><th aria-label="Actions"></th></tr></thead><tbody>${holdings.map(h=>{
  const s=stock(h.code),invested=h.avg*h.lot*100,marketValue=s.price*h.lot*100;
  const pnl=marketValue-invested,returnPct=invested?pnl/invested*100:0;
  return `<tr class="clickable" data-holding-row="${h.code}" ${pickForOrder?'data-dock-holding-row':''}><td><div class="stock-code has-logo-cell">${window.MAPSHub?MAPSHub.logo({code:h.code}):''}<span class="holding-identity"><span class="holding-symbol"><button class="sd-stock-link" data-action="${pickForOrder?'dock-holding-stock':'position-open'}" data-code="${h.code}">${h.code}</button>${window.MAPSMarkets?.listNotationBadge(s)||''}</span><small title="${esc(s.name)}">${esc(s.name)}</small></span></div></td><td>${displayValue(fmt(s.price))}</td><td>${displayValue(fmt(h.avg))}</td><td>${displayValue(fmt(h.lot,Number.isInteger(h.lot)?0:2))}</td>${compact?'':`<td>${displayValue(money(marketValue))}</td><td>${displayValue(money(invested))}</td>`}<td class="holding-pnl ${hideValues?'':cls(pnl)}">${displayValue(unrealizedPnl(pnl,returnPct,!pickForOrder))}</td><td class="holding-more">${ib('ellipsis-vertical','position-more','More actions for '+h.code,`data-code="${h.code}" aria-haspopup="menu"`)}</td></tr>`;
 }).join('')}</tbody></table>`;
}
function conditionalTable(){return `<table class="data"><thead><tr><th>Code</th><th>Buy / Sell</th><th>Trigger price</th><th>Lot</th><th>Status</th><th>Control</th></tr></thead><tbody>${state.conditional.map(r=>`<tr><td class="symbol-cell">${r.code}</td><td class="${r.side==='Buy'?'up':'down'}">${r.side}</td><td>${r.direction==='above'?'≥':'≤'} ${fmt(r.trigger)}</td><td>${r.lot}</td><td>${status(r.status)}</td><td><button class="row-action" data-rule-toggle="${r.id}">${r.status==='Active'?'Pause':'Run'}</button> <button class="row-action" data-rule-edit="${r.id}">Edit</button></td></tr>`).join('')}</tbody></table>`}
let portfolioOrderPage=1;
function portfolioOrderCenter(){
 const tab=state.orderTab, exercise=tab==='Exercise', pageSize=10;
 const rows=exercise?[]:filteredOrders();
 const pages=Math.max(1,Math.ceil(rows.length/pageSize));
 portfolioOrderPage=Math.min(portfolioOrderPage,pages);
 const start=(portfolioOrderPage-1)*pageSize;
 const tabs=['Orders','Executions','Exercise'].map(t=>`<button class="chip ${t===tab?'active':''}" data-order-tab="${t}" aria-pressed="${t===tab}">${uiText(t==='Orders'?'Order List':t==='Executions'?'Trade List':t)}</button>`).join('');
 const footer=exercise?'':`<div class="ma-table-footer"><span>${rows.length?`${start+1}–${Math.min(start+pageSize,rows.length)} of `:''}${rows.length} ${tab.toLowerCase()}</span><div class="ma-pagination">
  ${tab==='Orders'&&state.selected.size?btn('Withdraw selected','withdraw-selected','small'):''}
  <button class="icon-btn small" data-portfolio-order-page="-1" aria-label="Previous page" ${portfolioOrderPage===1?'disabled':''}>${icon('chevron-left')}</button>
  <span>Page ${portfolioOrderPage} of ${pages}</span>
  <button class="icon-btn small" data-portfolio-order-page="1" aria-label="Next page" ${portfolioOrderPage===pages?'disabled':''}>${icon('chevron-right')}</button>
 </div></div>`;
 return `<div class="ma-layout ma-order-layout"><section class="panel ma-order-center">
  <div class="panel-header"><h2>${uiText('Order List')}</h2><div class="flex">${tradeColumnsButton()}${btn('Filter','order-filter','')}${btn('New order','new-order','primary ma-new-order')}</div></div>
  <div class="hub-chips ma-order-tabs" role="group" aria-label="Order List view">${tabs}</div>
  ${tab==='Orders'?`<div class="order-list-balances">${orderBalance(buyingPower())}</div>`:''}
  <div class="table-wrap">${exercise?MAPSInstruments.exerciseTable():ordersTable(true,{rows:rows.slice(start,start+pageSize),showActions:tab==='Orders'})}</div>${footer}
 </section><aside class="portfolio-side"><section class="panel ma-account-activity">
  <div class="panel-header"><h2>${uiText('Account activity')}</h2>${icon('history')}</div>${activityRows(5,true)}
 </section></aside></div>`;
}
function portfolio(){
 if(state.portfolioTab==='Orders & history'&&!['Orders','Executions','Exercise'].includes(state.orderTab))state.orderTab='Orders';
 if(state.portfolioTab==='Performance'&&window.MAPSPerformance)return MAPSMultiAssetPortfolio.render(MAPSPerformance.performance());
 if(state.portfolioTab==='History'&&window.MAPSPerformance)return MAPSMultiAssetPortfolio.render(MAPSPerformance.history());
 return MAPSMultiAssetPortfolio.render(state.portfolioTab==='My Portfolio'?'':portfolioOrderCenter());
}
function allocation(){const values=state.holdings.map(h=>h.lot*100*stock(h.code).price),total=values.reduce((a,b)=>a+b,0),colors=['#0086b8','#00a9ce','#8dc8e8','#84888b'];let offset=0;return `<section class="panel"><div class="panel-header"><h2>Stock allocation</h2>${icon('chart-pie')}</div><div class="allocation"><svg viewBox="0 0 160 160" role="img" aria-label="Stock allocation by market value">${values.map((v,i)=>{let len=v/total*364.4,x=`<circle cx="80" cy="80" r="58" fill="none" stroke="${colors[i%colors.length]}" stroke-width="18" stroke-dasharray="${len-2} ${364.4-len+2}" stroke-dashoffset="${-offset}" transform="rotate(-90 80 80)"/>`;offset+=len;return x}).join('')}<text x="80" y="77" text-anchor="middle" fill="var(--text)" font-size="22">${state.holdings.length}</text><text x="80" y="96" text-anchor="middle" fill="var(--secondary)" font-size="10">stocks</text></svg></div><div class="allocation-list">${state.holdings.map((h,i)=>`<div class="between"><span><span class="swatch" style="background:${colors[i%colors.length]}"></span>${h.code}</span><span>${fmt(values[i]/total*100,1)}%</span></div>`).join('')}</div></section>`}
function activityRows(limit=Infinity,compact=false){
 const row=(side,code,price,lot,time)=>`<div class="activity-row"><div class="grow"><strong class="${side==='Buy'?'up':'down'}">${side} ${code}</strong><small>${time} · ${fmt(lot)} lot at ${fmtTradePrice(price)}</small></div><strong>${money(price*lot*100)}</strong></div>`;
 const fills=state.executions.map(e=>compact?row(e.side,e.code,e.price,e.lot,new Date(e.time).toLocaleTimeString('en-GB',{timeZone:'Asia/Jakarta'})):`<div class="activity-row"><strong class="${e.side==='Buy'?'up':'down'}">${e.side} ${e.code}</strong><span class="grow">${e.lot} lots at ${fmtTradePrice(e.price)} · fee ${money(e.fee)}</span><small>${e.orderId}</small></div>`);const historical=state.orders.filter(o=>o.filled>0&&o.status!=='Amended'&&!state.executions.some(e=>e.orderId===o.id||e.orderId===o.replaces)).map(o=>compact?row(o.side,o.code,o.price,o.filled,o.time):`<div class="activity-row"><span class="activity-icon ${o.side==='Buy'?'up':'down'}">${icon(o.side==='Buy'?'arrow-down-left':'arrow-up-right')}</span><div class="grow"><span>${o.side} ${o.code}</span><small>${o.filled} lots at ${fmt(o.price)} · ${o.time}</small></div><span>${money(o.filled*o.price*100)}</span></div>`);return [...fills,...historical].slice(0,limit).join('')||'<div class="empty"><p>No sample executions yet.</p></div>'}
function activity(limit=Infinity){return `<section class="panel"><div class="panel-header"><h2>Recent executions</h2>${icon('history')}</div>${activityRows(limit)}${limit===Infinity?'<div class="panel-pad"><span class="tiny muted">Orders and executions are separate records.</span></div>':''}</section>`}


function screener(){return window.MAPSDiscovery?MAPSDiscovery.screen():''}
function newsList(code=state.stock){return [`${code}: a closer look at earnings quality and growth`,`Understanding ${stock(code).sector.toLowerCase()} sector valuations`,`What to watch in the next quarterly results`]}
function research(){return window.MAPSResearch?.page()||window.MAPSWidgets?.guideTabs()||''}
function settings(){return window.MAPSSettings?.page()||''}
function updateTicket(){const price=ticketOrderPrice(state.stock,state),v=price*state.lot*100;const a=document.querySelector('#ticket-value'),b=document.querySelector('#ticket-fee'),c=document.querySelector('#ticket-total');if(a)a.textContent=money(v);if(b)b.textContent=money(v*MAPSDemoTrading.fee(state.side));if(c)c.textContent=money(MAPSDemoTrading.orderTotal(v,state.side));const form=document.querySelector('#order-form');if(form)paintTicketSizing(form,state,ticketSizingBasis(state.stock,state,price));paintEstimatedSellProfit(document.querySelector('#ticket-profit'),estimatedSellProfit(state.stock,price,state.lot))}
function validateOrder(o,editingId){return MAPSDemoTrading.validate(state,stocks,o,editingId)}
function orderPreview(root=document){state.orderOrigin=null;let o={code:state.stock,side:state.side,price:ticketOrderPrice(state.stock,state),lot:state.lot,type:state.type==='Market'?'Market':'Limit',expiry:state.type==='Market'?'FAK':state.expiry,market:'Regular'};let err=validateOrder(o);if(err){const el=root.querySelector('[data-ticket-field="ticket-error"],#ticket-error');el.textContent=err;el.classList.add('visible');return}state.pendingOrder=o;modal('Review '+o.side.toLowerCase()+' order',`<div class="modal-summary"><div class="between"><div class="symbol-name"><h2>${o.code}</h2><span class="tag">${MAPSDemoTrading.marketCodes[o.market]}</span></div><span class="${o.side==='Buy'?'up':'down'}">${o.side} · ${o.type}</span></div><small>${stock(o.code).name}</small></div><div class="modal-details">${detailLine('Account','Demo · Regular')}${detailLine('Market',orderMarketLabel(o.market))}${detailLine(o.type==='Market'?'Estimated price':'Price',money(o.price))}${detailLine('Quantity',fmt(o.lot)+' lots / '+fmt(o.lot*100)+' shares')}${detailLine('Validity',orderValidityLabel(o.expiry))}${detailLine('Order value',money(o.price*o.lot*100))}${detailLine('Estimated '+(o.side==='Buy'?'total':'proceeds'),money(MAPSDemoTrading.orderTotal(o.price*o.lot*100,o.side)))}</div><div class="notice">${o.type==='Market'?'The simulated market price is refreshed at confirmation.':'Executable demo limits fill immediately. Other limit orders stay Open.'} Use Simulate fill from order details for a pending order. Fees use the demo server rate.</div>`,btn('Back',state.orderOrigin==='portfolio'?'portfolio-back':'close','')+btn(submitOrderLabel(o.side),'confirm-order',o.side.toLowerCase()))}
function createOrder(o){const time=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Jakarta'}),ord={...o,market:o.market||'Regular',id:'MP-'+crypto.randomUUID().slice(0,8),filled:0,status:'Open',type:o.type||'Limit',time,submittedAt:new Date().toISOString()};state.orders.unshift(ord);if(MAPSDemoTrading.executable(stocks,ord))MAPSDemoTrading.fill(state,stocks,ord);return ord}
function selectStock(code,force=false,confirmed=false,panelId,price){
 if(window.MAPSWidgets?.selectStock)return MAPSWidgets.selectStock(code,force,confirmed,panelId,price);
 if(!stocks.some(s=>s.code===code))return;
 if(code!==state.stock&&(state.ticketDirty||state.pinned)&&!confirmed){state.nextStock=code;state.nextStockPanel=panelId;state.nextStockPrice=price;modal('Change stock?',`<p>${state.ticketDirty?'Your ticket contains unsent changes.':'The selected stock is pinned.'} Switching to ${code} will reset the order ticket.</p>`,btn('Keep '+state.stock,'close','')+btn('Switch to '+code,'confirm-symbol','primary'));return}
 if(code!==state.stock){state.stock=code;state.price=stock().price;state.lot=10;state.ticketDirty=false;state.pinned=false}
 if(Number.isFinite(price)){state.price=price;state.ticketDirty=true}
 if(force)state.page='trading';render();
}
function orderDetail(id){const o=state.orders.find(x=>x.id===id);if(!o)return;state.detailOrder=id;modal('Order details',window.MAPSPerformance?MAPSPerformance.orderDetailBody(o):`<div class="modal-summary"><div class="between"><h2>${o.code} <span class="${o.side==='Buy'?'up':'down'}">${o.side}</span></h2>${status(o.status)}</div><small>${o.id} · Demo regular account</small></div><div class="modal-details">${detailLine('Market',orderMarketLabel(o.market))}${detailLine(o.type==='Market'?'Execution price':'Limit price',money(o.price))}${detailLine('Order quantity',o.lot+' lots')}${detailLine('Filled / remaining',o.filled+' / '+(['Open','Partial'].includes(o.status)?o.lot-o.filled:0)+' lots')}${detailLine('Validity',orderValidityLabel(o.expiry||'DAY'))}${detailLine('Order value',money(o.lot*100*o.price))}</div><div class="timeline"><div><strong>Order accepted</strong><small>${o.time} · simulated client request</small></div>${o.filled?`<div><strong>${o.filled} lots executed in sample data</strong><small>Sample fill at ${fmt(o.price)}</small></div>`:''}<div><strong>${orderStatus(o.status)}</strong><small>${['Open','Partial'].includes(o.status)?'Remaining quantity can be managed.':'No further action is available.'}</small></div></div>`,['Open','Partial'].includes(o.status)?btn('Simulate fill','demo-fill','')+btn('Withdraw','withdraw-one','danger')+btn('Amend order','amend-order','primary'):btn('Close','close',''))}
function reviewAmend(o,price,lot,errorHost,backAction){
 if(!o||!['Open','Partial'].includes(o.status)){toast('This order is no longer actionable.');return}
 state.detailOrder=o.id;
 let err=validateOrder({...o,price,lot},o.id);if(!err&&price===o.price&&lot===o.lot)err='Change the price or quantity before amending.';if(err){const e=errorHost;e.textContent=err;e.classList.add('visible');return}state.pendingAmend={price,lot};modal('Review amendment',`<div class="modal-details">${detailLine('Stock',o.code+' · '+o.side)}${detailLine('Price',fmt(o.price)+' → '+fmt(price))}${detailLine('Quantity (lots)',o.lot+' → '+lot+' lots')}${detailLine('Filled quantity',o.filled+' lots')}</div><div class="notice">The original order becomes Amended. A replacement order retains the filled quantity and tracks its remaining lots.</div>`,btn('Back',backAction,'')+btn('Confirm amendment','confirm-amend','primary'))
}
function withdrawConfirm(ids){state.withdrawIds=ids;const rows=state.orders.filter(o=>ids.includes(o.id)&&['Open','Partial'].includes(o.status));if(!rows.length){toast('Select an open or partial order first.');return}modal('Withdraw '+rows.length+' order'+(rows.length>1?'s':''),`<p>Only the remaining quantity on these selected orders will be withdrawn. Filled quantities stay unchanged.</p>${rows.map(o=>`<div class="batch-result"><span>${o.code} · ${o.side}</span><span>${o.lot-o.filled} lots remaining</span></div>`).join('')}`,btn('Keep orders','close','')+btn('Confirm withdrawal','confirm-withdraw','primary'))}
function ruleEditor(id,code=state.stock){const r=state.conditional.find(x=>x.id===id);state.editRule=id||null;modal(r?'Amend conditional rule':'Create conditional rule',`<p>A local rule preview. Trigger monitoring and market submission are not connected.</p><div class="form-field"><label for="rule-symbol">Stock</label><select id="rule-symbol">${stocks.map(s=>`<option ${(r?.code||code)===s.code?'selected':''}>${s.code}</option>`).join('')}</select></div><div class="field-row"><div class="form-field"><label for="rule-side">Action</label><select id="rule-side"><option ${r?.side==='Buy'?'selected':''}>Buy</option><option ${!r||r.side==='Sell'?'selected':''}>Sell</option></select></div><div class="form-field"><label for="rule-lot">Quantity (lots)</label><input id="rule-lot" type="number" min="1" step="1" value="${r?.lot||10}"></div></div><div class="form-field"><label for="rule-direction">Trigger when last price is</label><select id="rule-direction"><option value="below">At or below (Stop Loss)</option><option value="above" ${r?.direction==='above'?'selected':''}>At or above (Take Profit)</option></select></div><div class="form-field"><label for="rule-price">Trigger price</label><input id="rule-price" type="number" min="1" value="${r?.trigger||stock(code).price}"></div><p id="rule-error" class="ticket-error" role="alert"></p><div class="notice">New rules start Paused. Run and Pause change the local rule state only.</div>`,btn('Cancel','close','')+btn(r?'Save changes':'Create paused rule','save-rule','primary'))}
function guideContent(){return `<div class="doc-section"><h3>Trading Workflow</h3><p>Explore → Analyze → Trade → Review</p><p>Select a stock in Watchlist or Screener. Each panel has its own stock search. Linked panels follow the selected stock. Unlink a panel to compare another stock. Prepare orders in Buy / Sell, then review simulated orders in Orders.</p></div><div class="doc-section"><h3>Prototype coverage</h3><p>Trading workspace, symbol search, chart periods/type/indicators, order preview, amend/withdraw, selected batch withdrawal, conditional rule editor, holdings details, stock-level Technical, custom screener rules, research and theme/layout preferences.</p></div><div class="doc-section"><h3>Data and calculation assumptions</h3><p>Quote prices remain demonstrative until a dated Yahoo Finance snapshot is loaded. Account values, orderbook, running trades, charts, statements and research text remain simulated. Missing source fields display —. One demo lot is 100 shares. Estimated fees: buy 0.15%, sell 0.25%. Buying power = cash − outstanding buy value including reserved fees. Equity = cash + marked holdings. New buy fills include fees in cost basis; realized P&L deducts sell fees. Position P&L = (sample last − average cost) × shares. New buys include fees in cost basis. Historical performance is an illustrative series, not calculated account return.</p></div><div class="doc-section"><h3>Order behavior</h3><p>Executable limits fill immediately; other simulated orders stay Open until amended or filled with the demo control. The initial data includes one Partial and one Filled order. Amend retains the filled quantity and records a replacement order; withdrawal affects the remainder only. No exchange matching, actual funds movement or live condition monitoring occurs.</p></div><div class="doc-section"><h3>Design authority</h3><p>HQ Design System (renamed Page 2), Spoqa Han Sans Neo Regular/Medium/Bold, Lucide icons. Buttons 8px; cards 12px. Red means stock up / Buy; blue means stock down / Sell. Order statuses use separate text labels. Dark mode is the first-run default.</p></div><div class="doc-section"><h3>Keyboard shortcuts</h3><div class="shortcut-row"><span>Find a stock</span><span class="key">⌘ / Ctrl K</span></div><div class="shortcut-row"><span>Close a dialog</span><span class="key">Esc</span></div><div class="shortcut-row"><span>Navigate controls</span><span class="key">Tab / Shift Tab</span></div></div><div class="doc-section"><h3>Delivery boundary</h3><p>Browser-local interactions with sample data. Layout/cloud sync, live quotes, authentication, real order execution and brokerage backend integration require implementation beyond this prototype. Figma application screens have not been generated.</p></div>`}
function docs(){MAPSGuide.open()}
const actions={
 'toggle-sidebar'(button){state.sidebarCollapsed=!state.sidebarCollapsed;persist();document.querySelector('.app-shell')?.classList.toggle('sidebar-collapsed',state.sidebarCollapsed);button.innerHTML=railLogoContent();button.setAttribute('aria-label',(state.sidebarCollapsed?'Expand':'Collapse')+' side menu');button.title=(state.sidebarCollapsed?'Expand':'Collapse')+' side menu';button.setAttribute('aria-expanded',String(!state.sidebarCollapsed));icons();window.dispatchEvent(new Event('resize'))},
 'market-hours'(){const q=sessionInfo();modal('IDX market schedule',`<div class="modal-summary"><h3>${q.label} · ${q.phase}</h3><p class="tiny muted">${q.clock} · ${q.next}</p></div><table class="data"><thead><tr><th>Regular market</th><th>Mon–Thu · WIB</th><th>Friday · WIB</th></tr></thead><tbody><tr><td>Pre-opening</td><td>08:45–09:00</td><td>08:45–09:00</td></tr><tr><td>Session I</td><td>09:00–12:00</td><td>09:00–11:30</td></tr><tr><td>Break</td><td>12:00–13:30</td><td>11:30–14:00</td></tr><tr><td>Session II</td><td>13:30–15:49:59</td><td>14:00–15:49:59</td></tr><tr><td>Closing auction</td><td>15:50–16:01:59</td><td>15:50–16:01:59</td></tr><tr><td>Post-closing</td><td>16:02–16:15</td><td>16:02–16:15</td></tr></tbody></table><div class="notice">Schedule-based indicator using the device clock in Asia/Jakarta. Exchange holidays and exceptional closures are not connected. This is separate from the sample quote timestamps.</div><p><a href="https://www.idx.id/en/products-services/trading-hours-and-mechanism/" target="_blank" rel="noopener noreferrer">Official IDX trading schedule</a></p>`,btn('Close schedule','close','primary'),true)},
'restore-screen'(){let r=loadScreen();if(!r)return;state.preset=r.customRules?r.name:r.preset;state.screenSector=r.sector;state.screenMinRoe=r.minRoe;state.screenMaxPe=r.maxPe;state.customRules=r.customRules;render();toast('Saved screening rules restored.')},
close:closeModal,docs,
theme(){state.theme=state.theme==='dark'?'light':'dark';persist();render()},
search(){openGlobalSearch()},
'add-stock'(){actions.search()},
account(button){MAPSAccount.toggle(button)},
'go-portfolio'(){closeModal();state.page='portfolio';render()},
layout(){modal('Choose your workspace',`<p>Start with a layout, then keep your stock context as you work.</p><div style="display:grid;gap:12px">${['Classic','Focus'].map(l=>`<button class="preset ${state.layout===l?'active':''}" data-layout="${l}" style="border:1px solid var(--border)">${icon(l==='Classic'?'panels-top-left':'panel-top')} ${l}<small>${l==='Classic'?'Watchlist, chart, orderbook and ticket with order management.':'A wider chart and ticket, with symbol search available in the header.'}</small></button>`).join('')}</div><p>Saved in this browser. Cloud synchronization is outside this prototype.</p>`,btn('Cancel','close',''))},
customize(){actions.layout()},
'go-settings'(){closeModal();state.page='settings';render()},
pin(){state.pinned=!state.pinned;render();toast(state.pinned?state.stock+' is pinned. Switching symbols will ask for confirmation.':'Symbol unpinned.')},
'confirm-symbol'(){const code=state.nextStock,panelId=state.nextStockPanel,price=state.nextStockPrice;delete state.nextStockPanel;delete state.nextStockPrice;closeModal();selectStock(code,true,true,panelId,price)},
'chart-mode'(){state.chartMode=state.chartMode==='Candles'?'Line':'Candles';render()},
indicators(){modal('Chart indicators',`<p>Use overlays to compare price and activity in the sample chart.</p><div class="setting-row"><label for="indicator-ma">Moving average · 20-period label</label><input type="checkbox" id="indicator-ma" ${state.ma?'checked':''}></div><div class="setting-row"><label for="indicator-volume">Volume bars</label><input type="checkbox" id="indicator-volume" ${state.volume?'checked':''}></div><div class="notice">The moving average uses up to 20 sample closing prices. It remains illustrative because the underlying history is synthetic.</div>`,btn('Apply indicators','apply-indicators','primary'))},
'apply-indicators'(){state.ma=!!overlay.querySelector('#indicator-ma').checked;state.volume=!!overlay.querySelector('#indicator-volume').checked;closeModal();render()},
'expand-chart'(){modal(stock().code+' · Price chart',`<div class="chart-wrap" style="height:420px">${chart(stock(),true)}</div><p>Illustrative ${state.frame} price history · IDR per share.</p>`,btn('Close chart','close',''),true)},
'confirm-order'(){const o=state.pendingOrder;if(o.type==='Market')o.price=MAPSDemoTrading.marketPrice(stocks,o);const err=validateOrder(o);if(err){toast(err);return}const ord=createOrder(o);persist();closeModal();if(state.orderOrigin==='classic-ticket'){window.MAPSWidgets.completeTicketOrder(state.orderTicketId)}else if(state.orderOrigin!=='portfolio'){state.lot=0;state.ticketDirty=false}else state.page=state.orderReturnPage||'portfolio';state.orderOrigin=null;state.orderTab='Orders';render();toast(ord.id+' · simulated '+orderStatus(ord.status)+'.')},
'order-filter'(){modal('Filter orders',`<div class="form-field"><label for="order-symbol-filter">Symbol</label><input id="order-symbol-filter" placeholder="All symbols" value="${esc(state.orderQuery)}"></div><div class="form-field"><label for="order-status-filter">Status</label><select id="order-status-filter">${['All','Open','Rejected','Done','Withdrawn','Amended'].map(s=>`<option ${state.orderFilter===s?'selected':''}>${s}</option>`).join('')}</select></div>`,btn('Reset','reset-filter','')+btn('Apply filters','apply-order-filter','primary'))},
'apply-order-filter'(){portfolioOrderPage=1;state.orderQuery=overlay.querySelector('#order-symbol-filter').value.trim().toUpperCase();state.orderFilter=overlay.querySelector('#order-status-filter').value;closeModal();render()},
'reset-filter'(){state.orderFilter='All';state.orderQuery='';closeModal();render()},
refresh(){toast('Sample workspace refreshed. No live data source is connected.')},
'order-center'(){state.page='portfolio';state.portfolioTab='Orders & history';state.orderTab='Orders';render()},
'new-order'(){state.page='trading';render();document.querySelector('#ticket-price')?.focus()},
'withdraw-selected'(){withdrawConfirm([...state.selected])},
'withdraw-one'(){withdrawConfirm([state.detailOrder])},
'confirm-withdraw'(){
 let withdrawn=0;
 for(const id of state.withdrawIds){
  const order=state.orders.find(o=>o.id===id);
  if(!order||!['Open','Partial'].includes(order.status))continue;
  order.status='Withdrawn';state.selected.delete(id);withdrawn++;
 }
 const skipped=state.withdrawIds.length-withdrawn;
 persist();closeModal();render();
 const message=withdrawn?`Orders withdrawn: ${fmt(withdrawn)}.`:'No orders were still open.';
 toast(withdrawn&&skipped?`${message} Skipped: ${fmt(skipped)}.`:message);
},
'amend-order'(){const o=state.orders.find(x=>x.id===state.detailOrder);if(!o)return;modal('Amend '+o.code,`<p>${o.id} · ${o.filled} lots already filled. Enter the revised total quantity, including fills.</p><div class="form-field"><label for="amend-price">New price · IDR</label><input id="amend-price" type="number" min="1" value="${o.price}"></div><div class="form-field"><label for="amend-lot">Total quantity · lot</label><input id="amend-lot" type="number" min="${Math.max(1,o.filled)}" value="${o.lot}"></div><p id="amend-error" class="ticket-error" role="alert"></p>`,btn('Back','back-order','')+btn('Review changes','review-amend','primary'))},
'back-order'(){orderDetail(state.detailOrder)},
'review-amend'(){const o=state.orders.find(x=>x.id===state.detailOrder);reviewAmend(o,Number(overlay.querySelector('#amend-price').value),Number(overlay.querySelector('#amend-lot').value),overlay.querySelector('#amend-error'),'amend-order')},
'confirm-amend'(){let old=state.orders.find(x=>x.id===state.detailOrder);if(!old||!['Open','Partial'].includes(old.status)){toast('This order is no longer actionable.');return}const replacement={...old,...state.pendingAmend,...bookQueuePriority(old,state.pendingAmend.price,state.pendingAmend.lot),id:'MP-'+crypto.randomUUID().slice(0,8),status:state.pendingAmend.lot===old.filled?'Filled':old.filled?'Partial':'Open',replaces:old.id};const err=validateOrder({...old,...state.pendingAmend},old.id);if(err){toast(err);return}old.status='Amended';state.orders.unshift(replacement);if(MAPSDemoTrading.executable(stocks,replacement))MAPSDemoTrading.fill(state,stocks,replacement);persist();closeModal();window.MAPSFastTrade?.finishAmend(old.id);render();toast('Amendment accepted. Replacement order '+replacement.id)},

'new-conditional'(){ruleEditor()},
'save-rule'(){const direction=overlay.querySelector('#rule-direction').value,code=overlay.querySelector('#rule-symbol').value,side=overlay.querySelector('#rule-side').value,lot=Number(overlay.querySelector('#rule-lot').value),trigger=Number(overlay.querySelector('#rule-price').value);if(!Number.isInteger(lot)||lot<1||!Number.isFinite(trigger)||trigger<=0){let e=overlay.querySelector('#rule-error');e.textContent='Enter a positive trigger price and whole-lot quantity.';e.classList.add('visible');return}let existing=state.conditional.find(x=>x.id===state.editRule);if(existing)Object.assign(existing,{code,side,lot,trigger,direction});else state.conditional.push({id:'CR-'+(210+state.conditional.length),code,side,lot,trigger,direction,status:'Paused'});persist();closeModal();render();toast(existing?'Conditional rule amended.':'Conditional rule created in Paused state.')},
'screen-rules'(){modal('Screening rules',`<p>Combine these rules across the sample universe. All conditions must be met.</p><div class="form-field"><label for="screen-sector">Sector</label><select id="screen-sector">${['All sectors',...new Set(stocks.map(s=>s.sector))].map(x=>`<option ${state.screenSector===x?'selected':''}>${x}</option>`).join('')}</select></div><div class="field-row"><div class="form-field"><label for="screen-roe">Minimum ROE · %</label><input id="screen-roe" type="number" value="${state.screenMinRoe}"></div><div class="form-field"><label for="screen-pe">Maximum P/E · ×</label><input id="screen-pe" type="number" min="0" value="${state.screenMaxPe}"></div></div><p id="screen-error" class="ticket-error" role="alert"></p>`,btn('Cancel','close','')+btn('Apply rules','apply-screen','primary'))},
'apply-screen'(){let roe=Number(overlay.querySelector('#screen-roe').value),pe=Number(overlay.querySelector('#screen-pe').value);if(!Number.isFinite(roe)||!Number.isFinite(pe)||pe<=0){const e=overlay.querySelector('#screen-error');e.textContent='Enter valid numeric rules. P/E must be greater than zero.';e.classList.add('visible');return}state.screenSector=overlay.querySelector('#screen-sector').value;state.screenMinRoe=roe;state.screenMaxPe=pe;state.customRules=true;state.preset='Custom screen';closeModal();render()},
'save-screen'(){modal('Save screening rules',`<p>Save this rule combination in this browser.</p><div class="form-field"><label for="screen-name">Screen name</label><input id="screen-name" value="${esc(state.preset)}" maxlength="40"></div>`,btn('Cancel','close','')+btn('Save screen','confirm-save-screen','primary'))},
'confirm-save-screen'(){let name=overlay.querySelector('#screen-name').value.trim();if(!name){overlay.querySelector('#screen-name').focus();return}let rule={name,sector:state.screenSector,minRoe:state.screenMinRoe,maxPe:state.screenMaxPe,preset:state.preset,customRules:state.customRules};try{localStorage.setItem('maps-saved-screen',JSON.stringify(rule))}catch{}state.preset=name;closeModal();render();toast('“'+name+'” saved. Restore it from the screen library.')},
'analyze-current'(){state.page='trading';render()},
'create-alert'(){modal('Create price alert',`<p>A local alert note for ${state.stock}. This prototype does not monitor live prices.</p><div class="form-field"><label for="alert-price">Target price · IDR</label><input id="alert-price" type="number" min="1" value="${stock().price}"></div>`,btn('Cancel','close','')+btn('Save local alert','save-alert','primary'))},
'save-alert'(){let p=Number(overlay.querySelector('#alert-price').value);if(!Number.isFinite(p)||p<=0){toast('Enter a positive price.');return}state.alerts.push({code:state.stock,price:p});closeModal();toast('Local note saved for '+state.stock+' at '+fmt(p)+'. No live monitoring.')},
alerts(){modal('Price alerts',state.alerts.length?state.alerts.map((a,i)=>`<div class="batch-result"><span>${a.code} · ${fmt(a.price)}</span><button class="row-action" data-delete-alert="${i}">Remove</button></div>`).join(''):'<div class="empty">'+icon('bell')+'<strong>No local price alerts</strong><p>Save a target price for the selected stock. Live monitoring is not connected.</p></div>',btn('New alert for '+state.stock,'create-alert','primary'))},

'reset-demo'(){modal('Reset sample account?',`<p>This restores the initial sample orders, holdings and cash. Your theme and layout stay the same.</p>`,btn('Keep current data','close','')+btn('Reset sample account','confirm-reset','primary'))},
'demo-fill'(){const o=state.orders.find(o=>o.id===state.detailOrder);if(!o||!MAPSDemoTrading.fill(state,stocks,o)){toast('Order cannot be filled. Check its status and available balance.');return}persist();closeModal();render();toast(o.id+' filled at its demo limit price.')},
'confirm-reset'(){state.executions=[];state.realized=0;state.orders=structuredClone(seedOrders);state.holdings=structuredClone(seedHoldings);state.cash=48750000;state.selected.clear();persist();closeModal();render();toast('Sample account restored.')}
};
function portfolioDrawer(title,body,footer=''){
 const previous=overlay.contains(document.activeElement)?window.lastFocus:null;
 modal(title,body,footer);
 if(previous?.isConnected)window.lastFocus=previous;
 overlay.querySelector('.modal-backdrop').classList.add('ma-drawer-backdrop');
 overlay.querySelector('.modal').classList.add('ma-drawer');
}
function positionDetail(code){
 const hideValues=state.page==='portfolio'&&window.MAPSMultiAssetPortfolio?.valuesHidden();
 const product=MAPSInstruments.get(code), canExercise=!!product?.underlying;
 const h=holding(code);if(!h)return;
 const s=stock(code),invested=h.avg*h.lot*100,value=s.price*h.lot*100,pnl=value-invested;
 const equity=state.holdings.reduce((total,pos)=>total+stock(pos.code).price*pos.lot*100,0);
 const fields=[
  ['Balance lot',fmt(h.lot,Number.isInteger(h.lot)?0:2)],
  ['Available lot',fmt(available(code),Number.isInteger(available(code))?0:2)],
  ['Average price',money(h.avg)],['Current price',money(s.price)],
  ['Invested',money(invested)],['Market value',money(value)],
  ['Unrealized P&L',`<span class="${cls(pnl)}">${unrealizedPnl(pnl,invested?pnl/invested*100:0)}</span>`],
  ['Portfolio allocation',fmt(equity?value/equity*100:0,2)+'%'],
  ...(canExercise?MAPSInstruments.positionFields(product):[])
 ];
 portfolioDrawer('Portfolio Detail',`<div class="holding-detail-quote"><div>${MAPSHub.logo(s)}<span><strong>${s.code}</strong><small>${esc(s.name)}</small></span>${MAPSInstruments.tag(code)}</div><span><strong>${hideValues?'•••':fmt(s.price)}</strong><small class="${hideValues?'':cls(pct(s))}">${hideValues?'•••':signed(pct(s))}</small></span></div><div class="modal-details">${fields.map(([label,value])=>detailLine(label,hideValues?'•••':value)).join('')}</div><div class="holding-detail-actions">${canExercise?'':btn('Stop Loss / Take Profit','position-rule','',`data-code="${code}"`)}${btn('Transaction history','position-history','',`data-code="${code}"`)}${canExercise?MAPSInstruments.button('Exercise history','exercise-history',code):''}</div>`,btn('Buy','position-trade','buy',`data-code="${code}" data-trade-side="Buy"`)+(canExercise?MAPSInstruments.button('Exercise','exercise',code,'primary',available(code)<=0):'')+btn('Sell','position-trade','sell',`data-code="${code}" data-trade-side="Sell"`));
}
const holdingMenu=[
 ['Add to Watchlist','star','watch'],['Set Price Alert','bell','alert'],
 ['View Stock Details','chart-line','stock-details'],['Portfolio Detail','briefcase-business','position']
];
Object.assign(actions,{
 'position-open':button=>positionDetail(button.dataset.code),
 'position-more':button=>MAPSHub.openMenu(button.dataset.code,button,[],holdingMenu),
 'position-trade':button=>{const {code,tradeSide}=button.dataset;closeModal();MAPSPortfolio.open(code,tradeSide)},
 'position-rule':button=>{const {code}=button.dataset;closeModal();ruleEditor(null,code)},
 'position-history':button=>{
  const {code}=button.dataset;
  const rows=[...state.executions.filter(row=>row.code===code).map(row=>({...row,time:new Date(row.time).toLocaleString('en-GB',{timeZone:'Asia/Jakarta'})})),
   ...seedOrders.filter(row=>row.code===code&&row.filled>0).map(row=>({...row,lot:row.filled}))];
  closeModal();
  portfolioDrawer(`Transaction history · ${code}`,rows.length?`<table class="data"><thead><tr><th>Time</th><th>Side</th><th>Lot</th><th>Price</th></tr></thead><tbody>${rows.map(row=>`<tr><td>${esc(row.time)}</td><td>${row.side}</td><td>${fmt(row.lot)}</td><td>Rp${fmtTradePrice(row.price)}</td></tr>`).join('')}</tbody></table>`:MAPSHub.empty('No transactions recorded for '+code),btn('Back','position-open','',`data-code="${code}"`));
 }
});
actions['position-analyze']=el=>{closeModal();selectStock(el.dataset.code,true)};
actions['position-sell']=el=>{closeModal();selectStock(el.dataset.code,true);state.side='Sell';state.lot=Math.min(10,available());render()};
document.addEventListener('click',e=>{
 const row=e.target.closest('[data-holding-row]');
 if(row&&!e.target.closest('button,a,input,select')){
  if(row.hasAttribute('data-dock-holding-row')){row.querySelector('[data-action="dock-holding-stock"]')?.click();return}
  row.querySelector('[data-action="position-open"]')?.focus({preventScroll:true});
  positionDetail(row.dataset.holdingRow);return;
 }
 if(e.target.classList.contains('ma-drawer-backdrop')){closeModal();return}
 const el=e.target.closest('button,[data-position]');if(!el)return;
 if(el.dataset.action){e.preventDefault();actions[el.dataset.action]?.(el);return}
 if(el.dataset.page){if(el.dataset.page==='settings'&&window.MAPSSettings){MAPSSettings.open();return}if(el.dataset.page==='watchlist'&&window.MAPSStockDetail){MAPSStockDetail.open();return}if(el.dataset.page==='research'&&window.MAPSResearch){MAPSResearch.open();return}state.page=el.dataset.page;state.selected.clear();render();return}
 if(el.dataset.stock){window.MAPSStockDetail?MAPSStockDetail.open(el.dataset.stock):selectStock(el.dataset.stock);return}
 if(el.dataset.openStock){window.MAPSStockDetail?MAPSStockDetail.open(el.dataset.openStock):selectStock(el.dataset.openStock,true);return}
 if(el.dataset.quoteTab){state.quoteTab=el.dataset.quoteTab;render();return}
 if(el.dataset.frame){state.frame=el.dataset.frame;render();return}

 if(el.dataset.side){state.sizingPercent=undefined;state.side=el.dataset.side;state.ticketDirty=true;render();return}
 if(el.dataset.price){state.price=Number(el.dataset.price);state.type='Limit';state.ticketDirty=true;render();return}
 if(el.dataset.step){state.sizingPercent=undefined;const [field,direction]=el.dataset.step.split(',');let increment=field==='price'?(MAPSDemoTrading.tick(state.price)):1;state[field]=field==='price'?MAPSDemoTrading.stepPrice(Number(state.price),Number(direction)):Math.max(1,Number(state[field])+Number(direction)*increment);state.ticketDirty=true;document.querySelector(field==='price'?'#ticket-price':'#ticket-lot').value=state[field];updateTicket();return}
 if(el.dataset.percent&&el.closest('#order-form')){applyTicketSizing(el.dataset.percent);return}
 if(el.dataset.portfolioOrderPage){portfolioOrderPage+=Number(el.dataset.portfolioOrderPage);render();return}
 if(el.dataset.orderTab){portfolioOrderPage=1;state.orderTab=el.dataset.orderTab;state.selected.clear();render();return}
 if(el.dataset.orderDetail){orderDetail(el.dataset.orderDetail);return}
 if(el.dataset.portfolioTab){portfolioOrderPage=1;state.portfolioTab=el.dataset.portfolioTab;state.orderTab='Orders';render();return}
 if(el.dataset.position){positionDetail(el.dataset.position);return}
 if(el.dataset.preset){state.preset=el.dataset.preset;state.customRules=false;state.screenSector='All sectors';state.screenMinRoe=0;state.screenMaxPe=100;render();return}
 if(el.dataset.ruleToggle){const r=state.conditional.find(x=>x.id===el.dataset.ruleToggle);r.status=r.status==='Active'?'Paused':'Active';persist();render();toast(r.id+' is '+r.status.toLowerCase()+'. No live condition monitoring.');return}
 if(el.dataset.ruleEdit){ruleEditor(el.dataset.ruleEdit);return}
 if(el.dataset.layout){state.layout=el.dataset.layout;state.lastSaved='Layout saved';persist();closeModal();render();return}
 if(el.dataset.article){const i=Number(el.dataset.article);modal('Research preview',`<span class="tag demo">ILLUSTRATIVE ARTICLE</span><h2 style="font-size:22px;margin:18px 0">${newsList()[i]}</h2><p>This is sample research copy for the ${state.stock} workflow. It demonstrates article reading while preserving symbol context. No claims about current financial results or market events are made.</p><p>Review the company overview and financial table alongside its chart before preparing a simulated order.</p>`,btn('Open '+state.stock+' workspace','article-workspace','primary'),true);return}

 if(el.dataset.deleteAlert){state.alerts.splice(Number(el.dataset.deleteAlert),1);actions.alerts()}
});
actions['article-workspace']=()=>{closeModal();state.page='trading';state.quoteTab='Overview';render()};
document.addEventListener('submit',e=>{if(e.target.id==='order-form'){e.preventDefault();orderPreview()}});
function applyTicketSizing(percent){
 setTicketSizing(state,ticketSizingBasis(state.stock,state),percent);
 state.ticketDirty=true;
 document.querySelector('#ticket-lot').value=state.lot;
 updateTicket();
 document.querySelector('#ticket-error')?.classList.remove('visible');
}
document.addEventListener('input',e=>{const el=e.target;if(el.id==='ticket-cash-percent'){applyTicketSizing(el.value);return}if(el.id==='ticket-price'||el.id==='ticket-lot'){state.sizingPercent=undefined;state[el.id==='ticket-price'?'price':'lot']=Number(el.value);state.ticketDirty=true;updateTicket();document.querySelector('#ticket-error')?.classList.remove('visible')}});
document.addEventListener('change',e=>{const el=e.target;if(el.id==='ticket-type'){state.sizingPercent=undefined;state.type=el.value;state.ticketDirty=true;render();document.getElementById('ticket-type')?.focus({preventScroll:true});return}if(el.id==='trending-select'){state.trending=el.value;persist();render()}if(el.id==='watchlist-select'){state.watchlist=el.value;render()}if(el.id==='ticket-expiry'){state.expiry=el.value;state.ticketDirty=true}if(el.id==='ticket-market'){state.market=el.value;state.ticketDirty=true;render()}if(el.dataset.selectOrder){el.checked?state.selected.add(el.dataset.selectOrder):state.selected.delete(el.dataset.selectOrder);render()}if(el.id==='select-all-orders'){el.closest('table').querySelectorAll('[data-select-order]:enabled').forEach(box=>el.checked?state.selected.add(box.dataset.selectOrder):state.selected.delete(box.dataset.selectOrder));render()}if(el.id==='layout-select'){state.layout=el.value;persist();render()}if(el.id==='mobile-symbol'||el.id==='research-symbol'){selectStock(el.value)}});
document.addEventListener('keydown',e=>{if(!e.defaultPrevented&&!e.shiftKey&&!e.altKey&&(window.MAPSKeyboard?MAPSKeyboard.isPrimary(e):(e.metaKey||e.ctrlKey))&&(!window.MAPSKeyboard||MAPSKeyboard.isEnabled('stock'))&&e.key.toLowerCase()==='k'){e.preventDefault();actions.search()}});
render();

updateBookSession();
function expireDayOrders(now=new Date()){
 const sessionDay=day=>day.toLocaleDateString('en-CA',{timeZone:'Asia/Jakarta'});
 const today=sessionDay(now),clock=sessionInfo(now).clock;
 let expired=false;
 for(const order of state.orders){
  if(!['Open','Partial'].includes(order.status)||!['DAY','SESSION1'].includes(order.expiry)||!order.submittedAt)continue;
  const placed=new Date(order.submittedAt);
  const cutoff=day=>order.expiry==='SESSION1'?(day.weekday==='Fri'?'11:30:00 WIB':'12:00:00 WIB'):order.market==='Nego'?'16:30:00 WIB':'16:15:00 WIB';
  const session=sessionInfo(placed);
  if(['Sat','Sun'].includes(session.weekday)||session.clock>=cutoff(session)){do{placed.setUTCDate(placed.getUTCDate()+1)}while(['Sat','Sun'].includes(sessionInfo(placed).weekday))}
  const day=sessionDay(placed);
  if(day<today||(day===today&&clock>=cutoff(sessionInfo(placed)))){order.status='Expired';expired=true}
 }
 if(expired){persist();render()}
}
setInterval(()=>{updateFooterSession();updateBookSession();expireDayOrders()},1000);
