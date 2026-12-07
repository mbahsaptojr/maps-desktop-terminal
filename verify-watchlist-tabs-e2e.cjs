const authenticate = require('./tools/auth-test-session.cjs');
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const base = process.env.MAPS_TEST_URL || 'http://127.0.0.1:4173';

(async () => {
 const browser = await chromium.launch({ headless:true, channel:'chrome' });
 try {
  const fresh = await browser.newContext({ viewport:{ width:1600, height:1050 }, reducedMotion:'reduce' });
  await authenticate(fresh,base);
  await fresh.route('https://s3.tradingview.com/**',route=>route.fulfill({contentType:'application/javascript',body:`{
   const frame=document.createElement('iframe'); frame.srcdoc='<p>TradingView fixture</p>';
   document.currentScript.parentElement.querySelector('.tradingview-widget-container__widget').appendChild(frame);
  }`}));
  const deep=await fresh.newPage(),errors=[];
  deep.setDefaultTimeout(12000);
  deep.on('pageerror',error=>errors.push(error.message));
  await fresh.addInitScript(()=>{
   const sort={by:'Alphabetical',dir:'Ascending'};
   localStorage.setItem('maps-watchlists-v1',JSON.stringify({active:'banks',groups:[
    {id:'banks',name:'Banks',favorite:true,codes:['BBCA','BBRI'],pinned:[],sort},
    {id:'telco',name:'Telco',favorite:true,codes:['TLKM','ISAT'],pinned:[],sort},
    {id:'empty',name:'Empty',favorite:true,codes:[],pinned:[],sort}
   ]}));
  });
  await deep.goto(base+'/#watchlist/ANTM');
  const banks=deep.locator('[data-sd-favorite-slot="banks"]'),telco=deep.locator('[data-sd-favorite-slot="telco"]');
  const tabsIn=panel=>panel.locator('.sd-favorite-chart > .sd-tabbar');
  const selected=panel=>tabsIn(panel).locator('[aria-selected="true"]').getAttribute('data-value');
  const tabs=['Chart','Trade Book','Broker Summary','Technical','Fundamental','Corporate Action','Analyst Recommendations','News','Historical Price','Profile'];
  for(const panel of [banks,telco])assert.deepEqual(await tabsIn(panel).getByRole('tab').allTextContents(),tabs);
  await banks.locator('[data-sd-favorite-stock="BBCA"]').click();
  await telco.locator('[data-sd-favorite-stock="TLKM"]').click();
  for(const [panel,code] of [[banks,'BBCA'],[telco,'TLKM']])assert.equal(await panel.locator('[data-tv-chart]').getAttribute('data-code'),code);
  for(const label of tabs.slice(1)){
   await tabsIn(banks).getByRole('tab',{name:label,exact:true}).click();
   assert.equal(await selected(banks),label);
   assert.equal(await banks.getByRole('tabpanel').getAttribute('data-fund-code'),'BBCA');
   assert.equal(await selected(telco),'Chart');
  }
  await tabsIn(telco).getByRole('tab',{name:'Chart',exact:true}).press('End');
  const profile=tabsIn(telco).getByRole('tab',{name:'Profile',exact:true});
  assert.equal(await selected(telco),'Profile');
  assert.equal(await profile.evaluate(el=>el===document.activeElement),true);
  for(const panel of [banks,telco])await tabsIn(panel).getByRole('tab',{name:'Technical',exact:true}).click();
  await banks.getByRole('button',{name:'Weekly',exact:true}).click();
  assert.equal(await banks.getByRole('button',{name:'Weekly',exact:true}).getAttribute('aria-pressed'),'true');
  assert.equal(await telco.getByRole('button',{name:'Daily',exact:true}).getAttribute('aria-pressed'),'true');
  await banks.locator('[data-sd-favorite-stock="BBRI"]').click();
  assert.equal(await banks.locator('.technical-quote strong').first().innerText(),'Technical · BBRI');
  assert.equal(await telco.locator('.technical-quote strong').first().innerText(),'Technical · TLKM');
  for(const panel of [banks,telco])await tabsIn(panel).getByRole('tab',{name:'Fundamental',exact:true}).click();
  await banks.locator('[data-financial-compare="compare"]').click();
  assert.equal(await banks.locator('[data-financial-compare="compare"]').getAttribute('aria-pressed'),'true');
  assert.equal(await telco.locator('[data-financial-compare="compare"]').getAttribute('aria-pressed'),'false');
  await banks.locator('[data-sd-favorite-switch]').selectOption('empty');
  await banks.getByRole('tabpanel').getByText('No stock selected').waitFor();
  assert.equal(await selected(telco),'Fundamental');
  assert.equal(await deep.locator('[data-sd-page]').getAttribute('data-detail-code'),'ANTM');
  assert.deepEqual(errors,[]);
  console.log('Passed independent Watchlist tabs, issuers, keyboard navigation, technical and financial controls, and empty watchlists.');
 } finally {
  await browser.close();
 }
})().catch(error=>{
 console.error(error);
 process.exitCode=1;
});
