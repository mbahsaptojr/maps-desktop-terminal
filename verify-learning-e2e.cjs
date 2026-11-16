const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),{spawn}=require('node:child_process');
let server,browser,page;const base='http://127.0.0.1:4173',key='maps-learning-progress-v1';
(async()=>{
 try{await fetch(base,{signal:AbortSignal.timeout(1000)})}catch{server=spawn(process.execPath,['tools/serve.cjs'],{stdio:'ignore'});for(let i=0;i<40;i++){try{await fetch(base,{signal:AbortSignal.timeout(500)});break}catch{await new Promise(r=>setTimeout(r,100))}}}
 browser=await chromium.launch({headless:true,channel:'chrome'});const c=await browser.newContext({viewport:{width:1440,height:1000}});page=await c.newPage();page.setDefaultTimeout(10000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/#learning');assert.equal(await page.locator('.learning-topic').count(),6,'Learning browsing remains public');
 assert.equal(await page.locator('.learning-continue').count(),0,'No empty Continue Learning');assert.equal(await page.locator('.learning-tooltip').count(),0,'No automatic launch');
 for(const category of await page.evaluate(()=>MAPSLearningData.categories.map(c=>c.id))){await page.locator(`[data-learning-category="${category}"]`).click();assert(await page.locator('.learning-tutorial').count()>0);await page.locator('[data-learning-home]').click();}
 const storedProgress=()=>page.evaluate(key=>localStorage.getItem(key),key),qr=()=>page.locator('.demo-login-qr');
 for(const route of ['#learning','#guide','#learning/category/market','#learning/reference/guide-keyboard-shortcuts','#guide-explore-analyze-trade-review']){
   await page.goto(base+'/'+route);await page.locator('.learning-page').waitFor();assert.equal(await qr().count(),0,'Public deep links do not prompt login');await page.reload();assert.equal(await qr().count(),0,'Refreshing Learning does not prompt login');assert.equal(await page.locator('[data-learning-signin]').count(),0);
 }
 const docs=await page.evaluate(()=>MAPSGuide.articles().map(a=>a.id));
 for(const id of docs){await page.locator(`[data-learning-reference="${id}"]`).click();assert.equal(await page.locator('.guide-document .doc-section').getAttribute('id'),id);assert.equal(await qr().count(),0);}
 await page.goBack();assert.equal(await qr().count(),0);await page.goForward();assert.equal(await qr().count(),0);await page.locator('[data-learning-home]').click();
 await page.locator('#learning-search').fill('order');assert(await page.locator('.learning-search-results .learning-tutorial').count()>0);assert(await page.locator('.learning-reference-link').count()>0);assert.equal(await qr().count(),0);
 await page.locator('#learning-search').fill('navigate maps');const untouched=await storedProgress();
 for(const cancel of ['close','Escape']){
   await page.locator('[data-learning-start="orientation"]').click();await qr().waitFor();assert.equal(await page.evaluate(()=>state.page),'login');assert.equal(await storedProgress(),untouched,'Requesting login does not write progress');assert.equal(await page.locator('.learning-tooltip').count(),0);
   await qr().evaluate(el=>el.dataset.requestMarker='first');await page.evaluate(()=>MAPSLearningTour.start('orientation',true));assert.equal(await qr().getAttribute('data-request-marker'),'first','Repeated launch keeps the same login prompt');assert.equal(await page.getByRole('dialog').count(),0);assert.equal(await page.locator('.demo-login-page').count(),1);
   if(cancel==='close')await page.locator('[data-demo-login-cancel]').click();else await page.keyboard.press(cancel);
   assert.equal(await qr().count(),0);assert.equal(await storedProgress(),untouched);assert.equal(await page.locator('#learning-search').inputValue(),'navigate maps');assert.equal(await page.evaluate(()=>state.page),'guide');assert.equal(await page.evaluate(()=>MAPSDemoLogin.isLoggedIn()),false);
 }
 // A later, unrelated sign-in must not revive a canceled tutorial request.
 await page.evaluate(()=>MAPSDemoLogin.show());await qr().click();assert.equal(await page.locator('.learning-tooltip').count(),0);assert.equal(await storedProgress(),untouched);assert.equal(await page.evaluate(()=>state.page),'trading');await page.locator('.rail-bottom [data-action="docs"]').click();
 await page.evaluate(()=>MAPSDemoLogin.logout());assert.equal(await page.locator('.demo-login-page').count(),1,'Logout redirects to the login page');await page.goto(base+'/#learning');assert.equal(await qr().count(),0,'Learning route remains public after logout');
 await page.locator('[data-learning-home]').click();await page.locator('[data-learning-category="getting-started"]').click();await page.locator('[data-learning-start="workflow"]').click();await qr().waitFor();assert.equal(await storedProgress(),untouched);await qr().click();
 assert.equal(await page.locator('.learning-tooltip h2').textContent(),'Explore a workspace');assert.equal(await page.evaluate(()=>MAPSLearningTour.progress('workflow').step),0,'QR login launches the selected new tutorial');await page.locator('[data-tour="exit"]').click();
 await page.locator('.rail-bottom [data-action="docs"]').click();await page.locator('[data-learning-category="getting-started"]').click();await page.locator('[data-learning-start="orientation"]').click();assert.equal(await qr().count(),0,'An existing session launches immediately');await page.locator('[data-tour="next"]').click();await page.locator('[data-tour="exit"]').click();await page.locator('.rail-bottom [data-action="docs"]').click();
 const savedStep=await storedProgress();await page.evaluate(()=>MAPSDemoLogin.logout());assert.equal(await page.locator('.demo-login-page').count(),1);assert.equal(await storedProgress(),savedStep);await page.goto(base+'/#learning');await page.reload();assert.equal(await qr().count(),0);assert(await page.locator('.learning-continue').isVisible(),'Signed-out refresh retains public progress cards');assert.equal(await storedProgress(),savedStep);
 for(const selector of ['[data-learning-start="orientation"]','[data-learning-restart="orientation"]']){
   await page.locator(selector).click();await qr().waitFor();assert.equal(await storedProgress(),savedStep);await page.keyboard.press('Escape');assert.equal(await storedProgress(),savedStep,'Canceling Resume/Restart preserves the saved step');assert.equal(await page.locator('.learning-tooltip').count(),0);
 }
 await page.locator('[data-learning-start="orientation"]').click();await page.reload();await qr().focus();await page.keyboard.press('Space');assert.equal(await page.locator('.learning-tooltip h2').textContent(),'Find a stock');assert.equal(await page.evaluate(()=>MAPSLearningTour.progress('orientation').step),1,'Re-login resumes the selected saved step');
 await page.locator('[data-tour="exit"]').click();await page.locator('.rail-bottom [data-action="docs"]').click();await page.locator('[data-learning-reset]').click();await page.locator('[data-learning-reset-confirm]').click();assert.equal(await storedProgress(),null);
 // One full-width scrollport and centered content container on every Learning view.
 const checkLayout=async()=>{
   const g=await page.evaluate(()=>{
     const scroller=document.querySelector('.learning-scroll'),container=document.querySelector('.learning-page'),search=document.querySelector('.learning-search'),workspace=document.getElementById('workspace');
     const r=scroller.getBoundingClientRect(),c=container.getBoundingClientRect(),s=search.getBoundingClientRect(),w=workspace.getBoundingClientRect(),style=getComputedStyle(container),grid=document.querySelector('.learning-topic-grid');
     return {left:c.left-r.left,right:r.left+scroller.clientWidth-c.right,width:c.width,searchWidth:s.width,searchCenter:s.left+s.width/2,center:c.left+c.width/2,scrollerRight:r.right,workspaceRight:w.right,contentWidth:container.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight),columns:grid?getComputedStyle(grid).gridTemplateColumns.split(' ').length:null,horizontal:document.documentElement.scrollWidth>innerWidth||scroller.scrollWidth>scroller.clientWidth,nested:[...container.querySelectorAll('*')].filter(el=>['auto','scroll'].includes(getComputedStyle(el).overflowY)&&el.scrollHeight>el.clientHeight+1).length};
   });
   assert(Math.abs(g.left-g.right)<=1,'Equal workspace margins');assert(g.width<=1200);assert(g.searchWidth<=760);assert(Math.abs(g.searchCenter-g.center)<=1,'Centered search');assert(Math.abs(g.scrollerRight-g.workspaceRight)<=1,'Scrollbar at workspace right edge');assert(!g.horizontal,'No horizontal overflow');assert.equal(g.nested,0,'No nested Learning content scrollers');
   if(g.columns!==null)assert.equal(g.columns,g.contentWidth>960?3:g.contentWidth>640?2:1,'Grid responds to content width');
 };
 for(const width of [2560,1440,900,760,390,320]){
   await page.setViewportSize({width,height:900});await checkLayout();
   assert.equal(await page.locator('.learning-heading h1').evaluate(el=>getComputedStyle(el).justifyContent),'center');
   const chrome=()=>page.locator('.topbar,.rail,.workspace-tabs,.market-footer').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}));
   const before=await chrome();await page.locator('.learning-scroll').evaluate(el=>el.scrollTop=el.scrollHeight);assert.deepEqual(await chrome(),before,'App chrome remains fixed during Learning scrolling');assert.equal(await page.locator('#workspace').evaluate(el=>el.scrollTop),0);await page.locator('.learning-scroll').evaluate(el=>el.scrollTop=0);
   await page.locator('[data-learning-category="market"]').click();await checkLayout();await page.locator('#learning-search').fill('order');await checkLayout();await page.locator('[data-learning-home]').click();
 }
 await page.setViewportSize({width:1280,height:1000});await page.locator('[data-action="fast-trade"]').click();await page.locator('body.ft-dock-open').waitFor();await checkLayout();assert.equal(await page.locator('.learning-topic-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),2,'Grid accounts for the real open dock');await page.locator('[data-ft-close]').click();await checkLayout();
 await page.locator('#learning-search').fill('order');assert(await page.locator('.learning-search-results .learning-tutorial').count()>0);assert(await page.locator('.learning-reference-link').count()>0);
 await page.locator('#learning-search').fill('zzzz-nothing');assert.match(await page.locator('.learning-search-results').innerText(),/0 results/);await page.locator('#learning-search').fill('navigate maps');
 await page.locator('[data-learning-start="orientation"]').click();await page.locator('.learning-tooltip').waitFor();
 const heading=()=>page.locator('.learning-tooltip h2').textContent();const pstate=id=>page.evaluate(id=>MAPSLearningTour.progress(id),id);
 assert.equal(await heading(),'Your navigation');assert(await page.locator('.learning-spotlight').isVisible());
 assert.equal(await page.locator('.learning-dimmer').evaluate(el=>getComputedStyle(el).pointerEvents),'none');
 await page.locator('[data-action="theme"]').click();assert.equal((await pstate('orientation')).step,0,'Unrelated actions do not advance');
 await page.locator('[data-tour="next"]').click();assert.equal(await heading(),'Find a stock');await page.locator('[data-action="search"]').click();await page.waitForFunction(()=>MAPSLearningTour.progress('orientation').step===2);
 assert.equal(await heading(),'Search results');await page.locator('#symbol-search').fill('BBCA');assert.equal((await pstate('orientation')).step,2,'Typing does not interrupt stock selection');await page.locator('[data-search-stock="BBCA"]').focus();await page.keyboard.press('Enter');await page.waitForFunction(()=>MAPSLearningTour.progress('orientation').step===3);
 await page.locator('[data-tour="previous"]').click();assert.equal((await pstate('orientation')).step,2);await page.locator('[data-tour="skip"]').click();assert.equal((await pstate('orientation')).step,3);
 await page.locator('[data-tour="learn"]').click();assert.equal(await page.locator('.guide-document h3').textContent(),'Data and calculation assumptions');assert(await page.locator('.learning-resume').isVisible());
 await page.locator('[data-tour="resume"]').click();assert.equal(await page.evaluate(()=>state.page),'trading');assert.equal((await pstate('orientation')).step,3);
 await page.locator('.rail-nav [data-page="news"]').click();await page.locator('.learning-resume').waitFor();assert.equal(await page.locator('.learning-tooltip').count(),0);await page.locator('[data-tour="resume"]').click();assert.equal(await page.evaluate(()=>state.page),'trading');
 await page.locator('[data-tour="exit"]').click();assert.equal(await page.locator('#learning-tour>*').count(),0);assert.equal((await pstate('orientation')).status,'In Progress');
 await page.reload();assert.equal(await page.locator('.learning-tooltip').count(),0);assert.equal(await page.locator('[data-demo-login]').count(),0);assert.equal((await pstate('orientation')).step,3);
 await page.locator('.rail-bottom [data-action="docs"]').click();assert(await page.locator('.learning-continue').isVisible());await page.reload();assert(await page.locator('.learning-continue').isVisible(),'Progress cards restore on a direct Learning Center refresh');assert.equal(await page.locator('.learning-tooltip').count(),0);await page.locator('[data-learning-restart="orientation"]').click();assert.equal((await pstate('orientation')).step,0);
 for(let i=0;i<5;i++)await page.locator('[data-tour="next"]').click();assert.equal((await pstate('orientation')).status,'In Progress','Final step alone is not completed');await page.locator('[data-tour="finish"]').click();assert.equal((await pstate('orientation')).status,'Completed');
 // Cross-page steps navigate automatically. Exit leaves the current destination.
 await page.evaluate(()=>MAPSLearningTour.start('workflow',true));await page.locator('[data-tour="next"]').click();assert.equal(await page.evaluate(()=>state.page),'research');await page.locator('[data-tour="next"]').click();assert.equal(await page.evaluate(()=>state.page),'portfolio');await page.locator('[data-tour="exit"]').click();assert.equal(await page.evaluate(()=>state.page),'portfolio');
 // Actual demo order path; Skip remains available for users who do not want to submit.
 await page.evaluate(()=>MAPSLearningTour.start('orders',true));await page.locator('[data-action="portfolio-buy"]').first().click();await page.waitForFunction(()=>MAPSLearningTour.progress('orders').step===1);await page.locator('#portfolio-lot').fill('1');await page.waitForFunction(()=>MAPSLearningTour.progress('orders').step===2);await page.locator('#portfolio-lot').fill('0');await page.locator('[data-action="portfolio-review"]').click();await page.waitForTimeout(200);assert.equal((await pstate('orders')).step,2,'Invalid review does not advance');await page.locator('#portfolio-lot').fill('1');await page.locator('[data-action="portfolio-review"]').click();await page.waitForFunction(()=>MAPSLearningTour.progress('orders').step===3);const count=await page.evaluate(()=>state.orders.length);await page.locator('[data-action="confirm-order"]').click();await page.waitForFunction(()=>MAPSLearningTour.progress('orders').step===4);assert.equal(await page.evaluate(()=>state.orders.length),count+1);await page.locator('[data-tour="exit"]').click();
 // Every catalogue step can be skipped and has a bounded, visible tooltip.
 const ts=await page.evaluate(()=>MAPSLearningData.tutorials.map(t=>({id:t.id,n:t.steps.length})));
 for(const t of ts){
   await page.evaluate(id=>{closeModal();MAPSLearningTour.start(id,true)},t.id);
   for(let i=0;i<t.n;i++){
     assert.equal((await pstate(t.id)).step,i);
     assert(await page.locator('.learning-tooltip').evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1}));
     if(i<t.n-1)await page.locator('[data-tour="skip"]').click();
   }
   assert.equal((await pstate(t.id)).status,'In Progress');await page.locator('[data-tour="finish"]').click();
   if(t.id==='fast-trade')await page.locator('[data-ft-close]').click();
 }
 // Missing targets must not insert widgets or modify stored configurations.
 await page.locator('[data-page="trading"]').click();const workspace=await page.evaluate(()=>localStorage.getItem('maps-workspaces-v2'));
 await page.evaluate(()=>{document.querySelectorAll('[data-widget-type="chart"]').forEach(el=>el.remove());MAPSLearningTour.start('charts',true)});
 assert(await page.locator('.learning-missing').isVisible());await page.locator('[data-tour="skip"]').click();assert.equal(await page.evaluate(()=>localStorage.getItem('maps-workspaces-v2')),workspace);await page.locator('[data-tour="exit"]').click();
 await page.locator('[data-page="news"]').click();await page.locator('[data-learning-context]').click();assert.match(await page.locator('.learning-breadcrumb').innerText(),/Market & Research/);
 for(const theme of ['light','dark'])for(const width of [1440,760,390]){
   await page.evaluate(theme=>{state.theme=theme;render()},theme);await page.setViewportSize({width,height:900});await page.locator('.rail-bottom [data-action="docs"]').click();assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.screenshot({path:`test-results/learning-home-${theme}-${width}.png`});
   await page.evaluate(()=>MAPSLearningTour.start('preferences',true));assert(await page.locator('.learning-tooltip').evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1}));await page.locator('[data-tour="exit"]').click();
 }
 await page.locator('.rail-bottom [data-action="docs"]').click();
 const other=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k!=='maps-learning-progress-v1').map(k=>[k,localStorage.getItem(k)])));
 await page.locator('[data-learning-reset]').click();await page.locator('.modal-header [data-action="close"]').click();assert(await page.evaluate(key=>!!localStorage.getItem(key),key));
 await page.locator('[data-learning-reset]').click();await page.locator('[data-learning-reset-confirm]').click();assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),null);
 assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k!=='maps-learning-progress-v1').map(k=>[k,localStorage.getItem(k)]))),other,'Reset preserves every other localStorage key');
 assert.equal(await page.locator('.learning-continue').count(),0);assert.deepEqual(errors,[]);console.log(`Passed Learning Center navigation/search/categories, ${ts.length} walkthroughs, actual demo order, all controls, pause/resume/reference, progress/restart/reset isolation, login and responsive light/dark UI.`);
})().catch(async e=>{console.error(e);process.exitCode=1;if(page){fs.mkdirSync('test-results',{recursive:true});await page.screenshot({path:'test-results/learning-failure.png',fullPage:true}).catch(()=>{})}}).finally(async()=>{await browser?.close();server?.kill()});
