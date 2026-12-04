const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),{spawn}=require('node:child_process');
let server,browser,page;const base='http://127.0.0.1:4173',read=code=>JSON.parse(fs.readFileSync(`dist/data/fundamentals/${code}.json`));
(async()=>{
 try{await fetch(base,{signal:AbortSignal.timeout(1000)})}catch{server=spawn(process.execPath,['tools/serve.cjs'],{stdio:'ignore'});for(let i=0;i<40;i++){try{await fetch(base,{signal:AbortSignal.timeout(500)});break}catch{await new Promise(r=>setTimeout(r,100))}}}
 browser=await chromium.launch({headless:true,channel:'chrome'});const context=await browser.newContext({viewport:{width:1736,height:1100}});page=await context.newPage();page.setDefaultTimeout(10000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const widget=id=>page.locator(`[data-widget-id="${id}"]`),report=()=>widget('legacy-report'),act=name=>page.locator(`[data-wm-action="${name}"]`);
 const choose=async(id,code)=>{await widget(id).locator('[data-wm-search]').first().click();await widget(id).locator('input[role="combobox"]').fill(code);await page.locator(`[data-panel-stock="${code}"]`).click()};
 const tab=name=>page.getByRole('tab',{name,exact:true});
 const snap=async name=>{fs.mkdirSync('test-results',{recursive:true});await page.screenshot({path:`test-results/${name}.png`,fullPage:true})};
 await page.goto(base);await page.locator('.widget-canvas').waitFor();
 await page.evaluate(()=>{
  const key='maps-workspaces-v2',s=JSON.parse(localStorage.getItem(key));
  const w=(id,type,x,y,width,h,notes)=>({id,type,x,y,w:width,h,linked:true,code:null,notes});
  const research={id:'legacy-research',name:'Riset',template:'research',widgets:[w('legacy-chart','chart',0,0,8,9),w('legacy-fundamental','financials',8,0,4,8),w('legacy-report','statements',8,8,4,8),w('legacy-notes','notes',0,9,8,7,'Draft research text: do not delete.')],locked:false,dirty:false,savedAt:1};
  const custom={id:'custom-workspace',name:'Custom desk',widgets:[w('custom-chart','chart',0,0,6,8),w('custom-fundamental','financials',6,0,6,8),w('custom-orders','orders',0,8,12,5),w('custom-report','statements',4,13,8,6),w('custom-note','notes',0,13,4,6,'Custom note preserved')],locked:false};
  const notesOnly={id:'notes-only',name:'Old notes desk',widgets:[w('old-note','notes',0,0,12,8,'Notes-only content retained')],locked:false};
  s.layouts.push(research,custom,notesOnly);s.snapshots[research.id]=structuredClone(research);s.snapshots[research.id].widgets.at(-1).notes='Previously saved research text.';s.open.push(research.id,custom.id,notesOnly.id);s.active=research.id;s.browsing=false;localStorage.setItem(key,JSON.stringify(s));
  const sessions=JSON.parse(sessionStorage.getItem('maps-workspace-sessions')||'{}');sessions[research.id]={stock:'BBCA'};sessions[custom.id]={stock:'BMRI'};sessionStorage.setItem('maps-workspace-sessions',JSON.stringify(sessions));
 });
 await page.reload();await report().locator('.fund-report-table').waitFor();
 assert.equal(await widget('legacy-chart').locator('.wm-symbol-trigger span').textContent(),'BMRI','Legacy single-stock setup migrates to the upstream BMRI default');await choose('legacy-report','BBCA');await report().locator('.fund-statement-heading h3').getByText('Laporan Keuangan · BBCA',{exact:true}).waitFor();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('maps-workspaces-v2'))),layout=saved.layouts.find(l=>l.id==='legacy-research');
 assert.equal(layout.widgets.length,3);assert.equal(layout.archivedNotes[0].notes,'Draft research text: do not delete.');assert.equal(saved.snapshots['legacy-research'].archivedNotes[0].notes,'Previously saved research text.');
 assert(saved.layouts.every(l=>!l.widgets.some(w=>w.type==='notes')));assert(Object.values(saved.snapshots).every(l=>!l.widgets.some(w=>w.type==='notes')));
 const geometry=layout.widgets.map(({id,x,y,w,h})=>({id,x,y,w,h}));assert.deepEqual(geometry,[{id:'legacy-chart',x:0,y:0,w:8,h:9},{id:'legacy-fundamental',x:8,y:0,w:4,h:8},{id:'legacy-report',x:0,y:9,w:12,h:8}]);
 assert.equal(await report().locator('[data-report-kind="income"]').getAttribute('class'),'active');assert.equal(await report().locator('[data-report-frequency="annual"]').getAttribute('class'),'active');
 assert.deepEqual(await report().locator('[data-report-kind]').allTextContents(),['Laba Rugi','Neraca','Arus Kas','Key Stats']);
 assert.equal(await page.locator('.research-company,.research-filters,.fund-statement-links,[data-widget-type="notes"]').count(),0);
 assert.equal(await widget('legacy-chart').locator('.wm-symbol-trigger span').textContent(),'BBCA');assert.match(await widget('legacy-fundamental').textContent(),/21.2%/);
 await page.locator('[data-action="theme"]').click();await snap('workspace-expanded-statements-light');
 const company=read('BBCA');
 for(const kind of ['income','balance','cashflow'])for(const frequency of ['annual','quarterly']){
  await report().locator(`[data-report-kind="${kind}"]`).click();await report().locator(`[data-report-frequency="${frequency}"]`).click();
  const source=company.reports[`${kind}-${frequency}`];
  assert.deepEqual(await report().locator('thead th').allTextContents(),['Pos / unit',...source.periods]);
  const rows=await report().locator('tbody tr').evaluateAll(els=>els.map(tr=>({key:tr.querySelector('[data-report-metric]').dataset.reportMetric,values:[...tr.querySelectorAll('[data-report-value]')].map(b=>b.textContent)})));
  assert.equal(rows.length,source.rows.length);
  for(const row of rows){const raw=source.rows.find(r=>r.key===row.key),currency=raw.unit===source.currency;assert.deepEqual(row.values,raw.values.map(value=>value===null?'—':(Number(value)/(currency?1e6:1)).toLocaleString('en-US',{maximumFractionDigits:currency?2:6})),`${kind}/${frequency}: ${row.key}`)}
 }
 await report().locator('[data-report-kind="income"]').click();await report().locator('[data-report-frequency="annual"]').click();
 await report().locator('[data-statement-search]').fill('TotalRevenue');assert.equal(await report().locator('tbody tr').count(),1);
 const raw=company.reports['income-annual'].rows.find(r=>r.key==='TotalRevenue').values[0];
 await report().locator('[data-statement-scale]').selectOption('original');assert.equal(await report().locator('[data-report-value]').first().textContent(),Number(raw).toLocaleString('en-US',{maximumFractionDigits:6}));
 await report().locator('[data-report-value]').first().click();assert((await page.getByRole('dialog').getByText(raw,{exact:true}).count())>0);assert((await page.getByRole('dialog').getByText('BBCA',{exact:true}).count())>0);await page.getByRole('button',{name:'Tutup',exact:true}).click();
 await report().locator('[data-statement-search]').fill('no such financial item');assert.equal(await report().locator('tbody tr').count(),0);await report().locator('[data-statement-search]').fill('');
 await report().locator('[data-statement-scale]').selectOption('millions');
 // Scroll inside the table; its headers stay visible and the rest of the widget stays in place.
 const scroll=await report().locator('.fund-report-table').evaluate(el=>({height:el.clientHeight,scrollHeight:el.scrollHeight}));assert(scroll.height>=90);assert(scroll.scrollHeight>scroll.height);
 await report().locator('.fund-report-table').evaluate(el=>el.scrollTop=el.scrollHeight);assert(await report().locator('thead th').first().isVisible());
 // The financial report follows its linked setup; filters remain per widget.
 await choose('legacy-report','BMRI');await report().locator('.fund-statement-heading h3').getByText('Laporan Keuangan · BMRI',{exact:true}).waitFor();
 assert.equal(await widget('legacy-chart').locator('.wm-symbol-trigger span').textContent(),'BMRI');assert.equal(await widget('legacy-fundamental').locator('.wm-symbol-trigger span').textContent(),'BMRI');
 const bmri=read('BMRI');assert.equal(await report().locator('thead th').nth(1).textContent(),bmri.reports['income-annual'].periods[0]);
 await report().locator('[data-report-kind="cashflow"]').click();await report().locator('[data-report-frequency="quarterly"]').click();await act('save').click();
 await page.reload();await report().locator('.fund-report-table').waitFor();assert.equal(await report().locator('.wm-symbol-trigger span').textContent(),'BMRI');assert.equal(await report().locator('[data-report-kind="cashflow"]').getAttribute('class'),'active');assert.equal(await report().locator('[data-report-frequency="quarterly"]').getAttribute('class'),'active');
 await act('catalog').click();await page.getByRole('button',{name:'Search templates and widgets',exact:true}).click();assert.equal(await page.locator('[data-wm-add="notes"]').count(),0);assert.equal(await page.getByRole('dialog').getByText('Workspace notes',{exact:true}).count(),0);await page.locator('#widget-search').fill('research notes');assert.equal(await page.locator('.wm-widget-choice').count(),0);await page.locator('#widget-search').fill('');
 await page.locator('[data-wm-add="statements"]').click();await page.locator('[data-wm-snap]').click();
 const second=page.locator('[data-widget-type="statements"]').filter({hasNot:page.locator('[data-report-widget="legacy-report"]')});
 await second.locator('.fund-report-table').waitFor();assert.equal(await second.locator('[data-report-kind="income"]').getAttribute('class'),'active');assert.equal(await second.locator('[data-report-frequency="annual"]').getAttribute('class'),'active');
 await second.locator('[data-report-kind="balance"]').click();await second.locator('[data-statement-search]').fill('Assets');assert.equal(await report().locator('[data-report-kind="cashflow"]').getAttribute('class'),'active');assert.equal(await report().locator('[data-statement-search]').inputValue(),'');
 const ids=await page.locator('[data-statement-search],[data-statement-scale]').evaluateAll(els=>els.map(el=>el.id));assert.equal(new Set(ids).size,ids.length);
 await second.locator('[data-wm-remove]').click();
 await report().locator('[data-wm-max]').click();assert((await report().getAttribute('class')).includes('wm-maximized'));await report().locator('[data-wm-max]').click();
 await report().getByRole('button',{name:'Resize Laporan keuangan from right',exact:true}).press('ArrowLeft');assert((await report().getAttribute('style')).includes('span 11'));await act('save').click();await page.reload();await report().locator('.fund-report-table').waitFor();assert((await report().getAttribute('style')).includes('span 11'));
 await tab('Custom desk').click();await widget('custom-report').locator('.fund-report-table').waitFor();assert((await widget('custom-report').getAttribute('style')).includes('span 12'));assert((await widget('custom-orders').getAttribute('style')).includes('grid-row:9/span 5'));
 await tab('Old notes desk').click();await page.getByRole('heading',{name:'Set up your trading workspace',exact:true}).waitFor();assert.equal(await page.locator('[data-widget-id]').count(),0);
 await tab('Riset').click();await report().locator('.fund-report-table').waitFor();assert.equal(await report().locator('.wm-symbol-trigger span').textContent(),'BMRI');
 await page.getByRole('button',{name:'Workspace options',exact:true}).click();await page.locator('[data-wm-restore]').click();await report().locator('.fund-report-table').waitFor();assert.equal(await page.locator('[data-widget-type="notes"]').count(),0);
 // A newly created Research template has just Chart, Fundamental and the full-width report.
 await act('new').click();await page.locator('[data-wm-template="research"]').first().click();await act('save').click();await page.locator('#workspace-name').fill('Fresh Research');await act('save-workspace-continue').click();
 assert.equal(await page.locator('[data-widget-id]').count(),3);assert.equal(await page.locator('.wm-stock-empty').count(),0);assert((await page.locator('[data-widget-type="statements"]').getAttribute('style')).includes('grid-column:1/span 12'));
 await tab('Riset').click();await report().locator('[data-report-kind="income"]').click();await report().locator('[data-report-frequency="annual"]').click();
 for(const width of [900,390]){await page.setViewportSize({width,height:950});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No page-level horizontal overflow');assert(await report().locator('.fund-report-table').evaluate(el=>el.clientHeight>=90));assert(await report().locator('[data-statement-search]').isVisible());}
 await snap('workspace-expanded-statements-mobile');await page.setViewportSize({width:1736,height:1100});await page.locator('[data-action="theme"]').click();await snap('workspace-expanded-statements-dark');
 const finalStore=await page.evaluate(()=>JSON.parse(localStorage.getItem('maps-workspaces-v2')));assert.equal(finalStore.layouts.find(l=>l.id==='legacy-research').archivedNotes[0].notes,'Draft research text: do not delete.');
 // The catalog can also create a workspace when all tabs have been closed.
 while(await page.locator('[data-wm-close]').count()){await page.locator('[data-wm-close]').first().click();const keep=page.locator('[data-wm-action="skip-workspace-save"]');if(await keep.count())await keep.click()}
 await page.locator('[data-action="layout-launcher"]').click();await page.locator('[data-wm-launch-tab="widgets"]').click();await page.locator('[data-wm-add="statements"]').click();await page.locator('[data-wm-snap]').click();
 const untitled=page.locator('[data-widget-type="statements"]');await untitled.getByRole('button',{name:'Resize Laporan keuangan from right',exact:true}).press('ArrowLeft');await act('save').click();await page.reload();assert((await page.locator('[data-widget-type="statements"]').getAttribute('style')).includes('span 11'),'New catalog workspace preserves custom report geometry on its first reload');
 assert.deepEqual(errors,[]);console.log('Passed Notes removal/retention across saved layouts, snapshots and catalog; full-width migration; all six statement datasets; units/search/raw dialogs; linked setup stocks and independent widget filters; Save/reload/restore/resize/maximize; workspace switching, new template, both themes and responsive scrolling; zero runtime errors.');
})().catch(async error=>{console.error(error);if(page){fs.mkdirSync('test-results',{recursive:true});await page.screenshot({path:'test-results/workspace-reports-failure.png',fullPage:true}).catch(()=>{})}process.exitCode=1}).finally(async()=>{await browser?.close();server?.kill()});
