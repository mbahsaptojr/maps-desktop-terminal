const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),{spawn}=require('node:child_process');
let server,browser,page;
const base=process.env.MAPS_TEST_URL||'http://127.0.0.1:4173';
(async()=>{
 try{await fetch(base,{signal:AbortSignal.timeout(1000)})}catch{server=spawn(process.execPath,['tools/serve.cjs'],{stdio:'ignore'});for(let i=0;i<40;i++){try{await fetch(base,{signal:AbortSignal.timeout(500)});break}catch{await new Promise(r=>setTimeout(r,100))}}}
 browser=await chromium.launch({headless:true,channel:'chrome'});
 const context=await browser.newContext({viewport:{width:1600,height:1100}}),errors=[];
 await context.route('https://s3.tradingview.com/**',route=>route.abort());
 page=await context.newPage();page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
 const section=kind=>page.locator(`[data-ma-section="${kind}"]`),tab=name=>page.getByRole('tab',{name,exact:true});
 const model=()=>page.evaluate(()=>MAPSMultiAssetPortfolio.snapshot());
 const snap=async name=>{fs.mkdirSync('test-results',{recursive:true});await page.screenshot({path:`test-results/${name}.png`,fullPage:true})};
 const numeric=text=>Number(text.replace(/[^0-9.−-]/g,'').replace('−','-'));
 async function reconcile(){
  const data=await model();
  for(const [key,value] of [['value',data.total.marketValue],['cost',data.total.investedCost],['pnl',data.total.pnl],['cash',data.availableCash]]){
   assert(Math.abs(numeric((await page.locator(`[data-ma-kpi="${key}"] strong`).textContent()).split(' (')[0])-value)<.51,`${key} KPI reconciles to displayed precision`);
  }
  const values=await page.locator('[data-ma-allocation-value]').evaluateAll(els=>els.map(el=>Number(el.dataset.maAllocationValue)));
  const current=await page.locator('[data-ma-tab][aria-selected="true"]').textContent();
  const kind={Stocks:'stocks',ETF:'etfs',Bonds:'bonds','Mutual Funds':'funds'}[current];
  assert(Math.abs(values.reduce((a,b)=>a+b,0)-(kind?data.assets[kind].marketValue:data.total.marketValue))<.001,'Allocation excludes cash and reconciles');
  assert.equal(await page.locator('.summary-band.ma-consolidated .summary-item').count(),4);
  assert(!/NaN|Infinity/.test(await page.locator('.ma-portfolio').textContent()));
  for(const kind of ['stocks','etfs','bonds','funds'])if(await section(kind).count())assert(Math.abs(numeric(await section(kind).locator('.ma-subtotal>strong').textContent())-data.assets[kind].marketValue)<.51);
 }
 await page.goto(base);await page.locator('[data-page=trading]').click();await page.locator('.widget-canvas').waitFor();
 await page.locator('[data-page="portfolio"]').click();
 assert.equal(await page.locator('#ma-scenario').inputValue(),'All Assets');
 assert.deepEqual(await page.locator('[data-ma-tab]').allTextContents(),['All Assets +','Stocks','ETF','Bonds','Mutual Funds']);
 assert.equal(await page.locator('[data-ma-section]').count(),4);
 await section('etfs').locator('[data-holding-row="XCEG"]').waitFor();
 const settlement = page.getByRole('region', {name:'Projected settlement cash'});
 assert.deepEqual(await settlement.locator('dt').evaluateAll(items => items.map(item => item.firstChild.textContent.trim())), ['T+0','T+1','T+2']);
 const projection = await page.evaluate(() => MAPSMultiAssetPortfolio.settlementBalances({
  cash: 1000000,
  executions: [
   {side:'Buy', market:'Regular', price:1000, lot:1, fee:150, time:'2026-11-13T08:00:00Z'},
   {side:'Sell', market:'Regular', price:2000, lot:1, fee:500, time:'2026-11-16T03:00:00Z'},
   {side:'Sell', market:'Tunai', price:1000, lot:1, fee:250, time:'2026-11-16T03:00:00Z'}
  ]
 }, new Date('2026-11-16T05:00:00Z')));
 assert.deepEqual(projection.map(({date,balance}) => [date,balance]), [
  ['2026-11-16',900650], ['2026-11-17',800500], ['2026-11-18',1000000]
 ]);
 const pnl = page.locator('[data-ma-kpi="pnl"]');
 const pnlSizes = await pnl.locator('.pnl-amount, .pnl-unit, .pnl-percent').evaluateAll(parts =>
  Object.fromEntries(parts.map(part => [part.className, parseFloat(getComputedStyle(part).fontSize)])));
 assert(pnlSizes['pnl-amount'] > pnlSizes['pnl-unit'] && pnlSizes['pnl-amount'] > pnlSizes['pnl-percent']);
 const openingPortfolio = await model();
 assert(openingPortfolio.total.pnl > 0);
 assert.equal(openingPortfolio.total.pnl, Object.values(openingPortfolio.rows).flat().reduce((total, row) => total + row.pnl, 0));
 assert.equal(await pnl.locator('strong').getAttribute('class'), 'up');
 const stockPnlCells = section('stocks').locator('.holding-pnl.up');
 assert.equal(await stockPnlCells.count(), openingPortfolio.rows.stocks.length);
 assert.equal((await stockPnlCells.allTextContents()).reduce((total, value) => total + numeric(value.split(' (')[0]), 0), openingPortfolio.assets.stocks.pnl);
 const visiblePnl = await pnl.locator('strong').textContent();
 assert.match(visiblePnl,/^\+?Rp[\d,]+ \(\+[\d.]+%\)$/);
 for (const key of ['value','cost','pnl','cash']) {
  const smallerCurrency = await page.locator(`[data-ma-kpi="${key}"] .pnl-unit`).evaluate(unit =>
   parseFloat(getComputedStyle(unit).fontSize) < parseFloat(getComputedStyle(unit.parentElement).fontSize));
  assert(smallerCurrency);
 }
 assert.equal(await page.locator('[data-ma-kpi="value"] strong + #ma-values-toggle').count(), 1);
 await page.getByRole('button', {name:'Hide portfolio values'}).click();
 assert.equal(await pnl.locator('strong').textContent(), '•••');
 assert.deepEqual(await settlement.locator('dd').allTextContents(), ['•••','•••','•••']);
 for (const kind of ['stocks','etfs','bonds','funds']) {
  assert.equal(await section(kind).locator('.holding-pnl').first().textContent(), '•••');
 }
 await page.reload();
 await page.locator('[data-page="portfolio"]').click();
 assert.equal(await pnl.locator('strong').textContent(), '•••');
 await page.getByRole('button', {name:'Show portfolio values'}).click();
 assert.equal(await pnl.locator('strong').textContent(), visiblePnl);

 assert.deepEqual(await section('stocks').locator('thead th').allTextContents(),['Stock↕','Last↕','Avg. price↕','Balance lot↕','Market value↕','Invested↕','Unrealized P&L↕','']);
 assert.equal(await page.locator('.holdings-table [data-action="portfolio-buy"],.holdings-table [data-action="portfolio-sell"]').count(),0);
 for(const kind of ['stocks','bonds','funds']){
  const row=section(kind).locator('tbody tr').first(),cells=row.locator('td');
  assert.match(await row.locator('.holding-pnl').textContent(),/^[+-]?Rp[\d,]+ \([+-][\d.]+%\)$/);
  const before=await cells.first().evaluate(el=>getComputedStyle(el).backgroundColor);
  await row.hover();
  const backgrounds=await cells.evaluateAll(els=>els.map(el=>getComputedStyle(el).backgroundColor));
  assert(backgrounds.every(color=>color!==before&&color===backgrounds[0]),kind+' holding hover covers every cell');
 }
 const stockRow=section('stocks').locator('[data-holding-row="BBCA"]');
 const more=stockRow.getByRole('button',{name:'More actions for BBCA'});
 await more.click();
 const menu=page.getByRole('menu',{name:'BBCA actions'});
 assert.deepEqual(await menu.getByRole('menuitem').allTextContents(),['Add to Watchlist','Set Price Alert','View Stock Details','Portfolio Detail']);
 await menu.getByRole('menuitem',{name:'Portfolio Detail'}).click();
 const drawer=page.getByRole('dialog',{name:'Portfolio Detail'});
 assert(await drawer.evaluate(el=>el.classList.contains('ma-drawer')));
 assert.match(await drawer.textContent(),/BBCA.*Available lot.*Portfolio allocation/);
 await drawer.getByRole('button',{name:'Transaction history'}).click();
 await page.getByRole('dialog',{name:'Transaction history · BBCA'}).getByRole('button',{name:'Back'}).click();
 await drawer.getByRole('button',{name:'Close dialog'}).click();
 await stockRow.locator('td').nth(2).click();
 await drawer.getByRole('button',{name:'Stop Loss / Take Profit'}).click();
 assert.equal(await page.locator('#rule-symbol').inputValue(),'BBCA');
 assert.equal(await page.locator('#rule-direction option[value="above"]').textContent(),'At or above (Take Profit)');
 await page.getByRole('button',{name:'Cancel',exact:true}).click();
 const beforeAccount=await page.evaluate(()=>JSON.stringify({holdings:state.holdings,orders:state.orders,cash:state.cash}));
 for(const scenario of ['All Assets','Stocks Only','Bonds & Mutual Funds Only','Empty Portfolio']){
  await page.locator('#ma-scenario').selectOption(scenario);
  assert.equal(await page.locator('[data-ma-section]').count(),{'All Assets':4,'Stocks Only':1,'Bonds & Mutual Funds Only':2,'Empty Portfolio':0}[scenario]);
  await reconcile();
  for(const [name,kind] of [['Stocks','stocks'],['ETF','etfs'],['Bonds','bonds'],['Mutual Funds','funds']]){
   await tab(name).click();assert.equal(await page.locator('.ma-asset-metrics .summary-item').count(),['etfs','funds'].includes(kind)?3:4);assert.equal(await section(kind).count(),1);await reconcile();
   const data=await model();assert.equal(await section(kind).locator('tbody tr').count(),data.rows[kind].length);
  }
  await tab('All Assets +').click();
 }
 assert.equal(await page.evaluate(()=>JSON.stringify({holdings:state.holdings,orders:state.orders,cash:state.cash})),beforeAccount);
 await page.reload();await page.locator('[data-page="portfolio"]').click();assert.equal(await page.locator('#ma-scenario').inputValue(),'Empty Portfolio');
 const fresh=await browser.newContext({storageState:await context.storageState()});const freshPage=await fresh.newPage();await freshPage.goto(base,{waitUntil:'domcontentloaded'});await freshPage.locator('[data-page="portfolio"]').click();assert.equal(await freshPage.locator('#ma-scenario').inputValue(),'All Assets');await fresh.close();
 await page.locator('#ma-scenario').selectOption('All Assets');
 // Every table keeps its own query, ordering, page and page size.
 await page.getByRole('searchbox',{name:'Search Stocks',exact:true}).fill('BBCA');assert.equal(await section('stocks').locator('tbody tr').count(),1);assert.equal(await section('bonds').locator('tbody tr').count(),3);
 await page.getByRole('searchbox',{name:'Search Bonds',exact:true}).fill('ORI');assert.equal(await section('bonds').locator('tbody tr').count(),1);
 await page.getByRole('searchbox',{name:'Search Mutual Funds',exact:true}).fill('fixed income');assert.equal(await section('funds').locator('tbody tr').count(),1);assert.equal(await section('stocks').locator('tbody tr').count(),1);
 for(const kind of ['stocks','bonds','funds'])await page.locator(`#ma-${kind}-search`).fill('');
 for(const kind of ['stocks','bonds','funds']){
  await page.locator(`[data-ma-size="${kind}"]`).selectOption('2');assert.equal(await section(kind).locator('tbody tr').count(),2);
  const first=await section(kind).locator('tbody tr').first().textContent();await page.getByRole('button',{name:`Next ${{stocks:'Stocks',bonds:'Bonds',funds:'Mutual Funds'}[kind]} page`,exact:true}).click();assert.notEqual(await section(kind).locator('tbody tr').first().textContent(),first);
  await page.locator(`[data-ma-size="${kind}"]`).selectOption('10');
  await page.locator(`[data-ma-sort="${kind}:marketValue"]`).click();
  const ascending=await section(kind).locator('tbody tr').allTextContents();
  await page.locator(`[data-ma-sort="${kind}:marketValue"]`).click();assert.deepEqual(await section(kind).locator('tbody tr').allTextContents(),ascending.reverse());
  assert.equal(await section(kind).locator('th[aria-sort="descending"]').count(),1);
  await page.locator(`#ma-${kind}-search`).fill('no matching holding');assert.equal(await section(kind).locator('tbody tr').count(),0);assert.match(await section(kind).textContent(),/match your search/);await page.locator(`#ma-${kind}-search`).fill('');
 }
 await reconcile();
 await page.locator('[data-ma-detail="bonds:FR0100"]').click();
 assert.equal(await page.locator('.ma-drawer').count(),1);assert.match(await page.getByRole('dialog').textContent(),/Coupon income \(YTD\)/);assert.match(await page.getByRole('dialog').textContent(),/Rp101,200,000/);assert.equal(await page.getByRole('dialog').locator('input,select,[data-action="portfolio-buy"],[data-action="portfolio-sell"]').count(),0);
 await snap('portfolio-bond-details');await page.keyboard.press('Escape');assert.equal(await page.getByRole('dialog').count(),0);assert.equal(await page.locator('[data-ma-detail="bonds:FR0100"]').evaluate(el=>el===document.activeElement),true);
 await page.locator('[data-ma-row="funds:BDS"] td').nth(2).click();assert.match(await page.getByRole('dialog').textContent(),/Batavia Dana Saham/);assert.match(await page.getByRole('dialog').textContent(),/Rp24,225,000/);await page.getByRole('button',{name:'Close dialog',exact:true}).click();
 // The order ticket still updates holdings, KPIs and allocation without touching workspace drafts.
 await tab('Stocks').click();
 const tradeBefore=await page.evaluate(()=>({cash:state.cash,lot:holding('BMRI').lot,price:stock('BMRI').price,ticket:JSON.stringify({stock:state.stock,price:state.price,lot:state.lot,dirty:state.ticketDirty})}));
 const stockValue=(await model()).assets.stocks.marketValue;
 for(const [side,lots] of [['buy',2],['sell',1]]){
  await page.evaluate(side=>MAPSPortfolio.open('BMRI',side==='buy'?'Buy':'Sell'),side);await page.locator('#portfolio-lot').fill(String(lots));await page.locator('[data-action="portfolio-review"]').click();await page.locator('[data-action="portfolio-back"]').click();assert.equal(await page.locator('#portfolio-lot').inputValue(),String(lots));await page.locator('[data-action="portfolio-review"]').click();await page.locator('[data-action="confirm-order"]').click();await reconcile();
 }
 assert.equal(await page.evaluate(()=>holding('BMRI').lot),tradeBefore.lot+1);
 assert(Math.abs(await page.evaluate(()=>state.cash)-(tradeBefore.cash-tradeBefore.price*200*1.0015+tradeBefore.price*100*.9975))<.001);
 assert.equal((await model()).assets.stocks.marketValue,stockValue+tradeBefore.price*100);
 assert.equal(await page.evaluate(()=>JSON.stringify({stock:state.stock,price:state.price,lot:state.lot,dirty:state.ticketDirty})),tradeBefore.ticket);
 await page.evaluate(()=>MAPSPortfolio.open('BMRI','Sell'));await page.locator('#portfolio-lot').fill('100000');await page.locator('[data-action="portfolio-review"]').click();assert.match(await page.locator('#portfolio-error').textContent(),/Insufficient/);await page.locator('[data-trade-close]').click();
 assert((await page.locator('.portfolio-side').textContent()).includes('Recent executions'));
 await page.locator('[data-portfolio-tab="Orders & history"]').click();assert.equal(await page.locator('[data-action="amend-direct"][data-id="MP-10479"]').count(),1);await page.locator('[data-order-tab="Executions"]').click();assert((await page.locator('.content-page table tbody tr').count())>0);assert.equal(await page.locator('.ma-consolidated .summary-item').count(),4);
 await page.locator('[data-order-tab="Orders"]').click();await page.locator('[data-portfolio-tab="My Portfolio"]').click();await tab('All Assets +').click();
 // Arrow keys expose all asset tabs, including tabs whose scenario has no holdings.
 await tab('All Assets +').focus();await page.keyboard.press('ArrowRight');assert.equal(await tab('Stocks').getAttribute('aria-selected'),'true');await page.keyboard.press('End');assert.equal(await tab('Mutual Funds').getAttribute('aria-selected'),'true');await page.keyboard.press('Home');
 await snap('portfolio-multi-asset-dark');await page.locator('[data-action="theme"]').click();assert.equal(await page.locator('body').getAttribute('data-theme'),'light');await snap('portfolio-multi-asset-light');
 for(const width of [1200,760,390,320]){
  await page.setViewportSize({width,height:900});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No page-level horizontal overflow');await reconcile();
  assert(await page.locator('.summary-band strong').evaluateAll(els=>els.every(el=>el.scrollWidth<=el.clientWidth)),'KPI values stay inside their cards');
 }
 await page.setViewportSize({width:390,height:900});
 await snap('portfolio-multi-asset-mobile');
 await page.setViewportSize({width:1600,height:1100});await page.locator('#ma-scenario').selectOption('Empty Portfolio');await snap('portfolio-multi-asset-empty');
 assert.deepEqual(errors,[]);
 console.log('Passed all tabs/scenarios, session persistence/reset, reconciled KPIs/subtotals/donut, independent search/sort/pagination, read-only drawers, stock Buy/Sell/fees/validation, executions/history, keyboard access, both themes and responsive layouts; zero browser errors.');
})().catch(async error=>{console.error(error);if(page){fs.mkdirSync('test-results',{recursive:true});await page.screenshot({path:'test-results/portfolio-failure.png',fullPage:true}).catch(()=>{})}process.exitCode=1}).finally(async()=>{await browser?.close();server?.kill()});
