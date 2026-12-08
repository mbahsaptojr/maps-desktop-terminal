'use strict';

const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const authenticate=require('./tools/auth-test-session.cjs');
const base=process.env.MAPS_TEST_URL||'http://127.0.0.1:4173';

(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 try{
  const context=await browser.newContext({viewport:{width:1480,height:950},reducedMotion:'reduce'});
  await authenticate(context,base);
  await context.route('https://s3.tradingview.com/**',route=>route.fulfill({contentType:'application/javascript',body:''}));
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(15000);
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.locator('[data-page="screener"]').click();
  const tabs=page.locator('.sc-tabs [role="tab"]');
  assert.deepEqual((await tabs.allTextContents()).map(t=>t.replace(/\s+/g,' ').trim().replace(/ ?[0-9]+ ?[▾▴]?$/,'').replace(/ ?[▾▴]$/,'')),['EZ-Finder','Candle','Pattern','Signal','Tech Signal','Saved']);
  assert.equal(await page.locator('[data-discovery-tab="Rule Screener"]').count(),0);
  const rows=()=>page.locator('.sc-results [data-discovery-stock]');
  const count=()=>page.locator('[data-sc-count]').innerText();

  // EZ-Finder: presets load results automatically, AND narrows, OR widens.
  
  const first=page.locator('[data-ez-preset]').first();await first.check();
  await page.waitForFunction(()=>document.querySelector('[data-sc-count]'));
  const codes=await rows().evaluateAll(els=>els.map(el=>el.dataset.discoveryStock));
  assert(codes.length>0,'a single preset has matches');
  
  const one=Number((await count()).split(' ')[0]);
  await page.locator('[data-ez-preset]').nth(1).check();
  await page.locator('[data-ez-logic="OR"]').click();
  await page.waitForFunction(n=>Number(document.querySelector('[data-sc-count]').innerText.split(' ')[0])>=n,one);
  await page.locator('[data-ez-logic="AND"]').click();
  await page.waitForTimeout(600);
  assert(Number((await count()).split(' ')[0])<=one,'AND does not widen results');
  await page.locator('[data-ez-remove]').first().click();
  assert.equal(await page.locator('[data-ez-remove]').count(),1);

  // Sorting and keyboard navigation.
  await page.locator('[data-sc-sortcol="code"]').click();
  const sortedCodes=await rows().evaluateAll(els=>els.map(el=>el.dataset.discoveryStock));
  assert.deepEqual(sortedCodes,[...sortedCodes].sort());
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.locator('.sc-row.sel').getAttribute('data-sc-index'),'1');

  // Candle needs an explicit Search.
  await page.locator('[data-discovery-tab="Candle"]').click();
  assert.equal(await page.locator('[data-candle-slot]').count(),5);
  assert.equal(await page.locator('[data-candle-pattern]').count(),14);
  assert(await page.locator('[data-action="search-run"]').isDisabled());
  await page.locator('[data-candle-pattern="Bullish Marubozu"]').click();
  assert.equal(await page.locator('.sc-badge').innerText(),'1/5');
  await page.locator('[data-candle-slot="1"]').click();
  await page.locator('[data-candle-level="close"]').fill('4');
  await page.locator('[data-candle-level="close"]').press('Tab');
  const box=await page.locator('#sc-draw-svg').boundingBox();
  await page.mouse.move(box.x+box.width*.5,box.y+box.height*.15);await page.mouse.down();await page.mouse.move(box.x+box.width*.5,box.y+box.height*.05,{steps:4});await page.mouse.up();
  assert(Number(await page.locator('[data-candle-level="high"]').inputValue())>=8,'dragging the high handle raises High');
  await page.locator('[data-action="candle-draw-apply"]').click();
  assert.equal(await page.locator('.sc-badge').innerText(),'2/5');
  await page.locator('[data-action="search-run"]').click();
  await page.waitForFunction(()=>document.querySelectorAll('.sc-results [data-discovery-stock]').length>0);

  // Pattern.
  await page.locator('[data-discovery-tab="Graphic"]').click();
  assert.equal(await rows().count(),0,'no pattern results before a pattern is chosen');
  assert.equal(await page.locator('[data-graphic-pattern]').count(),18);
  await page.locator('[data-graphic-pattern="Double Top"]').click();
  await page.locator('[data-graphic-similarity]').selectOption('50');
  await page.waitForFunction(()=>document.querySelector('.sc-sim'));
  assert((await rows().count())>0);

  // Signal.
  await page.locator('[data-discovery-tab="Signal Search"]').click();
  assert.equal(await page.locator('[data-signal-condition]').count(),21);
  await page.waitForSelector('.sc-empty');
  assert.equal(await page.getByRole('combobox',{name:'Target'}).count(),0);
  await page.locator('[data-signal-all="on"]').click();
  await page.waitForFunction(()=>document.querySelector('.sc-sigs'));

  // Tech Signal: empty states and filters.
  await page.locator('[data-discovery-tab="Inquiry Technical Signal"]').click();
  await page.waitForSelector('.sc-empty');
  assert.equal(await page.locator('.sc-results [data-discovery-stock]').count(),0,'nothing loads before a division is chosen');
  await page.locator('[data-signal-division="Bullish"]').click();
  await page.locator('[data-signal-scope="Code"]').click();
  await page.waitForSelector('[data-sc-state="wait"]');
  await page.locator('[data-signal-code]').fill('ANTM');
  await page.waitForFunction(()=>!document.querySelector('[data-sc-state="wait"]'));
  await page.locator('[data-signal-scope="Universe"]').click();
  await page.locator('[data-signal-until]').fill('09:00');
  await page.locator('[data-signal-until]').dispatchEvent('change');
  await page.waitForSelector('[data-sc-state="early"]');
  await page.locator('[data-signal-until]').fill('16:15');
  await page.locator('[data-signal-until]').dispatchEvent('change');
  await page.waitForFunction(()=>[...document.querySelectorAll('.sc-div')].every(el=>el.textContent==='Bullish'));
  await page.locator('[data-discovery-date]').fill('2026-12-06');
  await page.locator('[data-discovery-date]').dispatchEvent('change');
  await page.waitForSelector('[data-sc-state="closed"]');

  // Save, Saved menu, Saved Screens.
  await page.locator('[data-discovery-tab="EZ Finder"]').click();
  await page.keyboard.press('Control+s');
  await page.locator('#sc-save-name').fill('Bank momentum');
  await page.locator('[data-action="search-save-confirm"]').click();
  await page.locator('[data-saved-toggle]').click();
  assert.equal(await page.locator('.sc-menu [data-saved-open]').count(),1);
  await page.locator('[data-action="saved-manage"]').click();
  assert.equal(await page.locator('[data-saved-id]').count(),1);
  assert.equal(await page.locator('[data-saved-alert]').count(),0);
  await page.locator('[data-saved-more]').click();
  await page.locator('[data-saved-act="duplicate"]').click();
  assert.equal(await page.locator('[data-saved-id]').count(),2);
  await page.locator('[data-saved-more]').first().click();
  await page.locator('[data-saved-act="delete"]').click();
  assert.equal(await page.locator('[data-saved-id]').count(),1);
  await page.locator('[data-saved-run]').click();
  await page.waitForSelector('.sc-toolbar [data-ez-logic]');

  // Row click opens the stock page.
  await rows().first().click();
  await page.waitForFunction(()=>state.page!=='screener'||document.querySelector('.stock-detail,[data-detail-code]'));
  assert.deepEqual(errors,[]);
  console.log('Passed Screener tabs, auto-loading EZ presets with AND/OR, sorting, Candle search, Pattern, Signal, Tech Signal empty states and filters, Saved menu and Saved Screens.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
