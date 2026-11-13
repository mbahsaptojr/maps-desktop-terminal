const {chromium}=require('playwright'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
let server,browser;
(async()=>{
 const base=process.env.MAPS_TEST_URL||'http://127.0.0.1:4173';
 if(!process.env.MAPS_TEST_URL){try{await fetch(base,{signal:AbortSignal.timeout(1000)})}catch{server=spawn(process.execPath,['tools/serve.cjs'],{stdio:'ignore'});for(let i=0;i<40;i++){try{await fetch(base,{signal:AbortSignal.timeout(500)});break}catch{await new Promise(r=>setTimeout(r,100))}}}}
 browser=await chromium.launch({headless:true,channel:'chrome'});
 const page=await browser.newPage({viewport:{width:1600,height:1100}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);await page.locator('.widget-canvas').waitFor();
 const select=async(index,code)=>{await page.locator('.workspace-setups [data-wm-setup-search]').nth(index).click();await page.locator('input[role="combobox"]').fill(code);await page.locator(`[data-panel-stock="${code}"]`).click()};
 const layouts=[['classic',1],['single-stock',1],['fast-order',1],['research',1],['multi-chart',4],['multi-book',6],['scalper-grid',1],['scalper-focus',1],['scalper-fast-order',1],['swing-multi-chart',4],['swing-dual-focus',2]];
 for(const [type,count] of layouts){
  await page.locator('[data-wm-action="new"]').first().click();await page.locator('#workspace-name').fill(type);await page.locator('[data-wm-action="create-empty"]').click();await page.locator(`[data-wm-template="${type}"]`).first().click();
  const controls=page.locator('.workspace-setups [data-wm-setup-search]');assert.equal(await controls.count(),count,type);assert((await controls.allTextContents()).every(s=>s.includes('Select a Stock')));
  const geometry=await page.locator('[data-widget-id]').evaluateAll(els=>els.map(el=>el.getAttribute('style')));
  await select(0,'BBCA');assert((await controls.nth(0).textContent()).includes('BBCA'));
  await select(0,'BMRI');assert((await controls.nth(0).textContent()).includes('BMRI'),'A populated selector can change its stock');
  if(count>1){await select(1,'TLKM');assert((await controls.nth(0).textContent()).includes('BMRI'));assert((await controls.nth(1).textContent()).includes('TLKM'))}
  assert.deepEqual(await page.locator('[data-widget-id]').evaluateAll(els=>els.map(el=>el.getAttribute('style'))),geometry,'Choosing stocks preserves geometry');
  await page.reload();assert((await controls.nth(0).textContent()).includes('BMRI'));if(count>1)assert((await controls.nth(1).textContent()).includes('TLKM'));
 }
 await page.getByRole('tab',{name:'classic',exact:true}).click();
 await page.locator('.workspace-setups [data-wm-setup-search]').first().click();await page.locator('input[role="combobox"]').fill('ASII');await page.evaluate(()=>render());assert.equal(await page.locator('input[role="combobox"]').inputValue(),'ASII');assert.equal(await page.locator('input[role="combobox"]:focus').count(),1);await page.keyboard.press('Enter');assert((await page.locator('.workspace-setups').textContent()).includes('ASII'));
 await page.locator('#ticket-lot').fill('3');await select(0,'BBCA');await page.locator('[data-action="close"]').first().click();assert((await page.locator('.workspace-setups').textContent()).includes('ASII'));assert.equal(await page.locator('#ticket-lot').inputValue(),'3');
 await page.locator('[data-wm-search]').first().click();await page.keyboard.press('Escape');assert.equal(await page.locator('input[role="combobox"]').count(),0);
 await page.evaluate(()=>{state.theme='light';render()});await page.setViewportSize({width:760,height:1000});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.locator('.workspace-setups [data-wm-setup-search]').first().click();await page.keyboard.press('Escape');assert.equal(await page.locator('.workspace-setups [data-wm-setup-search]:focus').count(),1);
 assert.deepEqual(errors,[]);console.log('Passed shared top stock selectors across all 11 templates, independent selections, replacement, keyboard search/Escape, draft protection, geometry/session preservation, panel shortcut, light theme and responsive width; zero runtime errors.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.kill()});
