const authenticate=require('./tools/auth-test-session.cjs');
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),{spawn}=require('node:child_process');
let server,browser,page;const base='http://127.0.0.1:4173',key='maps-demo-login-v1';
async function verifySideMenu(browser){
 const context=await browser.newContext({viewport:{width:1440,height:1000}});
 try {
  await context.route('https://s3.tradingview.com/**',route=>route.abort());
  await authenticate(context,base);
  const page=await context.newPage();
  await page.goto(base);
  const sideMenu=async()=>{await page.locator('.rail-bottom [data-page="settings"]').click();await page.locator('[data-settings-section="side-menu"]').click()};
  const firstMenu=()=>page.locator('#main-navigation [data-page]').first().getAttribute('data-page');
  await sideMenu();
  const sourceGrip=await page.locator('[data-settings-menu-grip="markets"]').boundingBox();
  const targetRow=await page.locator('[data-settings-menu-row="watchlist"]').boundingBox();
  await page.mouse.move(sourceGrip.x+sourceGrip.width/2,sourceGrip.y+sourceGrip.height/2);
  await page.mouse.down();
  await page.mouse.move(sourceGrip.x+sourceGrip.width/2,targetRow.y+targetRow.height/4,{steps:8});
  await page.mouse.up();
  assert.equal(await firstMenu(),'markets');
  assert.equal(await page.locator('[data-settings-menu-row="markets"] .settings-menu-home').textContent(),'Home page');
  assert.match(new URL(page.url()).hash,/^#watchlist\//);
  await page.reload();
  await page.locator('#main-navigation [data-page="markets"][aria-current="page"]').waitFor();
  await page.goto(base+'/?side-menu-test=1#watchlist/BBRI');
  await page.locator('[data-sd-page][data-detail-code="BBRI"]').waitFor();
  await page.reload();
  await page.locator('#main-navigation [data-page="markets"][aria-current="page"]').waitFor();
  await page.locator('[data-page="research"]').click();
  await sideMenu();
  await page.locator('[data-settings-reset-menu]').click();
  assert.equal(await firstMenu(),'watchlist');
  assert.match(new URL(page.url()).hash,/^#research/);
  await page.reload();
  await page.locator('#main-navigation [data-page="watchlist"][aria-current="page"]').waitFor();
 } finally {
  await context.close();
 }
}
(async()=>{
 try{await fetch(base,{signal:AbortSignal.timeout(1000)})}catch{server=spawn(process.execPath,['tools/serve.cjs'],{stdio:'ignore'});for(let i=0;i<40;i++){try{await fetch(base,{signal:AbortSignal.timeout(500)});break}catch{await new Promise(r=>setTimeout(r,100))}}}
 browser=await chromium.launch({headless:true,channel:'chrome'});const context=await browser.newContext({viewport:{width:1440,height:1000}});await context.route('https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js',route=>route.fulfill({contentType:'application/javascript',body:`{const frame=document.createElement('iframe');frame.srcdoc='<html><body>TradingView chart fixture</body></html>';document.currentScript.parentElement.querySelector('.tradingview-widget-container__widget').appendChild(frame);}`}));page=await context.newPage();page.setDefaultTimeout(10000);const errors=[],posts=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.method()==='POST')posts.push(r.url())});
 await page.addInitScript(()=>localStorage.setItem('maps-live-sim','off'));
 await page.clock.install({time:new Date('2026-11-16T09:00:00+07:00')});await page.clock.pauseAt(new Date('2026-11-16T09:00:01+07:00'));await authenticate(context,base);await page.goto(base);await page.locator('#account-trigger').waitFor();
 const trigger=()=>page.locator('#account-trigger'),menu=()=>page.locator('#account-dropdown'),section=id=>page.locator(`[data-account-section="${id}"]`);
 const open=async()=>{await trigger().click();await menu().waitFor();assert.deepEqual(await menu().locator('[data-account-section]').evaluateAll(els=>els.map(el=>el.getAttribute('aria-expanded'))),['false','false']);};
 const session=()=>page.evaluate(()=>MAPSDemoLogin.isLoggedIn()?'1':null);
 const storage=()=>page.evaluate(()=>({local:Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])),session:Object.fromEntries(Object.keys(sessionStorage).filter(k=>k!=='maps-demo-login-v1').map(k=>[k,sessionStorage.getItem(k)]))}));
 const overview=async()=>{
   await section('overview').click();const expected=await page.evaluate(()=>[['Cash',money(state.cash)],['Reserved buy value',money(reserved())],['Buying power',money(buyingPower())]]);
   assert.deepEqual(await page.locator('#account-overview .modal-details>div').evaluateAll(els=>els.map(el=>[...el.children].map(span=>span.textContent))),expected);
   return expected;
 };
 await open();assert.equal(await page.getByRole('dialog').count(),0,'Account opens as a dropdown');assert.deepEqual(await menu().locator(':scope>button').allTextContents(),['My Profile','Account Overview','Account Security','Settings','Log Out']);assert.equal(await trigger().getAttribute('aria-expanded'),'true');
 const release=menu().locator('[data-account-logout] + a');
 const manifest=await page.evaluate(()=>MAPS_CHANGELOG);
 assert.match(manifest.version,/^0\.\d{3,}$/);
 assert.equal(Number(manifest.version.slice(2)),manifest.entries.length);
 assert.equal(await release.locator('strong').textContent(),`Version ${manifest.version}`);
 assert.equal(await release.locator('time').getAttribute('datetime'),manifest.updatedAt);
 assert.match(await release.locator('time').textContent(),/^Last updated .+ WIB$/);
 const [changelog]=await Promise.all([context.waitForEvent('page'),release.press('Enter')]);
 await changelog.getByRole('heading',{name:'Changelog',exact:true}).waitFor();
 assert.equal(new URL(changelog.url()).pathname,'/changelog.html');
 assert.equal(await changelog.locator('.changelog-version').textContent(),`Version ${manifest.version}`);
 assert.equal(await changelog.locator('.changelog-updated[datetime]').getAttribute('datetime'),manifest.updatedAt);
 assert.deepEqual(await changelog.locator('.changelog-entries li span').allTextContents(),manifest.entries.map(([, , subject])=>subject));
 await changelog.setViewportSize({width:320,height:568});
 assert(await changelog.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.equal(await menu().count(),0);assert.equal(await trigger().getAttribute('aria-expanded'),'false');
 await changelog.close();await open();
 await section('profile').click();assert(await page.locator('#account-profile').isVisible());assert.equal(await page.locator('#account-profile input, #account-profile select, #account-profile textarea').count(),0);
 const profile=await page.locator('#account-profile .modal-details>div').evaluateAll(els=>els.map(el=>[...el.children].map(span=>span.textContent)));
 assert.deepEqual(profile,[['Name','Demo portfolio'],['Client ID','DEMO-0001'],['Email','demo.portfolio@maps.example'],['Account type','Regular account'],['Status','Active']]);
 const initial=await overview();assert(!(await page.locator('#account-profile').isVisible()));assert.equal(await section('profile').getAttribute('aria-expanded'),'false');await section('overview').click();assert(!(await page.locator('#account-overview').isVisible()));
 await trigger().click();assert.equal(await menu().count(),0);await open();await page.keyboard.press('Escape');assert.equal(await menu().count(),0);assert(await trigger().evaluate(el=>el===document.activeElement),'Esc restores focus');
 await trigger().focus();await page.keyboard.press('Enter');await section('profile').focus();await page.keyboard.press('Space');assert(await page.locator('#account-profile').isVisible());await page.locator('.rail-logo').click();assert.equal(await menu().count(),0,'Outside click closes');
 await open();await overview();await page.locator('#account-overview [data-action="go-portfolio"]').click();assert.equal(await page.evaluate(()=>state.page),'portfolio');assert.equal(await menu().count(),0);
 await page.locator('[data-action="portfolio-buy"]').first().click();await page.locator('#portfolio-lot').fill('1');await page.locator('[data-action="portfolio-review"]').click();await page.locator('[data-action="confirm-order"]').click();await page.locator('[data-trade-close]').click();await open();const afterTrade=await overview();assert.notDeepEqual(afterTrade,initial,'Overview follows actual demo trade state');await page.keyboard.press('Escape');
 await open();const settingsOrigin=await page.evaluate(()=>state.page);await page.locator('[data-account-settings]').click();assert.equal(await page.evaluate(()=>state.page),settingsOrigin);assert.equal(await page.locator('.settings-dialog').count(),1);assert.equal(await menu().count(),0);await page.keyboard.press('Escape');
 const beforeCancel=await storage();await open();await page.locator('[data-account-logout]').click();assert.equal(await menu().count(),0);assert.match(await page.locator('#modal-title').textContent(),/Log out/);await page.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(await session(),'1');assert.deepEqual(await storage(),beforeCancel);assert.equal(await page.locator('.demo-login-qr').count(),0);
 await open();await page.locator('[data-account-logout]').click();await page.keyboard.press('Escape');assert.equal(await session(),'1','Esc cancels logout');
 // Logout redirects to the login page and removes its interactive overlay,
 // while preserving saved progress and every unrelated local/session storage value.
 await page.locator('.rail-bottom [data-action="docs"]').click();await page.locator('[data-learning-category="getting-started"]').click();await page.locator('[data-learning-start="orientation"]').click();await page.locator('[data-tour="learn"]').click();
 const beforeLogout=await storage(),account=await page.evaluate(()=>JSON.stringify({orders:state.orders,holdings:state.holdings,cash:state.cash,executions:state.executions,theme:state.theme}));
 await open();await page.locator('[data-account-logout]').click();await page.getByRole('button',{name:'Log Out',exact:true}).click();await page.locator('.demo-login-page').waitFor();
 assert.equal(await page.locator('.demo-login-page').count(),1,'Logout redirects to the dedicated login page');assert.equal(await session(),null);assert.equal(await page.evaluate(()=>MAPSDemoLogin.isLoggedIn()),false);assert.equal(await page.locator('.guide-document').count(),0);assert.equal(await page.locator('#learning-tour>*').count(),0);assert.deepEqual(await storage(),beforeLogout);
 assert.equal(await page.evaluate(()=>JSON.stringify({orders:state.orders,holdings:state.holdings,cash:state.cash,executions:state.executions,theme:state.theme})),account);
 await page.locator('.demo-login-qr').waitFor();assert.deepEqual(await storage(),beforeLogout);assert.equal(await page.locator('.demo-login-countdown').count(),0);
 await page.clock.fastForward(60000);assert.equal(await page.locator('.demo-login-countdown').count(),0);
 await page.getByRole('button',{name:'Login with User ID',exact:true}).click();await page.locator('#login-user-id').fill('DEMO');await page.locator('#login-password').fill(process.env.MAPS_LOGIN_PASSWORD);await page.locator('#demo-user-login [type=submit]').click();await page.locator('#account-trigger').waitFor();assert.equal(await session(),'1');assert.equal(await page.locator('.learning-tooltip').count(),0);assert.equal(await page.evaluate(()=>MAPSDemoLogin.isLoggedIn()),true);assert.deepEqual(await storage(),beforeLogout);assert.equal(await page.evaluate(()=>state.page),'watchlist');await page.locator('.rail-bottom [data-action="docs"]').click();assert(await page.locator('[data-learning-start="orientation"]').isVisible(),'Saved progress remains resumable');
 for(const theme of ['light','dark'])for(const viewport of [{width:1440,height:1000},{width:900,height:500},{width:760,height:950},{width:390,height:844},{width:320,height:568}]){
   await page.evaluate(theme=>{state.theme=theme;render()},theme);await page.setViewportSize(viewport);await open();
   for(const id of ['profile','overview']){
     await section(id).click();assert(await menu().evaluate(el=>{const r=el.getBoundingClientRect(),t=document.getElementById('account-trigger').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=t.bottom&&r.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth}),'Anchored menu fits viewport without clipping');
   }
   await page.screenshot({path:`test-results/account-${theme}-${viewport.width}.png`});await menu().evaluate(el=>el.scrollTop=el.scrollHeight);assert(await page.locator('[data-account-logout]').evaluate(el=>{const r=el.getBoundingClientRect(),m=el.closest('#account-dropdown').getBoundingClientRect();return r.top>=m.top&&r.bottom<=m.bottom}),'Internal scrolling keeps the last action reachable');await page.keyboard.press('Escape');
 }
 await open();await page.evaluate(()=>render());assert.equal(await menu().count(),0,'Re-render removes stale dropdown');assert.equal(await trigger().getAttribute('aria-expanded'),'false');
 await page.reload();assert.equal(await page.locator('.demo-login-qr').count(),0);await open();await section('profile').click();assert.deepEqual(await page.locator('#account-profile .modal-details>div').evaluateAll(els=>els.map(el=>[...el.children].map(span=>span.textContent))),profile,'Fictional fallback identity is stable');
 await page.keyboard.press('Escape');await page.locator('[data-page="settings"]').click();const outsideLearning=await storage();await page.keyboard.press('Escape');await open();await page.locator('[data-account-logout]').click();await page.getByRole('button',{name:'Log Out',exact:true}).click();await page.locator('.demo-login-qr').waitFor();assert.equal(await session(),null);assert.deepEqual(await storage(),outsideLearning,'Logout outside Learning preserves data and still shows QR');await page.getByRole('button',{name:'Login with User ID',exact:true}).click();await page.locator('#login-user-id').fill('DEMO');await page.locator('#login-password').fill(process.env.MAPS_LOGIN_PASSWORD);await page.locator('#demo-user-login [type=submit]').click();await page.locator('#account-trigger').waitFor();assert.equal(await session(),'1');assert.equal(await page.evaluate(()=>state.page),'watchlist');assert.equal(await page.locator('.learning-tooltip').count(),0);
 const guest=await browser.newContext();
 assert.equal((await guest.request.get(base+'/changelog-data.js')).status(),401);
 const directChangelog=await guest.newPage();
 await directChangelog.goto(base+'/changelog.html');
 await directChangelog.getByRole('button',{name:'Login with User ID',exact:true}).click();
 await directChangelog.locator('#login-user-id').fill('DEMO');
 await directChangelog.locator('#login-password').fill(process.env.MAPS_LOGIN_PASSWORD);
 await directChangelog.locator('#demo-user-login [type=submit]').click();
 await directChangelog.locator('.changelog-updated[datetime]').waitFor();
 assert.equal(new URL(directChangelog.url()).pathname,'/changelog.html');
 await guest.close();
 await verifySideMenu(browser);
 assert.deepEqual(errors,[]);assert(posts.every(url=>url.startsWith(base+'/api/auth/')));console.log('Passed account menu, version and changelog navigation, protected changelog deep link, accordions, portfolio, Settings, logout, retained data, responsive light/dark menu, Side Menu home after reload and stale-render cleanup.');
})().catch(async e=>{console.error(e);process.exitCode=1;if(page){fs.mkdirSync('test-results',{recursive:true});await page.screenshot({path:'test-results/account-failure.png',fullPage:true}).catch(()=>{})}}).finally(async()=>{await browser?.close();server?.kill()});
