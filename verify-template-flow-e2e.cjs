const {chromium}=require('playwright'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
let server,browser;
(async()=>{
 const base=process.env.MAPS_TEST_URL||'http://127.0.0.1:4173';if(!process.env.MAPS_TEST_URL){try{await fetch(base,{signal:AbortSignal.timeout(1000)})}catch{server=spawn(process.execPath,['tools/serve.cjs'],{stdio:'ignore'});for(let i=0;i<40;i++){try{await fetch(base,{signal:AbortSignal.timeout(500)});break}catch{await new Promise(r=>setTimeout(r,100))}}}}
 browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage({viewport:{width:1600,height:1100}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const active=()=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('maps-workspaces-v2'));return s.layouts.find(l=>l.id===s.active)});
 const browse=async()=>{await page.locator('[data-wm-action="library"]').first().click();await page.locator('[data-wm-library-filter="Templates"]').click()};
 const select=async type=>{await browse();await page.locator(`[data-wm-template="${type}"]`).first().click()};
 const confirm=()=>page.locator('[data-wm-action="save-workspace-continue"]');
 await page.goto(base,{waitUntil:'domcontentloaded',timeout:60000});
 await page.locator('.rail-nav [data-page="trading"]').click();
 await page.locator('.widget-canvas').waitFor();
 await select('multi-chart');assert.equal(await page.locator('#workspace-name').count(),0,'Template opens without a naming dialog');assert.equal((await active()).name,'Multi Chart');assert.equal((await active()).dirty,false);assert.equal(await page.locator('[data-widget-type="chart"]').count(),4);
 const first=await active();await select('multi-book');assert.equal(await confirm().count(),0,'Unmodified templates switch immediately');assert.equal((await active()).name,'Multi Orderbook');
 const standardGrid=await page.locator('[data-widget-type="orderbook"]').evaluateAll(cards=>{
  const rows=new Map();
  for(const card of cards){const {x,y}=card.getBoundingClientRect();if(!rows.has(y))rows.set(y,new Set());rows.get(y).add(x);}
  return Array.from(rows.values(),row=>row.size);
 });
 assert.deepEqual(standardGrid,[5,5],'Standard Multi-orderbook has five columns in each of two rows');
 const standardCanvas=page.locator('.wm-standard-book-canvas');
 const fullHeight=(await standardCanvas.boundingBox()).height;
 const desktop=page.viewportSize();
 await page.setViewportSize({width:1366,height:640});
 await page.waitForFunction(height=>document.querySelector('.wm-standard-book-canvas').getBoundingClientRect().height<height,fullHeight);
 assert(await standardCanvas.evaluate(canvas=>canvas.lastElementChild.getBoundingClientRect().bottom<=canvas.parentElement.getBoundingClientRect().bottom+1),'Both standard orderbook rows fit a short desktop viewport');
 assert(await standardCanvas.locator('.book-rows').first().evaluate(rows=>{
  rows.scrollTop=rows.scrollHeight;
  return rows.clientHeight>0&&rows.scrollTop>0;
 }),'Price levels remain scrollable in compact panels');
 await page.setViewportSize(desktop);
 const books=page.locator('[data-widget-type="orderbook"]');
 const target=books.nth(2),neighbor=books.nth(1);
 await target.locator('.wm-widget-header .grow').click();
 assert.equal(await target.locator('.wm-widget-header').getAttribute('aria-current'),'true');
 const codeInBook=book=>book.locator('.wm-symbol-trigger span').textContent();
 const originalNeighbor=await codeInBook(neighbor);
 const symbol=page.locator('[data-workspace-watch-stock]').first();
 const code=await symbol.getAttribute('data-workspace-watch-stock');
 await symbol.click();
 assert.equal(await codeInBook(target),code);
 assert.equal(await codeInBook(neighbor),originalNeighbor);
 await browse();assert.equal(await page.locator('[data-wm-template="multi-book-compact"]').count(),0,'The catalogue offers a single Multi Orderbook template');
 await select('multi-chart');
 const skipSelection=page.locator('[data-wm-action="skip-workspace-save"]');
 if(await skipSelection.isVisible())await skipSelection.click();
 assert.equal((await active()).id,first.id,'A clean template is reused');
 await page.locator('[data-wm-action="catalog"]').click();await page.locator('[data-wm-add="running"]').click();await page.locator('[data-wm-snap]').click();const edited=await active();assert(edited.dirty);
 await select('research');assert.equal(await page.locator('#workspace-name').inputValue(),'Multi Chart','Save defaults to the template name');assert.equal((await active()).id,first.id,'Switch waits for a decision');
 await page.locator('[data-action="close"]').first().click();assert.equal((await active()).id,first.id,'Cancel preserves the edited workspace');
 await page.locator('[data-wm-template="research"]').first().click();await page.locator('#workspace-name').fill('   ');await confirm().click();assert.equal((await active()).id,first.id);assert.equal(await page.locator('#workspace-name:focus').count(),1);
 await page.locator('#workspace-name').fill('Morning charts');await confirm().click();assert.equal((await active()).name,'Research Desk');assert.equal(await page.locator('#workspace-name').count(),0);
 const saved=await page.evaluate(id=>{const s=JSON.parse(localStorage.getItem('maps-workspaces-v2'));return {layout:s.layouts.find(l=>l.id===id),snapshot:s.snapshots[id]}},first.id);assert.equal(saved.layout.name,'Morning charts');assert.equal(saved.layout.dirty,false);assert.equal(saved.snapshot.widgets.length,edited.widgets.length);
 await page.locator('[data-wm-remove]').first().click();await select('single-stock');assert.equal(await page.locator('#workspace-name').inputValue(),'Research Desk');await page.locator('[data-wm-action="skip-workspace-save"]').click();assert.equal((await active()).name,'Single Stock');
 const kept=await page.evaluate(()=>JSON.parse(localStorage.getItem('maps-workspaces-v2')).layouts.find(l=>l.name==='Research Desk'));assert.equal(kept.dirty,false);assert.equal(kept.widgets.length,4,'Exit without saving restores removed widgets');
 await page.locator('[data-wm-header]').first().focus();await page.keyboard.press('ArrowDown');assert((await active()).dirty);await page.getByRole('tab',{name:'Morning charts',exact:true}).click();assert.equal(await page.locator('#workspace-name').inputValue(),'Single Stock','Tab switching also offers save after an edit');await page.locator('[data-wm-action="skip-workspace-save"]').click();assert.equal((await active()).name,'Morning charts');
 await select('swing-dual-focus');await page.locator('[data-wm-action="save"]').click();assert.equal(await page.locator('#workspace-name').inputValue(),'Swing');await page.locator('#workspace-name').fill('Two-stock review');await confirm().click();assert.equal((await active()).name,'Two-stock review');assert.equal((await active()).dirty,false);await page.reload({waitUntil:'domcontentloaded'});assert.equal((await active()).name,'Two-stock review');
 assert.deepEqual(errors,[]);console.log('Passed direct template entry, clean switching/reuse, default editable names, edit/add/remove/move guards, cancel/blank-name handling, named snapshots, discard continuation, tab switching, manual Save and reload; zero runtime errors.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.kill()});
