const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),{spawn}=require('node:child_process');
let browser,server,page;
(async()=>{
 const base=process.env.MAPS_TEST_URL||'http://127.0.0.1:4173';try{await fetch(base,{signal:AbortSignal.timeout(1000)})}catch{server=spawn(process.execPath,['tools/serve.cjs'],{stdio:'ignore'});for(let i=0;i<40;i++){try{await fetch(base,{signal:AbortSignal.timeout(500)});break}catch{await new Promise(r=>setTimeout(r,100))}}}
 browser=await chromium.launch({channel:'chrome',headless:true});page=await browser.newPage({viewport:{width:1600,height:1000}});page.setDefaultTimeout(10000);fs.mkdirSync('test-results',{recursive:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const active=()=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('maps-workspaces-v2'));return s.layouts.find(l=>l.id===s.active)}),tile=id=>page.locator(`[data-widget-id="${id}"]`),moving=()=>page.locator('.wm-reorder-lifted');
 const dropKind=async kind=>{await page.locator(`.wm-reorder-lifted[data-drop-kind="${kind}"]`).waitFor()};
 const fixedPanels=id=>page.locator('.wm-widget').evaluateAll((els,id)=>els.filter(el=>el.dataset.widgetId!==id).map(el=>[el.dataset.widgetId,el.getBoundingClientRect().x,el.getBoundingClientRect().y]),id);
 const neighbors=(l,id)=>l.widgets.filter(w=>w.id!==id).sort((a,b)=>a.id.localeCompare(b.id));
 const begin=async(id,x,y)=>{
  const grip=page.locator(`[data-wm-header="${id}"]`);await grip.evaluate(el=>el.scrollIntoView({block:"center"}));const [g,t,grid]=await Promise.all([grip.boundingBox(),tile(id).boundingBox(),page.locator('.widget-canvas').evaluate(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {left:r.left+parseFloat(s.paddingLeft),top:r.top+parseFloat(s.paddingTop),unit:(el.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)+parseFloat(s.columnGap))/12,row:parseFloat(s.gridAutoRows)+parseFloat(s.rowGap)}})]);
  const a={x:g.x+g.width/2,y:g.y+g.height/2},b={x:grid.left+x*grid.unit+a.x-t.x,y:grid.top+y*grid.row+a.y-t.y};await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:12});return {a,b,offset:{x:a.x-t.x,y:a.y-t.y}};
 };
 await page.goto(base);await page.locator('.widget-canvas').waitFor();
 // The recording removes Technical and drags Fundamental into the resulting empty space.
 await page.locator('[data-widget-type="technical"] [data-wm-remove]').click();const baseline=await active(),fund=baseline.widgets.find(w=>w.type==='financials');assert(fund.x>0);
 const {b,offset}=await begin(fund.id,0,fund.y);await dropKind('move');
 assert.equal(await moving().getAttribute('data-widget-id'),fund.id);
 assert.equal(await page.locator('.mk-ghost,.wm-drop-preview').count(),0);
 const follow=await moving().boundingBox();
 assert(Math.abs(follow.x-(b.x-offset.x))<1&&Math.abs(follow.y-(b.y-offset.y))<1,'The full widget follows the pointer from the original grab point');assert.deepEqual((await active()).widgets,baseline.widgets,'Hover does not modify stored geometry');const fixed=await fixedPanels(fund.id);
 // Cross an occupied panel several times, then return to exactly the same empty grid position.
 const orders=await page.locator('[data-widget-type="orders"]').boundingBox(),main=await page.locator('#workspace').boundingBox(),over={x:orders.x+orders.width/2,y:Math.max(main.y+60,orders.y+30)};
 for(let i=0;i<4;i++){await page.mouse.move(over.x,over.y,{steps:8});await page.locator('.wm-reorder-lifted:is([data-drop-kind=move],[data-drop-kind=snap])').waitFor();await page.mouse.move(b.x,b.y,{steps:8});await dropKind('move');assert.deepEqual(await fixedPanels(fund.id),fixed,'Other widgets do not jump underneath the moving panel')}
 await page.screenshot({path:'test-results/widget-empty-drop-preview.png'});await page.mouse.up();const left=await active(),placed=left.widgets.find(w=>w.id===fund.id);assert.equal(placed.x,0);assert.equal(placed.y,fund.y);assert.deepEqual(neighbors(left,fund.id),neighbors(baseline,fund.id));assert.equal(placed.w,fund.w);assert.equal(placed.h,fund.h);assert.equal(placed.code,fund.code);assert.equal(await moving().count(),0);
 // Right, left and middle gaps all accept exact positions without repacking neighbors.
 for(const x of [8,0,4]){await begin(fund.id,x,fund.y);await dropKind('move');await page.mouse.up();const l=await active();assert.equal(l.widgets.find(w=>w.id===fund.id).x,x);assert.deepEqual(neighbors(l,fund.id),neighbors(baseline,fund.id))}
 const beforeCancel=await active();await begin(fund.id,0,fund.y);await page.keyboard.press('Escape');await page.mouse.up();assert.deepEqual((await active()).widgets,beforeCancel.widgets);assert.equal(await page.locator('.mk-ghost,.wm-reorder-lifted').count(),0);
 await begin(fund.id,0,fund.y);await page.mouse.move(25,350);await dropKind('outside');await page.mouse.up();assert.deepEqual((await active()).widgets,beforeCancel.widgets,'Dropping outside the canvas cancels instead of committing a crossed panel');
 await page.locator('[data-wm-action="undo"]').click();assert.equal((await active()).widgets.find(w=>w.id===fund.id).x,0,'Undo restores exact prior placement');
 await page.locator('#workspace').focus();await page.keyboard.press((process.platform==='darwin'?'Meta':'Control')+'+Shift+s');await page.reload();assert.equal((await active()).widgets.find(w=>w.id===fund.id).x,0,'Saved free placement survives reload');
 // Drop between the old grid lines and verify the exact visual position persists.
 const free=await begin(fund.id,1.31,fund.y+.26);await dropKind('move');
 const point={x:free.b.x-free.offset.x,y:free.b.y-free.offset.y};
 assert.equal(await page.locator('.widget-canvas').evaluate(el=>getComputedStyle(el).backgroundSize),'20px 20px');
 await page.mouse.up();
 const freeBox=await tile(fund.id).boundingBox();
 assert(Math.abs(freeBox.x-point.x)<1&&Math.abs(freeBox.y-point.y)<1,'Drop follows the pointer between the old grid lines');
 const precise=(await active()).widgets.find(w=>w.id===fund.id);
 assert(!Number.isInteger(precise.x)&&!Number.isInteger(precise.y));
 assert.equal(precise.w,fund.w);assert.equal(precise.h,fund.h);
 await page.locator('#workspace').focus();await page.keyboard.press((process.platform==='darwin'?'Meta':'Control')+'+Shift+s');await page.reload();
 assert.deepEqual((await active()).widgets.find(w=>w.id===fund.id),precise);
 await tile(fund.id).locator('[data-wm-edge="s"]').press('ArrowDown');
 const resized=(await active()).widgets.find(w=>w.id===fund.id);
 assert.equal(resized.x,precise.x);assert.equal(resized.y,precise.y);assert.equal(resized.h,precise.h+1);
 // A visible gap may still be too narrow for the widget: place it in the nearest available space.
 await page.getByRole('button',{name:'New workspace tab',exact:true}).click();await page.locator('[data-wm-action="create-canvas"]').click();for(const type of ['chart','orderbook']){await page.locator('.wm-workspace-bar [data-wm-action="catalog"]').click();await page.locator(`[data-wm-add="${type}"]`).click();await page.locator('[data-wm-snap]').click()}const compact=await active(),chart=compact.widgets.find(w=>w.type==='chart');
 await begin(chart.id,9,0);await page.locator('.wm-reorder-lifted:is([data-drop-kind=move],[data-drop-kind=snap])').waitFor();await page.screenshot({path:'test-results/widget-drop-nearest.png'});await page.mouse.up();const fallback=await active();assert.deepEqual(neighbors(fallback,chart.id),neighbors(compact,chart.id));
 // Edge scrolling supports a drop below the original canvas, while neighbors remain anchored.
 await begin(chart.id,0,10);const r=await page.locator('#workspace').boundingBox(),grid=await page.locator('.widget-canvas').boundingBox();await page.mouse.move(grid.x+80,r.y+r.height-15,{steps:10});await page.waitForFunction(()=>document.querySelector('#workspace').scrollTop>40);await dropKind('move');await page.mouse.up();const scrolled=await active();assert(scrolled.widgets.find(w=>w.id===chart.id).y>=9);assert.deepEqual(neighbors(scrolled,chart.id),neighbors(compact,chart.id));const landed=await tile(chart.id).boundingBox();assert(landed.y<r.y+r.height&&landed.y>=r.y-50,"The drop keeps the scrolled destination visible");assert.equal(await page.locator('.mk-ghost,.wm-reorder-lifted').count(),0);
 await page.locator('#workspace').focus();await page.keyboard.press((process.platform==='darwin'?'Meta':'Control')+'+Shift+s');await page.locator('#workspace-name').fill('Free placement');await page.locator('[data-wm-action="save-workspace-continue"]').click();await page.reload();assert.deepEqual((await active()).widgets,scrolled.widgets);assert.deepEqual(errors,[]);
 console.log('Passed recorded Fundamental-to-empty-gap drag, exact left/right/middle and pixel placement, full-panel drag, stable crossed-panel placements, fixed neighbors, size/stock retention, Escape/outside cancellation, free placement in narrow gaps, Undo, save/reload and edge scrolling; zero browser errors.');
})().catch(async e=>{console.error(e);if(page)await page.screenshot({path:'test-results/widget-empty-drop-failure.png'}).catch(()=>{});process.exitCode=1}).finally(async()=>{await browser?.close();server?.kill()});
