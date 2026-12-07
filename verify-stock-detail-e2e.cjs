const authenticate=require('./tools/auth-test-session.cjs');
const base=process.env.MAPS_TEST_URL||'http://127.0.0.1:4173';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const browser=await chromium.launch({headless:true,channel:'chrome'});try{
 const context=await browser.newContext({viewport:{width:1600,height:1050},reducedMotion:'reduce'});await context.addInitScript(()=>sessionStorage.setItem('maps-demo-login-v1','1'));
 const mock=route=>route.fulfill({contentType:'application/javascript',body:`{const f=document.createElement('iframe');f.srcdoc='<html><body>TradingView fixture</body></html>';document.currentScript.parentElement.querySelector('.tradingview-widget-container__widget').appendChild(f)}`});await context.route('https://s3.tradingview.com/**',mock);
 const page=await context.newPage(),errors=[];page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));await authenticate(context);await page.goto(base);await page.locator('[data-page=trading]').click();
 const classicScroll=await page.evaluate(()=>{
  const workspace=document.querySelector('#workspace');
  workspace.scrollTop=260;
  const expected=workspace.scrollTop;
  const tape=workspace.querySelector('[data-widget-type="market-tape"] tbody');
  const current=[...tape.children];
  // A tape update may adjust the tape's own viewport, never the workspace.
  current.forEach((row,i)=>row.dataset.tradeId='original-'+i);
  const next='<tr data-trade-id="test-scroll"><td>New trade</td></tr>'+tape.innerHTML;
  MAPSLive.syncTape(tape,next);
  const afterTape=workspace.scrollTop;
  render();
  return {expected,afterTape,afterRender:document.querySelector('#workspace').scrollTop};
 });
 assert(classicScroll.expected>0,'Classic has a scrollable workspace');
 assert.equal(classicScroll.afterTape,classicScroll.expected);
 assert.equal(classicScroll.afterRender,classicScroll.expected);
 for(const type of ['orderbook','ticket']){
  const widget=page.locator(`[data-widget-type="${type}"]`).first();
  await widget.locator('[data-wm-search]').click();
  const query=widget.getByRole('combobox',{name:/stock search/});
  assert.equal((await query.inputValue()).length,4);
  assert(await query.evaluate(input=>{
   const style=getComputedStyle(input);
   const measure=document.createElement('canvas').getContext('2d');
   measure.font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
   return input.clientWidth>=Math.ceil(measure.measureText(input.value).width)
    && input.getBoundingClientRect().right<=input.closest('.wm-widget-header').getBoundingClientRect().right;
  }),type+' fits the full four-character ticker without clipping');
  await query.press('Escape');
 }
 const initiallyActive=page.locator('.wm-widget.wm-keyboard-active');
 assert.equal(await initiallyActive.evaluate(el=>getComputedStyle(el).outlineStyle),'none','The default active panel has no visible outline when a workspace opens');
 const bookWidget=page.locator('[data-widget-type="orderbook"]').first();
 const widgetFrame=()=>bookWidget.evaluate(el=>[getComputedStyle(el).borderColor,getComputedStyle(el).boxShadow]);
 const frameBeforeHover=await widgetFrame();
 await bookWidget.locator('.book-rows').hover();
 assert.deepEqual(await widgetFrame(),frameBeforeHover,'A workspace widget has no frame highlight on hover');
 assert.equal(await bookWidget.evaluate(el=>{el.focus({preventScroll:true});return getComputedStyle(el).outlineStyle}),'none','Opening or focusing a widget does not outline its frame');

 const bookUpdate=await page.evaluate(()=>{
  const tile=document.querySelector('[data-widget-type="orderbook"]');
  const row=tile.querySelector('tbody tr'),price=row.querySelector('button[data-price]');
  const oldPrice=price.dataset.price;
  const changed=stocks.filter(stock=>stock.price>1).map(stock=>[stock,stock.price]);
  try {
   for(const [stock,previous] of changed)stock.price=MAPSDemoTrading.stepPrice(previous,1);
   MAPSWidgets.liveRefresh([]);
   return {rowStable:tile.querySelector('tbody tr')===row,
    priceStable:row.querySelector('button[data-price]')===price,
    priceUpdated:price.dataset.price!==oldPrice,
    noFlash:!row.querySelector('.live-up,.live-down,.live-flat')};
  } finally {
   for(const [stock,previous] of changed)stock.price=previous;
   MAPSWidgets.liveRefresh([]);
  }
 });
 assert.deepEqual(bookUpdate,{rowStable:true,priceStable:true,priceUpdated:true,noFlash:true});
 await page.locator('[data-classic-slot="first"][data-widget-type="ticket"] [data-ticket-field="ticket-lot"]').fill('7');
 const workspace=()=>page.evaluate(()=>({layouts:localStorage.getItem('maps-workspaces-v2'),stock:state.stock,price:state.price,lot:state.lot,dirty:state.ticketDirty}));const baseline=await workspace();
 const account=()=>page.evaluate(()=>JSON.stringify({cash:state.cash,orders:state.orders,executions:state.executions,holdings:state.holdings})),beforeAccount=await account();
 await page.locator('[data-page="markets"]').click();const target=await page.locator('.mk-discover [data-hub-stock]').first().getAttribute('data-hub-stock');await page.locator(`.mk-discover [data-hub-stock="${target}"]`).first().click();assert.equal(await page.locator('[data-sd-page]').getAttribute('data-detail-code'),target);assert.deepEqual(await workspace(),baseline);
 await page.locator('.sd-watchlist [data-stock="BBCA"]').click();assert.match(page.url(),/#watchlist\/BBCA$/);const chart=page.locator('.sd-detail-panel .sd-chart iframe');await chart.waitFor();const frame=await chart.elementHandle();
 const details=page.getByRole('tablist',{name:'Details',exact:true});
 const detailBody=page.locator('.sd-detail-panel .sd-detail-content');
 assert.equal(await page.locator('.topbar-stock [data-fund-analyst]').count(),0);
 for(const label of ['Trade Book','Broker Summary','Technical','Corporate Action','Analyst Recommendations','News','Profile','Historical Price','Fundamental']){
  await details.getByRole('tab',{name:label,exact:true}).click();
  assert((await detailBody.innerText()).trim().length>0,label);
 }
 await detailBody.locator('[data-financial-field="kind"]').selectOption('balance');
 await detailBody.getByRole('button',{name:'Quarterly',exact:true}).click();
 assert(await detailBody.getByRole('heading',{name:'Balance Sheet'}).isVisible());
 assert.deepEqual(await workspace(),baseline,'Report filters do not dirty workspace');
 await details.getByRole('tab',{name:'Chart',exact:true}).click();assert(await frame.evaluate(el=>el.isConnected),'Chart frame is retained between tabs');assert.equal(await page.locator('.sd-detail-content .wm-chart-toolbar,[data-sd-frame]').count(),0);
 const market=page.getByRole('tablist',{name:'Market',exact:true});
 for(const tab of ['Stock Order Detail','Stock Trade History','Trade Book','Orderbook'])await market.getByRole('tab',{name:tab,exact:true}).click();
 assert.equal(await page.locator('.sd-watchlist [data-wl-display]').count(),0);
 const spark=page.locator('.sd-watchlist [data-wl-row="BBCA"] .hub-spark');
 assert(await spark.isVisible());
 const aligned=await page.locator('.sd-watchlist .wl-row').evaluateAll(rows=>{
  const charts=rows.map(row=>row.querySelector('.hub-spark').getBoundingClientRect());
  const prices=rows.map(row=>row.querySelector('.wl-px').getBoundingClientRect());
  return rows.length>1&&charts.every(chart=>Math.abs(chart.left-charts[0].left)<1)
   &&prices.every(price=>Math.abs(price.right-prices[0].right)<1)
   &&charts.every((chart,i)=>Math.abs((chart.top+chart.bottom-prices[i].top-prices[i].bottom)/2)<1);
 });
 assert(aligned,'Watchlist charts and prices share aligned columns');

 const reference= spark.locator('.hub-spark-reference');
 assert.equal(await reference.getAttribute('y1'),await reference.getAttribute('y2'));
 const hideWatchlist=page.getByRole('button',{name:'Hide watchlist',exact:true});
 const hidePosition=await hideWatchlist.boundingBox(),listPosition=await page.locator('#sd-watchlist-panel').boundingBox();
 assert(Math.abs(hidePosition.x+hidePosition.width/2-listPosition.x)<2);
 assert(Math.abs((hidePosition.y+hidePosition.height/2)-(listPosition.y+listPosition.height/2))<2);
 await hideWatchlist.click();
 const showWatchlist=page.getByRole('button',{name:'Show watchlist',exact:true});
 assert.equal(await showWatchlist.getAttribute('aria-expanded'),'false');
 assert.equal(await page.locator('#sd-watchlist-panel').isVisible(),false);
 await showWatchlist.click();
 assert.equal(await hideWatchlist.getAttribute('aria-expanded'),'true');
 await page.locator('.sd-watchlist [data-wl-menu="groups"]').click();
 await page.locator('.sd-watchlist [data-wl-pick="default"]').click();
 const sortControl=page.locator('.sd-watchlist [data-wl-menu="sort"]');
 await sortControl.click();
 const sortMenu=page.getByRole('dialog',{name:'Sort watchlist'});
 await sortMenu.getByRole('combobox',{name:'Sort by'}).selectOption('Volume');
 await sortMenu.getByRole('combobox',{name:'Order'}).selectOption('Descending');
 await sortMenu.getByRole('button',{name:'Save',exact:true}).click();
 assert.equal(await sortControl.getAttribute('aria-label'),'Sort: Volume ↓');
 await page.locator('.sd-watchlist [data-wl-menu="groups"]').click();
 await page.locator('.sd-watchlist [data-wl-pick="all"]').click();
 await page.locator('.sd-watchlist [data-wl-menu="add"]').click();
 const stockSearch=page.getByRole('searchbox',{name:'Search Stocks'});
 assert(await stockSearch.evaluate(input=>{
  const popup=input.closest('.wl-search'),results=popup.querySelector('ul');
  const top=input.getBoundingClientRect().top,closeTop=popup.querySelector('[data-wl-close]').getBoundingClientRect().top;
  results.scrollTop=100;
  return results.scrollTop>0&&input.getBoundingClientRect().top===top&&popup.querySelector('[data-wl-close]').getBoundingClientRect().top===closeTop;
 }),'The Watchlist search and close button stay fixed while results scroll');

 assert.equal(await stockSearch.evaluate(el=>getComputedStyle(el).outlineStyle),'none');
 await stockSearch.fill('zz-no-result');
 await page.getByText('No results',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Clear search'}).click();
 assert.equal(await stockSearch.inputValue(),'');
 const newCode=await page.evaluate(()=>stocks.find(s=>!MAPSWatchlists.codesFor('all').includes(s.code)).code);
 await stockSearch.fill(newCode);
 await page.locator(`[data-wl-add="${newCode}"]`).click();
 assert(await page.evaluate(code=>MAPSWatchlists.codesFor('all').includes(code)&&MAPSWatchlists.codesFor(MAPSWatchlists.DEFAULT).includes(code),newCode));
 assert.equal(await page.getByRole('button',{name:'Close search'}).locator('svg.lucide-x').count(),1);
 await page.getByRole('button',{name:'Close search'}).click();
 await page.evaluate(code=>MAPSWatchlists.add('banks',code),newCode);
 await page.locator(`.sd-watchlist [data-wl-row="${newCode}"]`).click({button:'right'});
 await page.getByRole('menuitem',{name:'Remove from All Watchlists'}).click();
 assert(await page.evaluate(code=>MAPSWatchlists.lists().every(list=>list.id==='portfolio'||!list.codes.includes(code)),newCode));
 assert.equal(await page.locator(`.sd-watchlist [data-wl-row="${newCode}"]`).count(),0);


 const marketCards=page.getByRole('complementary',{name:'Market cards'});
 const cardHeights=[];
 for(const height of [1050,650]){
  await page.setViewportSize({width:1600,height});
  const layout=await page.evaluate(()=>{
   const workspace=document.querySelector('#workspace'), heading=document.querySelector('.sd-heading');
   const watchRows=document.querySelector('.sd-watchlist .watch-rows');
   const book=document.querySelector('.sd-book-panel'), tape=document.querySelector('.sd-activity-panel');
   const column=book.parentElement, broker=tape.nextElementSibling;
   const orderRows=book.querySelector('.sd-orderbook-rows .sd-table-wrap');
   const prices=[...orderRows.querySelectorAll('tbody tr')];
   const visiblePrices=()=>prices.filter(row=>row.getBoundingClientRect().top>=orderRows.querySelector('thead th').getBoundingClientRect().bottom-.5&&row.getBoundingClientRect().bottom<=orderRows.getBoundingClientRect().bottom+.5);
   const visibleCount=visiblePrices().length;
   orderRows.scrollTop=orderRows.scrollHeight;
   const canReachLastPrice=visiblePrices().includes(prices.at(-1));
   orderRows.scrollTop=0;
   const watchHeight=watchRows.clientHeight;
   const before=heading.getBoundingClientRect().top;
   workspace.scrollTop=100;
   watchRows.scrollTop=100;
   return {pageFixed:workspace.scrollTop===0&&heading.getBoundingClientRect().top===before,
    watchScrolls:watchRows.scrollTop>0&&watchRows.clientHeight===watchHeight, visibleCount, canReachLastPrice, tapeAfterBook:book.nextElementSibling===tape,
    marketScrolls:column.scrollHeight>column.clientHeight, brokerAfterTape:broker.getAttribute('aria-label')==='Broker Summary',
    marketResizeHandles:document.querySelectorAll('[data-sd-resize=market-row]').length};
  });
  assert.deepEqual(layout,{pageFixed:true,watchScrolls:true,visibleCount:10,canReachLastPrice:true,tapeAfterBook:true,marketScrolls:true,brokerAfterTape:true,marketResizeHandles:0});
  cardHeights.push(await marketCards.locator(':scope > section').evaluateAll(cards=>cards.map(card=>card.offsetHeight)));
 }
 assert.deepEqual(cardHeights[0],cardHeights[1],'Market cards keep their heights at both viewport sizes');
 const marketWidth=await marketCards.evaluate(el=>el.offsetWidth);
 await page.getByRole('separator',{name:'Resize market column'}).press('ArrowLeft');
 assert(await marketCards.evaluate(el=>el.offsetWidth)>marketWidth,'Horizontal resize widens the market column');
 assert.deepEqual(await marketCards.locator(':scope > section').evaluateAll(cards=>cards.map(card=>card.offsetHeight)),cardHeights[1]);

 await marketCards.getByRole('heading',{name:'Broker Summary',exact:true}).scrollIntoViewIfNeeded();
 assert(await marketCards.evaluate(el=>el.scrollTop>0),'Scroll reaches Broker Summary');
 const summary=marketCards.getByRole('region',{name:'Broker Summary',exact:true});
 assert.doesNotMatch(await summary.innerText(),/Simulated broker activity/);
 assert.equal(await summary.getByRole('meter',{name:'Broker Action'}).count(),1);
 assert.doesNotMatch(await summary.innerText(),/The gap was/);
 const priceRow=page.locator('.sd-orderbook-rows tbody tr').nth(1);
 await priceRow.locator('.sd-price').first().hover();
 const rowBackgrounds=await priceRow.locator('td').evaluateAll(cells=>cells.map(cell=>getComputedStyle(cell).backgroundColor));
 const idleBackground=await page.locator('.sd-orderbook-rows tbody tr').first().locator('td').first().evaluate(cell=>getComputedStyle(cell).backgroundColor);
 assert(rowBackgrounds.every(color=>color===rowBackgrounds[0]&&color!==idleBackground),'Price hover highlights every cell in its row');
 const tapeRow=page.locator('[data-sd-tape] tbody tr[data-trade-id]').first();
 await tapeRow.hover();
 const tapeBackgrounds=await tapeRow.locator('td').evaluateAll(cells=>cells.map(cell=>getComputedStyle(cell).backgroundColor));
 assert.deepEqual(tapeBackgrounds,Array(tapeBackgrounds.length).fill(rowBackgrounds[0]),'Running Trade uses the same full-row hover as Orderbook');
 const depthUpdate=await page.evaluate(()=>{
  const row=document.querySelector('.sd-orderbook-rows tbody tr:nth-child(2)');
  const before=[...row.cells].map(cell=>cell.textContent);
  const originalLot=MAPSLive.lot;
  try {
   MAPSLive.lot=(code,level,base)=>base+1600;
   MAPSStockDetail.refreshMarketData();
   const after=[...row.cells].map(cell=>cell.textContent);
   return {rowStable:document.querySelector('.sd-orderbook-rows tbody tr:nth-child(2)')===row,
    depthChanged:[0,1,4,5].every(i=>before[i]!==after[i]),
    pricesStable:[2,3].every(i=>before[i]===after[i])};
  } finally {
   MAPSLive.lot=originalLot;
   MAPSStockDetail.refreshMarketData();
  }
 });
 assert.deepEqual(depthUpdate,{rowStable:true,depthChanged:true,pricesStable:true});
 const stream=await page.evaluate(()=>{
  const body=document.querySelector('[data-sd-tape] tbody'),previous=body.firstElementChild;
  const tape=MAPSLive.tape('BBCA'),inserted={...tape[0],id:'test-trade',time:new Date()};
  tape.unshift(inserted);
  MAPSStockDetail.refreshMarketData();
  const stable=body.children[1]===previous;
  const newAtTop=body.firstElementChild.dataset.tradeId==='test-trade';
  MAPSStockDetail.refreshMarketData();
  const noDuplicates=body.querySelectorAll('[data-trade-id="test-trade"]').length===1;
  tape.shift();
  MAPSStockDetail.refreshMarketData();
  return {stable,newAtTop,noDuplicates};
 });
 assert.deepEqual(stream,{stable:true,newAtTop:true,noDuplicates:true});
 const marketScroll=await page.evaluate(()=>{
  const column=document.querySelector('.sd-right'),tape=MAPSLive.tape('BBCA'),original=tape.slice();
  try{
   tape.splice(2);
   MAPSStockDetail.refreshMarketData();
   const table=column.querySelector('[data-sd-tape] .sd-table-wrap');
   column.scrollTop=300;
   const before=column.scrollTop;
   tape.unshift({...tape[0],id:'market-scroll-test'});
   MAPSStockDetail.refreshMarketData();
   return {before,after:column.scrollTop,tapeFits:table.scrollHeight<=table.clientHeight};
  }finally{
   tape.splice(0,tape.length,...original);
   MAPSStockDetail.refreshMarketData();
  }
 });
 assert(marketScroll.before>0&&marketScroll.tapeFits);
 assert.equal(marketScroll.after,marketScroll.before,'New trades do not move the market column scroll');

 await page.getByRole('region',{name:'Running Trade'}).getByRole('button',{name:'Pause'}).click();
 await page.getByRole('region',{name:'Running Trade'}).getByRole('button',{name:'Resume'}).click();
 await page.setViewportSize({width:1600,height:1050});
 assert.equal(await page.locator('.sd-account,.sd-account-toggle,[data-sd-resize="row"]').count(),0);
 assert.equal(await page.locator('.sd-detail-panel').evaluate(el=>Math.abs(el.getBoundingClientRect().height-el.parentElement.getBoundingClientRect().height)<2),true);
 await page.locator('.header-orders [data-action="portfolio-buy"]').click();assert.equal(await page.locator('[data-po-stock-search] span').textContent(),'BBCA');await page.locator('[data-action="portfolio-review"]').click();await page.getByRole('button',{name:'Back',exact:true}).click();await page.locator('[data-trade-close]').click();assert.equal(await account(),beforeAccount,'Review does not submit an order');
 await page.locator('[data-page="news"]').click();const tag=page.locator('[data-news-stock]').first(),code=await tag.getAttribute('data-news-stock');await tag.click();assert.equal(await page.locator('[data-sd-page]').getAttribute('data-detail-code'),code);
 await page.locator('[data-page="trading"]').click();assert.equal(await page.locator('[data-classic-slot="first"][data-widget-type="ticket"] [data-ticket-field="ticket-lot"]').inputValue(),'7');assert.deepEqual(await workspace(),baseline);await page.locator('[data-page="watchlist"]').click();await page.locator('.wl-row[data-stock="BBRI"]').click();assert.equal(await page.locator('[data-sd-page]').getAttribute('data-detail-code'),'BBRI');
 await page.reload();await page.locator('[data-sd-page]').waitFor();assert.equal(await page.locator('[data-sd-page]').getAttribute('data-detail-code'),'BBRI');await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));fs.mkdirSync('test-results',{recursive:true});await page.screenshot({path:'test-results/stock-detail-mobile-e2e.png'});
 await page.evaluate(()=>{
  for(const code of ['AADI','WIFI','MKNT','BMRI'])MAPSWatchlists.add(MAPSWatchlists.DEFAULT,code);
  MAPSStockDetail.open('BMRI');
 });
 for(const [code,badge] of [['AADI','4x'],['WIFI','2x'],['MKNT','SUSPENDED']]){
  const row=page.locator(`.sd-watchlist [data-wl-row="${code}"]`);
  assert.equal(await row.locator(badge==='SUSPENDED'?'.mk-board-tag.suspended':'.mk-board-tag.leverage').textContent(),badge);
  assert.equal(await row.locator('.wl-name').textContent(),await page.evaluate(code=>stock(code).name,code));
 }
 assert.equal(await page.locator('.sd-watchlist .mk-board-tag.suspended').count(),1);
 const issuer=page.locator('.sd-heading');
 await page.evaluate(()=>MAPSStockDetail.open('BMRI'));
 const issuerSearch=issuer.getByRole('button',{name:'Search issuer stock (BMRI)'}),issuerLogo=issuerSearch.locator('.hub-logo img');
 assert.equal(await issuerLogo.getAttribute('src'),'assets/stocks/figma/BMRI.png');
 await issuerLogo.click();
 const issuerInput=issuer.getByRole('combobox',{name:'Issuer stock search'});
 assert.equal(await issuerInput.inputValue(),'BMRI');
 await issuerInput.press('Escape');
 assert.equal(await issuerSearch.evaluate(el=>el===document.activeElement),true);
 assert.equal(await issuer.locator('.mk-board-tag.suspended').count(),0);
 await page.evaluate(()=>MAPSStockDetail.open('MKNT'));
 assert.equal(await issuer.locator('.mk-board-tag.suspended').textContent(),'SUSPENDED');
 assert.deepEqual(await page.evaluate(()=>stocks.filter(s=>MAPSMarkets.isSuspended(s.code)).map(s=>s.code)),['MKNT']);
 await page.evaluate(()=>MAPSStockDetail.open('MTFN'));
 assert.deepEqual(await issuer.locator('[data-sd-notation]').allTextContents(),['E • L • Y • X']);
 await issuer.getByRole('button',{name:'Notasi Khusus E, L, Y, X'}).click();
 const notation=page.getByRole('dialog',{name:'Notasi Khusus · MTFN'});
 assert.match(await notation.textContent(),/Papan Pemantauan Khusus/);
 assert.deepEqual(await notation.locator('li > strong').allTextContents(),['E','L','Y','X']);
 assert.equal(await issuer.locator('[data-sd-stock-types]').count(),1);
 assert.equal(await notation.getByRole('link').count(),0);
 await notation.getByRole('button',{name:'Close dialog'}).click();
 await page.evaluate(()=>MAPSStockDetail.open('BNBR'));
 assert.deepEqual(await issuer.locator('.sd-type-letter').allTextContents(),['M','A']);
 await page.evaluate(()=>MAPSStockDetail.open('TLKM'));
 assert.deepEqual(await issuer.locator('.sd-type-letter').allTextContents(),['S','M','D']);
 await issuer.getByRole('button',{name:/^Stock Type/}).click();
 const typeLegend=page.getByRole('dialog',{name:'Stock Type · TLKM'});
 assert.deepEqual(await typeLegend.locator('.sd-type-letter').allTextContents(),['S','M','D']);
 assert.equal(await typeLegend.getByText('Tercatat',{exact:true}).count(),0);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Stock tag groups fit on a narrow screen');
 await typeLegend.getByRole('button',{name:'Close dialog'}).click();
 assert.equal(await issuer.locator('.sd-issuer-tags [data-sd-stock-types]').count(),1);
 assert.equal(await issuer.getByRole('button',{name:'IDX',exact:true}).count(),0);
 assert.equal(await issuer.locator('.sd-company-label').textContent(),await page.evaluate(()=>stock('TLKM').name));
 assert.equal(await issuer.getByRole('button',{name:'Syariah',exact:true}).count(),0);
 await page.evaluate(()=>{
  MAPSWatchlists.add(MAPSWatchlists.DEFAULT,'GOTO');
  MAPSWatchlists.add(MAPSWatchlists.DEFAULT,'MTFN');
  MAPSStockDetail.open('GOTO');
 });
 const gotoWatchRow=page.locator('.sd-watchlist [data-wl-row="GOTO"]');
 assert.equal(await gotoWatchRow.locator('.mk-board-tag.notation').textContent(),'N');
 const multipleNotations=page.locator('.sd-watchlist [data-wl-row="MTFN"] .mk-board-tag.notation');
 assert.equal(await multipleNotations.textContent(),'!');
 assert.deepEqual(await multipleNotations.evaluate(el=>[el.offsetWidth,el.offsetHeight]),[16,16]);
 assert.equal(await issuer.locator('[data-sd-notation]').textContent(),'N');
 assert.equal(await gotoWatchRow.locator('.mk-board-tag.leverage').textContent(),'5x');
 assert.equal(await gotoWatchRow.locator('.stock-classification.sector').isVisible(),false);
 assert.equal(await issuer.locator('.stock-classification.sector').isVisible(),true);
 const holdingBadges=await page.evaluate(()=>{
  const template=document.createElement('template');
  template.innerHTML=positionsTable(false,[{code:'GOTO',avg:50,lot:1},{code:'TLKM',avg:60,lot:1}]);
  return [...template.content.querySelectorAll('.holding-symbol .tag,.holding-symbol .mk-board-tag')].map(tag=>tag.textContent);
 });
 assert.deepEqual(holdingBadges,['N'],'Stock holdings show notation only');
 const actionFilter=page.locator('[data-sd-filter="side"]');
 await actionFilter.focus();
 assert.equal(await actionFilter.evaluate(el=>getComputedStyle(el).outlineStyle),'none');

 await page.evaluate(()=>MAPSStockDetail.open('TAYS'));
 assert.equal(await issuer.locator('[data-sd-stock-types]').count(),0);

 await page.evaluate(()=>MAPSStockDetail.open('BBCA'));
 await issuer.getByRole('button',{name:'Sector Banking',exact:true}).click();
 const sectorDrawer=page.getByRole('dialog',{name:'Banking',exact:true});
 assert(await sectorDrawer.evaluate(el=>el.classList.contains('ma-drawer')));
 const bankingCodes=await page.evaluate(()=>stocks.filter(s=>s.sector==='Banking').map(s=>s.code).sort((a,b)=>a.localeCompare(b)));
 const drawerCodes=await sectorDrawer.locator('[data-detail-stock]').evaluateAll(rows=>rows.map(row=>row.dataset.detailStock));
 assert.deepEqual(drawerCodes,bankingCodes);
 assert.equal(await sectorDrawer.locator('[aria-current=true]').getAttribute('data-detail-stock'),'BBCA');
 assert.equal(await sectorDrawer.locator('.sd-sector-count').textContent(),bankingCodes.length+' stocks');
 const sectorSearch=sectorDrawer.getByRole('searchbox',{name:'Search sector stocks'});
 const fixedSectorHeader=await sectorDrawer.evaluate(drawer=>{
  const query=drawer.querySelector('[data-sd-sector-query]'),count=drawer.querySelector('.sd-sector-count');
  const results=drawer.querySelector('.sd-sector-results');
  const headerTop=[query.getBoundingClientRect().top,count.getBoundingClientRect().top];
  results.scrollTop=200;
  return results.scrollTop>0&&query.getBoundingClientRect().top===headerTop[0]&&count.getBoundingClientRect().top===headerTop[1];
 });
 assert(fixedSectorHeader,'Sector search and count stay visible while the stock list scrolls');

 await sectorSearch.fill('zz-no-result');
 assert(await sectorDrawer.getByText('No matching stocks').isVisible());
 const clearSector=sectorDrawer.getByRole('button',{name:'Clear sector search'});
 assert.equal(await clearSector.locator('svg.lucide-circle-x').count(),1);
 await clearSector.click();
 assert.equal(await sectorSearch.inputValue(),'');
 assert.equal(await clearSector.count(),0);
 await sectorSearch.fill('BMRI');
 assert.deepEqual(await sectorDrawer.locator('.sd-sector-stocks li:visible button').evaluateAll(rows=>rows.map(row=>row.dataset.detailStock)),['BMRI']);
 await sectorDrawer.locator('[data-detail-stock=BMRI]').click();
 assert.equal(await sectorDrawer.count(),0);
 assert.equal(await page.locator('[data-sd-page]').getAttribute('data-detail-code'),'BMRI');
 await page.locator('[data-page="markets"]').click();
 await page.locator('.topbar').getByRole('button',{name:'Search Stocks',exact:true}).click();
 const globalQuery=page.getByRole('combobox',{name:'Search Stocks'});
 const clearGlobal=page.getByRole('button',{name:'Clear stock search'});
 assert.equal(await clearGlobal.isVisible(),false);
 await globalQuery.fill('BBCA');
 assert.equal(await clearGlobal.isVisible(),true);
 await clearGlobal.click();
 assert.equal(await globalQuery.inputValue(),'');
 assert.equal(await clearGlobal.isVisible(),false);
 assert.equal(await page.getByText('Recent Search',{exact:true}).isVisible(),true);
 await globalQuery.press('Escape');
 await page.locator('[data-page="watchlist"]').click();
 for(const viewport of [{width:1440,height:860},{width:390,height:550}]){
  await page.setViewportSize(viewport);
  await page.evaluate(()=>MAPSFastTrade.open('MKNT'));
  const dock=page.locator('#ft-dock');
  await dock.locator('.ft-ladder').waitFor();
  const fit=await dock.evaluate(el=>{
   const form=el.querySelector('.ft-quick-order'),shortcuts=form.querySelector('.ft-quick-shortcuts');
   const ladder=el.querySelector('[data-ft-scroll]'),top=form.getBoundingClientRect().top;
   const before=ladder.scrollTop;
   ladder.scrollTop=before===0?80:0;
   return {allControlsFit:form.scrollHeight<=form.clientHeight+1&&shortcuts.getBoundingClientRect().bottom<=form.getBoundingClientRect().bottom,
    ladderScrolls:ladder.clientHeight>0&&ladder.scrollTop!==before,
    formStaysFixed:form.getBoundingClientRect().top===top};
  });
  assert.deepEqual(fit,{allControlsFit:true,ladderScrolls:true,formStaysFixed:true});
  await dock.getByRole('button',{name:'Close trading panel'}).click();
 }
 const fresh=await browser.newContext();await fresh.route('https://s3.tradingview.com/**',mock);const deep=await fresh.newPage();deep.on('pageerror',e=>errors.push(e.message));await deep.goto(base+'/#watchlist/TLKM');await deep.getByRole('button',{name:'Login with User ID',exact:true}).click();await deep.locator('#login-user-id').fill('DEMO');await deep.locator('#login-password').fill(process.env.MAPS_LOGIN_PASSWORD);await deep.locator('#demo-user-login [type=submit]').click();await deep.locator('[data-sd-page]').waitFor();assert.equal(await deep.locator('[data-sd-page]').getAttribute('data-detail-code'),'TLKM');assert.deepEqual(errors,[]);
 console.log('Passed detail routing, detail, market and account tabs, fixed desktop layout, standalone running trade, report filters, chart retention/interval, review/back without order, exact workspace/draft preservation, news/widget symbol links, refresh/deep-link login, narrow layout and zero app runtime errors. Hosted chart is mocked.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
