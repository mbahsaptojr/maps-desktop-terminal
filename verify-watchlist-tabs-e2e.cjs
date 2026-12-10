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
  const marketTab=(panel,name)=>panel.locator('.sd-right').getByRole('tab',{name,exact:true});
  async function verifyMarket(panel,code){
   const market=panel.locator('.sd-right');
   assert.equal(await market.locator('.sd-market-panel').count(),1);
   assert.deepEqual(await market.getByRole('tab').allTextContents(),['Orderbook','Running Trade']);
   assert.equal(await market.locator('.sd-market-symbol').innerText(),code);
   assert.equal(await market.getByRole('heading',{name:/Broker Summary|Broker Flow|Broker Distribution|Inventory Analysis/}).count(),0);
   assert.equal(await marketTab(panel,'Orderbook').getAttribute('aria-selected'),'true');
   assert.equal(await market.locator('[data-sd-market] .sd-price').first().getAttribute('data-sd-order-code'),code);
   assert.equal(await market.locator('[data-sd-tape]').count(),0);
   await marketTab(panel,'Running Trade').click();
   assert.equal(await market.locator('[data-sd-market]').count(),0);
   assert.equal(await market.locator('[data-sd-tape]').getAttribute('data-sd-tape'),code);
  }
  const main=deep.locator('.sd-grid');
  await verifyMarket(main,'ANTM');
  await marketTab(main,'Orderbook').press('Home');
  assert.equal(await marketTab(main,'Orderbook').getAttribute('aria-selected'),'true');
  const tabsIn=panel=>panel.locator('.sd-favorite-chart > .sd-tabbar');
  const detailPanel=panel=>panel.locator('.sd-favorite-chart > [role="tabpanel"]');
  const selected=panel=>tabsIn(panel).locator('[aria-selected="true"]').getAttribute('data-value');
  const tabs=['Chart','Key Stats','Trade Book','Broker Summary','Technical','Financial','Comparison','Corporate Action','Analyst','Insider','News','Historical Price','Profile','Seasonality'];
  const mainTabs=main.getByRole('tablist',{name:'Details',exact:true});
  const mainBody=main.locator('.sd-detail-content');
  const pillGroups={
   'Key Stats':'.sk-quarter-controls > [role="group"]',
   'Trade Book':'.sd-tabbar > .sd-tabs',
   'Broker Summary':'.sd-tabbar > .sd-tabs, .hub-seg',
   Technical:'.technical-periods',
   Financial:'.financial-report-modes',
   'Corporate Action':'.ca-chips',
   'Historical Price':'.sd-filter-chips',
   Profile:'.sd-tabbar > .sd-tabs, .sp-controls'
  };
  async function verifyPills(groups){
   await groups.first().waitFor();
   const shapes=await groups.evaluateAll(elements=>elements.map(group=>[...group.querySelectorAll(':scope > button')].map(button=>{
    const style=getComputedStyle(button);
    const selected=button.matches('[aria-pressed="true"],[aria-selected="true"]');
    return {selected,radius:parseFloat(style.borderRadius),color:style.color,background:style.backgroundColor,border:style.borderTopColor};
   })));
   assert(shapes.length>0);
   for(const shape of shapes){
    assert(shape.some(button=>button.selected));
    assert(shape.some(button=>!button.selected));
    for(const button of shape){
     assert(button.radius<=4,'Subtabs and choice buttons use squared terminal corners');
     if(button.selected){
      assert.equal(button.color,onOrange,'Selected pills use the on-accent text colour');
      assert.equal(button.background,orange);
      assert.equal(button.border,orange);
     }else assert.notEqual(button.background,orange);
    }
   }
  }
  const onOrange=await deep.evaluate(()=>{const probe=document.createElement('i');probe.style.color='var(--on-orange)';(document.querySelector('.main-shell')||document.body).append(probe);const color=getComputedStyle(probe).color;probe.remove();return color});
  const orange=await deep.evaluate(()=>{
   const probe=document.createElement('i');
   probe.style.color='var(--orange)';
   (document.querySelector(".main-shell")||document.body).append(probe);
   const color=getComputedStyle(probe).color;
   probe.remove();
   return color;
  });
  for(const name of tabs){
   const top=mainTabs.getByRole('tab',{name,exact:true});
   await top.click();
   let selectedStyle;
   for(let tries=0;tries<20;tries++){
    selectedStyle=await top.evaluate(tab=>({
     color:getComputedStyle(tab).color,border:getComputedStyle(tab).borderBottomColor,
    }));
    if(selectedStyle.color===orange&&selectedStyle.border===orange)break;
    await deep.waitForTimeout(50);
   }
   assert.deepEqual(selectedStyle,{color:orange,border:orange},name+' uses the orange primary highlight');
   if(pillGroups[name])await verifyPills(mainBody.locator(pillGroups[name]));
  }
  await mainTabs.getByRole('tab',{name:'Broker Summary',exact:true}).click();
  await mainBody.getByRole('tab',{name:'Broker Flow',exact:true}).click();
  await verifyPills(mainBody.locator('.sd-tabbar > .sd-tabs, .hub-seg'));
  await mainTabs.getByRole('tab',{name:'Chart',exact:true}).click();
  for(const panel of [banks,telco])assert.deepEqual(await tabsIn(panel).getByRole('tab').allTextContents(),tabs);
  await banks.locator('[data-sd-favorite-stock="BBCA"]').click();
  await telco.locator('[data-sd-favorite-stock="TLKM"]').click();
  for(const [panel,code] of [[banks,'BBCA'],[telco,'TLKM']])assert.equal(await panel.locator('[data-tv-chart]').getAttribute('data-code'),code);
  await verifyMarket(banks,'BBCA');
  assert.equal(await marketTab(telco,'Orderbook').getAttribute('aria-selected'),'true');
  await verifyMarket(telco,'TLKM');
  const bankTape=banks.locator('[data-sd-tape]'),telcoTape=telco.locator('[data-sd-tape]');
  const pause=telco.getByRole('button',{name:'Pause',exact:true});
  await pause.click();
  assert.equal(await telco.getByRole('button',{name:'Resume',exact:true}).getAttribute('aria-pressed'),'true');
  assert.equal(await banks.getByRole('button',{name:'Pause',exact:true}).getAttribute('aria-pressed'),'false');
  await deep.evaluate(()=>{
   for(const code of ['BBCA','TLKM']){
    const tape=MAPSLive.tape(code);
    tape.unshift({...tape[0],id:'watchlist-test-'+code,side:'Buy'});
   }
  });
  await bankTape.evaluate(el=>el.closest('.sd-right').scrollIntoView({block:'center'}));
  await deep.evaluate(()=>MAPSStockDetail.refreshMarketData());
  assert.equal(await bankTape.locator('tbody tr').first().getAttribute('data-trade-id'),'watchlist-test-BBCA');
  assert.equal(await telcoTape.locator('[data-trade-id="watchlist-test-TLKM"]').count(),0);
  await telco.getByRole('button',{name:'Resume',exact:true}).click();
  assert.equal(await telcoTape.locator('[data-trade-id="watchlist-test-TLKM"]').count(),1);
  assert.equal(await telcoTape.locator('[data-trade-id="watchlist-test-BBCA"]').count(),0);
  await telco.locator('[data-sd-filter="side"]').selectOption('Sell');
  assert.equal(await banks.locator('[data-sd-filter="side"]').inputValue(),'All');
  assert((await telcoTape.locator('tbody tr td:nth-child(4)').allTextContents()).every(side=>side==='Sell'));
  for(const label of tabs.slice(1)){
   await tabsIn(banks).getByRole('tab',{name:label,exact:true}).click();
   assert.equal(await selected(banks),label);
   if(pillGroups[label])await verifyPills(detailPanel(banks).locator(pillGroups[label]));
   assert.equal(await detailPanel(banks).getAttribute('data-fund-code'),'BBCA');
   assert.equal(await selected(telco),'Chart');
  }
  await tabsIn(telco).getByRole('tab',{name:'Chart',exact:true}).press('End');
  const seasonality=tabsIn(telco).getByRole('tab',{name:'Seasonality',exact:true});
  assert.equal(await selected(telco),'Seasonality');
  assert.equal(await seasonality.evaluate(el=>el===document.activeElement),true);
  for(const panel of [banks,telco])await tabsIn(panel).getByRole('tab',{name:'Technical',exact:true}).click();
  await banks.getByRole('button',{name:'Weekly',exact:true}).click();
  assert.equal(await banks.getByRole('button',{name:'Weekly',exact:true}).getAttribute('aria-pressed'),'true');
  assert.equal(await telco.getByRole('button',{name:'Daily',exact:true}).getAttribute('aria-pressed'),'true');
  await banks.getByRole('button',{name:'About Moving Average Summary',exact:true}).click();
  const summary=deep.getByRole('dialog',{name:'Moving Average Summary'});
  assert(await summary.getByText('BBCA · Weekly',{exact:true}).isVisible());
  assert.doesNotMatch(await summary.innerText(),/demo values/i);
  await summary.getByRole('button',{name:'Close',exact:true}).last().click();
  await banks.locator('[data-sd-favorite-stock="BBRI"]').click();
  assert.equal(await banks.locator('.final-technical').getAttribute('data-technical-code'),'BBRI');
  assert.equal(await telco.locator('.final-technical').getAttribute('data-technical-code'),'TLKM');
  assert.equal(await banks.locator('.technical-quote-title,.technical-table th small').count(),0);
  assert.equal(await bankTape.getAttribute('data-sd-tape'),'BBRI');
  assert.equal(await telcoTape.getAttribute('data-sd-tape'),'TLKM');
  await marketTab(banks,'Orderbook').click();
  await verifyMarket(banks,'BBRI');
  for(const panel of [banks,telco])await tabsIn(panel).getByRole('tab',{name:'Financial',exact:true}).click();
  const kind=panel=>detailPanel(panel).locator('[data-financial-field="kind"]');
  await kind(banks).selectOption('balance');
  assert.equal(await kind(banks).inputValue(),'balance');
  assert.equal(await kind(telco).inputValue(),'income');
  assert.equal(await detailPanel(banks).locator('.financial-report-nav').count(),0);
  await banks.locator('[data-sd-favorite-switch]').selectOption('empty');
  await detailPanel(banks).getByText('No stock selected').waitFor();
  assert.equal(await selected(telco),'Financial');
  assert.equal(await banks.locator('[data-sd-market], [data-sd-tape]').count(),0);
  assert.equal(await deep.locator('[data-sd-page]').getAttribute('data-detail-code'),'ANTM');
  assert.deepEqual(errors,[]);
  console.log('Passed independent Watchlist tabs, issuers, keyboard navigation, technical and financial controls, empty watchlists, and independently updating market cards.');
 } finally {
  await browser.close();
 }
})().catch(error=>{
 console.error(error);
 process.exitCode=1;
});
