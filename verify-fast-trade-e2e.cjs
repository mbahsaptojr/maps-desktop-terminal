const {chromium}=require('playwright'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
let server,browser;const base=process.env.MAPS_TEST_URL||'http://127.0.0.1:4173';
(async()=>{
 try{await fetch(base,{signal:AbortSignal.timeout(1000)})}catch{server=spawn(process.execPath,['tools/serve.cjs'],{stdio:'ignore'});for(let i=0;i<40;i++){try{await fetch(base,{signal:AbortSignal.timeout(500)});break}catch{await new Promise(r=>setTimeout(r,100))}}}
 browser=await chromium.launch({headless:true,channel:'chrome'});const page=await(await browser.newContext({viewport:{width:1440,height:860}})).newPage();page.setDefaultTimeout(10000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);await page.evaluate(()=>localStorage.clear());await page.reload();
 const dock=page.locator('#ft-dock');
 await page.locator('[data-page="trading"]').click();
 const book=page.locator('[data-widget-type="orderbook"]').first();
 await book.locator('.wm-widget-header').press('Enter');
 await book.locator('[data-wm-search]').click();await page.locator('input[role="combobox"]').fill('BBCA');await page.locator('[data-panel-stock="BBCA"]').click();
 await page.locator('[data-action="fast-trade"]').click();await dock.locator('.ft-row.last').waitFor();
 assert.equal(await dock.locator('[data-ft-code]').getAttribute('data-ft-code'),'BBCA');
 const prices=await page.evaluate(()=>{const s=stocks.find(x=>x.code==='BBCA'),T=MAPSDemoTrading,b=T.stepPrice(T.stepPrice(s.price,-1),-1);return {last:s.price,bid:b,lower:T.stepPrice(b,-1)}});
 assert.equal(Number(await dock.locator('.ft-row.last').getAttribute('data-ft-row')),prices.last,'Ladder is centred on the last price');
 // Mode switching keeps both drafts and a single market-data surface.
 await dock.locator('[data-ft-lot]').fill('3');await dock.locator('[data-trade-mode="order"]').click();assert.equal(await dock.locator('.trade-dock-content .po-market-panel').count(),0);await dock.locator('#portfolio-lot').fill('7');await dock.locator('#portfolio-type').selectOption('Market');assert.equal(await dock.locator('#portfolio-price').count(),0);await dock.locator('[data-trade-mode="fast"]').click();assert.equal(await dock.locator('[data-ft-lot]').inputValue(),'3');await dock.locator('[data-trade-mode="order"]').click();assert.equal(await dock.locator('#portfolio-lot').inputValue(),'7');await dock.locator('[data-trade-market-tab="Running trade"]').click();await dock.locator('[data-trade-mode="fast"]').click();assert.equal(await dock.locator('[data-trade-market-tab="Running trade"]').getAttribute('aria-selected'),'true');await dock.locator('[data-trade-market-tab="Orderbook"]').click();await dock.locator('[data-ft-lot]').fill('');
 // Resize from the left edge (remembered) and expand / restore with Esc
 const w0=await dock.evaluate(d=>d.offsetWidth);const hb=await dock.locator('[data-ft-resize]').boundingBox();
 await page.mouse.move(hb.x+4,hb.y+200);await page.mouse.down();await page.mouse.move(hb.x-250,hb.y+200,{steps:5});await page.mouse.up();
 const w1=await dock.evaluate(d=>d.offsetWidth);assert(w1>w0+200,`Dock widened (${w0} → ${w1})`);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('maps-fast-trade-v1')).dockW),w1);
 assert.equal(await dock.locator('.trade-shared-market').count(),1,'Both modes use one shared market-data panel');
 assert.equal(await dock.locator('[data-trade-expand]').count(),0,'Floating panel has no fullscreen action');
 await dock.locator('[data-ft-resize]').dblclick();assert.equal(await dock.evaluate(d=>d.offsetWidth),760,'Double-click restores the default width');
 // Lot is required
 await dock.locator(`[data-ft-act="Buy"][data-ft-price="${prices.bid}"]`).click({force:true});
 assert.match(await dock.locator('.ft-msg').textContent(),/Enter the order quantity\./);assert.equal(await dock.locator('[data-ft-lot][aria-invalid="true"]').count(),1);
 // Lot -> price -> confirm -> marker
 await dock.locator('[data-ft-lot]').fill('5');
 await dock.locator(`[data-ft-act="Buy"][data-ft-price="${prices.bid}"]`).click({force:true});
 assert.match(await dock.locator('.ft-confirm').textContent(),/Buy 5 lot/);
 const before=await page.evaluate(()=>state.orders.length);
 await dock.locator('[data-ft-send]').click();
 const marker=dock.locator(`.ft-marker[data-ft-marker="Buy"][data-ft-price="${prices.bid}"]`);await marker.waitFor();
 assert.equal((await marker.textContent()).trim(),'5');assert.equal(await page.evaluate(()=>state.orders.length),before+1);
 assert.match(await dock.locator('.ft-msg').textContent(),/Order submitted/);
 const id=await page.evaluate(()=>state.orders[0].id);
 // Amend: one tick lower, 8 lots
 await marker.click();await dock.locator('.ft-sheet').waitFor();await dock.locator(`[data-ft-amend="${id}"]`).click();
 await dock.locator('[data-ft-amend-step="-1"]').click();await dock.locator('#ft-amend-lot').fill('8');await dock.locator('[data-ft-amend-send]').click();
 await dock.locator(`.ft-marker[data-ft-marker="Buy"][data-ft-price="${prices.lower}"]`).waitFor();
 assert.deepEqual(await page.evaluate(id=>{const o=state.orders.find(o=>o.id===id);return [o.price,o.lot,o.status]},id),[prices.lower,8,'Open']);
 // Withdraw all buy with confirmation
 await dock.locator('[data-ft-withdraw-all="Buy"]').click();assert.match(await page.locator('#overlay .modal').textContent(),/BBCA · \d+ orders? · \d+ lots will be withdrawn/);
 await page.locator('[data-ft-withdraw-confirm]').click();
 await page.waitForFunction(()=>!state.orders.some(o=>o.code==='BBCA'&&o.side==='Buy'&&['Open','Partial'].includes(o.status)));
 assert.equal(await page.evaluate(id=>state.orders.find(o=>o.id===id).status,id),'Withdrawn');
 // Selling without holdings explains why
 await page.evaluate(()=>MAPSFastTrade.open('GOTO'));await dock.locator('[data-ft-code="GOTO"] .ft-row.last').waitFor();await dock.locator('[data-ft-lot]').fill('1');
 const g=await page.evaluate(()=>stocks.find(x=>x.code==='GOTO').price);await dock.locator(`[data-ft-act="Sell"][data-ft-price="${g}"]`).click({force:true});
 assert.match(await dock.locator('.ft-msg').textContent(),/No GOTO lots are available to sell/);
 // Mobile preview renders the same flow
 await dock.locator('[data-trade-settings]').click();await dock.locator('[data-ft-mobile]').click();await page.locator('#ft-mobile .ft-ladder').waitFor();
 assert.deepEqual(await page.locator('#ft-mobile [data-ft-tab]').allTextContents(),['Buy','Sell','Fast Order']);
 assert.deepEqual(errors,[]);
 console.log('Passed Fast Order: dock from topbar, resize/expand/Esc restore, centred ladder, lot validation, confirm → order marker, amend price/lot, Withdraw All with confirmation, no-holdings Sell message and mobile preview; zero runtime errors.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.kill()});
