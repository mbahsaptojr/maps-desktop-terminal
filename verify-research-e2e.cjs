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
  const reportIds=selector=>page.locator(selector+' [data-rp-report]').evaluateAll(items=>items.map(item=>item.dataset.rpReport));
  const store=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('maps-research-v1')));
  const capture=name=>page.screenshot({path:screenshotDir+'/'+name+'.png'});
  async function checkPublicationRow(scope,id,{tickers,preview,reason=false}) {
   const row=page.locator(scope+' .rp-publication-rows .rp-row').filter({has:page.locator('[data-rp-report="'+id+'"]')});
   const details=await row.evaluate(row=>{
    const copy=row.querySelector('.rp-row-copy'), labels=copy.querySelector('.rp-row-labels');
    const side=row.querySelector('.rp-row-side'), preview=copy.querySelector('.rp-row-preview');
    const tickers=[...labels.querySelectorAll('[data-detail-stock]')];
    const frame=node=>node.getBoundingClientRect();
    return {
     order:[...copy.children].map(node=>node.tagName==='H3'?'title':node.className),
     badge:labels.firstElementChild.matches('.rp-category-badge'),
     labelCount:labels.children.length,
     tickers:tickers.map(chip=>chip.dataset.detailStock),
     preview:preview?.textContent??null,
     lineClamp:preview?getComputedStyle(preview).webkitLineClamp:null,
     fits:frame(copy).right<=frame(side).left&&tickers.every(chip=>frame(chip).right<=frame(copy).right+1),
     date:side.querySelector('time')?.dateTime,
     language:side.querySelector('.rp-meta span')?.textContent,
     bookmark:side.querySelector('[data-rp-save]')?.dataset.rpSave,
    };
   });
   const report=data.reports.find(report=>report.id===id);
   assert.deepEqual(details.order,['title','rp-row-labels',...(preview?['rp-row-preview']:[]),...(reason?['rp-match-reason']:[])],id);
   assert(details.badge&&details.fits,id+' label and action alignment');
   assert.deepEqual(details.tickers,tickers,id);
   assert.equal(details.labelCount,tickers.length?2:1,id);
   assert.equal(details.preview,preview,id);
   assert.equal(details.lineClamp,preview?'2':null,id);
   assert.equal(details.date,report.date,id);
   assert.equal(details.language,report.language==='en'?'English':'Bahasa Indonesia',id);
   assert.equal(details.bookmark,id);
  }
  async function checkOverviewLayout(theme,width) {
   await page.setViewportSize({width,height:1000});
   const layout=await page.locator('.rp-overview').evaluate(async overview=>{
    const frame=element=>element.getBoundingClientRect();
    const primary=frame(overview.querySelector('.rp-overview-primary'));
    const sidebar=frame(overview.querySelector('.rp-personal-previews'));
    const hero=frame(overview.querySelector('.rp-feature'));
    const briefings=frame(overview.querySelector('.rp-daily'));
    const workspace=document.getElementById('workspace');
    const luminance=value=>value.match(/\d+(?:\.\d+)?/g).slice(0,3).map(channel=>{
     const v=Number(channel)/255;
     return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
    }).reduce((total,channel,i)=>total+channel*[.2126,.7152,.0722][i],0);
    const badges=[...overview.querySelectorAll('.rp-category-badge')].map(badge=>{
     const {color,backgroundColor}=getComputedStyle(badge);
     const [low,high]=[luminance(color),luminance(backgroundColor)].sort((a,b)=>a-b);
     return {category:badge.dataset.category,fill:backgroundColor,contrast:(high+.05)/(low+.05),label:badge.textContent.trim()};
    });
    const singleLineTakeaways=[...overview.querySelectorAll('.rp-takeaway')].every(line=>
     frame(line).height<=parseFloat(getComputedStyle(line).lineHeight)+1);
    const artwork=await Promise.all([...overview.querySelectorAll('.rp-pick')].map(async card=>{
     const image=card.querySelector('.rp-art');
     await image.decode();
     const art=frame(image), copy=frame(card.querySelector('.rp-pick-copy'));
     return {src:image.getAttribute('src'),alt:image.alt,visible:art.width>0&&art.height>0,
      above:art.bottom<=copy.top+1,right:art.left>=copy.right-1};
    }));
    return {sameRow:Math.abs(hero.top-briefings.top)<2,stacked:sidebar.top>=primary.bottom,
     ratio:primary.width/sidebar.width,overflow:workspace.scrollWidth>workspace.clientWidth+1,badges,singleLineTakeaways,artwork};
   });
   assert.equal(await page.locator('body').getAttribute('data-theme'),theme);
   assert(!layout.overflow,'Overview fits the available width');
   assert(width===1440?layout.sameRow&&layout.ratio>1.9&&layout.ratio<2.1:layout.stacked);
   if (width===1440) assert(layout.singleLineTakeaways,'Desktop takeaways each fit on one line');
   assert(layout.badges.every(badge=>badge.label&&badge.contrast>=4.5));
   assert.equal(new Set(layout.badges.map(badge=>badge.category)).size,6);
   assert.equal(new Set(layout.badges.map(badge=>badge.fill)).size,6);
   assert.deepEqual(layout.artwork.map(image=>image.src),['equity-bbca','sector-banking','fixed-auction'].map(name=>'/assets/research/artwork/'+name+'.png'));
   assert(layout.artwork.every(image=>image.visible&&image.alt===''));
   assert(width>640?layout.artwork[0].right:layout.artwork[0].above);
   assert(layout.artwork.slice(1).every(image=>image.above));
   await capture('overview-'+theme+(width===1440?'':width===1024?'-narrow':'-'+width));
   await page.locator('.rp-feature [data-rp-report=bbca]').focus();
   await page.keyboard.press('Tab');
   assert(await page.locator('.rp-feature [data-rp-save=bbca]').evaluate(element=>{
    const style=getComputedStyle(element);
    return element===document.activeElement&&element.matches(':focus-visible')&&style.outlineStyle==='solid'&&style.outlineWidth==='2px';
   }));
  }
  await click('[data-page=research]');
  await visible('.rp-feature');
  assert.equal(await page.locator('.rp-main-tabs [role=tab]').count(),9);
  assert.equal(await page.locator('#rp-tab-technical').count(),0);
  assert.equal(await page.locator('[data-rp-directory]').count(),0);
  assert.equal(await page.locator('.rp-daily li').count(),3);
  assert.equal(await page.locator('.rp-personal-previews > section').count(),3);
  assert.equal(await page.locator('.rail-nav [data-page=research]').getAttribute('aria-current'),'page');
  assert.equal(await page.locator('.topbar').getByText('Research',{exact:true}).count(),0);
  await visible('.rp-portal > .rp-main-tabs:first-child');
  for(const label of ['Weekly Research Picks','Selected by the Research team','Demo data']) {
   assert.equal(await page.getByText(label,{exact:true}).count(),0);
  }
  assert.equal(await page.locator('.rp-feature').evaluate(card=>getComputedStyle(card).borderRadius),'4px');
  const picks=await reportIds('.rp-picks');
  const dailyPicks=await reportIds('.rp-daily');
  const latest=await reportIds('.rp-latest');
  assert.deepEqual(picks,['bbca','banks','auction']);
  assert.deepEqual(dailyPicks,['morning-1204','focus-1204','bonds-1204']);
  assert.equal(await page.locator('.rp-picks .rp-takeaway, .rp-daily .rp-takeaway').count(),6);
  assert.deepEqual(await page.locator('.rp-daily .rp-edition time').evaluateAll(items=>items.map(item=>item.dateTime)),['2026-12-04']);
  const overviewIds=[...picks,...dailyPicks,...latest];
  assert.equal(new Set(overviewIds).size,overviewIds.length);
  const latestDates=await page.locator('.rp-latest time').evaluateAll(times=>times.map(time=>time.dateTime));
  assert.equal(latestDates.length,9);
  assert.deepEqual(latestDates,[...latestDates].sort().reverse());
  assert.deepEqual(await page.locator('.rp-personal-previews h2').allTextContents(),['Daily Briefings','Watchlist Research','Portfolio Research']);
  await text('.rp-personal-previews > section:nth-child(2) .rp-match-reason',/Matches BBCA on your watchlist/);
  await text('.rp-personal-previews > section:nth-child(3) .rp-match-reason',/Matches BMRI in your portfolio/);
  await checkOverviewLayout('dark',1440);
  await checkOverviewLayout('dark',1024);
  await checkOverviewLayout('dark',596);
  await page.setViewportSize({width:1440,height:1000});

  const featuredRead=page.locator('.rp-feature [data-rp-report=bbca]');
  const featuredSave=page.locator('.rp-feature [data-rp-save=bbca]');
  assert.equal(await featuredRead.locator('svg').count(),0);
  assert.deepEqual(await featuredRead.evaluate(button=>{
   const style=getComputedStyle(button);
   return [style.color,style.backgroundColor];
  }),['rgb(255, 255, 255)','rgb(245, 130, 32)']);
  await featuredRead.focus();
  await page.keyboard.press('Tab');
  assert(await featuredSave.evaluate(element=>element===document.activeElement&&getComputedStyle(element).outlineStyle!=='none'));
  await page.keyboard.press('Space');
  assert.equal(await featuredSave.getAttribute('aria-pressed'),'true');
  await page.keyboard.press('Space');
  assert.equal(await featuredSave.getAttribute('aria-pressed'),'false');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await text('.rp-reader h1',/Funding Strength/);
  const drawer=page.getByRole('dialog',{name:/Funding Strength/});
  assert(await drawer.evaluate(panel=>panel.matches(':modal')&&getComputedStyle(panel).animationName==='rp-report-slide-in'));
  assert.equal(await page.locator('.rp-overview').count(),1);
  await page.keyboard.press('Escape');
  await drawer.waitFor({state:'hidden'});
  await visible('.rp-feature');
  assert(await featuredRead.evaluate(element=>element===document.activeElement));
  await read('auction');
  await text('.rp-reader h1',/Strategi Lelang SUN/);
  await click('[data-rp-close]');
  await visible('.rp-feature');
  const dailySave=page.locator('.rp-daily [data-rp-save=morning-1204]');
  await dailySave.click();
  assert.equal(await dailySave.getAttribute('aria-pressed'),'true');
  await dailySave.click();
  await read('morning-1204');
  await text('.rp-reader h1',/Embun Pagi/);
  await click('[data-rp-close]');
  await visible('.rp-daily');
  for (const key of ['watchlist','portfolio']) {
   await click('.rp-overview [data-rp-personal="'+key+'"]');
   await visible('#rp-subtab-'+key+'[aria-selected=true]');
   const company=key==='watchlist'?'BBCA':'BMRI';
   await text('#rp-subtab-content .rp-match-reason',new RegExp('Matches '+company));
   await tab('overview');
  }
  await tab('personal');
  await personal('saved');
  await text('#rp-subtab-content',/Save a report/);
  await page.getByRole('button',{name:'Browse reports'}).click();
  await visible('.rp-feature');

  const pages = {
   daily:'.rp-archive',equity:'.rp-coverage',sector:'.rp-visual',economy:'.rp-calendar',
   fixed:'.rp-rows',strategy:'.rp-visual',
   recommendations:'.rp-rec',personal:'.rp-subtabs',
  };
  const cardArtwork = {
   daily:['daily-morning','daily-focus','daily-fixed'],
   sector:['sector-banking','sector-consumer','sector-telecom'],
   strategy:['strategy-outlook','strategy-portfolio','strategy-cashflow'],
  };
  for (const [key,selector] of Object.entries(pages)) {
   await tab(key);
   await visible('#rp-tab-content '+selector);
   assert.equal(await page.locator('#rp-tab-'+key).getAttribute('aria-selected'),'true');
  }
  await tab('daily');
  const archive=page.locator('.rp-publication-archive');
  assert.deepEqual(await archive.locator('[data-rp-archive-day]').evaluateAll(groups=>groups.map(group=>group.dataset.rpArchiveDay)),
   ['2026-12-03','2026-11-27','2026-11-26','2026-11-25']);
  assert.equal(await reportIds('.rp-latest-editions').then(ids=>ids.length),3);
  assert.equal(await page.locator('.rp-latest-editions .rp-card-body > h3:first-child + div > .rp-category-badge').count(),3);
  const tagged=archive.locator('.rp-row').filter({has:page.locator('[data-rp-report=morning-1203]')});
  const untagged=archive.locator('.rp-row').filter({has:page.locator('[data-rp-report=bonds-1203]')});
  assert.equal(await tagged.locator('.rp-row-labels > .rp-category-badge + .rp-tickers a').count(),2);
  assert.equal(await untagged.locator('.rp-row-labels > *').count(),1);
  assert.equal(await untagged.locator('.rp-tickers').count(),0);
  for (const [id,row] of [['morning-1203',tagged],['bonds-1203',untagged]]) {
   const report=data.reports.find(report=>report.id===id);
   await checkPublicationRow('.rp-publication-archive',id,{tickers:report.tickers,preview:report.summary});
   const preview=row.locator('.rp-row-copy > p');
   assert.equal(await preview.textContent(),report.summary);
   assert.equal(await preview.getAttribute('lang'),report.language);
   assert.equal(await row.locator('.rp-row-side time').getAttribute('datetime'),report.date);
  }
  assert(Math.abs((await tagged.locator('h3').boundingBox()).x-(await untagged.locator('h3').boundingBox()).x)<1);
  await page.locator('[data-rp-archive-date]').fill('2026-12-03');
  assert.equal(await archive.locator('.rp-row').count(),3);
  await untagged.locator('[data-rp-save]').click();
  assert.equal(await untagged.locator('[data-rp-save]').getAttribute('aria-pressed'),'true');
  await untagged.locator('[data-rp-save]').click();
  await read('bonds-1203');
  await text('.rp-reading',/The sample sovereign curve flattens/);
  await click('[data-rp-close]');
  await visible('.rp-publication-archive');
  assert.equal(await page.locator('[data-rp-archive-date]').inputValue(),'2026-12-03');
  await tagged.getByRole('link',{name:'View stock ADRO'}).click();
  await visible('[data-sd-page][data-detail-code=ADRO]');
  await click('[data-page=research]');
  await tab('daily');
  await click('[data-rp-archive-reset]');

  await tab('sector');
  assert.equal(await page.locator('#rp-tab-content meter').count(),0);
  const sectorReports=await page.locator('#rp-tab-content .rp-visual [data-rp-report]').evaluateAll(items=>items.map(item=>item.dataset.rpReport));
  assert.deepEqual(sectorReports,['banks','consumer','network']);
  await read('banks');
  await text('.rp-reader h1',/Indonesia Banks/);
  await click('[data-rp-close]');
  await visible('#rp-tab-sector[aria-selected=true]');
  await page.locator('[data-rp-sector-filter]').selectOption('financial');
  assert.deepEqual(await reportIds('#rp-tab-content'),['banks']);
  const sectorStock=page.locator('.rp-sector-coverage').getByRole('link',{name:'View stock BBCA'});
  assert.equal(await sectorStock.getAttribute('href'),'#watchlist/BBCA');
  await click('[data-rp-company-research=BBCA]');
  await visible('#rp-tab-equity[aria-selected=true]');
  assert.equal(await page.locator('[data-rp-equity-ticker]').inputValue(),'BBCA');
  await text('.rp-coverage-date',/2 Dec 2026/);
  assert.deepEqual(await reportIds('#rp-tab-content'),['bbca']);
  await page.locator('#rp-query').fill('BBCA');
  assert.equal(await page.locator('[data-rp-scope]').inputValue(),'tab');
  assert.deepEqual(await reportIds('#rp-tab-content'),['bbca']);
  await text('[data-rp-active-scope]',/This tab · Equity/);
  await page.locator('[data-rp-scope]').selectOption('all');
  const allBbca=await reportIds('#rp-tab-content');
  assert.equal(allBbca[0],'bbca');
  assert(allBbca.includes('morning-1204'));
  await click('[data-rp-filters]');
  await page.locator('[data-rp-filter=from]').fill('2026-11-25');
  await page.locator('[data-rp-filter=sort]').selectOption('newest');
  assert.equal((await reportIds('#rp-tab-content'))[0],'morning-1204');
  const newestBbca=await reportIds('#rp-tab-content');
  await page.setViewportSize({width:1024,height:520});
  const searchReport=page.locator('#rp-tab-content [data-rp-report=bbca]');
  await searchReport.evaluate(el=>el.scrollIntoView({block:'center'}));
  const scroll=()=>page.locator('#workspace').evaluate(el=>el.scrollTop);
  const originalScroll=await scroll();
  assert(originalScroll>0);
  await searchReport.click();
  await text('.rp-reader h1',/Funding Strength/);
  await click('[data-rp-close]');
  await visible('[data-rp-active-scope]');
  assert.equal(await page.locator('#rp-query').inputValue(),'BBCA');
  assert.equal(await page.locator('[data-rp-scope]').inputValue(),'all');
  assert.equal(await page.locator('[data-rp-filter=from]').inputValue(),'2026-11-25');
  assert.equal(await page.locator('[data-rp-filter=sort]').inputValue(),'newest');
  assert.deepEqual(await reportIds('#rp-tab-content'),newestBbca);
  assert(Math.abs(await scroll()-originalScroll)<2);
  await page.setViewportSize({width:1440,height:1000});

  await tab('economy');
  await text('#rp-tab-content',/Macro research/);
  await visible('.rp-calendar');
  await text('.rp-calendar .is-next',/7 Dec 2026[\s\S]*Foreign exchange reserves[\s\S]*Next event/);
  assert.equal((await page.locator('.rp-calendar').innerText()).includes('WIB'),false);
  const economyLink=page.locator('.rp-calendar [data-rp-report=policy]');
  await economyLink.click();
  await text('.rp-reader h1',/Policy Rates/);
  await click('[data-rp-close]');
  await visible('.rp-calendar');
  await page.locator('#rp-query').fill('BBCA');
  await text('#rp-tab-content',/No reports match/);
  assert.deepEqual(await reportIds('#rp-tab-content'),[]);
  assert.equal(await page.locator('[data-rp-scope]').inputValue(),'tab');
  await click('[data-rp-expand-search]');
  assert.equal(await page.locator('[data-rp-scope]').inputValue(),'all');
  assert.equal((await reportIds('#rp-tab-content'))[0],'bbca');
  assert.equal(await page.locator('#rp-tab-content .rp-chart').count(),0);
  await tab('fixed');
  assert.equal(await page.locator('#rp-tab-content .rp-chart').count(),0);
  assert.equal(await result().count(),3);
  for (const [topic,id] of [['rates','curve'],['auctions','auction'],['credit','credit']]) {
   await page.locator('[data-rp-fixed-topic]').selectOption(topic);
   assert.deepEqual(await reportIds('#rp-tab-content'),[id]);
   if (topic==='auctions') {
    await text('.rp-report-details',/Tenor · Intermediate/);
    assert.equal(await page.locator('.rp-report-details time').count(),0);
   }
  }
  await page.locator('[data-rp-fixed-topic]').selectOption('');
  await read('curve');
  await text('.rp-reader h1',/Indonesian Sovereign Curve/);
  await click('[data-rp-close]');
  await visible('#rp-tab-fixed[aria-selected=true]');
  await tab('strategy');
  assert.equal(await page.locator('#rp-tab-content meter').count(),0);
  const strategyReports=await page.locator('#rp-tab-content .rp-visual [data-rp-report]').evaluateAll(items=>items.map(item=>item.dataset.rpReport));
  assert.deepEqual(strategyReports,['outlook','balance','cashflow']);
  assert.deepEqual(await page.locator('.rp-card-label').allTextContents(),['Outlook','Model Portfolio','Investment Theme']);
  assert.deepEqual(await page.locator('.rp-visual .rp-report-details').allTextContents(),['Horizon · 2027']);
  assert.equal(await page.locator('.rp-visual .rp-card-body p').first().textContent(),data.reports.find(report=>report.id==='outlook').highlights[0]);
  await read('balance');
  await text('.rp-reader h1',/Portofolio Model/);
  await click('[data-rp-close]');
  await visible('#rp-tab-strategy[aria-selected=true]');
  await tab('overview');
  await page.locator('#rp-tab-overview').press('ArrowRight');
  await visible('.rp-archive');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'rp-tab-daily');
  await page.locator('[data-rp-archive]').selectOption('2');
  await page.locator('[data-rp-month]').selectOption('2026-11');
  assert.equal(await page.locator('.rp-row').count(),1);
  await text('.rp-row',/25 November 2026/);
  await page.locator('[data-rp-archive-date]').fill('2026-12-03');
  await text('.rp-publication-archive',/No archived editions match/);
  await click('[data-rp-archive-reset]');

  await tab('recommendations');
  assert.equal(await page.locator('.rp-rec').count(),10);
  const expectedCards=await page.locator('[data-rp-recommendation]').evaluateAll(cards=>cards.map(card=>({
   ticker:card.dataset.rpRecommendation,
   rating:card.querySelector('.rp-rating').textContent,
   values:[...card.querySelectorAll('.rp-rating-values dd')].map(value=>value.textContent),
  })));
  for (const {ticker,rating,values} of expectedCards) {
   await page.evaluate(code=>MAPSStockDetail.openSection(code,'Analyst Recommendations'),ticker);
   const stockCard=page.locator('.sd-detail-panel .rp-stock [data-rp-recommendation="'+ticker+'"]');
   await stockCard.waitFor({state:'visible'});
   assert.equal(await stockCard.locator('.rp-rating').textContent(),rating);
   assert.deepEqual(await stockCard.locator('.rp-rating-values dd').allTextContents(),values);
   assert.equal(await stockCard.getByText('Target Price',{exact:true}).count(),1);
   assert.equal(await stockCard.locator('.rp-rec-changes, details, [data-rp-report]').count(),0);
  }
  await click('[data-page=research]');
  await tab('recommendations');
  await text('.rp-rec .rp-rating-values',/Rp/);
  await text('[data-rp-recommendation=BBRI] .rp-rec-changes',/Buy → Hold/);
  await text('[data-rp-recommendation=BBCA] .rp-rec-changes',/Rp9,600 → Rp9,900/);
  await text('[data-rp-recommendation=BBCA] .rp-rec-rating',/Demo rating/);
  const previous=await page.evaluate(()=>{
   const item=MAPSResearchData.recommendations.find(item=>item.ticker==='BBCA');
   const old={...item.history[0]};
   Object.assign(item.history[0],{rating:item.rating,target:item.target});
   return old;
  });
  await page.locator('[data-rp-changes-only]').check();
  assert.equal(await page.locator('.rp-rec').count(),9);
  assert.equal(await page.locator('[data-rp-recommendation=BBCA]').count(),0);
  await page.evaluate(previous=>Object.assign(MAPSResearchData.recommendations.find(item=>item.ticker==='BBCA').history[0],previous),previous);
  await page.locator('[data-rp-changes-only]').uncheck();
  assert.equal(await page.locator('.rp-rec').count(),10);
  await click('.rp-rec summary');
  await visible('.rp-rec details[open] li');
  await page.locator('[data-rp-rec-rating]').selectOption('Sell');
  assert.equal(await page.locator('.rp-rec').count(),2);
  assert((await page.locator('.rp-rec .rp-return').allTextContents()).every(value=>value.startsWith('-')));
  await capture('recommendations-dark');

  await tab('overview');
  await page.locator('#rp-query').fill('BBCA');
  const bbcaResults=await reportIds('#rp-tab-content');
  assert(bbcaResults.length>1&&bbcaResults.includes('bbca')&&bbcaResults.includes('morning-1204'));
  assert.equal(await page.locator('#rp-tab-content .rp-category-badge').count(),bbcaResults.length);
  await read('bbca');
  await text('.rp-reader h1',/Funding Strength/);
  await click('[data-rp-close]');
  await visible('#rp-query');
  assert.equal(await page.locator('#rp-query').inputValue(),'BBCA');
  assert.deepEqual(await reportIds('#rp-tab-content'),bbcaResults);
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
  await click('[data-rp-close]');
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
  assert.equal(await page.getByRole('button',{name:'Test alert rules'}).count(),1);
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
  await click('[data-rp-close]');
  await visible('.rp-alert-list');
  await click('[data-rp-alert-remove="'+edited.id+'"]');
  assert.equal((await store()).alerts.length,4);

  await tab('fixed');
  await click('#rp-tab-content [data-rp-save=curve]');
  await tab('personal');
  await personal('saved');
  await read('curve');
  await text('.rp-reader h1',/Indonesian Sovereign Curve/);
  await click('[data-rp-close]');
  await visible('#rp-subtab-saved[aria-selected=true]');
  await tab('equity');
  await page.locator('[data-rp-equity-ticker]').selectOption('');
  await page.locator('.rp-publication-rows').getByRole('link',{name:'View stock BBCA',exact:true}).click();
  await visible('[data-sd-page][data-detail-code=BBCA]');
  await click('[data-page=research]');

  await click('[data-action=theme]');
  assert.equal(await page.locator('body').getAttribute('data-theme'),'light');
  await tab('overview');
  await page.locator('#toast.show').waitFor({state:'detached'});
  await checkOverviewLayout('light',1440);
  await checkOverviewLayout('light',1024);
  await checkOverviewLayout('light',596);
  for (const width of [1280,1024,820,596]) {
   await page.setViewportSize({width,height:840});
   assert(await page.locator('#workspace').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Research layout fits '+width+'px');
  }
  // Exercise missing tags and copy without changing the demo's all-tagged equity catalog.
  await page.evaluate(()=>{
   const report=id=>MAPSResearchData.reports.find(report=>report.id===id);
   report('untr').tickers=[];
   report('icbp').summary='';
   Object.assign(report('indf'),{summary:'',highlights:[]});
  });
  const catalog=id=>data.reports.find(report=>report.id===id);
  await tab('sector');
  await page.locator('[data-rp-sector-filter]').selectOption('');
  for (const theme of ['dark','light']) {
   if (await page.locator('body').getAttribute('data-theme')!==theme) await click('[data-action=theme]');
   for (const width of [1440,820]) {
    await page.setViewportSize({width,height:1000});
    for (const [key,selector] of Object.entries({overview:'.rp-feature',...pages})) {
     await tab(key);
     await visible('#rp-tab-content '+selector);
     assert(await page.locator('#workspace').evaluate(el=>el.scrollWidth<=el.clientWidth+1),key+' fits '+theme+' at '+width+'px');
     if (cardArtwork[key]) {
      const images=await page.locator('#rp-tab-content .rp-visual > img').evaluateAll(images=>Promise.all(images.map(async image=>{
       await image.decode();
       return {src:image.getAttribute('src'),alt:image.alt,fits:image.clientWidth===image.parentElement.clientWidth&&image.clientHeight>0};
      })));
      assert.deepEqual(images,cardArtwork[key].map(name=>({src:'/assets/research/artwork/'+name+'.png',alt:'',fits:true})),key);
      if (theme==='dark'&&width===1440) await capture(key+'-artwork');
     }
    }
    await tab('daily');
    await capture('archive-'+theme+'-'+width);
    await tab('equity');
    await checkPublicationRow('#rp-tab-content','bbca',{tickers:['BBCA'],preview:catalog('bbca').summary});
    await checkPublicationRow('#rp-tab-content','untr',{tickers:[],preview:catalog('untr').summary});
    await checkPublicationRow('#rp-tab-content','icbp',{tickers:['ICBP'],preview:catalog('icbp').highlights[0]});
    await checkPublicationRow('#rp-tab-content','indf',{tickers:['INDF'],preview:null});
    await capture('equity-rows-'+theme+'-'+width);
    await tab('personal');
    for (const [key,id] of [['watchlist','bbca'],['portfolio','bmri']]) {
     await personal(key);
     await checkPublicationRow('#rp-subtab-content',id,{tickers:catalog(id).tickers,preview:catalog(id).summary,reason:true});
    }
    for (const key of ['saved','history']) {
     await personal(key);
     await checkPublicationRow('#rp-subtab-content','bbca',{tickers:['BBCA'],preview:catalog('bbca').summary});
     await checkPublicationRow('#rp-subtab-content','curve',{tickers:[],preview:catalog('curve').summary});
    }
    await personal('saved');
    await capture('saved-rows-'+theme+'-'+width);
   }
  }
  await page.evaluate(originals=>{
   for (const original of originals) Object.assign(MAPSResearchData.reports.find(report=>report.id===original.id),original);
  },['untr','icbp','indf'].map(catalog));
  await tab('overview');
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
  assert.equal(await page.locator('.rp-stock [data-rp-save], .rp-stock [data-rp-report]').count(),0);
  await click('[data-page=research]');
  await tab('recommendations');
  await page.locator('[data-rp-rec-rating]').selectOption('');
  await click('.rp-rec [data-rp-report=bbca]');
  await visible('.rp-reader');
  const reportBookmark=page.locator('.rp-reader [data-rp-save=bbca]');
  if(await reportBookmark.getAttribute('aria-pressed')==='false')await reportBookmark.click();
  await page.reload();
  await text('.rp-reader h1',/Funding Strength/);
  assert.equal(await page.locator('.rp-reader [data-rp-save=bbca]').getAttribute('aria-pressed'),'true');
  await click('[data-rp-close]');
  await gone('.rp-report-view');
  await visible('#rp-tab-recommendations[aria-selected=true]');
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
  console.log('Passed Overview artwork and layout at three widths, 9 tab illustrations, shared report rows, archive and search workflows, all 9 Research tabs in light and dark, 31 PDFs, and Stock Detail integration.');
 } finally {
  await browser.close();
 }
}

verify().catch(error=>{console.error(error);process.exitCode=1;});
