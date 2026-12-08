'use strict';
(()=>{
 const {categories,candles,graphics}=MAPSDiscoveryData,Scan=MAPSDiscoveryScan,KEY='maps-discovery-v2';
 const searchTabs=['EZ Finder','Candle','Graphic','Signal Search','Inquiry Technical Signal','Rule Screener'];
 const defaults=()=>({frame:'Daily',priceMin:0,priceMax:99999999,volumeMin:0,volumeMax:999999999,priorVolume:0,universe:'All stocks',disparityMin:50,disparityMax:200,period:20,tailRule:'Apply tail',similarity:60,lookback:20,baseDate:'',shortPeriod:5,longPeriod:20,maType:'Simple',volumePeriod:20,includeCurrentVolume:'Exclude current bar',threshold:20,breakoutPeriod:20,supportMin:100,supportMax:105,broker:'YP',ignoreDirection:'Match candle direction'});
 let saved=[];try{const data=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(data))saved=data.filter(x=>x?.id&&x.config?.category>=0&&x.config.category<9)}catch{}
 let watch;try{watch=JSON.parse(localStorage.getItem('maps-watch-codes')||'null')}catch{}if(!Array.isArray(watch))watch=stocks.slice(0,8).map(s=>s.code);
 const myWatch=()=>window.MAPSWatchlists?MAPSWatchlists.codesFor(MAPSWatchlists.DEFAULT):watch;
 const tabLabel=tab=>({'EZ Finder':'EZ-Finder',Candle:'Candle Search',Graphic:'Pattern Search'}[tab]||tab);
 let ui={tab:'EZ Finder',step:1,category:0,preset:0,pattern:'Ascending Triangle',sequence:[],selectedPatterns:[],logic:'AND',conditions:[],result:null,savedId:null,busy:false};
 const settings=Object.fromEntries(searchTabs.filter(tab=>tab!=='Rule Screener').map(tab=>[tab,defaults()]));
 let candleDraft=null,candleIndex=0,graphicDraft=null,workspaceOrigin=null,renderedScan=null,pendingSave=null;
 const volume=s=>s.volumeRaw!=null?s.volumeRaw/100:Math.max(0,magnitude(s.volume)/100);
 const customRules=Scan.controls;
 const chartPattern=()=>ui.customShape||graphics.find(pattern=>pattern.name===ui.pattern)||graphics[0];
 const config=()=>({tab:ui.tab,category:ui.category,preset:ui.preset,pattern:ui.pattern,
  customShape:ui.customShape||null,shape:chartPattern(),sequence:structuredClone(ui.sequence),
  selectedPatterns:[...ui.selectedPatterns],logic:ui.logic,conditions:[...ui.conditions],...settings[ui.tab]});
 function candidates(ref){
  if(ref==='Watchlist')return stocks.filter(s=>myWatch().includes(s.code));
  if(!ref||ref==='All stocks')return stocks;
  return MAPSRuleScreener.universeList(ref);
 }
 const targetName=(ref='All stocks')=>ref.includes(':')?MAPSRuleScreener.universeLabel(ref):ref;
 const ignoreDirection=c=>c.ignoreDirection==='Ignore candle direction';
 const matches=c=>Scan.scan({...c,shape:c.shape||graphics.find(pattern=>pattern.name===c.pattern),ignoreDirection:ignoreDirection(c)},candidates(c.universe));
 function filter(c){return matches(c).map(result=>result.f.stock)}
 function universeOptions(selected){
  const option=(value,label)=>`<option value="${esc(value)}" ${value===selected?'selected':''}>${esc(label)}</option>`;
  return option('All stocks','All stocks')+option('Watchlist','My watchlist')+Object.entries(MAPSRuleScreener.universeGroups())
   .map(([label,options])=>`<optgroup label="${label}">${options.map(([value,name])=>option(value,name)).join('')}</optgroup>`).join('');
 }
 const targetPicker=()=>`<label class="form-field"><span>Target</span><select data-search-universe aria-label="Target">${universeOptions(settings[ui.tab].universe)}</select></label>`;
 function persist(){try{localStorage.setItem(KEY,JSON.stringify(saved));return true}catch{toast('Could not save analysis. Browser storage is full or unavailable.');return false}}
 const invalidate=()=>{ui.result=null;ui.savedId=null;renderedScan=null};
 const button=(text,action,css='',extra='')=>btn(text,action,css,extra);
 function graphSvg(p){return `<svg viewBox="0 0 142 82" role="img" aria-label="${esc(p.name)} pattern"><polyline points="${p.points}" fill="none" stroke="var(--orange)" stroke-width="2.4"/></svg>`}
 function candleSvg(c){const y=n=>100-n,color=c.close>=c.open?'var(--up)':'var(--down)';return `<svg viewBox="0 0 60 100" role="img" aria-label="${esc(c.name)} candle"><line x1="30" x2="30" y1="${y(c.high)}" y2="${y(c.low)}" stroke="${color}" stroke-width="2"/><rect x="21" y="${Math.min(y(c.open),y(c.close))}" width="18" height="${Math.max(3,Math.abs(c.open-c.close))}" fill="${color}"/></svg>`}
 function fromPattern(p){return p.bars.map(([top,bottom,up,upper=10,lower=10])=>({name:p.name,pattern:p.name,high:Math.min(100,100-top+upper),low:Math.max(0,100-bottom-lower),open:up?100-bottom:100-top,close:up?100-top:100-bottom}))}
 const patternIcon=p=>`<div class="candle-icon">${fromPattern(p).map(candleSvg).join('')}</div>`;
 function periods(){return `<div class="discovery-periods" role="group" aria-label="Search timeframe">${['Daily','Weekly','Monthly'].map(f=>`<button class="${settings[ui.tab].frame===f?'active':''}" aria-pressed="${settings[ui.tab].frame===f}" data-search-frame="${f}">${f}</button>`).join('')}</div>`}
 function resultName(c){return c.tab==='EZ Finder'?(c.category===8?'Custom · '+c.logic+' · '+c.conditions.length+' conditions':categories[c.category][3][c.preset][0]):c.tab==='Candle'?c.sequence.length+' candles':c.customShape?.name||c.pattern}
 function resultRows(c,rows){
  const H=window.MAPSHub;
  return `<div class="discovery-stock-list">
   ${rows.length?`<div class="discovery-result-labels" aria-hidden="true"><span>Stock</span><span>Last</span><span>Change</span><span>Volume</span><span>Value</span><span>${c.tab==='Graphic'?'Similarity':'Match'}</span></div>`:''}
   ${rows.map(({f,score})=>{const s=f.stock;return `<button class="discovery-stock-row" data-discovery-stock="${s.code}" data-discovery-search-text="${esc((s.code+' '+s.name).toLowerCase())}">
    <span class="discovery-result-issuer">${H.logo(s)}<span><strong>${s.code}</strong><small>${esc(s.name)}</small></span></span>
    <strong>${fmt(f.bar.close)}</strong><span class="${H.tone(f.changed)}">${H.signedPct(f.changed)}</span>
    <span>${H.compact(f.bar.volume)} lot</span><span>${H.compact(f.rankValue)}</span>
    <span class="discovery-rationale">${c.tab==='Graphic'?score+'%':c.tab==='Candle'?c.sequence.length+' candles':esc(resultName(c))}</span>
   </button>`}).join('')||'<div class="empty"><strong>No stocks found</strong><p>Adjust the conditions, date, or target and run the scan again.</p></div>'}</div>`;
 }
  function resultPatternPreview(c,rows){
  if(c.tab!=='Graphic'||!rows.length)return '';
  const choices=rows.slice(0,30),match=choices.find(({f})=>f.stock.code===ui.previewMatch)||choices[0];
  const history=match.f.history.slice(-c.lookback),low=Math.min(...history),high=Math.max(...history);
  const plot=history.map((value,i)=>[5+i*132/(history.length-1),74-(high===low?.5:(value-low)/(high-low))*62].join(',')).join(' ');
  return `<div class="discovery-match-preview">
   <label class="form-field">Preview match<select data-graphic-match>${choices.map(({f,score})=>`<option value="${f.stock.code}" ${f.stock.code===match.f.stock.code?'selected':''}>${f.stock.code} · ${score}%</option>`).join('')}</select></label>
   <svg viewBox="0 0 142 82" role="img" aria-label="Pattern and sample close prices of ${match.f.stock.code}"><polyline points="${c.shape.points}" class="discovery-match-target"/><polyline points="${plot}" class="discovery-match-series"/></svg>
   <div class="discovery-match-legend"><span>Target pattern</span><span>${match.f.stock.code} sample close</span></div></div>`;
 }
 function results(){
  const c=ui.result;
  if(renderedScan?.config!==c)renderedScan={config:c,rows:matches(c)};
  const {rows}=renderedScan;
  return `<section class="panel discovery-results"><div class="panel-header"><div class="flex">${button(icon('arrow-left')+' Back','search-back','')}<h2>Screening Results</h2></div>${button(ui.savedId?'Saved':c.tab==='EZ Finder'?'Save Analysis':'Save pattern','search-save',ui.savedId?'orange':'')}</div>
   ${c.tab==='EZ Finder'&&c.category!==8?`<div class="panel-pad"><label for="result-preset">${esc(categories[c.category][0])}</label><select id="result-preset">${categories[c.category][3].map((p,i)=>`<option value="${i}" ${i===c.preset?'selected':''}>${esc(p[0])}</option>`).join('')}</select></div>`:''}
   <div class="result-meta"><div><strong>${rows.length} stocks</strong><p class="tiny muted">${esc(targetName(c.universe))} · ${c.frame}${c.baseDate?' · '+esc(c.baseDate):''}</p></div>${rows.length?`<input type="search" data-discovery-result-query aria-label="Search results" placeholder="Search code or company">`:''}</div>
   ${c.tab==='EZ Finder'?`<div class="rules"><span class="rule">${esc(resultName(c))}</span></div>`:''}${resultPatternPreview(c,rows)}${resultRows(c,rows)}</section>`;
 }
 function savedList(){
  const entries=saved.filter(item=>item.config.tab===ui.tab);
  const pattern=ui.tab!=='EZ Finder';
  return `<section class="panel saved-panel"><div class="panel-header"><h2>${pattern?'Saved patterns':'Saved Analysis'}</h2></div><div class="panel-pad">
   ${entries.map(s=>`<div class="saved-analysis between"><button class="row-action" data-analysis-open="${s.id}">${esc(s.name)}</button><button class="icon-btn" data-analysis-remove="${s.id}" aria-label="Remove ${esc(s.name)}">${icon('trash-2')}</button></div>`).join('')||`<p class="tiny muted">${pattern?'Save a pattern to use it again.':'Save screening conditions to reopen them here.'}</p>`}</div></section>`;
 }
 function categoryList(){return `<section class="panel"><div class="panel-header"><h2>EZ-Finder</h2>${button(icon('settings-2'),'search-settings','','aria-label="EZ-Finder settings"')}</div><p class="panel-pad tiny muted">Choose a screening category to get started.</p><div class="discovery-categories">${categories.map((c,i)=>`<button class="discovery-category" data-ez-category="${i}"><span class="category-tile">${icon(i===8?'sliders-horizontal':'chart-no-axes-combined')}</span><span class="grow"><strong>${esc(c[0])}</strong><small>${i===8?'Combine conditions':c[3].length+' presets'} · ${esc(c[1])}</small></span>${icon('chevron-right')}</button>`).join('')}</div></section>`}
 function customBuilder(){return `<div class="panel-pad"><div class="discovery-scope">${targetPicker()}${periods()}</div><div class="discovery-periods">${['AND','OR'].map(l=>`<button class="${ui.logic===l?'active':''}" data-ez-logic="${l}">${l} · ${l==='AND'?'All':'Any'} conditions</button>`).join('')}</div><p class="tiny muted">${ui.conditions.length} conditions selected</p><div class="discovery-condition-grid">${[...new Set(customRules.map(r=>r[1]))].map(group=>`<fieldset class="custom-rule-group"><legend>${group}</legend>${customRules.map(([name,g],i)=>g===group?`<label><input type="checkbox" data-custom-condition="${i}" ${ui.conditions.includes(i)?'checked':''}>${name}</label>`:'').join('')}</fieldset>`).join('')}</div>${button('View Screening Results','search-run','orange',ui.conditions.length?'':'disabled')}</div>`}
 function presetList(){
  const c=categories[ui.category],s=settings['EZ Finder'];
  const date=`<label class="form-field">Base date<input type="date" data-discovery-date value="${esc(s.baseDate)}" min="${Scan.snapshots()[0]}" max="${Scan.snapshots().at(-1)}"></label>`;
  const options=`<div class="discovery-scope discovery-finder-options">${targetPicker()}${date}${periods()}</div>`;
  return `<section class="panel"><div class="panel-header"><div class="flex">${button(icon('arrow-left'),'ez-home','','aria-label="Back to categories"')}<h2>${esc(c[0])}</h2></div>${button(icon('settings-2'),'search-settings','','aria-label="EZ-Finder settings"')}</div>
   ${ui.category===8?customBuilder():`${options}<div class="discovery-presets">${c[3].map((p,i)=>`<button class="discovery-preset" data-ez-preset="${i}"><span><strong>${esc(p[0])}</strong><small>${esc(p[1])}</small></span>${icon('arrow-right')}</button>`).join('')}</div>`}</section>`;
 }
 function candlePage(){return `<section class="panel"><div class="panel-header"><h2>Candle Search</h2><div class="flex">${button('Save pattern','search-save','',ui.sequence.length?'':'disabled')}${button(icon('settings-2'),'search-settings','','aria-label="Candle Search settings"')}${button('Load matches','search-run','orange',ui.sequence.length?'':'disabled')}</div></div><div class="panel-pad"><div class="discovery-scope">${targetPicker()}${periods()}</div><div class="between"><h3>Combined candle preview</h3><span class="tiny muted">${ui.sequence.length}/5 · left → right</span>${button('Clear','candle-clear','')}</div><div class="candle-sequence">${Array.from({length:5},(_,i)=>{const c=ui.sequence[i];return `<button class="candle-slot ${c?'':'empty'}" data-candle-slot="${i}" aria-label="${c?'Edit candle':'Draw candle'} ${i+1}"><b>${i+1}</b>${c?candleSvg(c):'<span class="add-candle">+</span>'}<small>${c?esc(c.name):'Draw'}</small></button>`}).join('')}</div><p class="tiny muted">Select a candle to edit High, Open, Close and Low. Select + to draw one from scratch.</p><h3 class="discovery-heading">Choose candle patterns</h3><div class="candle-library">${candles.map(p=>`<button class="pattern-card ${ui.selectedPatterns.includes(p.name)?'active':''}" data-candle-pattern="${p.name}" aria-pressed="${ui.selectedPatterns.includes(p.name)}">${patternIcon(p)}<span>${p.name}</span></button>`).join('')}</div></div></section>`}
 function graphicPage(){
  const p=chartPattern(),s=settings.Graphic;
  return `<section class="panel"><div class="panel-header"><h2>Pattern Search</h2><div class="flex">
   ${button('Draw pattern','graphic-draw','')}${button('Save pattern','search-save','')}${button(icon('settings-2'),'search-settings','','aria-label="Pattern Search settings"')}${button('Load matches','search-run','orange')}
   </div></div><div class="panel-pad"><div class="discovery-scope">${targetPicker()}${periods()}</div>
   <div class="visual-selection">${graphSvg(p)}<strong>${esc(p.name)}</strong>
    <label class="form-field">Lookback candles<select id="graphic-lookback">${[10,20,30,60].map(n=>`<option ${s.lookback===n?'selected':''}>${n}</option>`).join('')}</select></label>
    <label class="form-field">Minimum similarity<select data-graphic-similarity>${[50,60,70,80,90].map(n=>`<option value="${n}" ${s.similarity===n?'selected':''}>${n}%</option>`).join('')}</select></label>
   </div><h3 class="discovery-heading">Pattern library</h3><div class="graphic-library">${graphics.map(g=>`<button class="pattern-card ${g===p?'active':''}" aria-pressed="${g===p}" data-graphic-pattern="${g.name}">${graphSvg(g)}<span>${g.name}</span></button>`).join('')}</div></div></section>`;
 }
 const isSignalTab=()=>ui.tab==='Signal Search'||ui.tab==='Inquiry Technical Signal';
 const signalView={
  selected:new Set(Scan.signals.map(([name])=>name)),scope:'Universe',code:'',until:'16:15',result:null,limit:40
 };
 const signalDivision=name=>/Dead|Down|Below|Low|Bearish/.test(name)?'Bearish':/Volume/.test(name)?'Volume':'Bullish';
 function signalScreen(){
  const inquiry=ui.tab==='Inquiry Technical Signal',s=settings[ui.tab],calendar=Scan.snapshots();
  const rows=signalView.result?.tab===ui.tab?signalView.result.rows:null;
  const mode=`<label class="form-field">Scope<select data-signal-scope>${['All stocks','Code','Universe'].map(value=>`<option ${signalView.scope===value?'selected':''}>${value}</option>`).join('')}</select></label>`;
  const code=signalView.scope==='Code'?`<label class="form-field">Stock code<input data-signal-code placeholder="e.g. ANTM" maxlength="12" value="${esc(signalView.code)}"></label>`:'';
  const controls=inquiry?'':`<div class="signal-catalog"><div class="between"><h3>Signal conditions</h3><div class="flex">
   <button class="btn small" data-signal-all="on">All On</button><button class="btn small" data-signal-all="off">All Off</button></div></div>
   <div class="discovery-condition-grid">${[...new Set(Scan.signals.map(([,group])=>group))].map(group=>`<fieldset class="custom-rule-group"><legend>${group}</legend>
    ${Scan.signals.filter(([,category])=>category===group).map(([name])=>`<label><input type="checkbox" data-signal-condition="${name}" ${signalView.selected.has(name)?'checked':''}>${name}</label>`).join('')}</fieldset>`).join('')}</div></div>`;
  const visible=rows?.slice(0,signalView.limit)||[];
  const list=rows===null?'':`<div class="signal-results"><div class="between"><h3>${rows.length} signals</h3><span class="tiny muted">Dated sample data</span></div>
   ${visible.length?`<div class="table-wrap"><table class="data" aria-label="Technical signal results"><thead><tr>${['Division','Date','Time (WIB)','Signal','Code','Last','Change','Volume'].map(text=>'<th scope="col">'+text+'</th>').join('')}</tr></thead>
    <tbody>${visible.map(({f,name})=>`<tr><td>${signalDivision(name)}</td><td>${f.date}</td><td>16:15</td><td>${name}</td><td><button class="link-btn" data-discovery-stock="${f.stock.code}">${f.stock.code}</button></td><td>${fmt(f.bar.close)}</td><td class="${MAPSHub.tone(f.changed)}">${MAPSHub.signedPct(f.changed)}</td><td>${MAPSHub.compact(f.bar.volume)} lot</td></tr>`).join('')}</tbody></table></div>`:
    `<div class="empty"><strong>No signals found</strong><p>${inquiry&&signalView.until<'16:15'?'The sample daily signals are recorded at 16:15 WIB.':'Try another date, target, or set of conditions.'}</p></div>`}
   ${rows.length>visible.length?'<button class="btn small" data-signal-more>More</button>':''}</div>`;
  return `<section class="panel signal-search"><div class="panel-header"><h2>${ui.tab}</h2><div class="flex">${button(icon('settings-2'),'search-settings','','aria-label="Signal settings"')}
   <button class="btn orange" data-signal-run ${inquiry||signalView.selected.size?'':'disabled'}>${inquiry?'Load':'Start'}</button></div></div>
   <div class="panel-pad"><div class="discovery-scope">${inquiry?mode:''}${inquiry&&signalView.scope==='Code'?code:!inquiry||signalView.scope==='Universe'?targetPicker():''}
    <label class="form-field">Base date<input type="date" data-discovery-date min="${calendar[0]}" max="${calendar.at(-1)}" value="${esc(s.baseDate||calendar.at(-1))}"></label>
    ${inquiry?`<label class="form-field">Until (WIB)<input type="time" data-signal-until value="${esc(signalView.until)}"></label>`:periods()}</div>
    ${controls}${list}</div></section>`;
 }
 function runSignals(){
  const log=ui.tab==='Inquiry Technical Signal',s=settings[ui.tab];
  const selected=log?Scan.signals.map(([name])=>name):[...signalView.selected];
  const universe=log&&signalView.scope==='All stocks'?stocks:log&&signalView.scope==='Code'
   ?stocks.filter(stock=>stock.code===signalView.code.trim().toUpperCase()):candidates(s.universe);
  const {facts,options}=Scan.create(log?{...s,frame:'Daily'}:s),rows=[];
  if(!log||!signalView.until||signalView.until>='16:15'){
   for(const stock of universe){
    const f=facts(stock);
    if(!Scan.within(f,options))continue;
    for(const name of selected){
     if(Scan.metric(name,f,options)!==null)rows.push({f,name});
    }
   }
  }
  rows.sort((a,b)=>Math.abs(b.f.changed)-Math.abs(a.f.changed)||a.f.stock.code.localeCompare(b.f.stock.code));
  signalView.result={tab:ui.tab,rows};signalView.limit=40;render();
 }
 function screen(){
  let content;
  if(ui.tab==='Rule Screener')content=MAPSRuleScreener.view();
  else if(isSignalTab())content=signalScreen();
  else if(ui.busy)content='<section class="panel"><div class="empty" role="status">Loading…</div></section>';
  else if(ui.result)content=results();
  else if(ui.tab==='EZ Finder')content=`<div class="ez-layout">${ui.step===1?categoryList():presetList()}${savedList()}</div>`;
  else content=`<div class="ez-layout">${ui.tab==='Candle'?candlePage():graphicPage()}${savedList()}</div>`;
  return `${window.MAPSWidgets?.guideTabs()||''}<div class="content-page discovery-page" data-keep-scroll="screener-${ui.tab}">
   ${workspaceOrigin?button(icon('arrow-left')+' Back to workspace','discovery-workspace-return','discovery-workspace-back'):''}
   <div class="tabs discovery-tabs" role="tablist" aria-label="Stock search methods">${searchTabs.map(t=>`<button class="${ui.tab===t?'active':''}" role="tab" aria-selected="${ui.tab===t}" data-discovery-tab="${t}">${tabLabel(t)}</button>`).join('')}</div>
   ${content}<p class="page-note">Prototype screening uses sample price and volume histories.</p></div>`;
 }
 function run(){if(ui.busy||ui.tab==='Candle'&&!ui.sequence.length||ui.tab==='EZ Finder'&&ui.category===8&&!ui.conditions.length)return;const submitted=config();ui.busy=true;render();setTimeout(()=>{ui.busy=false;if(JSON.stringify(submitted)!==JSON.stringify(config())){render();return}ui.result=submitted;ui.savedId=null;render()},120)}
 function detail(code){const s=stock(code);modal(code,`<p>${esc(s.name)}</p><div class="modal-details">${detailLine('Last Price',money(s.price))}${detailLine('Volume',fmt(volume(s))+' lot')}</div>`,(ui.tab==='EZ Finder'?button(myWatch().includes(code)?'Remove from Watchlist':'Add to Watchlist','search-watch','',`data-code="${code}"`):'')+button('Continue to Stock Order','search-order','orange',`data-code="${code}"`))}
 function field(label,key,value){return `<div class="form-field"><label for="search-${key}">${label}</label><input id="search-${key}" type="number" min="0" step="1" value="${esc(value)}"></div>`}
 function select(label,key,values,s){return `<div class="form-field"><label for="search-${key}">${label}</label><select id="search-${key}">${values.map(v=>`<option ${s[key]===v?'selected':''}>${v}</option>`).join('')}</select></div>`}
 function settingsDialog(){
  const s=settings[ui.tab],ez=ui.tab==='EZ Finder',signal=isSignalTab();
  const numberSettings=`<div class="field-row">${field('Minimum price','priceMin',s.priceMin)}${field('Maximum price','priceMax',s.priceMax)}</div>
   <div class="field-row">${field('Minimum volume (lot)','volumeMin',s.volumeMin)}${field('Maximum volume (lot)','volumeMax',s.volumeMax)}</div>
   ${field('Minimum previous bar volume (lot)','priorVolume',s.priorVolume)}`;
  const advanced=`<div class="field-row">${field('Short MA period','shortPeriod',s.shortPeriod)}${field('Long MA period','longPeriod',s.longPeriod)}</div>
   <div class="field-row">${select('Moving average type','maType',['Simple','Exponential'],s)}${field('Breakout lookback','breakoutPeriod',s.breakoutPeriod)}</div>
   <div class="field-row">${select('Base volume','volumePeriod',[3,5,12,20,60],s)}${select('Average volume calculation','includeCurrentVolume',['Exclude current bar','Include current bar'],s)}</div>
   ${field('Minimum volume change (%)','threshold',s.threshold)}`;
  const stockFields=ez?`${select('Disparity period','period',[5,10,20,50,60],s)}<div class="field-row">${field('Minimum disparity (%)','disparityMin',s.disparityMin)}${field('Maximum disparity (%)','disparityMax',s.disparityMax)}</div>
   <div class="field-row">${field('MA support minimum (%)','supportMin',s.supportMin)}${field('MA support maximum (%)','supportMax',s.supportMax)}</div>
   <label class="form-field">Broker for dealer screens<select id="search-broker">${MAPSHub.brokers.map(b=>`<option value="${b.code}" ${b.code===s.broker?'selected':''}>${b.code} · ${esc(b.name)}</option>`).join('')}</select></label>`:'';
  const candleFields=ui.tab==='Candle'?select('Wick / tail rule','tailRule',['Apply tail','Ignore tail length','Ignore tails'],s)+select('Candle direction','ignoreDirection',['Match candle direction','Ignore candle direction'],s):'';
  const graphFields=ui.tab==='Graphic'?select('Minimum similarity (%)','similarity',[50,60,70,80,90],s):'';
  modal(tabLabel(ui.tab)+' settings',`${numberSettings}${ez||signal?advanced:''}${stockFields}${candleFields}${graphFields}
   <p id="search-settings-error" class="ticket-error" role="alert"></p>`,button('Cancel','close','')+button('Apply settings','search-settings-apply','orange'),true);
 }
 function paintEditor(){const c=candleDraft;if(!c)return;const y=n=>290-n*2.6,color=c.close>=c.open?'var(--up)':'var(--down)';overlay.querySelector('#candle-editor').innerHTML=`${[30,95,160,225,290].map(y=>`<line x1="20" x2="300" y1="${y}" y2="${y}" stroke="var(--grid)"/>`).join('')}<line x1="160" x2="160" y1="${y(c.high)}" y2="${y(c.low)}" stroke="${color}" stroke-width="3"/><rect x="140" y="${Math.min(y(c.open),y(c.close))}" width="40" height="${Math.max(3,Math.abs(c.open-c.close)*2.6)}" fill="${color}"/>${['high','open','close','low'].map((key,i)=>`<g data-ohlc-handle="${key}" tabindex="0" role="slider" aria-label="${key}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${c[key]}"><line x1="160" x2="${i%2?250:70}" y1="${y(c[key])}" y2="${y(c[key])}" stroke="var(--secondary)"/><circle cx="${i%2?250:70}" cy="${y(c[key])}" r="11" fill="var(--orange)"/><text x="${i%2?270:24}" y="${y(c[key])+4}" fill="var(--text)" font-size="12">${key[0].toUpperCase()}</text></g>`).join('')}`;for(const key of ['high','open','close','low'])overlay.querySelector('#ohlc-'+key).value=c[key]}
 function level(key,value){const c=candleDraft,v=Math.max(0,Math.min(100,Math.round(value)));if(key==='high')c.high=Math.max(v,c.open,c.close,c.low);else if(key==='low')c.low=Math.min(v,c.open,c.close,c.high);else c[key]=Math.max(c.low,Math.min(c.high,v));paintEditor()}
 function editor(index){candleIndex=Math.min(index,ui.sequence.length);candleDraft={...(ui.sequence[candleIndex]||{name:'Custom candle',high:88,open:47,close:57,low:12})};modal((ui.sequence[candleIndex]?'Edit':'Draw')+' candle '+(candleIndex+1),`<p class="tiny muted">Drag H, O, C or L, use arrow keys, or enter levels below.</p><svg id="candle-editor" viewBox="0 0 320 320" aria-label="Candle High Open Close Low editor"></svg><div class="ohlc-inputs">${['high','open','close','low'].map(key=>`<div class="form-field"><label for="ohlc-${key}">${key}</label><input id="ohlc-${key}" type="number" min="0" max="100" data-ohlc-input="${key}"></div>`).join('')}</div>`,button('Cancel','close','')+(ui.sequence[candleIndex]?button('Remove candle','candle-remove','danger'):'')+button('Save candle','candle-save','orange'));paintEditor()}
 const drawnPoints=()=>graphicDraft.map((y,i)=>[5+i*132/7,y].join(",")).join(" ");
 Object.assign(actions,{
  'graphic-draw'(){
   const shape=chartPattern().points.split(' ').map(pair=>pair.split(',').map(Number));
   graphicDraft=Array.from({length:8},(_,i)=>{
    const x=5+i*132/7,index=shape.findIndex(p=>p[0]>=x);
    if(index<=0)return shape[index===0?0:shape.length-1][1];
    const [a,b]=[shape[index-1],shape[index]];
    return Math.round(a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]));
   });
   modal('Draw pattern',`<svg class="graphic-draw-plot" data-graphic-draw viewBox="0 0 142 82" aria-label="Pattern drawing preview"><polyline points="${drawnPoints()}" fill="none" stroke="var(--orange)" stroke-width="2.5"/></svg>
    <p class="tiny muted">Drag over the plot or adjust the levels with the keyboard.</p><div class="graphic-draw-levels">${graphicDraft.map((y,i)=>`<label>Point ${i+1}<input type="range" min="6" max="76" data-graphic-point="${i}" value="${y}"></label>`).join('')}</div>`,
    button('Cancel','close','')+button('Use pattern','graphic-use-shape','orange'),true);
  },
  'graphic-use-shape'(){
   ui.customShape={name:'Custom pattern',points:drawnPoints()};
   invalidate();closeModal();render();
  },
  'discovery-workspace-return'(){if(workspaceOrigin)MAPSWidgets.returnToDiscoveryWidget(workspaceOrigin)},
  'search-run':run,'search-settings':settingsDialog,'search-back'(){invalidate();ui.step=ui.tab==='EZ Finder'?2:1;render()},'ez-home'(){invalidate();ui.step=1;render()},
  'candle-clear'(){ui.sequence=[];ui.selectedPatterns=[];invalidate();render()},
  'candle-save'(){if(candleIndex>=5)return;ui.sequence[candleIndex]={...candleDraft};invalidate();closeModal();render()},
  'candle-remove'(){ui.sequence.splice(candleIndex,1);ui.selectedPatterns=ui.selectedPatterns.filter(name=>ui.sequence.some(c=>c.pattern===name));invalidate();closeModal();render()},
  'search-settings-apply'(){
   const next={...settings[ui.tab]};
   for(const key of Object.keys(next)){
    const input=overlay.querySelector('#search-'+key);
    if(input)next[key]=typeof next[key]==='number'?Number(input.value):input.value;
   }
   const badNumbers=Object.values(next).some(value=>typeof value==='number'&&(!Number.isSafeInteger(value)||value<0));
   const badRanges=next.priceMin>next.priceMax||next.volumeMin>next.volumeMax||next.disparityMin>next.disparityMax||next.supportMin>next.supportMax;
   const badPeriods=next.shortPeriod<1||next.shortPeriod>=next.longPeriod||next.longPeriod>200||next.breakoutPeriod<2||next.breakoutPeriod>250;
   if(badNumbers||badRanges||badPeriods){
    const error=overlay.querySelector('#search-settings-error');
    error.textContent='Use whole numbers, keep minimums below maximums, and set the short MA below the long MA (1–200). Breakout lookback is 2–250.';
    error.classList.add('visible');return;
   }
   settings[ui.tab]=next;invalidate();signalView.result=null;closeModal();render();
  },
  'search-save'(){
   if(ui.savedId){toast('Already saved.');return}
   pendingSave=structuredClone(ui.result||config());
   const label=ui.tab==='EZ Finder'?'Save Analysis':'Save pattern';
   modal(label,`<div class="form-field"><label for="analysis-name">${ui.tab==='EZ Finder'?'Analysis name':'Pattern name'}</label><input id="analysis-name" maxlength="80" value="${esc(resultName(pendingSave))}"></div>`,button('Cancel','close','')+button(label,'search-save-confirm','orange'));
  },
  'search-save-confirm'(){
   const name=overlay.querySelector('#analysis-name').value.trim();
   if(!name||!pendingSave)return;
   const entry={id:crypto.randomUUID(),name,config:pendingSave};
   saved.push(entry);
   if(!persist()){saved.pop();return}
   ui.savedId=entry.id;pendingSave=null;closeModal();render();
  },
  'search-watch'(b){const code=b.dataset.code,previous=[...watch];if(window.MAPSWatchlists){MAPSWatchlists.toggle(MAPSWatchlists.DEFAULT,code);detail(code);return}watch=watch.includes(code)?watch.filter(c=>c!==code):[...watch,code];try{localStorage.setItem('maps-watch-codes',JSON.stringify(watch));detail(code)}catch{watch=previous;toast('Watchlist could not be saved.')}},
  'search-order'(b){MAPSPortfolio.open(b.dataset.code,'Buy')}
 });
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.discoveryTab){const tile=b.closest('[data-widget-id]');if(tile){workspaceOrigin=MAPSWidgets.discoveryOrigin(tile.dataset.widgetId);state.page='screener'}ui.tab=d.discoveryTab;ui.step=1;invalidate();render()}else if(d.ezCategory!==undefined){ui.category=Number(d.ezCategory);ui.preset=0;ui.step=2;invalidate();render()}else if(d.ezPreset!==undefined){ui.preset=Number(d.ezPreset);run()}else if(d.ezLogic){ui.logic=d.ezLogic;invalidate();render()}else if(d.graphicPattern){ui.pattern=d.graphicPattern;ui.customShape=null;invalidate();render()}else if(d.candleSlot!==undefined)editor(Number(d.candleSlot));
  else if(d.candlePattern){const p=candles.find(p=>p.name===d.candlePattern);if(ui.selectedPatterns.includes(p.name)){ui.sequence=ui.sequence.filter(c=>c.pattern!==p.name);ui.selectedPatterns=ui.selectedPatterns.filter(n=>n!==p.name)}else{const sequence=fromPattern(p);if(ui.sequence.length+sequence.length>5){toast('Maximum five candles. Remove a candle before adding another.');return}ui.sequence.push(...sequence);ui.selectedPatterns.push(p.name)}invalidate();render()}
  else if(d.searchFrame){settings[ui.tab].frame=d.searchFrame;invalidate();signalView.result=null;render()}
  else if(d.signalAll){signalView.selected=new Set(d.signalAll==='on'?Scan.signals.map(([name])=>name):[]);signalView.result=null;render()}
  else if(d.signalRun!==undefined)runSignals();
  else if(d.signalMore!==undefined){signalView.limit+=40;MAPSHub.rerender()}
  else if(d.discoveryStock)detail(d.discoveryStock);
  else if(d.analysisOpen){
   const entry=saved.find(s=>s.id===d.analysisOpen);if(!entry)return;
   const c={...defaults(),...structuredClone(entry.config)};
   if(!settings[c.tab])return;
   ui={...ui,...c,result:c.tab==='EZ Finder'?c:null,savedId:entry.id};
   settings[c.tab]=Object.fromEntries(Object.keys(defaults()).map(key=>[key,c[key]]));
   renderedScan=null;render();
  }
  else if(d.analysisRemove){const previous=saved;saved=saved.filter(s=>s.id!==d.analysisRemove);if(!persist()){saved=previous;return}if(ui.savedId===d.analysisRemove)ui.savedId=null;render()}
 });
 document.addEventListener('change',e=>{const el=e.target;
  if(el.hasAttribute('data-graphic-match')){ui.previewMatch=el.value;MAPSHub.rerender();document.querySelector('[data-graphic-match]')?.focus({preventScroll:true});return;}
  if(el.matches('[data-search-universe],[data-discovery-date],[data-graphic-similarity]')){
   const key=el.hasAttribute('data-search-universe')?'universe':el.hasAttribute('data-discovery-date')?'baseDate':'similarity';
   settings[ui.tab][key]=key==='similarity'?Number(el.value):el.value;invalidate();signalView.result=null;render();return;
  }
  if(el.hasAttribute('data-signal-condition')){
   if(el.checked)signalView.selected.add(el.dataset.signalCondition);else signalView.selected.delete(el.dataset.signalCondition);
   signalView.result=null;render();return;
  }
  if(el.matches('[data-signal-scope],[data-signal-code],[data-signal-until]')){
   const key=el.hasAttribute('data-signal-scope')?'scope':el.hasAttribute('data-signal-code')?'code':'until';
   signalView[key]=el.value;signalView.result=null;if(key==='scope')render();else document.querySelector('.signal-results')?.remove();return;
  }
 if(el.dataset.customCondition!==undefined){const i=Number(el.dataset.customCondition);ui.conditions=el.checked?[...ui.conditions,i]:ui.conditions.filter(n=>n!==i);invalidate();render()}if(el.id==='result-preset'){ui.preset=Number(el.value);run()}if(el.id==='graphic-lookback'){settings.Graphic.lookback=Number(el.value);invalidate();render()}if(el.dataset.ohlcInput)level(el.dataset.ohlcInput,Number(el.value))});
 document.addEventListener('input',e=>{
  const input=e.target;
  if(input.hasAttribute('data-graphic-point')){
   graphicDraft[Number(input.dataset.graphicPoint)]=Number(input.value);
   overlay.querySelector('[data-graphic-draw] polyline').setAttribute('points',drawnPoints());
  }
  if(input.hasAttribute('data-discovery-result-query')){
   const query=input.value.trim().toLowerCase();
   input.closest('.discovery-results').querySelectorAll('[data-discovery-search-text]').forEach(row=>row.hidden=!row.dataset.discoverySearchText.includes(query));
  }
 });
 document.addEventListener('pointerdown',e=>{
  const svg=e.target.closest('[data-graphic-draw]');
  if(!svg||e.button!==0)return;
  const update=event=>{
   const box=svg.getBoundingClientRect(),index=Math.min(7,Math.max(0,Math.round((event.clientX-box.left)/box.width*7)));
   const y=Math.min(76,Math.max(6,Math.round((event.clientY-box.top)/box.height*82)));
   graphicDraft[index]=y;
   overlay.querySelector(`[data-graphic-point="${index}"]`).value=y;
   svg.querySelector('polyline').setAttribute('points',drawnPoints());
  };
  svg.setPointerCapture(e.pointerId);
  svg.onpointermove=update;
  svg.onlostpointercapture=()=>{svg.onpointermove=null};
  update(e);
 });
 document.addEventListener('pointerdown',e=>{const handle=e.target.closest('[data-ohlc-handle]');if(!handle)return;const svg=handle.closest('svg'),key=handle.dataset.ohlcHandle;svg.setPointerCapture(e.pointerId);e.preventDefault();const move=event=>{const r=svg.getBoundingClientRect();level(key,(290-(event.clientY-r.top)*320/r.height)/2.6)},stop=()=>{svg.removeEventListener('pointermove',move);svg.removeEventListener('pointerup',stop);svg.removeEventListener('pointercancel',stop)};svg.addEventListener('pointermove',move);svg.addEventListener('pointerup',stop);svg.addEventListener('pointercancel',stop)});
 document.addEventListener('keydown',e=>{const h=e.target.closest('[data-ohlc-handle]');if(!h||!['ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const key=h.dataset.ohlcHandle;level(key,candleDraft[key]+(e.key==='ArrowUp'?1:-1));overlay.querySelector(`[data-ohlc-handle="${key}"]`).focus()});
 window.MAPSDiscovery={screen,filter,tabLabel,technical:MAPSTechnical.technical,metrics:MAPSTechnical.metrics,watchCodes:()=>myWatch()};
})();
