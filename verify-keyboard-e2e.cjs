const {chromium}=require('playwright'),assert=require('node:assert/strict');
const authenticate=require('./tools/auth-test-session.cjs');
let browser,server;
(async()=>{
 let base=process.env.MAPS_TEST_URL;
 if(!base){
  const {spawn}=require('node:child_process'),{randomBytes,randomInt}=require('node:crypto');
  const port=randomInt(20000,40000);base='http://127.0.0.1:'+port;
  Object.assign(process.env,{MAPS_PORT:String(port),MAPS_LOGIN_USER:'DEMO',MAPS_LOGIN_PASSWORD:randomBytes(24).toString('hex'),MAPS_SESSION_SECRET:randomBytes(32).toString('hex')});
  server=spawn(process.execPath,['tools/serve.cjs'],{cwd:__dirname,env:process.env,stdio:['ignore','pipe','pipe']});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.once('exit',code=>reject(Error('Test server exited: '+code)));server.stdout.on('data',chunk=>{if(chunk.toString().includes('protected preview'))resolve()})});
 }
 require('node:fs').mkdirSync('test-results',{recursive:true});
 browser=await chromium.launch({channel:'chrome',headless:true});
 for(const platform of ['MacIntel','Win32']){
  const context=await browser.newContext({viewport:{width:1600,height:1100},reducedMotion:'reduce'});
  await context.addInitScript(platform=>{
   Object.defineProperty(navigator,'platform',{get:()=>platform});
   Object.defineProperty(navigator,'userAgentData',{get:()=>({platform:platform==='MacIntel'?'macOS':'Windows'})});
   Object.defineProperty(navigator,'webdriver',{get:()=>false});
   if(window===window.top){sessionStorage.setItem('maps-demo-login-v1','1');localStorage.setItem('maps-live-sim','off')}
  },platform);
  await context.route('https://s3.tradingview.com/**',r=>r.fulfill({contentType:'application/javascript',body:''}));
  await authenticate(context,base);
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000);
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.locator('[data-page="trading"]').click();
  const mod=platform==='MacIntel'?'Meta':'Control',label=platform==='MacIntel'?'⌘':'Ctrl';
  const chart=page.locator('[data-widget-type="chart"]').nth(1);
  const chartId=await chart.getAttribute('data-widget-id');
  await chart.focus();
  assert(await chart.evaluate(el=>el.classList.contains('wm-keyboard-active')));
  const before=await page.evaluate(()=>({orders:state.orders.length,workspaces:JSON.parse(localStorage.getItem('maps-workspaces-v2')).layouts}));
  const expected=before.workspaces.flatMap(l=>l.widgets).find(w=>w.id===chartId).code;
  await page.keyboard.press(mod+'+b');
  assert.equal((await page.locator('#ft-dock [data-po-stock-search]').innerText()).trim(),expected);
  assert.equal(await page.locator('#ft-dock [data-portfolio-side="Buy"]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#portfolio-lot').evaluate(el=>el===document.activeElement),true);
  await page.keyboard.press('Escape');assert.equal(await page.locator('#ft-dock [data-po-stock-search]').count(),0);
  await chart.focus();await page.keyboard.press(mod+'+s');
  assert.equal((await page.locator('#ft-dock [data-po-stock-search]').innerText()).trim(),expected);
  assert.equal(await page.locator('#ft-dock [data-portfolio-side="Sell"]').getAttribute('aria-pressed'),'true');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>state.orders.length),before.orders);
  const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('maps-workspaces-v2')).layouts);
  assert.deepEqual(after.flatMap(l=>l.widgets.filter(w=>w.type==='ticket').map(w=>w.ticketDraft)),before.workspaces.flatMap(l=>l.widgets.filter(w=>w.type==='ticket').map(w=>w.ticketDraft)));
  await chart.focus();await page.keyboard.press(mod+'+Shift+f');
  assert.equal(await page.locator('.wm-maximized').getAttribute('data-widget-id'),chartId);
  await page.keyboard.press(mod+'+Shift+f');assert.equal(await page.locator('.wm-maximized').count(),0);
  await page.keyboard.press(mod+'+Shift+k');assert.equal(await page.locator('#modal-title').innerText(),'Search actions');
  assert.equal(await page.locator('#symbol-search').count(),0);
  await page.locator('#maps-command-query').fill('nonsense-xyz');assert.match(await page.locator('[data-keyboard-results]').innerText(),/No matching actions/);
  await page.locator('#maps-command-query').fill('Buy');await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
  assert.equal((await page.locator('#ft-dock [data-po-stock-search]').innerText()).trim(),expected);
  await page.keyboard.press('Escape');
  await chart.focus();await page.keyboard.press(mod+'+k');await page.locator('#symbol-search').waitFor();
  await page.keyboard.press('Escape');
  await page.keyboard.press(mod+'+/');assert.equal(await page.locator('#modal-title').innerText(),'Keyboard shortcuts');
  await page.locator('#maps-command-query').fill('Sell');assert.match(await page.locator('[data-keyboard-results]').innerText(),/Sell/);
  await page.keyboard.press(mod+'+b');assert.equal(await page.locator('#ft-dock [data-po-stock-search]').count(),0,'Dialog blocks trading shortcuts');
  await page.keyboard.press('Escape');
  await page.locator('[data-page="settings"]').click();
  assert.match(await page.locator('.keyboard-documentation').innerText(),/macOS/);
  assert.match(await page.locator('.keyboard-documentation').innerText(),/Windows \/ Linux/);
  assert.match(await page.locator('.keyboard-documentation .keyboard-note').first().innerText(),platform==='MacIntel'?/macOS/:/Windows/);
  assert.match(await page.locator('.global-search .key').innerText(),new RegExp(label));
  await page.locator('[data-action="keyboard-help"]').click();await page.keyboard.press('Escape');
  await page.keyboard.press(mod+'+o');assert.equal(await page.evaluate(()=>state.page),'portfolio');assert.equal(await page.evaluate(()=>state.portfolioTab),'Orders & history');
  await page.locator('[data-page="trading"]').click();
  const lot=page.locator('[data-widget-type="ticket"] [data-ticket-field="ticket-lot"]').first();
  await lot.fill('7');await page.keyboard.press(mod+'+b');assert.equal(await page.locator('#ft-dock [data-po-stock-search]').count(),0,'Typing blocks panel shortcuts');
  await page.locator('[data-widget-type="chart"]').first().focus();await page.keyboard.press(mod+'+Shift+s');
  assert.equal(await page.locator('#ft-dock [data-po-stock-search]').count(),0,'Save is distinct from Sell');
  if(await page.locator('#workspace-name').count()){await page.locator('[data-wm-action="save-workspace-continue"]').click()}
  await page.locator('[data-page="settings"]').click();
  await page.screenshot({path:'test-results/keyboard-'+platform+'-dark.png',fullPage:true});
  await page.evaluate(()=>{state.theme='light';render()});await page.setViewportSize({width:760,height:1000});
  await page.screenshot({path:'test-results/keyboard-'+platform+'-light.png',fullPage:true});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  assert.deepEqual(errors,[]);await context.close();
  console.log('Passed '+platform+': stock search, actions, Buy/Sell context and draft isolation, maximize, Orders, help/settings, save, input/dialog guards and responsive themes.');
 }
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.kill()});
