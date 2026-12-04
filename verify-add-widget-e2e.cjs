const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),{spawn}=require('node:child_process');
let browser,server,page;
(async()=>{
 const base=process.env.MAPS_TEST_URL||'http://127.0.0.1:4173';
 try{await fetch(base,{signal:AbortSignal.timeout(1000)})}catch{server=spawn(process.execPath,['tools/serve.cjs'],{stdio:'ignore'});for(let i=0;i<40;i++){try{await fetch(base,{signal:AbortSignal.timeout(500)});break}catch{await new Promise(r=>setTimeout(r,100))}}}
 browser=await chromium.launch({channel:'chrome',headless:true});page=await browser.newPage({viewport:{width:914,height:900}});page.setDefaultTimeout(10000);const errors=[];page.on('pageerror',e=>errors.push(e.message));fs.mkdirSync('test-results',{recursive:true});
 const active=()=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('maps-workspaces-v2'));return s.layouts.find(l=>l.id===s.active)}),panel=type=>page.locator(`[data-widget-type="${type}"]`),action=name=>page.locator(`[data-action="${name}"]`),catalog=()=>page.locator('.catalog-modal');
 const place=()=>page.locator('[data-wm-snap]').click();
 const openCatalog=async()=>{await page.locator('.wm-workspace-bar [data-wm-action="catalog"]').click();await page.getByRole('button',{name:'Search templates and widgets',exact:true}).click()};
 const visibleInWorkspace=async loc=>{
  await page.waitForFunction(id=>{
   const main=document.querySelector('#workspace').getBoundingClientRect(),box=document.querySelector(`[data-widget-id="${id}"]`).getBoundingClientRect();
   return box.y>=main.y-1&&box.y<main.bottom-40;
  },await loc.getAttribute('data-widget-id'));
 };
 await page.goto(base);await panel('chart').waitFor();
 // Selecting a result opens a preview dialog before the workspace changes.
 await openCatalog();await page.locator('[data-wm-add="discovery"]').scrollIntoViewIfNeeded();const catalogTop=await page.locator('.launcher-panel').evaluate(el=>el.scrollTop);assert(catalogTop>0);
 assert.equal(await catalog().evaluate(el=>el.scrollHeight>el.clientHeight+1),false,'The dialog has no second scrollbar');await catalog().screenshot({path:'test-results/add-widget-catalog.png'});
 const scroll=()=>page.locator('#workspace').evaluate(el=>({x:el.scrollLeft,y:el.scrollTop}));
 const beforePreview=await scroll();
 await page.locator('[data-wm-add="discovery"]').click();assert.equal(await catalog().count(),0);
 const preview=page.getByRole('dialog',{name:'Search Stocks preview'});await preview.waitFor();
 assert.equal(await preview.locator('[data-wm-preview]').count(),1);
 assert.equal(await page.locator('#workspace [data-widget-type="discovery"]').count(),0);
 assert.deepEqual(await scroll(),beforePreview,'Opening the popup does not pan the canvas');
 assert(!(await active()).widgets.some(w=>w.type==='discovery'),'Preview is not saved as a widget');
 const snap=preview.getByRole('button',{name:'Focus and place Search Stocks widget'});
 assert(await snap.evaluate(el=>getComputedStyle(el).color===getComputedStyle(document.querySelector('.btn.orange')).backgroundColor));
 assert(await snap.evaluate(el=>el===document.activeElement));
 await page.keyboard.press('Shift+Tab');
 assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Close widget preview');
 await page.keyboard.press('Tab');
 await snap.press('Enter');
 assert.equal(await preview.count(),0);
 await visibleInWorkspace(panel('discovery'));
 assert.equal(await page.locator('[data-wm-snap]').count(),0);assert.equal(await panel('discovery').getAttribute('data-wm-preview'),null);
 assert((await active()).widgets.some(w=>w.type==='discovery'));
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.widgetType),'discovery');
 assert(await panel('discovery').evaluate(el=>el.getAnimations().some(a=>a.id==='widget-reveal')),'Focus icon highlights the placed panel');
 await page.screenshot({path:'test-results/add-widget-revealed.png'});
 await openCatalog();assert(await page.locator('[data-wm-add="discovery"]').isDisabled());
 const beforeCancel=(await active()).widgets;
 await page.locator('[data-wm-add="orderbook"]').click();
 const bookPreview=page.getByRole('dialog',{name:'Orderbook preview'});
 assert.equal(await bookPreview.locator('.book-table').count(),1);
 await bookPreview.getByRole('button',{name:'Close widget preview'}).click();
 assert.deepEqual((await active()).widgets,beforeCancel);
 await openCatalog();await page.locator('[data-wm-add="chart"]').click();await page.keyboard.press('Escape');
 assert.equal(await page.locator('[data-wm-preview]').count(),0);assert.deepEqual((await active()).widgets,beforeCancel);
 const origin=await active();
 // All three widget entries open real screeners, execute a scan and keep return context.
 for(const tab of ['Candle','Graphic','EZ Finder']){
  await panel('discovery').locator(`[data-discovery-tab="${tab}"]`).click();assert.equal(await page.evaluate(()=>state.page),'screener');assert.equal(await page.getByRole('tab',{name:tab,exact:true}).getAttribute('aria-selected'),'true');
  if(tab==='Candle'){await page.locator('[data-candle-pattern]').first().click();await action('search-run').click()}
  else if(tab==='Graphic'){await page.locator('[data-graphic-pattern]').first().click();await action('search-run').click()}
  else{await page.locator('[data-ez-category="0"]').click();await page.locator('[data-ez-preset="0"]').click()}
  await page.locator('.discovery-results').waitFor();assert((await page.locator('[data-discovery-stock]').count())>0,'Scan has selectable results');
  const before=await page.evaluate(()=>({orders:state.orders.length,cash:state.cash,executions:state.executions.length}));await page.locator('[data-discovery-stock]').first().click();await action('search-order').click();assert.equal(await page.evaluate(()=>state.page),'screener','Order opens directly over the screener');await page.locator('#portfolio-lot').fill('1');await action('portfolio-review').click();await action('confirm-order').click();const after=await page.evaluate(()=>({orders:state.orders.length,cash:state.cash,executions:state.executions.length}));assert.equal(after.orders,before.orders+1);assert.equal(after.executions,before.executions+1);assert(after.cash<before.cash,'Sample buy settles against the account');
  if(await page.getByRole('button',{name:'Close dialog',exact:true}).count())await page.getByRole('button',{name:'Close dialog',exact:true}).click();
  assert.equal((await active()).id,origin.id);await action('discovery-workspace-return').click();await visibleInWorkspace(panel('discovery'));assert.equal((await active()).id,origin.id);assert.equal(await page.locator('[data-group],[data-wm-group]').count(),0);
 }
 // Saving, changing filters and adding more panels must not lose the current position or ticket.
 await page.locator('#workspace').focus();await page.keyboard.press((process.platform==='darwin'?'Meta':'Control')+'+Shift+s');if(await page.locator('#workspace-name').count()){await page.locator('#workspace-name').fill('Widget flow review');await page.locator('[data-wm-action="save-workspace-continue"]').click()}
 await visibleInWorkspace(panel('discovery'));for(let i=0;i<2;i++){await openCatalog();await page.locator('#widget-search').fill('Price chart');await page.locator('[data-wm-add="chart"]').click();await place()}await visibleInWorkspace(panel('chart').last());const ids=(await active()).widgets.map(w=>w.id);assert.equal(new Set(ids).size,ids.length);
 assert.equal(await panel('chart').last().locator('.wm-chart-toolbar,[data-wm-frame]').count(),0);await visibleInWorkspace(panel('chart').last());await page.locator('[data-wm-action="save"]').click();await page.reload();assert.equal(await panel('discovery').count(),1);assert.equal(await panel('chart').count(),4);assert.equal(await panel('chart').last().locator('[data-tv-chart]').count(),1);
 // New blank canvas: every catalog definition can actually be added and restored.
 await page.getByRole('button',{name:'New workspace tab',exact:true}).click();await page.locator('[data-wm-action="create-canvas"]').click();await openCatalog();const types=await page.locator('[data-wm-add]').evaluateAll(els=>els.map(el=>el.dataset.wmAdd));
 for(const [i,type] of types.entries()){if(i)await openCatalog();await page.locator('[data-wm-add="'+type+'"]').click();await place();assert.equal(await panel(type).count(),1,'Added '+type)}
await visibleInWorkspace(panel(types.at(-1)));const all=await active();assert.equal(all.widgets.length,types.length);for(const w of all.widgets)assert(w.w>0&&w.h>0);for(let i=0;i<all.widgets.length;i++)for(const b of all.widgets.slice(i+1)){const a=all.widgets[i];assert(!(a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y),'Added widgets do not overlap')}
 await page.locator('[data-wm-action="save"]').click();await page.locator('#workspace-name').fill('Every widget');await page.locator('[data-wm-action="save-workspace-continue"]').click();await page.reload();assert.equal(await page.locator('[data-widget-id]').count(),types.length);assert.deepEqual((await active()).widgets,all.widgets);
 // Repeated tickets keep their own input IDs and drafts after reload.
 await openCatalog();await page.locator('[data-wm-add="ticket"]').click();await place();assert.equal(await panel('ticket').count(),2);
 const quantities=page.locator('.widget-canvas [data-ticket-field="ticket-lot"]');
 await quantities.nth(0).fill('7');await quantities.nth(1).fill('13');
 const ticketInputs=await quantities.evaluateAll(els=>els.map(el=>el.id));assert.equal(new Set(ticketInputs).size,2);
 await page.reload();assert.deepEqual(await quantities.evaluateAll(els=>els.map(el=>el.value)),['7','13']);
 await page.setViewportSize({width:760,height:1000});await openCatalog();await page.locator('[data-wm-category="Analysis"]').click();await page.locator('#widget-search').fill('nothing matches');await page.getByText('No widgets match this search',{exact:true}).waitFor();await page.locator('#widget-search').fill('Price chart');await page.locator('[data-wm-add="chart"]').click();await place();await visibleInWorkspace(panel('chart').last());assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.screenshot({path:'test-results/add-widget-responsive.png'});
 // Exercise the same path with live simulation active, as in the user's recording.
 const live=await browser.newPage({viewport:{width:914,height:900}});live.on('pageerror',e=>errors.push(e.message));await live.addInitScript(()=>Object.defineProperty(navigator,'webdriver',{get:()=>false}));await live.goto(base);await live.locator('.widget-canvas').waitFor();assert.equal(await live.evaluate(()=>MAPSLive.on()),true);await live.locator('[data-wm-action="catalog"]').click();await live.locator('[data-wm-add="discovery"]').click();await live.locator('[data-wm-snap]').click();await live.waitForFunction(()=>!!MAPSLive.lastMove('AADI'));await live.locator('[data-widget-type="discovery"] [data-discovery-tab="Graphic"]').click();await live.locator('.discovery-page [data-action="search-run"]').click();await live.locator('.discovery-results').waitFor();await live.locator('[data-action="discovery-workspace-return"]').click();assert.equal(await live.evaluate(()=>document.activeElement.dataset.widgetType),'discovery');await live.screenshot({path:'test-results/add-widget-live.png'});await live.close();
 assert.deepEqual(errors,[]);console.log('Passed recorded Add Widget path, widget preview popup, close without adding, keyboard Focus placement and highlight, all three screeners → results → real sample order → return to origin, save/reload, repeated additions, Escape dismissal, every catalog widget, collision-free layouts and narrow viewport; zero runtime errors.');
})().catch(async e=>{console.error(e);if(page)await page.screenshot({path:'test-results/add-widget-failure.png'}).catch(()=>{});process.exitCode=1}).finally(async()=>{await browser?.close();server?.kill()});

