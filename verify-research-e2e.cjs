'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');
const authenticate = require('./tools/auth-test-session.cjs');
const data = require('./dist/research-data.js');

const base=process.env.MAPS_TEST_URL||'http://127.0.0.1:4173';
const screenshotDir='test-results/research';

async function verify() {
 await fs.mkdir(screenshotDir,{recursive:true});
 const browser=await chromium.launch({headless:true,channel:process.env.MAPS_TEST_BROWSER||'chrome'});
 try {
  const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});
  await context.route('https://s3.tradingview.com/**',route=>route.fulfill({contentType:'application/javascript',body:'document.currentScript.parentElement.querySelector(".tradingview-widget-container__widget").append(document.createElement("iframe"));'}));
  await authenticate(context,base);
  const page=await context.newPage(), errors=[];
  await page.addInitScript(alerts=>{
   if (window.top !== window || localStorage.getItem('maps-research-v1')) return;
   localStorage.setItem('maps-research-v1',JSON.stringify({
    saved:['technical-bbca'],history:['technical-tlkm'],inbox:[{id:'old-item',report:'technical-antm'}],
    followed:['maya'],alerts:[...alerts,{id:'old-rule',type:'category',value:'technical',enabled:true}],
   }));
  },data.alerts);
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(base);
  const click=selector=>page.locator(selector).first().click();
  const visible=async selector=>page.locator(selector).first().waitFor({state:'visible'});
  const gone=async selector=>page.locator(selector).first().waitFor({state:'hidden'});
  const text=async (selector,regex)=>assert.match(await page.locator(selector).first().innerText(),regex);
  const tab=key=>click('.rp-main-tabs [data-rp-tab="'+key+'"]');
  const personal=key=>click('[data-rp-subtab="'+key+'"]');
  const stockTab=key=>click('.sd-tabs [data-sd-tab=Details][data-value="'+key+'"]');
  const read=key=>click('button.rp-title-link[data-rp-report="'+key+'"]');
  const result=()=>page.locator('#rp-tab-content .rp-row');
  const store=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('maps-research-v1')));
  const capture=name=>page.screenshot({path:screenshotDir+'/'+name+'.png'});
  await click('[data-page=research]');
  await visible('.rp-feature');
  assert.equal(await page.locator('.rp-main-tabs [role=tab]').count(),9);
  assert.equal(await page.locator('#rp-tab-technical').count(),0);
  assert.equal(await page.locator('[data-rp-directory]').count(),0);
  assert.equal(await page.locator('.rp-daily li').count(),3);
  assert.equal(await page.locator('.rp-personal-previews > section').count(),2);
  assert.equal(await page.locator('.rail-nav [data-page=research]').getAttribute('aria-current'),'page');
  assert.equal(await page.locator('.topbar').getByText('Research',{exact:true}).count(),0);
  await visible('.rp-portal > .rp-main-tabs:first-child');
  await capture('overview-dark');

  const pages = {
   daily:'.rp-archive',equity:'.rp-coverage',sector:'.rp-visual',economy:'.rp-calendar',
   fixed:'.rp-rows',strategy:'.rp-visual',
   recommendations:'.rp-rec',personal:'.rp-subtabs',
  };
  for (const [key,selector] of Object.entries(pages)) {
   await tab(key);
   await visible('#rp-tab-content '+selector);
   assert.equal(await page.locator('#rp-tab-'+key).getAttribute('aria-selected'),'true');
  }
  await tab('sector');
  assert.equal(await page.locator('#rp-tab-content meter').count(),0);
  const sectorReports=await page.locator('#rp-tab-content .rp-visual [data-rp-report]').evaluateAll(items=>items.map(item=>item.dataset.rpReport));
  assert.deepEqual(sectorReports,['banks','consumer','network']);
  await read('banks');
  await text('.rp-reader h1',/Indonesia Banks/);
  await click('[data-rp-back]');
  await visible('#rp-tab-sector[aria-selected=true]');
  await tab('economy');
  await text('#rp-tab-content',/Macro research/);
  await visible('.rp-calendar');
  assert.equal(await page.locator('#rp-tab-content .rp-chart').count(),0);
  await tab('fixed');
  assert.equal(await page.locator('#rp-tab-content .rp-chart').count(),0);
  assert.equal(await result().count(),3);
  await read('curve');
  await text('.rp-reader h1',/Indonesian Sovereign Curve/);
  await click('[data-rp-back]');
  await visible('#rp-tab-fixed[aria-selected=true]');
  await tab('strategy');
  assert.equal(await page.locator('#rp-tab-content meter').count(),0);
  const strategyReports=await page.locator('#rp-tab-content .rp-visual [data-rp-report]').evaluateAll(items=>items.map(item=>item.dataset.rpReport));
  assert.deepEqual(strategyReports,['outlook','balance','cashflow']);
  await read('balance');
  await text('.rp-reader h1',/Portofolio Model/);
  await click('[data-rp-back]');
  await visible('#rp-tab-strategy[aria-selected=true]');
  await tab('overview');
  await page.locator('#rp-tab-overview').press('ArrowRight');
  await visible('.rp-archive');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'rp-tab-daily');
  await page.locator('[data-rp-archive]').selectOption('2');
  await page.locator('[data-rp-month]').selectOption('2026-11');
  assert.equal(await page.locator('.rp-row').count(),1);
  await text('.rp-row',/25 November 2026/);

  await tab('recommendations');
  assert.equal(await page.locator('.rp-rec').count(),10);
  const expectedCards=await page.locator('[data-rp-recommendation]').evaluateAll(cards=>cards.map(card=>({
   ticker:card.dataset.rpRecommendation,content:card.innerHTML,
  })));
  for (const {ticker,content} of expectedCards) {
   await page.evaluate(code=>MAPSStockDetail.openSection(code,'Analyst Recommendations'),ticker);
   const stockCard=page.locator('.rp-stock [data-rp-recommendation="'+ticker+'"]');
   await stockCard.waitFor({state:'visible'});
   assert.equal(await stockCard.innerHTML(),content,ticker+' recommendation matches Research');
  }
  await click('[data-page=research]');
  await tab('recommendations');
  await text('.rp-rec .rp-rating-values',/Rp/);
  await click('.rp-rec summary');
  await visible('.rp-rec details[open] li');
  await page.locator('[data-rp-rec-rating]').selectOption('Sell');
  assert.equal(await page.locator('.rp-rec').count(),2);
  assert((await page.locator('.rp-rec .rp-return').allTextContents()).every(value=>value.startsWith('-')));
  await capture('recommendations-dark');

  await tab('overview');
  await page.locator('#rp-query').fill('BBCA: Watch for a Breakout Above 8,950');
  await text('#rp-tab-content',/No reports match/);
  await page.locator('#rp-query').fill('Bank Central Asia');
  assert(await result().count()>1);
  await click('[data-rp-filters]');
  assert.equal(await page.locator('[data-rp-filter=category] option[value=technical]').count(),0);
  for (const [key,value] of [['category','equity'],['sector','financial'],['analyst','maya'],['language','en'],['rating','Buy']]) {
   await page.locator('[data-rp-filter="'+key+'"]').selectOption(value);
  }
  await page.locator('[data-rp-filter=from]').fill('2026-12-01');
  await page.locator('[data-rp-filter=to]').fill('2026-12-02');
  assert.equal(await result().count(),1);
  await text('.rp-row',/Funding Strength/);
  await page.locator('[data-rp-filter=to]').fill('2026-11-25');
  await text('#rp-tab-content',/start date must be on or before/);
  await page.locator('[data-rp-filter=to]').fill('2026-12-02');
  await read('bbca');
  await text('.rp-reading',/Executive summary/);
  await text('.rp-reading',/Key highlights/);
  assert.equal(await page.locator('.rp-reading figure, .rp-reading svg').count(),0);
  assert.equal(new URL(page.url()).hash,'#research/report/bbca');
  await text('.rp-reader',/Maya Pranoto/);
  assert.equal(await page.locator('.rp-reader [data-rp-profile]').count(),0);
  await click('.rp-reader [data-rp-save=bbca]');
  assert((await store()).saved.includes('bbca'));
  await click('[data-rp-reader=related]');
  await visible('#rp-reader-content .rp-row');
  await click('#rp-reader-content [data-rp-report]');
  await visible('.rp-reading');
  await click('[data-rp-back]');
  await visible('#rp-reader-related[aria-selected=true]');
  await click('[data-rp-reader=summary]');
  await capture('reader-dark');
  const pdfResponse=page.waitForResponse(response=>response.url().endsWith('/assets/research/bbca.pdf')&&response.status()===200);
  await click('[data-rp-reader=pdf]');
  await visible('.rp-pdf iframe');
  assert.match((await pdfResponse).headers()['content-type'],/^application\/pdf/);
  const downloadPromise=page.waitForEvent('download');
  await click('.rp-reader-actions a[download]');
  const download=await downloadPromise;
  assert.equal(download.suggestedFilename(),'MAPS-Research-bbca.pdf');
  const bytes=await fs.readFile(await download.path());
  assert.equal(bytes.subarray(0,5).toString(),'%PDF-');
  await click('[data-rp-back]');
  await visible('#rp-query');
  assert.equal(await page.locator('#rp-query').inputValue(),'Bank Central Asia');
  assert.equal(await page.locator('[data-rp-filter=analyst]').inputValue(),'maya');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.rpReport),'bbca');
  await click('#rp-tab-content [data-rp-reset]');
  await visible('.rp-feature');
  await page.locator('[data-rp-filter=sort]').selectOption('oldest');
  assert.equal(await page.locator('.rp-row button[data-rp-report]').first().getAttribute('data-rp-report'),'bonds-1125');
  await click('#rp-tab-content [data-rp-reset]');

  for (const path of ['directory','analyst/maya']) {
   await page.goto(base+'/#research/'+path);
   await page.waitForURL(base+'/#research');
   await visible('.rp-main-tabs');
  }
  await tab('personal');
  await personal('portfolio');
  await visible('.rp-ticker[href="#watchlist/BMRI"]');
  await personal('saved');
  await visible('button.rp-title-link[data-rp-report=bbca]');
  await personal('history');
  await visible('button.rp-title-link[data-rp-report=bbca]');
  assert.equal(await page.locator('[data-rp-subtab=followed]').count(),0);
  await personal('alerts');
  await visible('.rp-alert-list');
  const cleaned=await store();
  assert.deepEqual(cleaned.saved,['bbca']);
  assert(cleaned.history.every(id=>!id.startsWith('technical-')));
  assert.equal(cleaned.inbox.length,0);
  assert(!cleaned.alerts.some(rule=>rule.id==='old-rule'));
  assert(!Object.hasOwn(cleaned,'followed'));
  for (const [type,value] of [['sector','energy'],['analyst','dimas'],['category','strategy']]) {
   await click('[data-rp-alert-edit=new]');
   await page.locator('[data-rp-alert-type]').selectOption(type);
   await page.locator('[data-rp-alert-value]').selectOption(value);
   await click('#rp-alert-form [type=submit]');
  }
  assert.equal((await store()).alerts.length,5);
  await click('[data-rp-alert-edit=sample-1]');
  assert.equal(await page.locator('[data-rp-alert-value]').inputValue(),'BBCA');
  await page.locator('[data-rp-alert-value]').selectOption('TLKM');
  await click('#rp-alert-form [type=submit]');
  const edited=(await store()).alerts.find(rule=>rule.value==='TLKM');
  await page.locator('[data-rp-alert-enabled="'+edited.id+'"]').uncheck();
  await click('[data-rp-simulate]');
  const alerts=await store();
  assert(alerts.inbox.some(item=>item.ruleType==='recommendation'));
  assert(alerts.inbox.some(item=>item.ruleType==='sector'));
  assert(!alerts.inbox.some(item=>item.ruleType==='ticker'));
  await click('[data-rp-simulate]');
  assert.equal((await store()).inbox.length,alerts.inbox.length);
  await click('[data-rp-inbox]');
  await visible('.rp-reader');
  assert((await store()).inbox[0].read);
  await click('[data-rp-back]');
  await visible('.rp-alert-list');
  await click('[data-rp-alert-remove="'+edited.id+'"]');
  assert.equal((await store()).alerts.length,4);

  await click('[data-action=theme]');
  assert.equal(await page.locator('body').getAttribute('data-theme'),'light');
  await tab('overview');
  await capture('overview-light');
  for (const width of [1280,1024,820,596]) {
   await page.setViewportSize({width,height:840});
   assert(await page.locator('#workspace').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Research layout fits '+width+'px');
  }
  await page.setViewportSize({width:1440,height:1000});
  await click('[data-page=settings]');
  await click('[data-settings-section=language]');
  await click('[data-settings-language=id]');
  await page.keyboard.press('Escape');
  await visible('.rp-main-tabs[aria-label="Bagian riset"]');
  await read('outlook');
  await text('.rp-reader h1',/Indonesia 2027 Outlook/);
  await text('#rp-reader-content h2',/Ringkasan eksekutif/);
  await click('.rp-reader .rp-ticker[href="#watchlist/BBCA"]');
  await visible('[data-sd-page][data-detail-code=BBCA]');
  await stockTab('Analyst Recommendations');
  await visible('.rp-stock .rp-rating');
  await text('.rp-stock .rp-rating-values',/Rp9\.900/);
  const stockBookmark=page.locator('.rp-stock [data-rp-save]').first();
  const stockBookmarkId=await stockBookmark.getAttribute('data-rp-save');
  const previouslySaved=(await store()).saved.includes(stockBookmarkId);
  await stockBookmark.click();
  assert.equal((await store()).saved.includes(stockBookmarkId),!previouslySaved);
  await click('.rp-stock .rp-rec [data-rp-report=bbca]');
  await visible('.rp-reader');
  await page.reload();
  await text('.rp-reader h1',/Funding Strength/);
  assert.equal(await page.locator('.rp-reader [data-rp-save=bbca]').getAttribute('aria-pressed'),'true');
  await click('[data-page=watchlist]');
  await visible('[data-sd-page]');
  await click('[data-page=markets]');
  await gone('.rp-portal');
  assert.equal(await page.evaluate(()=>state.page),'markets');
  await click('[data-wm-open]');
  await visible('.widget-canvas');
  await click('[data-page=research]');
  await tab('personal');
  await personal('saved');
  await visible('button.rp-title-link[data-rp-report=bbca]');
  assert((await store()).history.includes('bbca'));
  assert.deepEqual(errors,[]);

  for (const report of data.reports) {
   const response=await context.request.get(base+report.pdf);
   assert.equal(response.status(),200,report.pdf);
   assert.equal(response.headers()['content-type'],'application/pdf',report.pdf);
   assert.equal((await response.body()).subarray(0,5).toString(),'%PDF-',report.pdf);
  }
  for (const ticker of ['antm','bbca','tlkm']) {
   assert.equal((await context.request.get(base+'/assets/research/technical-'+ticker+'.pdf')).status(),404);
  }
  console.log('Passed all 9 Research tabs, 31 PDFs, recommendation parity, removed Research views, and Stock Detail integration.');
 } finally {
  await browser.close();
 }
}

verify().catch(error=>{console.error(error);process.exitCode=1;});
