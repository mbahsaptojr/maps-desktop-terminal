const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),{spawn}=require('node:child_process');
let server,browser,page;const base='http://127.0.0.1:4173';
(async()=>{
 try{await fetch(base,{signal:AbortSignal.timeout(1000)})}catch{server=spawn(process.execPath,['tools/serve.cjs'],{stdio:'ignore'});for(let i=0;i<40;i++){try{await fetch(base,{signal:AbortSignal.timeout(500)});break}catch{await new Promise(r=>setTimeout(r,100))}}}
 browser=await chromium.launch({headless:true,channel:'chrome'});const context=await browser.newContext({viewport:{width:1649,height:1000}});page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);await page.locator('[data-page="trading"]').click();await page.locator('.widget-canvas').waitFor();
 const snapshot=()=>page.evaluate(()=>({stock:state.stock,price:state.price,lot:state.lot,side:state.side,layouts:localStorage.getItem('maps-workspaces-v2'),sessions:sessionStorage.getItem('maps-workspace-sessions')}));
 const before=await snapshot();await page.locator('[data-action="docs"]').click();
 assert.equal(await page.locator('.learning-topic').count(),6);assert.equal(await page.getByRole('dialog').count(),0);
 assert.equal(await page.locator('.rail-bottom [data-action="docs"]').getAttribute('aria-current'),'page');
 assert.equal(await page.locator('.rail-bottom .nav-item span').first().textContent(),'Learning Center');
 await page.locator('.learning-reference-banner button').click();
 const docs=await page.evaluate(()=>MAPSGuide.articles().map(a=>({id:a.id,title:a.title})));
 const chooseReference=async id=>{const select=page.locator('#learning-reference-topic');if(await select.isVisible())await select.selectOption(id);else await page.locator(`[data-learning-reference="${id}"]`).click()};
 assert.equal(docs.length,8);assert.equal(docs[1].title,'Trading Workflow');
 for(const {id,title} of docs){
   await chooseReference(id);
   assert.equal(await page.locator('.guide-document .doc-section').count(),1);
   assert.equal(await page.locator('.guide-document h3').textContent(),title);
   assert.equal(await page.locator('.guide-toc [aria-current]').textContent(),title);
   assert.equal(await page.locator('.guide-document').evaluate(el=>el.scrollTop),0);
   assert(await page.evaluate(id=>{const template=document.createElement('template');template.innerHTML=MAPSWidgets.guideContent()+guideContent();const actual=document.getElementById(id);return [...template.content.children].some(el=>el.innerHTML===actual.innerHTML)},id),'All original reference HTML is verbatim');
 }
 await page.locator('.guide-toc a').first().focus();await page.keyboard.press('ArrowDown');assert.equal(await page.locator('.guide-toc a').nth(1).evaluate(el=>el===document.activeElement),true);await page.keyboard.press('Enter');
 assert.equal(await page.locator('.guide-document h3').textContent(),'Trading Workflow');
 await page.locator('[data-page="portfolio"]').click();await page.goBack();await page.locator('.guide-document').waitFor();
 await page.locator('[data-page="trading"]').click();assert.deepEqual(await snapshot(),before,'Learning navigation preserves the workspace and ticket');
 await page.locator('[data-page="settings"]').click();await page.locator('[data-settings-section="help"]').click();await page.getByRole('button',{name:'Open Learning Center',exact:true}).click();assert.equal(await page.locator('.learning-topic').count(),6);
 await page.goBack();assert.equal(await page.evaluate(()=>state.page),'trading');await page.goForward();assert.equal(await page.locator('.learning-topic').count(),6);
 await page.goto(base+'/#guide');assert.equal(await page.locator('.learning-topic').count(),6,'Old Guide URL redirects home');
 await page.goto(base+'/#guide-explore-analyze-trade-review');await page.locator('.guide-document').waitFor();assert.equal(await page.locator('.guide-document h3').textContent(),'Trading Workflow');
 for(const width of [1649,1024,760,390]){
   await page.setViewportSize({width,height:950});
   const narrow=await page.locator('.learning-page').evaluate(el=>el.clientWidth-parseFloat(getComputedStyle(el).paddingLeft)-parseFloat(getComputedStyle(el).paddingRight)<=800);
   assert.equal(await page.locator('#learning-reference-topic').isVisible(),narrow,'Reference dropdown follows available content width');
   assert.equal(await page.locator('.guide-toc').isVisible(),!narrow);
   for(const {id,title} of docs){
     await chooseReference(id);
     assert.equal(await page.locator('.guide-document h3').textContent(),title);
     assert.equal(await page.locator('#learning-reference-topic').inputValue(),id);
     await page.locator('.guide-document').scrollIntoViewIfNeeded();
     assert(await page.locator('.guide-document h3').evaluate(el=>{const r=el.getBoundingClientRect(),p=el.closest('.guide-document').getBoundingClientRect();return r.top>=p.top&&r.bottom<=p.bottom&&r.left>=p.left&&r.right<=p.right}),'Unclipped reference heading');
   }
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No horizontal page overflow');
   assert(await page.locator('.learning-scroll,.guide-document').evaluateAll(els=>els.every(el=>el.scrollWidth<=el.clientWidth)),'No hidden horizontal overflow in reference content');
   assert.equal(await page.locator('.guide-document').evaluate(el=>getComputedStyle(el).overflowY),'visible','Article uses the main content scroller');
   await chooseReference(docs[0].id);await page.locator('.learning-scroll').evaluate(el=>el.scrollTop=el.scrollHeight);
   assert.equal(await page.locator('.guide-document h3').textContent(),docs[0].title,'Scrolling does not change topic selection');
   await chooseReference(docs.at(-1).id);assert.equal(await page.locator('.learning-scroll').evaluate(el=>el.scrollTop),0,'Topic selection resets main content scroll');
 }
 await page.locator('[data-action="theme"]').click();await page.reload();assert.equal(await page.locator('.guide-document h3').textContent(),'Delivery boundary');
 assert.deepEqual(errors,[]);console.log('Passed all eight verbatim reference articles, Guide redirects, keyboard TOC, browser history, workspace preservation and responsive headings in both themes.');
})().catch(async e=>{console.error(e);process.exitCode=1;if(page){fs.mkdirSync('test-results',{recursive:true});await page.screenshot({path:'test-results/guide-failure.png',fullPage:true}).catch(()=>{})}}).finally(async()=>{await browser?.close();server?.kill()});
