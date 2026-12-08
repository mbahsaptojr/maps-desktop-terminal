'use strict';
/*
 * Screener: EZ-Finder, Candle, Pattern, Signal, Tech Signal and Saved Screens.
 * Terminal layout: tabs -> toolbar -> criteria panel + results table -> status bar.
 * Results load automatically (debounced); Candle search is the one explicit Search.
 */
(()=>{
 const {categories,candles,graphics}=MAPSDiscoveryData,Scan=MAPSDiscoveryScan;
 const KEY='maps-screener-v1',LIMIT=20,DEBOUNCE=400;
 const TABS=[['EZ Finder','EZ-Finder','ez'],['Candle','Candle','candle'],['Graphic','Pattern','graphic'],['Signal Search','Signal','signal'],['Inquiry Technical Signal','Tech Signal','tech']];
 const KEYS=Object.fromEntries(TABS.map(([id,,key])=>[id,key]));
 const TYPE_NAMES={ez:'EZ-Finder',candle:'Candle',graphic:'Pattern',signal:'Signal',tech:'Tech Signal'};
 const TYPE_COLORS={ez:'var(--orange)',candle:'#4da3ff',graphic:'#a98bf0',signal:'var(--up)',tech:'#d9b54a'};
 const GROUP_COLORS={'Moving Average Analysis':'#f7782a','Time Period':'#4da3ff','Technical Indicators':'#a98bf0','Price Analysis':'#3dba7e','Volume Analysis':'#d9b54a'};
 const FRAMES=['Daily','Weekly','Monthly'],FRAME_CODE={Daily:'D',Weekly:'W',Monthly:'M'};
 const CANDLE_PATTERNS=['Hammer','Inverted Hammer','Long-Legged Doji','Bullish Marubozu','Three White Soldiers','Three Black Crows','Doji','Bullish Harami','Bearish Harami','Bullish Engulfing','Bearish Engulfing','Morning Star','Evening Star','Three Inside Up']
  .map(name=>candles.find(p=>p.name===name)).filter(Boolean);
 const FIRST_BATCH='09:15',LAST_BATCH='16:15';
 const engine=()=>({priceMin:0,priceMax:99999999,volumeMin:0,volumeMax:999999999,priorVolume:0,disparityMin:50,disparityMax:200,period:20,
  tailRule:'Apply tail',shortPeriod:5,longPeriod:20,maType:'Simple',volumePeriod:20,includeCurrentVolume:'Exclude current bar',threshold:20,
  breakoutPeriod:20,supportMin:100,supportMax:105,broker:'YP',ignoreDirection:false});
 const base=()=>({universe:'All stocks',frame:'Daily',baseDate:''});
 const signalNames=Scan.signals.map(([name])=>name);
 const fresh=()=>({
  ez:{...base(),logic:'AND',picked:[],open:0,query:''},
  candle:{...base(),sequence:[],selectedPatterns:[],slot:null},
  graphic:{...base(),pattern:null,lookback:20,similarity:60,query:''},
  signal:{...base(),picked:[]},
  tech:{...base(),scope:'Universe',code:'',until:LAST_BATCH,div:{Bullish:false,Bearish:false,Volume:false}},
 });
 const S=fresh();
 const ui={fresh:new Set(),justPicked:null,draft:null,tab:'EZ Finder',menu:false,menuQuery:'',editing:null,selectedRow:0,sort:{},searched:null,
  saved:{type:'All',folder:'',query:'',sort:'Last run',picked:new Set(),menu:null}};
 const results={};
 let workspaceOrigin=null;
 let store={items:[],folders:['Swing','Scalping','Long term']};
 try{const data=JSON.parse(localStorage.getItem(KEY)||'null');if(data&&Array.isArray(data.items)){store={items:data.items.filter(x=>x?.id&&KEYS[x.tab]!==undefined||TYPE_NAMES[x?.type]),folders:Array.isArray(data.folders)?data.folders:store.folders}}}catch{}
 let watch;try{watch=JSON.parse(localStorage.getItem('maps-watch-codes')||'null')}catch{}
 if(!Array.isArray(watch))watch=stocks.slice(0,8).map(s=>s.code);
 const myWatch=()=>window.MAPSWatchlists?MAPSWatchlists.codesFor(MAPSWatchlists.DEFAULT):watch;
 const tabLabel=tab=>({'EZ Finder':'EZ-Finder',Candle:'Candle',Graphic:'Pattern','Signal Search':'Signal','Inquiry Technical Signal':'Tech Signal',Saved:'Saved'}[tab]||tab);
 const key=()=>KEYS[ui.tab];
 const cfg=()=>S[key()];
 const hash=text=>Array.from(text).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7);
 const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(store));return true}catch{toast('Saved screens could not be stored. Browser storage is full or unavailable.');return false}};
 const nowClock=()=>new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit',timeZone:'Asia/Jakarta',hour12:false}).format(new Date());
 const calendar=()=>Scan.snapshots();
 const isoDate=iso=>iso.split('-').reverse().join('/');

 // ---------- universe ----------
 function candidates(ref){
  if(ref==='Watchlist')return stocks.filter(s=>myWatch().includes(s.code));
  if(!ref||ref==='All stocks')return stocks;
  return MAPSRuleScreener.universeList(ref);
 }
 const targetName=(ref='All stocks')=>ref==='Watchlist'?'My watchlist':ref.includes(':')?MAPSRuleScreener.universeLabel(ref):ref;
 function universeOptions(selected){
  const option=(value,label)=>`<option value="${esc(value)}" ${value===selected?'selected':''}>${esc(label)}</option>`;
  return option('All stocks','All stocks')+option('Watchlist','My watchlist')+Object.entries(MAPSRuleScreener.universeGroups())
   .map(([label,options])=>options.length?`<optgroup label="${label}">${options.map(([value,name])=>option(value,name)).join('')}</optgroup>`:'').join('');
 }

 const indexes=()=>MAPSRuleScreener.universeGroups().Index||[];
 const indexOptions=selected=>indexes().map(([value,name])=>`<option value="${esc(value)}" ${value===selected?'selected':''}>${esc(name)}</option>`).join('');
 const isStock=code=>stocks.some(s=>s.code===code);
 function suggestions(query){
  const q=query.trim().toUpperCase();if(!q)return [];
  return stocks.filter(s=>s.code.startsWith(q)).concat(stocks.filter(s=>!s.code.startsWith(q)&&(s.code.includes(q)||s.name.toUpperCase().includes(q)))).slice(0,8);
 }
 function showSuggestions(input){
  const box=document.getElementById('sc-ac');if(!box)return;
  const list=suggestions(input.value);
  box.innerHTML=list.map((s,i)=>`<button type="button" role="option" class="sc-ac-item ${i===0?'on':''}" data-signal-pick="${s.code}"><b>${s.code}</b><span>${esc(s.name)}</span></button>`).join('')||(input.value.trim()?'<p class="sc-hint pad">No listed stock matches.</p>':'');
  box.hidden=!input.value.trim();input.setAttribute('aria-expanded',String(!box.hidden));
 }
 function pickCode(code){S.tech.code=code;load('tech');paint();}
 // ---------- drawing helpers ----------
 const graphSvg=p=>`<svg viewBox="0 0 142 82" role="img" aria-label="${esc(p.name)} pattern"><polyline points="${p.points}" fill="none" stroke="var(--orange)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
 function candleSvg(c){
  const y=n=>100-n,color=c.close>=c.open?'var(--up)':'var(--down)';
  return `<svg viewBox="0 0 60 100" role="img" aria-label="${esc(c.name)} candle"><line x1="30" x2="30" y1="${y(c.high)}" y2="${y(c.low)}" stroke="${color}" stroke-width="4"/><rect x="16" y="${Math.min(y(c.open),y(c.close))}" width="28" height="${Math.max(4,Math.abs(c.open-c.close))}" fill="${color}"/></svg>`;
 }
 function fromPattern(p){return p.bars.map(([top,bottom,up,upper=10,lower=10])=>({name:p.name,pattern:p.name,high:Math.min(100,100-top+upper),low:Math.max(0,100-bottom-lower),open:up?100-bottom:100-top,close:up?100-top:100-bottom}))}
 const patternIcon=p=>`<span class="sc-mini">${fromPattern(p).map(candleSvg).join('')}</span>`;
 // Candles are stored on a 0-100 scale; the editor shows percent of the previous close (-10% to +10%).
 const toLevel=pct=>Math.max(0,Math.min(100,Math.round(50+pct*5)));
 const toPct=level=>Math.round((level-50)/5*10)/10;

 // ---------- computing results ----------
 const group=name=>Scan.signals.find(([n])=>n===name)?.[1]||'Technical Indicators';
 const signalDivision=name=>/Dead|Down|Below|Low|Bearish/.test(name)?'Bearish':/Volume/.test(name)?'Volume':'Bullish';
 const signalTime=(code,name)=>{const minutes=555+hash(code+name)%28*15;return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')};
 const row=(f,extra={})=>({f,code:f.stock.code,name:f.stock.name,last:f.bar.close,chg:f.changed,volume:f.bar.volume,value:f.rankValue,...extra});
 const summaryOf=(k,c)=>{
  const tf=c.frame,target=targetName(c.universe);
  if(k==='ez')return `${c.picked.length} preset${c.picked.length===1?'':'s'} · ${c.logic} · ${tf}`;
  if(k==='candle')return `${c.selectedPatterns.join(' + ')||c.sequence.length+' candles'} · searched ${nowClock()}`;
  if(k==='graphic')return `${c.pattern} · ${c.lookback} candles · sim ≥ ${c.similarity}%`;
  if(k==='signal')return `base date ${isoDate(c.baseDate||calendar().at(-1))} · ${tf} · ${target}`;
  return '';
 };
 function compute(k,c){
  const settings={...engine(),...c,frame:c.frame};
  const list=candidates(c.universe);
  if(k==='ez'){
   if(!c.picked.length)return {rows:[],empty:'ez-none'};
   const {facts,options}=Scan.create(settings),rows=[];
   for(const stock of list){
    const f=facts(stock);
    if(!f||!Scan.within(f,options))continue;
    const hits=c.picked.filter(name=>Scan.metric(name,f,options)!==null).length;
    if(!hits||c.logic==='AND'&&hits!==c.picked.length)continue;
    rows.push(row(f,{match:hits}));
   }
   return {rows};
  }
  if(k==='candle'){
   if(!c.sequence.length)return {rows:[],empty:'candle-none'};
   const rows=Scan.scan({...settings,tab:'Candle',sequence:c.sequence},list)
    .map(({f})=>row(f,{match:70+hash(f.stock.code+c.sequence.length+c.frame)%30}));
   return {rows};
  }
  if(k==='graphic'){
   if(!c.pattern)return {rows:[],empty:'graphic-none'};
   const shape=graphics.find(g=>g.name===c.pattern)||graphics[0];
   const rows=Scan.scan({...settings,tab:'Graphic',shape,lookback:c.lookback,similarity:c.similarity},list).map(({f,score})=>row(f,{sim:score}));
   return {rows,window:windowOf(c)};
  }
  if(k==='signal'){
   if(!c.picked.length)return {rows:[],empty:'signal-none'};
   const {facts,options}=Scan.create(settings),rows=[];
   for(const stock of list){
    const f=facts(stock);
    if(!f||!Scan.within(f,options))continue;
    const hits=c.picked.filter(name=>Scan.metric(name,f,options)!==null);
    if(hits.length)rows.push(row(f,{signals:hits,count:hits.length}));
   }
   return {rows};
  }
  return computeTech(c,settings);
 }
 function windowOf(c){
  const days=calendar(),end=c.baseDate?days.findLastIndex(day=>day<=c.baseDate):days.length-1;
  const step={Daily:1,Weekly:5,Monthly:21}[c.frame]||1,start=days[Math.max(0,end-c.lookback*step+1)];
  const fmtDay=iso=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(iso));
  return `${fmtDay(start)} – ${new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(days[end]))} (${c.lookback} candles)`;
 }
 const prevTradingDay=iso=>calendar().findLast(day=>day<iso);
 function techState(c){
  const days=calendar(),date=c.baseDate||days.at(-1);
  if(c.scope==='Code'&&!isStock(c.code.trim().toUpperCase()))return {kind:'wait'};
  if(date>days.at(-1)||date<days[0]||!days.includes(date))return {kind:'closed',date};
  if(date===days.at(-1)&&c.until<FIRST_BATCH)return {kind:'early',date};
  return null;
 }
 function computeTech(c,settings){
  if(!Object.values(c.div).some(Boolean))return {rows:[],empty:'tech-none'};
  const block=techState(c);
  if(block)return {rows:[],state:block};
  const date=c.baseDate||calendar().at(-1);
  const list=c.scope==='All stocks'?stocks:c.scope==='Code'?stocks.filter(s=>s.code===c.code.trim().toUpperCase()):candidates(c.universe);
  const {facts,options}=Scan.create({...settings,frame:'Daily',baseDate:date}),rows=[];
  for(const stock of list){
   const f=facts(stock);
   if(!f||!Scan.within(f,options))continue;
   for(const name of signalNames){
    if(Scan.metric(name,f,options)===null)continue;
    const division=signalDivision(name),time=signalTime(stock.code,name);
    if(!c.div[division]||time>c.until)continue;
    rows.push(row(f,{division,date:f.date,time,signal:name}));
   }
  }
  if(!rows.length)return {rows,state:{kind:'none',date}};
  return {rows};
 }
 // A search that finds nothing still shows sample rows, so every screen demonstrates its result layout.
 function withSamples(k,c,run){
  if(run.empty||run.rows?.length||run.state&&run.state.kind!=='none')return run;
  const date=c.baseDate||calendar().at(-1);
  const list=k==='tech'?(c.scope==='All stocks'?stocks:c.scope==='Code'?stocks.filter(s=>s.code===c.code.trim().toUpperCase()):candidates(c.universe)):candidates(c.universe);
  const {facts}=Scan.create({...engine(),...c,frame:k==='tech'?'Daily':c.frame,baseDate:k==='tech'?date:c.baseDate});
  const seed=JSON.stringify(c),picked=[...list].sort((a,b)=>hash(a.code+seed)-hash(b.code+seed)).slice(0,k==='tech'?6:8+hash(seed)%8);
  const divisions=Object.keys(c.div||{}).filter(d=>c.div[d]);
  const rows=[];
  for(const stock of picked){
   const f=facts(stock),h=hash(stock.code+seed);
   if(!f)continue;
   if(k==='ez')rows.push(row(f,{match:c.picked.length}));
   else if(k==='candle')rows.push(row(f,{match:72+h%27}));
   else if(k==='graphic')rows.push(row(f,{sim:Math.min(99,c.similarity+h%Math.max(1,100-c.similarity))}));
   else if(k==='signal'){const n=1+h%Math.min(3,c.picked.length);rows.push(row(f,{signals:c.picked.slice(h%c.picked.length).concat(c.picked).slice(0,n),count:n}))}
   else{const names=signalNames.filter(n=>divisions.includes(signalDivision(n)));for(let i=0;i<1+h%2&&names.length;i++){const name=names[(h+i*7)%names.length],time=signalTime(stock.code,name)<=c.until?signalTime(stock.code,name):FIRST_BATCH;rows.push(row(f,{division:signalDivision(name),date:f.date,time,signal:name}))}}
  }
  return rows.length?{rows,sample:true}:run;
 }
 function load(k=key(),explicit=false){
  const c=S[k];
  if(k==='candle'&&!explicit)return results[k];
  const run=withSamples(k,c,compute(k,c));
  results[k]={...run,summary:summaryOf(k,c),at:nowClock(),total:candidates(c.universe).length,config:structuredClone(c)};
  ui.selectedRow=0;
  return results[k];
 }

 // ---------- sorting & columns ----------
 const COLS={
  ez:[['#','',''],['Ticker','code','l'],['Name','name','l'],['Last','last','n'],['Chg%','chg','n'],['Volume','volume','n'],['Value','value','n']],
  candle:[['#','',''],['Ticker','code','l'],['Name','name','l'],['Last','last','n'],['Chg%','chg','n'],['Value','value','n'],['Match','match','n']],
  graphic:[['#','',''],['Ticker','code','l'],['Name','name','l'],['Last','last','n'],['Chg%','chg','n'],['Similarity','sim','n']],
  signal:[['#','',''],['Ticker','code','l'],['Name','name','l'],['Last','last','n'],['Chg%','chg','n'],['Value','value','n'],['Active signals','count','l']],
  tech:[['Division','division','l'],['Date','date','l'],['Time','time','l'],['Signal','signal','l'],['Code','code','l'],['Name','name','l'],['Last','last','n'],['Change','chg','n'],['Volume','volume','n']],
 };
 const DEFAULT_SORT={ez:['value',-1],candle:['match',-1],graphic:['sim',-1],signal:['count',-1],tech:['chg',-1]};
 const sortOf=k=>ui.sort[k]||DEFAULT_SORT[k];
 function sorted(k,rows){
  const [field,dir]=sortOf(k);
  const get=r=>field==='chg'&&k==='tech'?Math.abs(r.chg):r[field];
  return [...rows].sort((a,b)=>{
   const x=get(a),y=get(b);
   const order=typeof x==='string'?x.localeCompare(y):(x-y);
   return order*dir||a.code.localeCompare(b.code)||String(a.signal).localeCompare(String(b.signal));
  });
 }
 const sortLabel=k=>COLS[k].find(col=>col[1]===sortOf(k)[0])?.[0]||'';

 // ---------- markup ----------
 const periodSeg=c=>`<div class="sc-seg" role="group" aria-label="Search timeframe">${FRAMES.map(f=>`<button type="button" class="${c.frame===f?'on':''}" aria-pressed="${c.frame===f}" data-search-frame="${f}">${f}</button>`).join('')}</div>`;
 const targetSel=c=>`<label class="sc-lab" for="sc-target">Target</label><select id="sc-target" class="sc-ctl" data-search-universe aria-label="Target">${universeOptions(c.universe)}</select>`;
 const saveBtn=()=>`<button type="button" class="sc-btn" data-action="search-save">${icon('bookmark')}${ui.editing?'Update':'Save'} <kbd>Ctrl+S</kbd></button>`;
 function toolbar(){
  const k=key(),c=cfg();
  let left='',right='';
  if(k==='ez'){left=`${periodSeg(c)}<span class="sc-lab">Logic</span><div class="sc-seg" role="group" aria-label="Condition logic">${['AND','OR'].map(l=>`<button type="button" class="${c.logic===l?'soft':''}" aria-pressed="${c.logic===l}" data-ez-logic="${l}">${l}</button>`).join('')}</div>`;
   right=`<button type="button" class="sc-btn" data-action="ez-watchlist" ${results.ez?.rows?.length?'':'disabled'}>+ Watchlist</button>`}
  if(k==='candle')left=`${periodSeg(c)}`;
  if(k==='graphic')left=`${periodSeg(c)}<label class="sc-lab" for="sc-lookback">Lookback</label><select id="sc-lookback" class="sc-ctl" data-graphic-lookback>${[10,20,30,60].map(n=>`<option ${c.lookback===n?'selected':''}>${n}</option>`).join('')}</select>
   <label class="sc-lab" for="sc-sim">Min. similarity</label><select id="sc-sim" class="sc-ctl" data-graphic-similarity>${[50,60,70,80,90].map(n=>`<option value="${n}" ${c.similarity===n?'selected':''}>${n}%</option>`).join('')}</select>`;
  const days=calendar();
  if(k==='signal')left=`<label class="sc-lab" for="sc-date">Base date</label><input id="sc-date" type="date" class="sc-ctl" data-discovery-date min="${days[0]}" max="${days.at(-1)}" value="${esc(c.baseDate||days.at(-1))}">${periodSeg(c)}`;
  if(k==='tech'){
   if(c.scope==='Universe'&&!indexes().some(([v])=>v===c.universe))c.universe=indexes()[0]?.[0]||c.universe;
   left=`<span class="sc-lab">1 · Search in</span><div class="sc-seg" role="group" aria-label="Search in">${['All stocks','Code','Universe'].map(v=>`<button type="button" class="${c.scope===v?'on':''}" aria-pressed="${c.scope===v}" data-signal-scope="${v}">${v}</button>`).join('')}</div>
    ${c.scope==='Code'?`<label class="sc-lab" for="sc-code">Stock code</label><span class="sc-ac-wrap"><input id="sc-code" class="sc-ctl sc-code" data-signal-code placeholder="e.g. ANTM" maxlength="12" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="sc-ac" aria-expanded="false" value="${esc(c.code)}"><div id="sc-ac" class="sc-ac" role="listbox" hidden></div></span>`:''}
    ${c.scope==='Universe'?`<label class="sc-lab" for="sc-target">Index</label><select id="sc-target" class="sc-ctl" data-search-universe aria-label="Target">${indexOptions(c.universe)}</select>`:''}
    <span class="sc-lab">2 · Signal type</span>${['Bullish','Bearish','Volume'].map(d=>`<button type="button" class="sc-chip ${d.toLowerCase()} ${c.div[d]?'on':''}" aria-pressed="${c.div[d]}" data-signal-division="${d}">${c.div[d]?'✓ ':''}${d}</button>`).join('')}
    <label class="sc-lab" for="sc-date">3 · Date</label><input id="sc-date" type="date" class="sc-ctl" data-discovery-date min="${days[0]}" value="${esc(c.baseDate||days.at(-1))}">
    <label class="sc-lab" for="sc-until">Until (WIB)</label><input id="sc-until" type="time" class="sc-ctl" data-signal-until value="${esc(c.until)}">`;
  }
  return `<div class="sc-toolbar" role="toolbar" aria-label="Screener filters">${left}<span class="sc-grow"></span>${right}${saveBtn()}</div>`;
 }
 function ezLeft(){
  const c=S.ez,q=c.query.trim().toLowerCase();
  const rows=categories.map((cat,i)=>{
   if(i===8)return '';
   const presets=cat[3].map((p,j)=>[p,j]).filter(([p])=>!q||p[0].toLowerCase().includes(q)||cat[0].toLowerCase().includes(q));
   if(q&&!presets.length)return '';
   const active=cat[3].filter(p=>c.picked.includes(p[0])).length,open=q?true:c.open===i;
   return `<div class="sc-cat"><button type="button" class="sc-cat-head ${open?'open':''}" aria-expanded="${open}" data-ez-category="${i}"><span>${open?'▾':'▸'} ${esc(cat[0])}</span><span>${active?active+'/':''}${cat[3].length}</span></button>
    ${open?presets.map(([p])=>`<label class="sc-check ${c.picked.includes(p[0])?'on':''}" title="${esc(p[1])}"><input type="checkbox" data-ez-preset="${esc(p[0])}" ${c.picked.includes(p[0])?'checked':''}>${esc(p[0])}</label>`).join(''):''}</div>`;
  }).join('');
  return `<div class="sc-search"><label for="sc-preset-q">Search preset</label><input id="sc-preset-q" data-ez-query placeholder="/  MA, gap, foreign…" value="${esc(c.query)}" autocomplete="off"></div>
   <div class="sc-scroll">${rows||'<p class="sc-hint pad">No presets match.</p>'}</div>
   <div class="sc-active"><div class="sc-hint">Active conditions (${c.picked.length}) · ${c.logic}</div><div class="sc-chips">${c.picked.map(name=>`<span class="sc-tag">${esc(name)}<button type="button" aria-label="Remove ${esc(name)}" data-ez-remove="${esc(name)}">✕</button></span>`).join('')||'<span class="sc-hint">Tick presets to build a screen.</span>'}</div></div>`;
 }
 const QUICK={Bullish:{open:35,close:70,high:80,low:28},Bearish:{open:70,close:35,high:77,low:25},Doji:{open:51,close:50,high:78,low:22},Hammer:{open:62,close:72,high:75,low:20},'Shooting star':{open:38,close:30,high:82,low:27}};
 const DY=v=>188-v*1.76;
 function draftSvg(d){
  const up=d.close>=d.open,color=up?'var(--up)':'var(--down)',top=Math.min(DY(d.open),DY(d.close)),h=Math.max(3,Math.abs(DY(d.open)-DY(d.close)));
  const handle=(f,x,label)=>`<g class="sc-h" data-field="${f}"><line x1="20" x2="140" y1="${DY(d[f])}" y2="${DY(d[f])}" class="sc-guide"/><circle cx="${x}" cy="${DY(d[f])}" r="7"/><text x="${x}" y="${DY(d[f])+3.5}">${label}</text></g>`;
  return `<svg id="sc-draw-svg" class="sc-draw-svg" viewBox="0 0 160 200" role="img" aria-label="Candle drawing area. Drag the H, O, C and L handles.">
   <line x1="10" x2="150" y1="${DY(50)}" y2="${DY(50)}" class="sc-zero"/><text x="152" y="${DY(50)+3}" class="sc-axis">0%</text>
   <line x1="80" x2="80" y1="${DY(d.high)}" y2="${DY(d.low)}" stroke="${color}" stroke-width="3"/><rect x="62" y="${top}" width="36" height="${h}" fill="${color}" rx="2"/>
   ${handle('high',80,'H')}${handle('low',80,'L')}${handle('open',36,'O')}${handle('close',124,'C')}</svg>`;
 }
 const fixDraft=(d,f)=>{for(const k of ['open','high','low','close'])d[k]=Math.max(0,Math.min(100,Math.round(d[k])));if(f==='high')d.high=Math.max(d.high,d.open,d.close);else if(f==='low')d.low=Math.min(d.low,d.open,d.close);else{d.high=Math.max(d.high,d.open,d.close);d.low=Math.min(d.low,d.open,d.close)}return d};
 function refreshDraft(){
  const svg=document.getElementById('sc-draw-svg');if(svg)svg.outerHTML=draftSvg(ui.draft);
  for(const el of document.querySelectorAll('[data-candle-level]'))if(el!==document.activeElement)el.value=toPct(ui.draft[el.dataset.candleLevel]);
 }
 let dragging=null;
 const levelAt=(svg,e)=>{const r=svg.getBoundingClientRect();return (188-(e.clientY-r.top)/r.height*200)/1.76};
 document.addEventListener('pointerdown',e=>{
  const svg=e.target.closest('#sc-draw-svg');if(!svg||!ui.draft)return;
  const v=levelAt(svg,e),hit=e.target.closest('.sc-h')?.dataset.field;
  dragging=hit||['high','low','open','close'].sort((a,b)=>Math.abs(ui.draft[a]-v)-Math.abs(ui.draft[b]-v))[0];
  e.preventDefault();
 });
 document.addEventListener('pointermove',e=>{
  if(!dragging||!ui.draft)return;const svg=document.getElementById('sc-draw-svg');if(!svg)return;
  ui.draft[dragging]=levelAt(svg,e);fixDraft(ui.draft,dragging);refreshDraft();
 });
 document.addEventListener('pointerup',()=>{dragging=null});
 function candleLeft(){
  const c=S.candle,n=c.sequence.length;
  const slot=i=>{const cd=c.sequence[i];return `<button type="button" class="sc-slot ${cd?'':'empty'} ${c.slot===i?'sel':''} ${ui.fresh.has(i)?'pop':''}" style="--d:${[...ui.fresh].indexOf(i)*70}ms" data-candle-slot="${i}" aria-label="${cd?'Edit candle':'Draw candle'} ${i+1}"><b>${i+1}</b>${cd?candleSvg(cd):'<span class="sc-plus">+</span>'}<small>${cd?esc(cd.name):i===n?'Draw':''}</small></button>`};
  const d=ui.draft,editing=d&&c.sequence[c.slot];
  const editor=d?`<div class="sc-draw" data-candle-editor><div class="sc-between"><h3>${editing?'Edit':'Draw'} candle ${c.slot+1}</h3><span class="sc-grow"></span><span class="sc-hint">Drag H · O · C · L</span></div>
   <div class="sc-draw-row">${draftSvg(d)}<div class="sc-draw-side"><div class="sc-hint">Quick shape</div><div class="sc-quick">${Object.keys(QUICK).map(q=>`<button type="button" class="sc-chip" data-candle-quick="${q}">${q}</button>`).join('')}</div>
   <div class="sc-ohlc">${['open','high','low','close'].map(f=>`<label>${f[0].toUpperCase()+f.slice(1)} %<input type="number" step="0.5" min="-10" max="10" data-candle-level="${f}" value="${toPct(d[f])}"></label>`).join('')}</div>
   <div class="sc-hint">% change from the previous close (−10% to +10%)</div></div></div>
   <div class="sc-draw-actions">${editing?'<button type="button" class="sc-btn small" data-action="candle-remove">Remove</button>':''}<span class="sc-grow"></span><button type="button" class="sc-btn small" data-action="candle-draw-cancel">Cancel</button><button type="button" class="sc-btn small primary" data-action="candle-draw-apply">${editing?'Update candle':'Add candle'}</button></div></div>`:'';
  return `<div class="sc-scroll pad"><div class="sc-between"><h3>Combined candle</h3><span class="sc-badge">${n}/5</span><span class="sc-grow"></span><button type="button" class="sc-link" data-action="candle-clear">✕ Clear</button></div>
   <div class="sc-slots">${[0,1,2,3,4].map(slot).join('')}</div>${editor}
   ${d?'':`<p class="sc-info">ⓘ Want your own shape? Click <b>+ Draw</b> to draw a candle by dragging its High, Open, Close and Low. Candles read left → right, oldest → latest.</p>`}
   <button type="button" class="sc-btn primary sc-search-btn" data-action="search-run" ${n&&!d?'':'disabled'}>${icon('search')}Search ${n} candle${n===1?'':'s'}</button>
   <div class="sc-between"><h3>Candle patterns · ${CANDLE_PATTERNS.length}</h3><span class="sc-hint">click = fill slot</span></div>
   <div class="sc-grid3">${CANDLE_PATTERNS.map(p=>`<button type="button" class="sc-pat ${c.selectedPatterns.includes(p.name)?'on':''} ${ui.justPicked===p.name?'pick':''}" aria-pressed="${c.selectedPatterns.includes(p.name)}" data-candle-pattern="${esc(p.name)}">${patternIcon(p)}<span>${esc(p.name)}</span></button>`).join('')}</div></div>`;
 }
 function graphicLeft(){
  const c=S.graphic,q=c.query.trim().toLowerCase(),list=graphics.filter(g=>!q||g.name.toLowerCase().includes(q));
  return `<div class="sc-search"><label for="sc-pattern-q">Search pattern</label><input id="sc-pattern-q" data-graphic-query placeholder="/  triangle, double…" value="${esc(c.query)}" autocomplete="off"></div>
   <div class="sc-scroll pad"><div class="sc-between"><h3>Pattern library · ${graphics.length}</h3></div><div class="sc-grid3">${list.map(g=>`<button type="button" class="sc-pat ${g.name===c.pattern?'on':''}" aria-pressed="${g.name===c.pattern}" data-graphic-pattern="${esc(g.name)}">${graphSvg(g)}<span>${esc(g.name)}</span></button>`).join('')}</div>
   <p class="sc-hint">Click a pattern = results load instantly</p></div>`;
 }
 function signalLeft(){
  const c=S.signal,groups=[...new Set(Scan.signals.map(([,g])=>g))];
  return `<div class="sc-sig-head"><b>Signal conditions</b> <span class="sc-count">${c.picked.length}/${signalNames.length}</span><span class="sc-grow"></span><button type="button" class="sc-btn small" data-signal-all="on">All on</button><button type="button" class="sc-btn small" data-signal-all="off">All off</button></div>
   <div class="sc-scroll">${groups.map(g=>{const names=Scan.signals.filter(([,gr])=>gr===g).map(([n])=>n);return `<div class="sc-cat"><div class="sc-cat-head static"><span>${esc(g)}</span><span>${names.filter(n=>c.picked.includes(n)).length}/${names.length}</span></div>
    ${names.map(n=>`<label class="sc-check ${c.picked.includes(n)?'on':''}"><input type="checkbox" data-signal-condition="${esc(n)}" ${c.picked.includes(n)?'checked':''}>${esc(n)}</label>`).join('')}</div>`}).join('')}</div>`;
 }
 const left=()=>({ez:ezLeft,candle:candleLeft,graphic:graphicLeft,signal:signalLeft}[key()]?.()||'');
 const sigChips=names=>names.map(n=>`<span class="sc-sig" style="--c:${GROUP_COLORS[group(n)]||'var(--orange)'}">${esc(n)}</span>`).join('');
 function cell(k,col,r,i){
  switch(col[1]){
   case '':return `<td class="mono dim">${i+1}</td>`;
   case 'code':return `<td class="tk">${r.code}</td>`;
   case 'name':return `<td>${esc(r.name)}</td>`;
   case 'last':return `<td class="n mono">${fmt(r.last)}</td>`;
   case 'chg':return `<td class="n mono ${MAPSHub.tone(r.chg)}">${k==='tech'?MAPSHub.signedPct(r.chg):MAPSHub.signedPct(r.chg)}</td>`;
   case 'volume':return `<td class="n mono">${k==='tech'?MAPSHub.compact(r.volume)+' lot':MAPSHub.compact(r.volume)}</td>`;
   case 'value':return `<td class="n mono">${MAPSHub.compact(r.value)}</td>`;
   case 'match':return `<td class="n mono">${r.match}%</td>`;
   case 'sim':return `<td class="n"><span class="sc-sim"><i style="width:${r.sim}%"></i></span><span class="mono">${r.sim}%</span></td>`;
   case 'count':return `<td><div class="sc-sigs">${sigChips(r.signals)}</div></td>`;
   case 'division':return `<td><span class="sc-div ${r.division.toLowerCase()}">${r.division}</span></td>`;
   case 'date':return `<td class="mono">${r.date}</td>`;
   case 'time':return `<td class="mono">${r.time}</td>`;
   case 'signal':return `<td>${esc(r.signal)}</td>`;
  }
  return '<td></td>';
 }
 function emptyState(state,c){
  state={...state,date:state.date||c.baseDate||calendar().at(-1)};
  const date=isoDate(state.date);
  const cards={
   wait:['search','Type a stock code to see its signals','Signals appear as soon as a valid code is entered, e.g. ANTM or BBCA. Codes are checked against the listed-stock master.',[['Focus stock code','sc-focus-code','primary']]],
   early:['clock',`Signals for today are not available yet`,`The first batch is generated after the market opens, at ${FIRST_BATCH} WIB, and refreshes every 15 minutes. This page loads it automatically.`,[[`Show ${isoDate(prevTradingDay(state.date)||state.date)} (last trading day)`,'sc-prev-day','primary'],['Notify me when ready','sc-notify','']]],
   none:['list-x',`No signals for ${c.scope==='Universe'?targetName(c.universe):c.scope==='Code'?c.code.toUpperCase():'all stocks'} on ${date}`,`Nothing matched the selected divisions until ${c.until} WIB. Try including more divisions or a wider target.`,[['Show all divisions','sc-all-divisions','primary'],['Switch target to IHSG','sc-target-ihsg','']]],
   closed:['calendar-x',`${date} is not a trading day`,'The exchange is closed on Saturdays, Sundays and holidays, so no signals are produced. The date picker greys out these days.',[[`Go to ${isoDate(prevTradingDay(state.date)||calendar().at(-1))}`,'sc-prev-day','primary']]],
  }[state.kind];
  return `<div class="sc-empty" role="status" data-sc-state="${state.kind}"><span class="sc-empty-icon">${icon(cards[0])}</span><strong>${esc(cards[1])}</strong><p>${esc(cards[2])}</p><div>${cards[3].map(([label,act,css])=>`<button type="button" class="sc-btn ${css}" data-sc="${act}">${esc(label)}</button>`).join('')}</div></div>`;
 }
 function resultsPanel(){
  const k=key(),c=cfg(),res=results[k];
  const head=(count,detail)=>`<div class="sc-rhead"><b>Results</b>${count!==null?`<span class="sc-match" data-sc-count>${count}</span>`:''}<span class="sc-dim">${esc(detail||'')}</span><span class="sc-grow"></span>
   ${res?.rows?.length?`<label class="sc-sort">Sort: <select data-sc-sort aria-label="Sort by">${COLS[k].filter(col=>col[1]&&col[1]!=='count'||col[1]==='count').filter(col=>col[1]).map(col=>`<option value="${col[1]}" ${sortOf(k)[0]===col[1]?'selected':''}>${col[0]==='Active signals'?'Most signals':col[0]}</option>`).join('')}</select></label>`:''}</div>`;
  if(!res){
   if(k==='candle')return head(null,'')+`<div class="sc-empty plain"><strong>Build a combination, then press Search</strong><p>Pick candle patterns or draw your own, up to five candles read left → right.</p></div>`;
   return head(null,'')+'<div class="sc-empty plain"><strong>Loading…</strong></div>';
  }
  if(res.state)return head(k==='tech'&&['none','closed'].includes(res.state.kind)?'0 signals':null,res.state.kind==='none'||res.state.kind==='closed'?techDetail(c):'')+emptyState(res.state,c);
  const prompts={'graphic-none':['Choose a pattern to start','Pick a chart pattern from the library on the left. Results update automatically.'],'tech-none':['Pick a signal type to start','Step 1 chooses where to look, step 2 picks Bullish, Bearish or Volume signals, step 3 sets the date and time. Signals load as soon as a type is picked.']};
  if(prompts[res.empty])return head(null,'')+`<div class="sc-empty plain"><strong>${prompts[res.empty][0]}</strong><p>${prompts[res.empty][1]}</p></div>`;
  if(res.empty==='signal-none')return head(null,'')+`<div class="sc-empty plain"><strong>Select signals to start</strong><p>Tick one or more signal conditions on the left. Results update automatically.</p></div>`;
  if(res.empty==='ez-none')return head(null,'')+`<div class="sc-empty plain"><strong>Select presets to start</strong><p>Tick one or more presets on the left. Results update automatically.</p></div>`;
  const rows=sorted(k,res.rows);
  const label=k==='tech'?`${rows.length.toLocaleString('en-US')} signals`:`${rows.length} matches`;
  let detail=res.summary;
  if(k==='ez')detail=`of ${res.total} stocks · updated ${res.at}`;
  if(k==='graphic')detail=`${c.pattern} · window ${res.window} · sim ≥ ${c.similarity}%`;
  if(k==='tech')detail=techDetail(c);
  if(!rows.length)return head(label,detail)+`<div class="sc-empty plain" data-sc-state="none"><strong>No stocks match these conditions</strong><p>Adjust the criteria or widen the target.</p></div>`;
  ui.selectedRow=Math.min(ui.selectedRow,rows.length-1);
  return head(label,detail)+`<div class="sc-table-wrap"><table class="sc-table" aria-label="Screener results"><thead><tr>${COLS[k].map(col=>`<th scope="col" class="${col[2]==='n'?'n':''}" ${col[1]?`data-sc-sortcol="${col[1]}" aria-sort="${sortOf(k)[0]===col[1]?(sortOf(k)[1]<0?'descending':'ascending'):'none'}"`:''}>${col[0]}</th>`).join('')}</tr></thead>
   <tbody>${rows.map((r,i)=>`<tr class="sc-row ${i===ui.selectedRow?'sel':''}" data-discovery-stock="${r.code}" data-sc-index="${i}" tabindex="-1">${COLS[k].map(col=>cell(k,col,r,i)).join('')}</tr>`).join('')}</tbody></table></div>`;
 }
 function techDetail(c){
  const target=c.scope==='All stocks'?'All stocks':c.scope==='Code'?(c.code.toUpperCase()||'—'):targetName(c.universe);
  return `${target} · ${isoDate(c.baseDate||calendar().at(-1))} until ${c.until} WIB`;
 }
 const status=()=>`<footer class="sc-status"><span class="ok">●</span><span>Results update automatically when ${key()==='candle'?'you press Search':'criteria change'}</span><span><kbd>Ctrl+S</kbd> Save</span>${key()==='ez'?'<span><kbd>/</kbd> Search preset</span>':''}<span>↑↓ Move row</span><span>Click / Enter on a stock = open stock page ↗</span><span class="sc-grow"></span><span>Sample data for prototype — not real prices</span></footer>`;
 function techSteps(){
  const c=S.tech,divs=Object.keys(c.div).filter(x=>c.div[x]);
  const where=c.scope==='All stocks'?'All stocks':c.scope==='Code'?(isStock(c.code)?c.code:''):targetName(c.universe);
  const step=(n,label,value,hint)=>`<div class="sc-step ${value?'done':''}"><span class="sc-step-n">${value?'✓':n}</span><div><small>${label}</small><b>${value?esc(value):hint}</b></div></div>`;
  return `<div class="sc-steps" aria-label="How Tech Signal search works">${step(1,'Search in',where,c.scope==='Code'?'Type a stock code':'Choose a scope')}<span class="sc-arrow">›</span>${step(2,'Signal type',divs.join(' + '),'Pick Bullish, Bearish or Volume')}<span class="sc-arrow">›</span>${step(3,'Time window',`${isoDate(c.baseDate||calendar().at(-1))} · 09:15 – ${c.until} WIB`,'')}<span class="sc-grow"></span><span class="sc-hint">Results refresh automatically when any step changes</span></div>`;
 }
 function body(){
  const k=key(),hasLeft=k!=='tech';
  return `${toolbar()}${k==='tech'?techSteps():''}<div class="sc-body ${k} ${hasLeft?'':'full'}">${hasLeft?`<aside class="sc-left" id="sc-left" aria-label="Criteria">${left()}</aside>`:''}<section class="sc-results" id="sc-results" aria-label="Results">${resultsPanel()}</section></div>${status()}`;
 }
 function savedMenu(){
  const q=ui.menuQuery.trim().toLowerCase(),list=store.items.filter(s=>!q||s.name.toLowerCase().includes(q));
  const item=s=>`<button type="button" class="sc-mi" data-saved-open="${s.id}"><span class="star ${s.pinned?'on':''}">${s.pinned?'★':'☆'}</span><span class="nm">${esc(s.name)}</span><span class="ty">${TYPE_NAMES[s.type]}</span><span class="ct">${s.match??'—'}</span></button>`;
  const pinned=list.filter(s=>s.pinned),recent=[...list].sort((a,b)=>(b.lastRun||0)-(a.lastRun||0)).filter(s=>!s.pinned).slice(0,5);
  return `<div class="sc-menu" role="dialog" aria-label="Saved screens"><input class="sc-ctl" data-saved-menu-query placeholder="Search saved screen…" aria-label="Search saved screen" value="${esc(ui.menuQuery)}">
   ${pinned.length?`<div class="sc-mh">PINNED</div>${pinned.map(item).join('')}`:''}${recent.length?`<div class="sc-mh">RECENTLY RUN</div>${recent.map(item).join('')}`:''}
   ${list.length?'':'<p class="sc-hint pad">No saved screens yet. Press Ctrl+S on any screen to save it.</p>'}
   <div class="sc-mfoot"><button type="button" class="sc-link" data-action="saved-manage">Manage all (${store.items.length}) →</button><kbd>Ctrl+O</kbd></div></div>`;
 }
 function tabsBar(){
  const saved=ui.tab==='Saved';
  return `<nav class="sc-tabs" role="tablist" aria-label="Screener tabs">${workspaceOrigin?`<button type="button" class="sc-back" data-action="discovery-workspace-return">${icon('arrow-left')}Workspace</button>`:''}<span class="sc-brand">SCREENER</span>
   ${TABS.map(([id,label])=>`<button type="button" role="tab" class="${ui.tab===id?'on':''}" aria-selected="${ui.tab===id}" data-discovery-tab="${id}">${label}</button>`).join('')}
   <span class="sc-saved-wrap"><button type="button" role="tab" class="${saved||ui.menu?'on':''}" aria-selected="${saved}" aria-haspopup="dialog" aria-expanded="${ui.menu}" data-saved-toggle>Saved <span class="sc-count">${store.items.length}</span> ${ui.menu?'▴':'▾'}</button>${ui.menu?savedMenu():''}</span>
   <span class="sc-grow"></span><span class="sc-session"><i></i>Session 2 · Auto-refresh 1m</span><span class="mono sc-clock">${nowClock()} WIB</span></nav>`;
 }

 // ---------- saved screens ----------
 const critText=(type,c)=>({ez:()=>`${c.picked.slice(0,2).join(' · ')||'No presets'}${c.picked.length>2?' +'+(c.picked.length-2):''} · ${c.logic}`,
  candle:()=>c.selectedPatterns.join(' + ')||`${c.sequence.length} candles`,graphic:()=>`${c.pattern} · ${c.lookback} candles · ≥${c.similarity}%`,
  signal:()=>`${c.picked.length}/${signalNames.length} signals`,tech:()=>c.scope==='Code'?`Code ${c.code.toUpperCase()}`:c.scope==='All stocks'?'All stocks':targetName(c.universe)})[type]();
 const snapshot=()=>({type:key(),config:structuredClone(cfg())});
 function openSave(){
  if(ui.tab==='Saved')return;
  const existing=ui.editing&&store.items.find(s=>s.id===ui.editing);
  if(!existing&&store.items.length>=LIMIT){toast(`You can keep up to ${LIMIT} saved screens. Delete one to save another.`);return}
  const name=existing?.name||`${TYPE_NAMES[key()]} · ${critText(key(),cfg())}`.slice(0,60);
  modal(existing?'Update saved screen':'Save screen',`<div class="form-field"><label for="sc-save-name">Name</label><input id="sc-save-name" maxlength="60" value="${esc(name)}"></div>
   <div class="form-field"><label for="sc-save-folder">Folder</label><select id="sc-save-folder"><option value="">No folder</option>${store.folders.map(f=>`<option ${existing?.folder===f?'selected':''}>${esc(f)}</option>`).join('')}</select></div>
   <p class="tiny muted">${store.items.length} / ${LIMIT} slots used.</p>`,btn('Cancel','close','')+btn(existing?'Update':'Save','search-save-confirm','orange'));
 }
 function runCount(type,config){const result=compute(type,config);return result.rows?.length??0}
 function touch(s,count){s.delta=s.match==null?null:count-s.match;s.match=count;s.lastRun=Date.now()}
 function loadInto(s,{edit=false}={}){
  const k=s.type;
  S[k]={...fresh()[k],...structuredClone(s.config)};
  ui.tab=Object.keys(KEYS).find(id=>KEYS[id]===k);
  ui.editing=edit?s.id:null;ui.menu=false;
  const result=k==='candle'?load(k,true):load(k);
  touch(s,result.rows?.length??0);persist();
  location.hash='';render();
 }
 function savedPage(){
  const v=ui.saved,q=v.query.trim().toLowerCase();
  let list=store.items.filter(s=>(v.type==='All'||TYPE_NAMES[s.type]===v.type)&&(!v.folder||s.folder===v.folder)&&(!q||(s.name+' '+critText(s.type,s.config)).toLowerCase().includes(q)));
  const by={'Last run':(a,b)=>(b.lastRun||0)-(a.lastRun||0),Name:(a,b)=>a.name.localeCompare(b.name),Match:(a,b)=>(b.match||0)-(a.match||0)}[v.sort];
  list=[...list].sort((a,b)=>(b.pinned-a.pinned)||by(a,b));
  const count=type=>store.items.filter(s=>type==='All'||TYPE_NAMES[s.type]===type).length;
  const ago=ms=>{if(!ms)return '—';const m=Math.round((Date.now()-ms)/60000);return m<1?'just now':m<60?m+'m ago':m<1440?Math.round(m/60)+'h ago':Math.round(m/1440)+'d ago'};
  const menu=s=>v.menu===s.id?`<div class="sc-pop" role="menu">${[['duplicate','Duplicate'],['rename','Rename'],['move','Move to folder'],['export','Export to watchlist'],['delete','Delete']].map(([a,l])=>`<button type="button" role="menuitem" data-saved-act="${a}" data-id="${s.id}">${l}</button>`).join('')}</div>`:'';
  return `<div class="sc-toolbar"><b class="sc-title">Saved Screens</b><input class="sc-ctl sc-wide" data-saved-query placeholder="Search name / criteria…" aria-label="Search saved screens" value="${esc(v.query)}">
   <label class="sc-lab" for="sc-saved-sort">Sort:</label><select id="sc-saved-sort" class="sc-ctl" data-saved-sort>${['Last run','Name'].map(o=>`<option ${v.sort===o?'selected':''}>${o}</option>`).join('')}</select><span class="sc-grow"></span>
   <span class="sc-dim" data-saved-slots>${store.items.length} / ${LIMIT} slots used</span><button type="button" class="sc-btn" data-action="saved-run-selected" ${v.picked.size?'':'disabled'}>Run selected (${v.picked.size})</button><button type="button" class="sc-btn primary" data-action="saved-new">+ New screen</button></div>
   <div class="sc-body saved"><aside class="sc-left sc-saved-side"><div class="sc-mh">TYPE</div>${['All',...Object.values(TYPE_NAMES)].map(t=>`<button type="button" class="sc-filter ${v.type===t?'on':''}" data-saved-type="${t}"><span>${t}</span><span>${count(t)}</span></button>`).join('')}
   <div class="sc-mh">FOLDER</div>${store.folders.map(f=>`<button type="button" class="sc-filter ${v.folder===f?'on':''}" data-saved-folder="${esc(f)}"><span>${esc(f)}</span><span>${store.items.filter(s=>s.folder===f).length}</span></button>`).join('')}
   <button type="button" class="sc-link pad" data-action="saved-folder-new">+ New folder</button></aside>
   <section class="sc-results"><div class="sc-table-wrap">${list.length?`<table class="sc-table saved" aria-label="Saved screens"><thead><tr><th></th><th></th><th>Name</th><th>Type</th><th>Criteria</th><th>Actions</th></tr></thead><tbody>
   ${list.map(s=>`<tr data-saved-id="${s.id}"><td><input type="checkbox" aria-label="Select ${esc(s.name)}" data-saved-pick="${s.id}" ${v.picked.has(s.id)?'checked':''}></td>
    <td><button type="button" class="star ${s.pinned?'on':''}" aria-pressed="${s.pinned}" aria-label="${s.pinned?'Unpin':'Pin'} ${esc(s.name)}" data-saved-pin="${s.id}">${s.pinned?'★':'☆'}</button></td>
    <td class="nm">${esc(s.name)}</td><td><span class="sc-type" style="--c:${TYPE_COLORS[s.type]}">${TYPE_NAMES[s.type]}</span></td><td class="dim">${esc(critText(s.type,s.config))}</td>
    
    <td class="sc-acts"><button type="button" class="sc-btn small" data-saved-run="${s.id}">▶ Run</button><button type="button" class="sc-btn small" data-saved-edit="${s.id}">Edit</button><button type="button" class="sc-btn small" aria-haspopup="menu" aria-label="More actions for ${esc(s.name)}" data-saved-more="${s.id}">⋯</button>${menu(s)}</td></tr>`).join('')}</tbody></table>`
   :`<div class="sc-empty plain"><strong>${store.items.length?'No saved screens match':'No saved screens yet'}</strong><p>${store.items.length?'Clear the search or filters.':'Build a screen in any tab and press Save (Ctrl+S).'}</p></div>`}</div></section></div>
   <footer class="sc-status"><span>Run opens the screen's tab with its results · Edit then Save overwrites it</span><span class="sc-grow"></span><span>Sample data for prototype — not real prices</span></footer>`;
 }
 function screen(){
  return `${window.MAPSWidgets?.guideTabs()||''}<div class="content-page sc-page" data-keep-scroll="screener-${ui.tab}">${tabsBar()}<div id="sc-main" class="sc-main">${ui.tab==='Saved'?savedPage():body()}</div></div>`;
 }
 if(!results.ez)load('ez');

 // ---------- updates ----------
 const keepScroll=fn=>{
  const nodes=[...document.querySelectorAll('.sc-left .sc-scroll,.sc-table-wrap')],pos=nodes.map(n=>n.scrollTop);
  fn();
  const after=[...document.querySelectorAll('.sc-left .sc-scroll,.sc-table-wrap')];
  after.forEach((n,i)=>{if(pos[i])n.scrollTop=pos[i]});
 };
 function paint(focus){
  if(state.page!=='screener'){return}
  queueMicrotask(()=>{ui.fresh=new Set();ui.justPicked=null});
  const main=document.getElementById('sc-main');
  if(!main){render();return}
  keepScroll(()=>{main.innerHTML=ui.tab==='Saved'?savedPage():body();icons()});
  const tabs=document.querySelector('.sc-tabs');
  if(tabs){const holder=document.createElement('div');holder.innerHTML=tabsBar();tabs.replaceWith(holder.firstElementChild);icons()}
  if(focus){const el=document.querySelector(focus);if(el){el.focus({preventScroll:true});if(el.setSelectionRange&&el.type!=='number'&&el.type!=='date'&&el.type!=='time'){try{el.setSelectionRange(el.value.length,el.value.length)}catch{}}}}
 }
 function paintResults(){
  const panel=document.getElementById('sc-results');
  if(!panel){return}
  keepScroll(()=>{panel.innerHTML=resultsPanel();icons()});
  const watch=document.querySelector('[data-action="ez-watchlist"]');
  if(watch)watch.disabled=!results.ez?.rows?.length;
 }
 let timer;
 function schedule(){
  clearTimeout(timer);
  if(key()==='candle')return;
  timer=setTimeout(()=>{if(state.page!=='screener'||ui.tab==='Saved')return;load();paintResults()},DEBOUNCE);
 }
 const changed=focus=>{ui.editing=ui.editing;paint(focus);schedule()};
 function switchTab(id){
  ui.tab=id;ui.menu=false;ui.selectedRow=0;
  if(id!=='Saved'&&id!=='Candle'&&!results[KEYS[id]])load(KEYS[id]);
  location.hash='';
  render();
 }
 function placeCandle(p){
  const c=S.candle,seq=fromPattern(p);
  if(c.selectedPatterns.includes(p.name)){c.sequence=c.sequence.filter(x=>x.pattern!==p.name);c.selectedPatterns=c.selectedPatterns.filter(n=>n!==p.name);c.slot=null;return}
  if(c.sequence.length+seq.length>5){toast('Maximum five candles. Remove a candle before adding another.');return}
  ui.fresh=new Set(seq.map((_,i)=>c.sequence.length+i));ui.justPicked=p.name;
  c.sequence.push(...seq);c.selectedPatterns.push(p.name);c.slot=null;
 }
 const exportList=rows=>{
  let added=0;
  for(const code of rows){if(window.MAPSWatchlists){if(!MAPSWatchlists.codesFor(MAPSWatchlists.DEFAULT).includes(code)){MAPSWatchlists.add(MAPSWatchlists.DEFAULT,code);added++}}
   else if(!watch.includes(code)){watch=[...watch,code];added++}}
  if(!window.MAPSWatchlists){try{localStorage.setItem('maps-watch-codes',JSON.stringify(watch))}catch{}}
  toast(added?`${added} stock${added===1?'':'s'} added to My watchlist.`:'All stocks are already in My watchlist.');
 };
 const savedById=id=>store.items.find(s=>s.id===id);
 function savedAction(act,id){
  const s=savedById(id);if(!s)return;
  ui.saved.menu=null;
  if(act==='duplicate'){
   if(store.items.length>=LIMIT){toast(`You can keep up to ${LIMIT} saved screens.`);return}
   store.items.push({...structuredClone(s),id:crypto.randomUUID(),name:s.name+' (copy)',pinned:false,lastRun:Date.now()});persist();paint();
  }else if(act==='delete'){
   store.items=store.items.filter(x=>x.id!==id);ui.saved.picked.delete(id);if(ui.editing===id)ui.editing=null;persist();paint();
  }else if(act==='rename'){
   modal('Rename screen',`<div class="form-field"><label for="sc-rename">Name</label><input id="sc-rename" maxlength="60" value="${esc(s.name)}"></div>`,btn('Cancel','close','')+btn('Rename','saved-rename-confirm','orange',`data-id="${id}"`));
  }else if(act==='move'){
   modal('Move to folder',`<div class="form-field"><label for="sc-move">Folder</label><select id="sc-move"><option value="">No folder</option>${store.folders.map(f=>`<option ${s.folder===f?'selected':''}>${esc(f)}</option>`).join('')}</select></div>`,btn('Cancel','close','')+btn('Move','saved-move-confirm','orange',`data-id="${id}"`));
  }else if(act==='export'){
   exportList(compute(s.type,s.config).rows?.map(r=>r.code)||[]);paint();
  }
 }
 Object.assign(actions,{
  'search-run'(){if(key()!=='candle'||!S.candle.sequence.length)return;load('candle',true);paintResults();document.getElementById('sc-results')?.focus?.()},
  'search-save':openSave,
  'search-save-confirm'(){
   const name=overlay.querySelector('#sc-save-name')?.value.trim();if(!name)return;
   const folder=overlay.querySelector('#sc-save-folder')?.value||'';
   const existing=ui.editing&&savedById(ui.editing);
   const result=results[key()]||load();
   if(existing){Object.assign(existing,{name,folder,...snapshot()});touch(existing,result.rows?.length??0)}
   else{const item={id:crypto.randomUUID(),name,folder,pinned:false,alert:false,match:null,delta:null,lastRun:null,...snapshot()};touch(item,result.rows?.length??0);item.delta=null;store.items.push(item);ui.editing=item.id}
   if(!persist())return;
   closeModal();toast(`Saved “${name}”.`);paint();
  },
  'saved-rename-confirm'(b){const s=savedById(b.dataset.id),name=overlay.querySelector('#sc-rename').value.trim();if(!s||!name)return;s.name=name;persist();closeModal();paint()},
  'saved-move-confirm'(b){const s=savedById(b.dataset.id);if(!s)return;s.folder=overlay.querySelector('#sc-move').value;persist();closeModal();paint()},
  'saved-manage'(){ui.menu=false;ui.tab='Saved';render()},
  'saved-new'(){ui.editing=null;switchTab('EZ Finder')},
  'saved-folder-new'(){modal('New folder','<div class="form-field"><label for="sc-folder">Folder name</label><input id="sc-folder" maxlength="24"></div>',btn('Cancel','close','')+btn('Create','saved-folder-confirm','orange'))},
  'saved-folder-confirm'(){const name=overlay.querySelector('#sc-folder').value.trim();if(!name||store.folders.includes(name))return;store.folders.push(name);persist();closeModal();paint()},
  'saved-run-selected'(){
   const picked=[...ui.saved.picked].map(savedById).filter(Boolean);
   for(const s of picked)touch(s,runCount(s.type,s.config));
   persist();paint();toast(`${picked.length} screen${picked.length===1?'':'s'} refreshed.`);
  },
  'candle-clear'(){ui.draft=null;S.candle.sequence=[];S.candle.selectedPatterns=[];S.candle.slot=null;delete results.candle;paint()},
  'candle-draw-cancel'(){ui.draft=null;S.candle.slot=null;paint()},
  'candle-draw-apply'(){const c=S.candle;if(!ui.draft||c.slot===null)return;ui.fresh=new Set([c.slot]);const old=c.sequence[c.slot];c.sequence[c.slot]={...ui.draft,name:old&&old.open===ui.draft.open&&old.close===ui.draft.close&&old.high===ui.draft.high&&old.low===ui.draft.low?old.name:'Custom candle',pattern:old?.pattern};if(old?.pattern&&c.sequence[c.slot].name==='Custom candle'){delete c.sequence[c.slot].pattern;c.selectedPatterns=c.selectedPatterns.filter(n=>c.sequence.some(x=>x.pattern===n))}ui.draft=null;c.slot=null;delete results.candle;paint()},
  'candle-remove'(){ui.draft=null;const c=S.candle;if(c.slot===null||!c.sequence[c.slot])return;const gone=c.sequence.splice(c.slot,1)[0];c.selectedPatterns=c.selectedPatterns.filter(n=>c.sequence.some(x=>x.pattern===n)&&n!==gone.pattern);c.slot=null;paint()},
  'ez-watchlist'(){exportList(results.ez?.rows?.map(r=>r.code)||[])},
  'discovery-workspace-return'(){if(workspaceOrigin){const origin=workspaceOrigin;workspaceOrigin=null;MAPSWidgets.returnToDiscoveryWidget(origin)}},
 });
 const fire=(el,act)=>actions[act]?.(el);

 // ---------- events ----------
 document.addEventListener('click',e=>{
  const tile=state.page!=='screener'&&e.target.closest('[data-discovery-tab]')?.closest('[data-widget-id]');
  if(tile){workspaceOrigin=MAPSWidgets.discoveryOrigin(tile.dataset.widgetId);state.page='screener';switchTab(e.target.closest('[data-discovery-tab]').dataset.discoveryTab);return}
  if(state.page!=='screener')return;
  const t=e.target,b=t.closest('button'),d=b?.dataset||{};
  if(ui.menu&&!t.closest('.sc-saved-wrap')){ui.menu=false;paint()}
  if(!t.closest('.sc-ac-wrap')){const box=document.getElementById('sc-ac');if(box)box.hidden=true}
  if(ui.saved.menu&&!t.closest('.sc-acts')){ui.saved.menu=null;if(ui.tab==='Saved')paint()}
  if(!b)return;
  if(d.discoveryTab){switchTab(d.discoveryTab);return}
  if(d.savedToggle!==undefined){ui.menu=!ui.menu;ui.menuQuery='';paint(ui.menu?'[data-saved-menu-query]':null);return}
  if(d.savedOpen){const s=savedById(d.savedOpen);if(s)loadInto(s);return}
  if(d.searchFrame){cfg().frame=d.searchFrame;changed();return}
  if(d.ezLogic){S.ez.logic=d.ezLogic;changed();return}
  if(d.ezCategory!==undefined){const i=Number(d.ezCategory);S.ez.open=S.ez.open===i?-1:i;paint();return}
  if(d.ezRemove){S.ez.picked=S.ez.picked.filter(n=>n!==d.ezRemove);changed();return}
  if(d.candleSlot!==undefined){const c=S.candle,i=Math.min(Number(d.candleSlot),c.sequence.length);if(i>4)return;if(ui.draft&&c.slot===i){ui.draft=null;c.slot=null}else{c.slot=i;ui.draft={...(c.sequence[i]||{open:40,close:65,high:78,low:28}),name:c.sequence[i]?.name||'Custom candle'}}paint();return}
  if(d.candleQuick){Object.assign(ui.draft,QUICK[d.candleQuick]);refreshDraft();return}
  if(d.candlePattern){placeCandle(candles.find(p=>p.name===d.candlePattern));delete results.candle;paint();return}
  if(d.graphicPattern){S.graphic.pattern=d.graphicPattern;changed();return}
  if(d.signalAll){S.signal.picked=d.signalAll==='on'?[...signalNames]:[];changed();return}
  if(d.signalScope){S.tech.scope=d.signalScope;if(d.signalScope==='Universe'&&!indexes().some(([v])=>v===S.tech.universe))S.tech.universe=indexes()[0]?.[0]||'All stocks';changed(d.signalScope==='Code'?'[data-signal-code]':null);load();paintResults();return}
  if(d.signalPick){pickCode(d.signalPick);return}
  if(d.signalDivision){S.tech.div[d.signalDivision]=!S.tech.div[d.signalDivision];changed();return}
  if(d.sc){
   const c=S.tech;
   if(d.sc==='sc-focus-code'){document.querySelector('[data-signal-code]')?.focus();return}
   if(d.sc==='sc-prev-day'){const days=calendar(),from=c.baseDate||days.at(-1);c.baseDate=prevTradingDay(from)||days.at(-1);c.until=LAST_BATCH;changed();return}
   if(d.sc==='sc-notify'){toast('We will notify you when today’s signals are ready.');return}
   if(d.sc==='sc-all-divisions'){c.div={Bullish:true,Bearish:true,Volume:true};changed();return}
   if(d.sc==='sc-target-ihsg'){c.scope='Universe';c.universe='index:IHSG';changed();return}
  }
  if(d.savedType!==undefined){ui.saved.type=d.savedType;paint();return}
  if(d.savedFolder!==undefined){ui.saved.folder=ui.saved.folder===d.savedFolder?'':d.savedFolder;paint();return}
  if(d.savedPin){const s=savedById(d.savedPin);if(s){s.pinned=!s.pinned;persist();paint()}return}
  if(d.savedAlert){const s=savedById(d.savedAlert);if(s){s.alert=!s.alert;persist();paint();toast(s.alert?'Alert on. You will be told when the match count changes.':'Alert off.')}return}
  if(d.savedRun){const s=savedById(d.savedRun);if(s)loadInto(s);return}
  if(d.savedEdit){const s=savedById(d.savedEdit);if(s)loadInto(s,{edit:true});return}
  if(d.savedMore){ui.saved.menu=ui.saved.menu===d.savedMore?null:d.savedMore;paint();return}
  if(d.savedAct){savedAction(d.savedAct,d.id);return}
 });
 document.addEventListener('change',e=>{
  if(state.page!=='screener')return;
  const el=e.target,d=el.dataset;
  if(el.matches('[data-search-universe]')){cfg().universe=el.value;changed();return}
  if(el.matches('[data-discovery-date]')){cfg().baseDate=el.value;changed();if(key()==='tech'){load();paintResults()}return}
  if(el.matches('[data-graphic-lookback]')){S.graphic.lookback=Number(el.value);changed();return}
  if(el.matches('[data-graphic-similarity]')){S.graphic.similarity=Number(el.value);changed();return}
  if(el.matches('[data-signal-until]')){S.tech.until=el.value||LAST_BATCH;changed();return}
  if(d.ezPreset){const c=S.ez;c.picked=el.checked?[...c.picked,d.ezPreset]:c.picked.filter(n=>n!==d.ezPreset);changed();return}
  if(d.signalCondition){const c=S.signal;c.picked=el.checked?[...c.picked,d.signalCondition]:c.picked.filter(n=>n!==d.signalCondition);changed();return}
  if(d.candleLevel&&ui.draft){ui.draft[d.candleLevel]=toLevel(Number(el.value));fixDraft(ui.draft,d.candleLevel);refreshDraft();return}
  if(el.matches('[data-sc-sort]')){ui.sort[key()]=[el.value,-1];paintResults();return}
  if(d.savedPick){ui.saved.picked[el.checked?'add':'delete'](d.savedPick);paint();return}
  if(el.matches('[data-saved-sort]')){ui.saved.sort=el.value;paint()}
 });
 document.addEventListener('input',e=>{
  if(state.page!=='screener')return;
  const el=e.target;
  if(el.matches('[data-ez-query]')){S.ez.query=el.value;document.getElementById('sc-left').innerHTML=ezLeft();document.querySelector('[data-ez-query]').focus();const q=document.querySelector('[data-ez-query]');q.setSelectionRange(q.value.length,q.value.length);return}
  if(el.matches('[data-graphic-query]')){S.graphic.query=el.value;document.getElementById('sc-left').innerHTML=graphicLeft();const q=document.querySelector('[data-graphic-query]');q.focus();q.setSelectionRange(q.value.length,q.value.length);icons();return}
  if(el.matches('[data-signal-code]')){el.value=el.value.toUpperCase();showSuggestions(el);if(isStock(el.value.trim())){S.tech.code=el.value.trim();schedule()}else if(S.tech.code){S.tech.code='';load('tech');paintResults()}return}
  if(el.matches('[data-saved-menu-query]')){ui.menuQuery=el.value;paint('[data-saved-menu-query]');return}
  if(el.matches('[data-saved-query]')){ui.saved.query=el.value;paint('[data-saved-query]')}
 });
 document.addEventListener('click',e=>{
  if(state.page!=='screener'||ui.tab==='Saved')return;
  const rowEl=e.target.closest('.sc-row');if(rowEl){ui.selectedRow=Number(rowEl.dataset.scIndex);}
  const head=e.target.closest('[data-sc-sortcol]');
  if(head){const field=head.dataset.scSortcol,[cur,dir]=sortOf(key());ui.sort[key()]=[field,cur===field?-dir:(['code','name','division','signal','date','time'].includes(field)?1:-1)];paintResults()}
 });
 document.addEventListener('keydown',e=>{
  if(state.page!=='screener')return;
  const typing=e.target.matches('input,textarea,select');
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();openSave();return}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='o'){e.preventDefault();ui.tab='Saved';ui.menu=false;render();return}
  if(e.key==='Escape'&&(ui.menu||ui.saved.menu)){ui.menu=false;ui.saved.menu=null;paint();return}
  if(e.target.matches('[data-signal-code]')&&['Enter','Escape'].includes(e.key)){e.preventDefault();const first=document.querySelector('[data-signal-pick]');if(e.key==='Enter'&&first)pickCode(first.dataset.signalPick);else{const box=document.getElementById('sc-ac');if(box)box.hidden=true}return}
  if(e.key==='Enter'&&e.target.matches('[data-candle-level]')){e.preventDefault();e.target.dispatchEvent(new Event('change',{bubbles:true}));actions['candle-draw-apply']();return}
  if(e.key==='/'&&!typing&&key()==='ez'&&ui.tab!=='Saved'){e.preventDefault();document.querySelector('[data-ez-query]')?.focus();return}
  if(typing||ui.tab==='Saved'||!['ArrowDown','ArrowUp','Enter'].includes(e.key))return;
  if(e.target.closest('button,a,[role=tab]')&&e.key==='Enter')return;
  const rows=[...document.querySelectorAll('.sc-row')];if(!rows.length)return;
  if(e.key==='Enter'){rows[ui.selectedRow]?.click();return}
  e.preventDefault();
  ui.selectedRow=Math.max(0,Math.min(rows.length-1,ui.selectedRow+(e.key==='ArrowDown'?1:-1)));
  rows.forEach((r,i)=>r.classList.toggle('sel',i===ui.selectedRow));
  rows[ui.selectedRow].scrollIntoView({block:'nearest'});
 });
 setInterval(()=>{const el=document.querySelector('.sc-clock');if(el)el.textContent=nowClock()+' WIB'},1000);
 // The stock page opens through the shared [data-discovery-stock] handler in stock-detail.js.
 window.MAPSDiscovery={screen,filter:c=>compute(KEYS[c.tab]||'ez',S[KEYS[c.tab]||'ez']).rows?.map(r=>r.f.stock)||[],tabLabel,technical:MAPSTechnical.technical,metrics:MAPSTechnical.metrics,watchCodes:()=>myWatch()};
})();
