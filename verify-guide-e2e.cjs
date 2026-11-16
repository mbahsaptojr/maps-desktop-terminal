const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),{spawn}=require('node:child_process');
let server,browser,page;const base='http://127.0.0.1:4173';
(async()=>{
 try{await fetch(base,{signal:AbortSignal.timeout(1000)})}catch{server=spawn(process.execPath,['tools/serve.cjs'],{stdio:'ignore'});for(let i=0;i<40;i++){try{await fetch(base,{signal:AbortSignal.timeout(500)});break}catch{await new Promise(r=>setTimeout(r,100))}}}
 browser=await chromium.launch({headless:true,channel:'chrome'});const context=await browser.newContext({viewport:{width:1649,height:1000}});page=await context.newPage();page.setDefaultTimeout(10000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const guide=()=>page.locator('.rail-bottom [data-action="docs"]'),toc=()=>page.locator('.guide-toc a'),documentPanel=()=>page.locator('.guide-document');
 const visibleSection=()=>documentPanel().locator('.doc-section:visible');
 async function checkSelection(id,title){
  assert.equal(await visibleSection().count(),1,'Exactly one section is displayed');assert.equal(await documentPanel().locator('.doc-section[hidden]').count(),7);
  assert.equal(await visibleSection().getAttribute('id'),id);assert.equal(await visibleSection().locator('h3').textContent(),title);
  assert.equal(await page.locator('.guide-toc a[aria-current="location"]').textContent(),title);assert.equal(await page.locator('.guide-toc a[aria-current="location"]').count(),1);
  assert.equal(await documentPanel().evaluate(el=>el.scrollTop),0,'Switching resets the document scroll position');
  assert(await visibleSection().locator('h3').evaluate(el=>{const heading=el.getBoundingClientRect(),panel=el.closest('.guide-document').getBoundingClientRect();return heading.top>=panel.top&&heading.bottom<=panel.bottom&&heading.left>=panel.left&&heading.right<=panel.right}),'Selected heading is not clipped');
 }
 const choose=async code=>{const ids=await page.locator('[data-symbol-slot]').evaluateAll(els=>els.map(el=>el.dataset.symbolSlot));for(const id of ids){await page.locator(`[data-symbol-slot="${id}"] button`).click();await page.locator('input[role="combobox"]').fill(code);await page.locator(`[data-panel-stock="${code}"]`).click();const confirm=page.locator('[data-wm-action="confirm-symbol"]');if(await confirm.count())await confirm.click()}};
 const snapshot=()=>page.evaluate(()=>({stock:state.stock,price:state.price,lot:state.lot,side:state.side,dirty:state.ticketDirty,layouts:localStorage.getItem('maps-workspaces-v2'),sessions:sessionStorage.getItem('maps-workspace-sessions')}));
 const snap=async name=>{fs.mkdirSync('test-results',{recursive:true});await page.screenshot({path:`test-results/${name}.png`,fullPage:true})};
 await page.goto(base);await page.locator('.widget-canvas').waitFor();await choose('BBCA');await page.locator('#ticket-lot').fill('7');
 await page.locator('[data-wm-action="new"]').click();await page.locator('[data-wm-template="classic"]').first().click();await page.locator('[data-wm-action="save"]').click();await page.locator('#workspace-name').fill('Second desk');await page.locator('[data-wm-action="save-workspace-continue"]').click();await choose('BMRI');await page.locator('#ticket-lot').fill('3');await page.getByRole('tab',{name:'Classic',exact:true}).click();
 const before=await snapshot();await guide().click();
 assert.equal(await page.evaluate(()=>state.page),'guide');assert.equal(await page.getByRole('dialog').count(),0);assert.equal(await guide().getAttribute('aria-current'),'page');
 assert.equal(await page.getByRole('heading',{name:'MAPS Desktop Guide',exact:true}).count(),1);assert.equal(await toc().count(),8);assert.equal(await documentPanel().locator('.doc-section').count(),8);assert.equal(await page.locator('.guide-page input').count(),0);
 assert.deepEqual(await page.locator('.rail-bottom>.nav-item span').allTextContents(),['Guide','Settings','Light']);
 assert(await page.evaluate(()=>{const expected=document.createElement('template');expected.innerHTML=MAPSWidgets.guideContent()+guideContent();return JSON.stringify([...expected.content.children].map(el=>el.innerHTML))===JSON.stringify([...document.querySelectorAll('.guide-document .doc-section')].map(el=>el.innerHTML))}),'Rendered Guide content stays verbatim');
 const items=await toc().evaluateAll(links=>links.map(link=>({id:link.hash.slice(1),title:link.textContent})));
 assert.equal(items[1].title,'Trading Workflow');await checkSelection(items[0].id,'Workspaces and widgets');
 for(const {id,title} of items){
  await documentPanel().evaluate(el=>el.scrollTop=el.scrollHeight);
  await page.locator(`.guide-toc a[href="#${id}"]`).click();
  await checkSelection(id,title);
 }
 const tocTop=await page.locator('.guide-toc').evaluate(el=>el.getBoundingClientRect().top);
 // Scrolling a long selected section must not switch its selection or reveal another section.
 await page.setViewportSize({width:390,height:650});await toc().first().click();await documentPanel().evaluate(el=>el.scrollTop=el.scrollHeight);
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 assert(await documentPanel().evaluate(el=>el.scrollTop>0),'Long section content scrolls inside the panel');assert.equal(await visibleSection().count(),1);assert.equal(await page.locator('.guide-toc a[aria-current="location"]').textContent(),'Workspaces and widgets');
 await toc().nth(1).click();await checkSelection(items[1].id,'Trading Workflow');
 assert.equal(await visibleSection().locator('p').first().textContent(),'Explore → Analyze → Trade → Review');assert.match(await visibleSection().locator('p').nth(1).textContent(),/^Select a stock in Watchlist or Screener\./);
 await page.setViewportSize({width:1649,height:1000});assert.equal(await page.locator('.guide-toc').evaluate(el=>el.getBoundingClientRect().top),tocTop,'TOC layout stays fixed');
 await toc().first().focus();await page.keyboard.press('ArrowDown');assert.equal(await toc().nth(1).evaluate(el=>el===document.activeElement),true);await page.keyboard.press('Enter');await page.waitForFunction(()=>document.querySelectorAll('.guide-toc a')[1].getAttribute('aria-current')==='location');
 await page.keyboard.press('End');assert.equal(await toc().last().evaluate(el=>el===document.activeElement),true);await page.keyboard.press('Home');assert.equal(await toc().first().evaluate(el=>el===document.activeElement),true);
 // Unrelated dialogs retain their normal modal behavior.
 await page.locator('[data-action="search"]').click();assert.equal(await page.getByRole('dialog').count(),1);await page.keyboard.press('Escape');assert.equal(await page.getByRole('dialog').count(),0);assert.equal(await page.evaluate(()=>state.page),'guide');
 await page.locator('[data-page="portfolio"]').click();assert.equal(await page.locator('.ma-portfolio').count(),1);await page.goBack();await documentPanel().waitFor();await page.goBack();await page.locator('.widget-canvas').waitFor();assert.deepEqual(await snapshot(),before,'Browser Back restores the active workspace, stocks, ticket and stored layouts');
 await page.goForward();await documentPanel().waitFor();await page.goForward();await page.locator('.ma-portfolio').waitFor();
 await page.locator('[data-page="settings"]').click();await page.goBack();await documentPanel().waitFor();await page.goForward();assert.equal(await page.evaluate(()=>state.page),'settings','Forward restores the latest menu after leaving Guide');
 await page.locator('[data-page="settings"]').click();await page.getByRole('button',{name:'Open guide',exact:true}).click();await documentPanel().waitFor();assert.equal(await page.getByRole('dialog').count(),0);await page.goBack();assert.equal(await page.evaluate(()=>state.page),'settings');
 await guide().click();await page.getByRole('tab',{name:'Second desk',exact:true}).click();assert.equal(await page.evaluate(()=>state.page),'trading');assert.equal(await page.locator('#ticket-lot').inputValue(),'3');assert.equal(await page.evaluate(()=>state.stock),'BMRI');
 await guide().click();await page.locator('[data-action="theme"]').click();assert.equal(await page.locator('body').getAttribute('data-theme'),'light');await snap('guide-dedicated-light');
 await toc().nth(1).click();await snap('guide-single-section-workflow');
 for(const width of [1024,760,390]){
  await page.setViewportSize({width,height:950});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No page-level horizontal overflow');assert(await documentPanel().evaluate(el=>el.clientHeight>200));
  assert(await page.evaluate(()=>{const toc=document.querySelector('.guide-toc').getBoundingClientRect(),doc=document.querySelector('.guide-document').getBoundingClientRect();return toc.right<=doc.left||toc.bottom<=doc.top}),'TOC and documentation do not overlap');
  for(const {id,title} of items){await page.locator(`.guide-toc a[href="#${id}"]`).click();await checkSelection(id,title)}
 }
 await toc().first().click();await snap('guide-dedicated-mobile');await toc().first().focus();await page.keyboard.press('End');assert(await toc().last().isVisible());await page.keyboard.press('Enter');await checkSelection(items.at(-1).id,'Delivery boundary');
 await page.reload();await documentPanel().waitFor();assert.equal(await page.locator('.guide-toc a[aria-current="location"]').textContent(),'Delivery boundary','Guide section links survive reload');
 await page.locator('[data-page="trading"]').click();assert.equal(await page.evaluate(()=>state.stock),'BMRI');assert.equal(await page.locator('#ticket-lot').inputValue(),'3');
 const reduced=await browser.newContext({reducedMotion:'reduce'}),direct=await reduced.newPage();await direct.goto(base+'/#guide');await direct.locator('.guide-document').waitFor();assert.equal(await direct.locator('.doc-section:visible h3').textContent(),'Workspaces and widgets');await direct.locator('.guide-toc a').last().click();assert.equal(await direct.locator('.guide-document').evaluate(el=>el.scrollTop),0);assert.equal(await direct.locator('.doc-section:visible h3').textContent(),'Delivery boundary');
 await direct.goto(base+'/#guide-explore-analyze-trade-review');assert.equal(await direct.locator('.doc-section:visible h3').textContent(),'Trading Workflow','Existing Workflow section URL is preserved');await reduced.close();
 assert.deepEqual(errors,[]);console.log('Passed all eight single-section selections, default/highlighting/scroll reset, Workflow intro and preserved description, scrolling without selection changes, keyboard access, browser routing/deep links, workspace state, both themes and responsive unclipped headings; zero runtime errors.');
})().catch(async error=>{console.error(error);if(page){fs.mkdirSync('test-results',{recursive:true});await page.screenshot({path:'test-results/guide-failure.png',fullPage:true}).catch(()=>{})}process.exitCode=1}).finally(async()=>{await browser?.close();server?.kill()});
