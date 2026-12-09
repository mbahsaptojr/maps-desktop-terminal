'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
const authenticate=require('./tools/auth-test-session.cjs');
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 try {
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  await authenticate(context);
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(process.env.MAPS_TEST_URL||'http://127.0.0.1:4173');
  await page.waitForFunction(()=>!!window.MAPSStockDetail);
  await page.evaluate(()=>MAPSStockDetail.openSection('BBRI','Comparison'));
  const cell=(metric,column=2)=>page.locator(`[data-sc-metric="${metric}"][data-sc-column="${column}"]`);
  await page.waitForFunction(()=>document.querySelector('[data-sc-metric="pe"][data-sc-column="2"]')?.textContent!=='–');
  assert.match(await page.locator('.sc-toolbar').innerText(),/Data simulasi/);
  assert.equal(await page.locator('.sc-section').count(),4);
  assert.equal(await page.locator('[data-sc-add]').count(),4);
  assert.equal(await cell('currentRatio').innerText(),'–');
  assert.equal(await cell('shares',0).innerText(),'–');
  assert.notEqual(await cell('pe',0).innerText(),'–');
  assert.notEqual(await cell('pe',1).innerText(),'–');
  const numeric=async(metric)=>Number((await cell(metric).innerText()).replace(/[^\d.-]/g,''));
  const pe=await numeric('pe'),earningsYield=await numeric('yield');
  assert(Math.abs(earningsYield-100/pe)<.02,'Earnings yield is the reciprocal of PE');
  const before=await cell('gross').innerText();
  const priceChange=await page.evaluate(()=>{
   const stock=stocks.find(stock=>stock.code==='BBRI');
   const price=stock.price;stock.price=price*1.1;MAPSStockComparison.refresh();
   const pe=document.querySelector('[data-sc-metric="pe"][data-sc-column="2"]').textContent;
   stock.price=price;MAPSStockComparison.refresh();return Number(pe);
  });
  assert(Math.abs(priceChange-pe*1.1)<.02,'PE follows price changes');
  assert.equal(await cell('gross').innerText(),before,'Quarterly margins remain fixed');
  for(const code of ['BBCA','BMRI','BRPT','TLKM']){
   await page.locator('[data-sc-add]').first().click();
   await page.getByRole('combobox',{name:'Search comparison stocks'}).fill(code);
   await page.locator(`[data-panel-stock="${code}"]`).click();
  }
  assert.equal(await page.locator('[data-sc-add]').count(),0);
  assert.equal(await page.locator('[data-sc-remove="BBRI"]').count(),0);
  await page.locator('[data-sc-remove="BMRI"]').click();
  assert.deepEqual(await page.locator('.sc-symbol strong').allTextContents(),['BBRI','BBCA','BRPT','TLKM']);
  await page.locator('[data-sc-toggle="1"]').click();
  assert.equal(await cell('gross').count(),0);
  await page.locator('[data-sc-toggle="1"]').click();
  await page.evaluate(()=>MAPSStockDetail.openSection('BBCA','Comparison'));
  assert.deepEqual(await page.locator('.sc-symbol strong').allTextContents(),['BBCA','BRPT','TLKM']);
  const layout=await page.locator('.comparison-table').evaluate(table=>({
   cells:[...table.querySelectorAll('thead th')].map(cell=>({display:getComputedStyle(cell).display,y:cell.getBoundingClientRect().y,height:cell.getBoundingClientRect().height})),
   height:table.querySelector('tbody td').getBoundingClientRect().height
  }));
  assert(layout.cells.every(cell=>cell.display==='table-cell'&&cell.height<90),'Stock columns retain their table layout');
  assert(layout.height<40,'Metric rows stay compact');
  fs.mkdirSync('test-results/comparison-analyst',{recursive:true});
  await page.locator('.sc-scroll').evaluate(node=>{node.scrollLeft=0;node.scrollTop=0;});
  await page.screenshot({path:'test-results/comparison-analyst/comparison.png'});
  for(const ticker of ['BBCA','BRPT','AMMN']){
   await page.evaluate(ticker=>MAPSStockDetail.openSection(ticker,'Analyst'),ticker);
   const panel=page.locator('.rp-stock');await panel.waitFor();
   assert.match(await panel.innerText(),/Simulated data|Data simulasi/);
   assert.equal(await panel.locator('.rp-issuer-ticker').innerText(),ticker);
   const values=await panel.locator('dd').allTextContents();
   assert.equal(values.length,3);
   assert(values.every(value=>/\d/.test(value)));
   assert.equal(await page.locator('.sd-tabs [data-value="Analyst Recommendations"]').count(),0);
  }
  await page.screenshot({path:'test-results/comparison-analyst/analyst.png'});
  assert.deepEqual(errors,[]);
  console.log('Comparison and Analyst: simulated metrics, calculations, peers, collapse, labels and populated recommendations passed.');
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
