'use strict';

(() => {
 const D = MAPSResearchData;
 const reports = new Map(D.reports.map(item => [item.id,item]));
 const analysts = new Map(D.analysts.map(item => [item.id,item]));
 const recommendations = new Map(D.recommendations.map(item => [item.ticker,item]));
 const newest = (a,b) => b.date.localeCompare(a.date);
 const ordered = [...D.reports].sort(newest);
 const storageKey = 'maps-research-v1';
 const defaults = {category:'',sector:'',analyst:'',from:'',to:'',language:'',rating:'',sort:'newest'};
 const view = {tab:'overview',personal:'watchlist',query:'',filter:{...defaults},filtersOpen:false,archive:'',month:'',rating:'',detail:null,reader:'summary',alertEdit:null};
 const personalTabs = {
  watchlist:['Watchlist Research','Riset Watchlist'], portfolio:['Portfolio Research','Riset Portofolio'],
  saved:['Saved Reports','Laporan Tersimpan'], history:['Reading History','Riwayat Baca'],
  alerts:['Alerts','Notifikasi'],
 };
 const alertTypes = {
  ticker:['Ticker','Kode saham'],sector:['Sector','Sektor'],analyst:['Analyst','Analis'],
  category:['Category','Kategori'],recommendation:['Recommendation changes','Perubahan rekomendasi'],
 };
 const languageNames = {en:'English',id:'Bahasa Indonesia'};
 const ratings = ['Buy','Hold','Sell'];
 const tr = (en,id) => state.language === 'id' ? id : en;
 const label = pair => tr(...pair);
 const category = key => label(D.categories[key]);
 const sector = key => label(D.sectors[key]);
 const date = value => new Intl.DateTimeFormat(tr('en-GB','id-ID'),{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(value));
 const decimal = (n,places=1) => n.toLocaleString(tr('en-GB','id-ID'),{minimumFractionDigits:places,maximumFractionDigits:places});
 const price = n => 'Rp'+decimal(n,0);
 const signed = n => (n > 0 ? '+' : '')+decimal(n)+'%';
 const notice = () => tr('Illustrative research, ratings and prices. No official Mirae Asset recommendations.','Riset, rekomendasi, dan harga ilustratif. Bukan rekomendasi resmi Mirae Asset.');
 const reportCategories = Object.keys(D.categories).filter(key => D.reports.some(report => report.category===key));
 const workspace = () => document.getElementById('workspace');

 function loadPreferences() {
  let data;
  try { data = JSON.parse(localStorage.getItem(storageKey)); } catch {}
  const list = (key,fallback=[]) => Array.isArray(data?.[key]) ? data[key] : fallback;
  return {
   saved:list('saved').filter(id => reports.has(id)),history:list('history').filter(id => reports.has(id)),
   alerts:list('alerts',structuredClone(D.alerts)).filter(rule => rule && Object.hasOwn(alertTypes,rule.type) && typeof rule.id === 'string' &&
    typeof rule.value === 'string' && (rule.type!=='category'||reportCategories.includes(rule.value))),
   inbox:list('inbox').filter(item => item && reports.has(item.report) && typeof item.id === 'string'),
  };
 }
 const prefs = loadPreferences();
 function savePreferences() {
  try { localStorage.setItem(storageKey,JSON.stringify(prefs)); }
  catch { toast(tr('Research preferences are available for this session.','Preferensi riset tersedia untuk sesi ini.')); }
 }
 function rememberReport(id) {
  if (prefs.history[0] === id) return;
  prefs.history = [id,...prefs.history.filter(item => item !== id)];
  savePreferences();
 }
 const option = (value,title,selected) => `<option value="${esc(value)}" ${selected===value?'selected':''}>${esc(title)}</option>`;
 const button = (name,text,iconName='',value='',style='') => `<button type="button" class="btn ${style}" data-rp-${name}="${esc(value)}">${iconName?icon(iconName):''}${esc(text)}</button>`;
 const stock = ticker => `<a class="rp-ticker" href="#watchlist/${ticker}" data-detail-stock="${ticker}" title="${esc(D.companies[ticker]?.[0]||ticker)}">${ticker}</a>`;
 const tickers = items => items.length ? `<div class="rp-tickers">${items.map(stock).join('')}</div>` : '';
 const time = value => `<time datetime="${value}">${date(value)}</time>`;
 const empty = (text,action='') => `<div class="rp-empty"><p>${esc(text)}</p>${action}</div>`;
 const title = (tag,text) => `<${tag}>${esc(text)}</${tag}>`;
 const sectionHead = (text,action='') => `<header class="rp-section-head">${title('h2',text)}${action}</header>`;
 const artwork = report => `<img class="rp-art" src="/assets/news/${D.images[report.category]}.svg" alt="" width="420" height="240">`;
 const reportTitle = (report,tag='h3') => `<${tag}><button type="button" class="rp-title-link" lang="${report.language}" data-rp-report="${report.id}">${esc(report.title)}</button></${tag}>`;
 const eyebrow = report => `<span class="rp-kicker">${esc(category(report.category))}</span>`;
 const metadata = report => `<div class="rp-meta">${time(report.date)}<span>${languageNames[report.language]}</span></div>`;
 const author = id => `<span>${esc(analysts.get(id).name)}</span>`;
 const saveButton = (id,compact=false) => {
  const saved = prefs.saved.includes(id);
  const text = saved ? tr('Remove from saved reports','Hapus dari laporan tersimpan') : tr('Save report','Simpan laporan');
  return `<button type="button" class="${compact?'icon-btn':'btn'} rp-save" data-rp-save="${id}" aria-label="${text}" aria-pressed="${saved}" title="${text}">${icon(saved?'bookmark-check':'bookmark')}${compact?'':esc(saved?tr('Saved','Tersimpan'):text)}</button>`;
 };
 const linkedRating = report => D.recommendations.find(item => item.reportId === report.id);

 function rows(items,{summary=false,tags=true}={}) {
  if (!items.length) return empty(tr('No research to show here yet.','Belum ada riset untuk ditampilkan.'));
  return `<ul class="rp-rows">${items.map(report => `<li class="rp-row"><div>
   ${eyebrow(report)}${reportTitle(report)}
   ${summary?`<p lang="${report.language}">${esc(report.summary)}</p>`:''}
   ${tags?tickers(report.tickers):''}</div><div class="rp-row-side">${metadata(report)}${saveButton(report.id,true)}</div></li>`).join('')}</ul>`;
 }
 function visualCard(report) {
  return `<article class="rp-visual panel">${artwork(report)}<div class="rp-card-body">
   ${eyebrow(report)}${reportTitle(report)}<p lang="${report.language}">${esc(report.summary)}</p><div class="rp-card-foot">${metadata(report)}${saveButton(report.id,true)}</div>
  </div></article>`;
 }
 function feature(report) {
  return `<article class="rp-feature panel"><div class="rp-feature-copy">
   <div class="rp-feature-label"><span>${tr('Featured research','Riset pilihan')}</span>${eyebrow(report)}</div>
   ${reportTitle(report,'h2')}<p lang="${report.language}">${esc(report.summary)}</p>
   ${metadata(report)}<div class="rp-inline">${button('report',tr('Read report','Baca laporan'),'arrow-right',report.id,'primary')}${saveButton(report.id,true)}</div>
   </div>${artwork(report)}</article>`;
 }
 function miniDaily() {
  return `<section class="rp-daily panel">${sectionHead(tr('Daily briefings','Laporan harian'),button('tab',tr('All reports','Semua laporan'),'arrow-right','daily','rp-quiet'))}
   <ul>${D.publications.map((name,i) => {
    const current = ordered.find(report => report.series === i);
    return `<li><div>${reportTitle({...current,title:name})}${metadata(current)}</div>${saveButton(current.id,true)}</li>`;
   }).join('')}</ul></section>`;
 }
 const matchedTickers = list => ordered.filter(report => report.tickers.some(code => list.includes(code)));
 function personalPreview(key) {
  return `<section class="rp-panel panel">${sectionHead(label(personalTabs[key]),button('personal',tr('View all','Lihat semua'),'arrow-right',key,'rp-quiet'))}
   ${tickers(D[key])}${rows(matchedTickers(D[key]).slice(0,2),{tags:false})}</section>`;
 }
 function overview() {
  const featured = reports.get('outlook');
  return `<div class="rp-overview-head">${feature(featured)}${miniDaily()}</div>
   <div class="rp-overview-grid"><section class="rp-panel panel">${sectionHead(tr('Latest research','Riset terbaru'))}${rows(ordered.slice(0,9),{summary:true})}</section>
   <div class="rp-personal-previews">${personalPreview('watchlist')}${personalPreview('portfolio')}</div></div>`;
 }
 function daily() {
  const latest = D.publications.map((name,i) => ordered.find(report => report.series === i));
  const months = [...new Set(ordered.filter(r => r.category==='daily').map(r => r.date.slice(0,7)))];
  const archive = ordered.filter(r => r.category === 'daily' && !latest.includes(r)
   && (view.archive === '' || String(r.series) === view.archive) && (!view.month || r.date.startsWith(view.month)));
  return `<section>${sectionHead(tr('Latest editions','Edisi terbaru'))}<div class="rp-cards">${latest.map(visualCard).join('')}</div></section>
   <section class="rp-panel panel">${sectionHead(tr('Publication archive','Arsip publikasi'))}
   <div class="rp-inline rp-archive"><label>${tr('Publication','Publikasi')}<select data-rp-archive>${option('',tr('All publications','Semua publikasi'),view.archive)}${D.publications.map((name,i)=>option(String(i),name,view.archive)).join('')}</select></label>
   <label>${tr('Month','Bulan')}<select data-rp-month>${option('',tr('All months','Semua bulan'),view.month)}${months.map(month=>option(month,new Intl.DateTimeFormat(tr('en-GB','id-ID'),{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01')),view.month)).join('')}</select></label></div>
   ${archive.length?rows(archive):empty(tr('No archived editions match these filters.','Tidak ada edisi arsip yang cocok.'))}</section>`;
 }
 const reportsFor = key => ordered.filter(report => report.category === key);
 function equity() {
  return `<div class="rp-overview-grid"><section class="rp-panel panel">${sectionHead(tr('Company analysis','Analisis perusahaan'))}${rows(reportsFor('equity'),{summary:true})}</section>
   <section class="rp-panel panel">${sectionHead(tr('Stock coverage','Cakupan saham'))}<ul class="rp-coverage">${Object.entries(D.companies).map(([ticker,[company]])=>
    `<li>${stock(ticker)}<span>${esc(company)}</span>${button('report',tr('Analysis','Analisis'),'arrow-up-right',recommendations.get(ticker).reportId,'rp-quiet')}</li>`).join('')}</ul></section></div>`;
 }
 function sectorPage() {
  return `<section>${sectionHead(tr('Sector outlooks','Prospek sektor'))}<div class="rp-cards">${reportsFor('sector').map(visualCard).join('')}</div></section>`;
 }
 function economy() {
  return `<div class="rp-overview-grid"><section class="rp-panel panel">${sectionHead(tr('Macro research','Riset makroekonomi'))}${rows(reportsFor('economy'),{summary:true})}</section>
   <section class="rp-panel panel">${sectionHead(tr('Economic calendar','Kalender ekonomi'))}<p class="rp-caption">${tr('Illustrative December schedule','Jadwal Desember ilustratif')}</p>
   <ul class="rp-calendar">${D.calendar.map(([day,event,source])=>`<li>${time(day)}<strong>${esc(label(event))}</strong><span>${source}</span></li>`).join('')}</ul></section></div>`;
 }
 function fixed() {
  return `<section class="rp-panel panel">${sectionHead(tr('Rates & credit research','Riset suku bunga & kredit'))}${rows(reportsFor('fixed'),{summary:true})}</section>`;
 }
 function strategy() {
  return `<section>${sectionHead(tr('Market outlook & themes','Prospek pasar & tema'))}
   <div class="rp-cards">${reportsFor('strategy').map(visualCard).join('')}</div></section>`;
 }
 function ratingBadge(rating) {
  return `<span class="rp-rating rp-rating-${rating.toLowerCase()}">${rating}</span>`;
 }
 function ratingValues(item) {
  return `<dl class="rp-rating-values"><div><dt>${tr('Reference','Harga acuan')}</dt><dd>${price(item.price)}</dd></div><div><dt>${tr('Target','Target harga')}</dt><dd>${price(item.target)}</dd></div>
   <div><dt>${item.upside<0?tr('Downside','Potensi turun'):tr('Upside','Potensi naik')}</dt><dd class="rp-return">${signed(item.upside)}</dd></div></dl>`;
 }
 function recommendationCard(item) {
  const report = reports.get(item.reportId);
  return `<article class="rp-rec panel" data-rp-recommendation="${item.ticker}"><div class="rp-rec-top"><div>${stock(item.ticker)} <h3>${esc(D.companies[item.ticker][0])}</h3></div>${ratingBadge(item.rating)}</div>
   ${ratingValues(item)}<p lang="${report.language}">${esc(report.summary)}</p>
   <div class="rp-meta">${author(item.analyst)}${time(item.date)}</div>
   <details><summary>${tr('Rating and target history','Riwayat rekomendasi dan target')}</summary><ul>${item.history.map(previous=>`<li>${time(previous.date)} · ${previous.rating} · ${price(previous.target)}</li>`).join('')}</ul></details>
   ${button('report',tr('Read research','Baca riset'),'arrow-right',item.reportId,'rp-quiet')}</article>`;
 }
 function recommendationPage() {
  const items = [...D.recommendations].sort(newest).filter(item=>!view.rating||item.rating===view.rating);
  return `<section>${sectionHead(tr('Analyst recommendations','Rekomendasi analis'),`<label class="rp-inline">${tr('Rating','Rekomendasi')}<select data-rp-rec-rating>${option('',tr('All ratings','Semua rekomendasi'),view.rating)}${ratings.map(r=>option(r,r,view.rating)).join('')}</select></label>`)}
   <div class="rp-cards">${items.map(recommendationCard).join('')}</div></section>`;
 }

 const alertOptions = {
  ticker:Object.keys(D.companies).map(code=>[code,code+' · '+D.companies[code][0]]),
  sector:Object.keys(D.sectors).map(code=>[code,sector]),
  analyst:D.analysts.map(person=>[person.id,person.name]),
  category:reportCategories.map(code=>[code,category]),
  recommendation:[['all',['All covered stocks','Semua saham dalam cakupan']],...D.recommendations.map(item=>[item.ticker,item.ticker])],
 };
 function alertValue(type,value) {
  const item = alertOptions[type].find(entry=>entry[0]===value)?.[1];
  return typeof item === 'function' ? item(value) : Array.isArray(item) ? label(item) : item ?? value;
 }
 const alertTargetOptions = (type,value) => alertOptions[type].map(([key])=>option(key,alertValue(type,key),value)).join('');
 const matchesRule = {
  ticker:(rule,report)=>report.tickers.includes(rule.value),sector:(rule,report)=>report.sector===rule.value,
  analyst:(rule,report)=>report.analyst===rule.value,category:(rule,report)=>report.category===rule.value,
  recommendation:()=>false,
 };
 function simulateAlerts() {
  const seen = new Set(prefs.inbox.map(item => item.id));
  const incoming = [];
  for (const rule of prefs.alerts.filter(item=>item.enabled)) {
   const candidates = rule.type==='recommendation'
    ? D.recommendations.filter(item=>(rule.value==='all'||item.ticker===rule.value)
      && item.history.some(previous=>previous.rating!==item.rating||previous.target!==item.target)).sort(newest).slice(0,3).map(item=>reports.get(item.reportId))
    : ordered.filter(report=>matchesRule[rule.type](rule,report)).slice(0,3);
   for (const report of candidates) {
    const id = rule.id+'/'+report.id;
    if (seen.has(id)) continue;
    seen.add(id);
    incoming.push({id,report:report.id,ruleType:rule.type,read:false});
   }
  }
  prefs.inbox = [...incoming,...prefs.inbox];
  savePreferences();
  refresh('[data-rp-simulate]');
  toast(incoming.length ? tr('Sample alerts added to your inbox.','Contoh notifikasi ditambahkan ke kotak masuk.') :
   tr('No new matches for enabled alerts.','Tidak ada kecocokan baru untuk notifikasi aktif.'));
 }
 function alertForm() {
  if (view.alertEdit === null) return '';
  const current = prefs.alerts.find(rule=>rule.id===view.alertEdit);
  const type = current?.type||'ticker';
  return `<form id="rp-alert-form" class="rp-alert-form">
   <h3>${esc(current?tr('Edit alert','Edit notifikasi'):tr('New alert','Notifikasi baru'))}</h3>
   <div class="rp-inline"><label>${tr('Match by','Cocokkan dengan')}<select name="type" data-rp-alert-type>${Object.entries(alertTypes).map(([key,name])=>option(key,label(name),type)).join('')}</select></label>
   <label>${tr('Value','Nilai')}<select name="value" data-rp-alert-value>${alertTargetOptions(type,current?.value)}</select></label></div>
   <div class="rp-inline"><button class="btn primary" type="submit">${tr('Save alert','Simpan notifikasi')}</button>${button('alert-cancel',tr('Cancel','Batal'))}</div></form>`;
 }
 function alertsPage() {
  return `<div class="rp-overview-grid"><section class="rp-panel panel">${sectionHead(tr('Alert rules','Aturan notifikasi'),button('alert-edit',tr('New alert','Notifikasi baru'),'plus','new','primary'))}
   <p class="rp-caption">${tr('Simulate matches against the sample catalog. Alerts stay in this browser.','Simulasikan kecocokan dengan katalog contoh. Notifikasi tersimpan di browser ini.')}</p>
   ${alertForm()}${prefs.alerts.length?`<ul class="rp-alert-list">${prefs.alerts.map(rule=>`<li>
    <div><strong>${esc(alertValue(rule.type,rule.value))}</strong><span>${esc(label(alertTypes[rule.type]))}</span></div>
    <label class="rp-inline rp-checkbox"><input type="checkbox" data-rp-alert-enabled="${esc(rule.id)}" aria-label="${esc(tr('Enable','Aktifkan')+' '+alertValue(rule.type,rule.value))}" ${rule.enabled?'checked':''}>${tr('Enabled','Aktif')}</label>
    <div class="rp-inline">${button('alert-edit',tr('Edit','Edit'),'',rule.id,'rp-quiet')}${button('alert-remove',tr('Delete','Hapus'),'',rule.id,'rp-quiet')}</div></li>`).join('')}</ul>`:empty(tr('No alert rules yet.','Belum ada aturan notifikasi.'))}
   ${button('simulate',tr('Simulate alerts','Simulasikan notifikasi'),'bell-ring')}</section>
   <section class="rp-panel panel">${sectionHead(tr('Alert inbox','Kotak masuk'))}
   ${prefs.inbox.length?`<ul class="rp-rows">${prefs.inbox.map(item=>{
    const report=reports.get(item.report), name=alertTypes[item.ruleType]||D.categories[report.category];
    return `<li class="rp-row"><div><span class="rp-kicker">${esc(label(name))}${item.read?'':' · '+tr('Unread','Belum dibaca')}</span>
    <h3><button class="rp-title-link" data-rp-inbox="${esc(item.id)}">${esc(report.title)}</button></h3></div><div class="rp-row-side">${metadata(report)}</div></li>`;
   }).join('')}</ul>`:empty(tr('No simulated alerts yet.','Belum ada notifikasi simulasi.'))}</section></div>`;
 }
 function personal() {
  const key = view.personal;
  let body;
  if (key==='alerts') body=alertsPage();
  else if (key==='saved'||key==='history') {
   body = `<section class="rp-panel panel">${sectionHead(label(personalTabs[key]))}
   ${prefs[key].length?rows(prefs[key].map(id=>reports.get(id)),{summary:true})
    :empty(key==='saved'?tr('Save a report to find it here.','Simpan laporan agar muncul di sini.'):tr('Reports you open will appear here.','Laporan yang Anda buka akan muncul di sini.'))}</section>`;
  } else {
   body=`<section class="rp-panel panel">${sectionHead(label(personalTabs[key]))}${tickers(D[key])}${rows(matchedTickers(D[key]),{summary:true})}</section>`;
  }
  return `${tablist(personalTabs,key,'subtab',tr('My Research sections','Bagian Riset Saya'),'rp-subtabs')}<div id="rp-subtab-content" role="tabpanel" aria-labelledby="rp-subtab-${key}">${body}</div>`;
 }

 const clean = value => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
 const searchable = new Map(D.reports.map(report => [report.id,clean([
  report.title,report.summary,report.keywords,analysts.get(report.analyst).name,
  ...D.categories[report.category],...(D.sectors[report.sector]||[]),
  ...report.tickers.flatMap(code=>[code,D.companies[code][0]]),
  ...report.highlights,...(report.series!=null?[D.publications[report.series]]:[]),
 ].join(' '))]));
 function filteredReports() {
  const q = clean(view.query.trim()).split(/\s+/).filter(Boolean), f=view.filter;
  const items = ordered.filter(report=>q.every(word=>searchable.get(report.id).includes(word))
   && (!f.category||report.category===f.category) && (!f.sector||report.sector===f.sector)
   && (!f.analyst||report.analyst===f.analyst) && (!f.language||report.language===f.language)
   && (!f.from||report.date>=f.from) && (!f.to||report.date<=f.to) && (!f.rating||linkedRating(report)?.rating===f.rating));
  if (f.sort==='oldest') items.sort((a,b)=>newest(b,a));
  if (f.sort==='title') items.sort((a,b)=>a.title.localeCompare(b.title));
  return items;
 }
 const hasSearch = () => view.query.trim() || Object.entries(view.filter).some(([key,value])=>value!==defaults[key]);
 const selectFilter = (key,text,choices) => `<label>${esc(text)}<select data-rp-filter="${key}">${choices.map(([value,name])=>option(value,name,view.filter[key])).join('')}</select></label>`;
 const any = () => ['',tr('All','Semua')];
 function toolbar() {
  return `<div class="rp-tools">
   <form class="rp-search" role="search">${icon('search')}<input id="rp-query" type="search" placeholder="${tr('Search titles, tickers, analysts…','Cari judul, kode saham, analis…')}" aria-label="${tr('Search Research','Cari Riset')}" value="${esc(view.query)}"></form>
   <button type="button" class="btn" data-rp-filters aria-expanded="${view.filtersOpen}" aria-controls="rp-filters">${icon('sliders-horizontal')}${tr('Filters','Filter')}</button>
   </div><div class="rp-filters panel" id="rp-filters" ${view.filtersOpen?'':'hidden'}>
   ${selectFilter('category',tr('Category','Kategori'),[any(),...reportCategories.map(key=>[key,category(key)])])}
   ${selectFilter('sector',tr('Sector','Sektor'),[any(),...Object.keys(D.sectors).map(key=>[key,sector(key)])])}
   ${selectFilter('analyst',tr('Analyst','Analis'),[any(),...D.analysts.map(person=>[person.id,person.name])])}
   ${selectFilter('language',tr('Language','Bahasa'),[any(),...Object.entries(languageNames)])}
   ${selectFilter('rating',tr('Recommendation','Rekomendasi'),[any(),...ratings.map(r=>[r,r])])}
   <label>${tr('Published from','Terbit mulai')}<input type="date" data-rp-filter="from" value="${esc(view.filter.from)}"></label>
   <label>${tr('Published through','Terbit hingga')}<input type="date" data-rp-filter="to" value="${esc(view.filter.to)}"></label>
   ${selectFilter('sort',tr('Sort by','Urutkan'),[['newest',tr('Newest first','Terbaru')],['oldest',tr('Oldest first','Terlama')],['title',tr('Title A–Z','Judul A–Z')]])}
   ${button('reset',tr('Reset filters','Reset filter'),'rotate-ccw','', 'rp-quiet')}</div>`;
 }
 function results() {
  const items=filteredReports(), heading=tr('Research results','Hasil riset');
  const inverted = view.filter.from && view.filter.to && view.filter.from > view.filter.to;
  return `<section class="rp-panel panel" aria-label="${heading}">${sectionHead(heading,button('reset',tr('Reset search','Reset pencarian'),'x','','rp-quiet'))}
   <p class="rp-caption" role="status">${items.length} ${tr(items.length===1?'report':'reports','laporan')}</p>
   ${items.length?rows(items,{summary:true}):empty(inverted ? tr('The start date must be on or before the end date.','Tanggal mulai harus sebelum atau sama dengan tanggal akhir.') : tr('No reports match your search and filters.','Tidak ada laporan yang cocok dengan pencarian dan filter Anda.'))}</section>`;
 }
 function tablist(items,current,kind,name,style) {
  return `<div class="rp-tabs ${style}" role="tablist" aria-label="${esc(name)}">${Object.entries(items).map(([key,text])=>
   `<button type="button" id="rp-${kind}-${key}" role="tab" aria-selected="${key===current}" aria-controls="rp-${kind}-content" tabindex="${key===current?0:-1}" data-rp-${kind}="${key}">${esc(label(text))}</button>`).join('')}</div>`;
 }
 const pages={overview,daily,equity,sector:sectorPage,economy,fixed,strategy,recommendations:recommendationPage,personal};
 function resultPanel() {
  return hasSearch()?results():pages[view.tab]();
 }
 function listing() {
  return `<header class="rp-heading"><h1>${tr('Research Portal','Portal Riset')}</h1><p>${esc(notice())}</p></header>
   ${tablist(D.categories,view.tab,'tab',tr('Research sections','Bagian riset'),'rp-main-tabs')}
   ${toolbar()}<div id="rp-tab-content" class="rp-content" role="tabpanel" aria-labelledby="rp-tab-${view.tab}">${resultPanel()}</div>`;
 }
 const readerTabs = {summary:['Summary','Ringkasan'],pdf:['Full Report (PDF)','Laporan Lengkap (PDF)'],related:['Related Research','Riset Terkait']};
 function related(report) {
  const score = candidate => candidate.tickers.filter(code=>report.tickers.includes(code)).length*3 +
   (report.sector&&candidate.sector===report.sector?2:0)+(candidate.category===report.category?1:0);
  return ordered.filter(candidate=>candidate.id!==report.id&&score(candidate)>0).sort((a,b)=>score(b)-score(a)||newest(a,b)).slice(0,6);
 }
 const download = report => `<a class="btn" href="${report.pdf}" download="MAPS-Research-${report.id}.pdf">${icon('download')}${tr('Download PDF','Unduh PDF')}</a>`;
 function reader(report) {
  const summary = () => `<div class="rp-reading" lang="${report.language}">
   <h2 lang="${state.language}">${tr('Executive summary','Ringkasan eksekutif')}</h2><p class="rp-lead">${esc(report.summary)}</p>
   <h2 lang="${state.language}">${tr('Key highlights','Poin utama')}</h2><ul>${report.highlights.map(item=>`<li>${esc(item)}</li>`).join('')}</ul></div>`;
  const body = view.reader==='pdf' ? `<div class="rp-pdf"><iframe title="${esc(report.title+' (PDF)')}" src="${report.pdf}"></iframe>
   <a class="rp-link" href="${report.pdf}" target="_blank" rel="noopener">${tr('Open PDF in a new tab','Buka PDF di tab baru')}</a></div>` :
   view.reader==='related' ? rows(related(report),{summary:true}) : summary();
  return `<article class="rp-reader panel"><header class="rp-reader-head"><div class="rp-reader-info">
   ${eyebrow(report)}<h1 id="rp-detail-title" tabindex="-1" lang="${report.language}">${esc(report.title)}</h1>
   <div class="rp-meta">${author(report.analyst)}${time(report.date)}<span>${languageNames[report.language]}</span></div>${tickers(report.tickers)}</div>
   <div class="rp-inline rp-reader-actions">${saveButton(report.id)}${download(report)}</div></header>
   ${tablist(readerTabs,view.reader,'reader',tr('Report sections','Bagian laporan'),'rp-subtabs')}
   <div id="rp-reader-content" role="tabpanel" aria-labelledby="rp-reader-${view.reader}">${body}</div></article>`;
 }
 function detail() {
  const report=reports.get(view.detail);
  const markup=report?reader(report):`<h1 id="rp-detail-title" tabindex="-1">${tr('Research item unavailable','Item riset tidak tersedia')}</h1>`;
  return `<div class="rp-detail-tools">${button('back',tr('Back','Kembali'),'arrow-left','','rp-quiet')}<p>${esc(notice())}</p></div>${markup}`;
 }
 function page() {
  return `${MAPSWidgets.guideTabs()}<div class="rp-portal content-page">${view.detail?detail():listing()}</div>`;
 }

 function stockResearch(ticker) {
  const item = recommendations.get(ticker);
  const relatedItems = ordered.filter(report=>report.tickers.includes(ticker)&&report.id!==item?.reportId).slice(0,5);
  if (!item && !relatedItems.length) return '';
  return `<section class="rp-stock" aria-label="${tr('Research Portal coverage','Cakupan Portal Riset')}">
   ${sectionHead(tr('Research Portal coverage','Cakupan Portal Riset'))}<p class="rp-caption">${esc(notice())}</p>
   ${item?recommendationCard(item):''}
   ${relatedItems.length?`<h3>${tr('Related research','Riset terkait')}</h3>${rows(relatedItems,{tags:false})}`:''}</section>`;
 }

 function refresh(focus,scrollTop) {
  const portal=document.querySelector('.rp-portal');
  if (!portal) return;
  const current=workspace(), offset=scrollTop??current.scrollTop;
  portal.innerHTML=view.detail?detail():listing();
  icons();
  current.scrollTop=offset;
  if (focus) portal.querySelector(focus)?.focus({preventScroll:true});
 }
 function refreshResults() {
  const results=document.getElementById('rp-tab-content');
  if (!results) return;
  results.innerHTML=resultPanel();
  icons();
 }
 const researchRoute = /^#research(?:\/report\/([a-z0-9-]+))?$/;
 const isResearchRoute = hash => hash==='#research'||hash.startsWith('#research/');
 let activeRoute='';
 function route() {
  if (!MAPSDemoLogin.isLoggedIn()) return;
  let hash=location.hash;
  if (!isResearchRoute(hash)) {
   activeRoute='';
   if (state.page==='research') openHomePage();
   return;
  }
  const match=hash.match(researchRoute);
  if (!match) {
   hash='#research';
   history.replaceState({mapsPage:'research'},'',hash);
  }
  if (activeRoute===hash && state.page==='research') return;
  activeRoute=hash;
  view.detail=match?.[1]??null;
  view.reader=Object.hasOwn(readerTabs,history.state?.rpReader)?history.state.rpReader:'summary';
  if (reports.has(view.detail)) rememberReport(view.detail);
  const scroll=history.state?.rpScroll??0, focus=history.state?.rpFocus || (view.detail?'#rp-detail-title':'#rp-tab-'+view.tab);
  if (state.page==='research'&&document.querySelector('.rp-portal')) refresh(focus,scroll);
  else {
   state.page='research';
   state.selected.clear();
   render();
   workspace().scrollTop=scroll;
   document.querySelector(focus)?.focus({preventScroll:true});
  }
 }
 function open() {
  if (location.hash!=='#research') history.pushState({mapsPage:'research'},'','#research');
  route();
 }
 function openDetail(id,trigger) {
  const focus=trigger.dataset.rpReport ? `[data-rp-report="${id}"]` : null;
  const hash='#research/report/'+id;
  if (location.hash !== hash) {
   history.replaceState({...history.state,rpScroll:workspace().scrollTop,rpFocus:focus,rpReader:view.reader},'');
   history.pushState({mapsPage:'research',rpBack:true},'',hash);
  }
  route();
 }
 function clearRoute() {
  if (state.page!=='research' && isResearchRoute(location.hash)) {
   activeRoute='';
   history.pushState({mapsPage:state.page},'',location.pathname+location.search);
  }
 }
 function selectTab(tab) {
  view.tab=tab;
  view.query='';
  view.filter={...defaults};
  view.filtersOpen=false;
  refresh('#rp-tab-'+tab,0);
 }
 function selectPersonal(key) {
  view.personal=key;
  if (view.tab!=='personal') selectTab('personal');
  else refresh('#rp-subtab-'+key);
 }
 function toggle(list,id) {
  const items=prefs[list], index=items.indexOf(id);
  if (index===-1) items.unshift(id);
  else items.splice(index,1);
  savePreferences();
 }
 function updateSaveControls(id) {
  for (const control of document.querySelectorAll(`[data-rp-save="${id}"]`)) {
   const saved=prefs.saved.includes(id), text=saved?tr('Remove from saved reports','Hapus dari laporan tersimpan'):tr('Save report','Simpan laporan');
   control.setAttribute('aria-pressed',String(saved));
   control.setAttribute('aria-label',text);
   control.title=text;
   control.innerHTML=icon(saved?'bookmark-check':'bookmark')+(control.classList.contains('icon-btn')?'':esc(saved?tr('Saved','Tersimpan'):text));
  }
  icons();
 }

 document.addEventListener('click',event=>{
  const trigger=event.target.closest('button');
  if (!trigger) return;
  const d=trigger.dataset;
  if (d.rpReport&&reports.has(d.rpReport)) return openDetail(d.rpReport,trigger);
  if (d.rpSave&&reports.has(d.rpSave)&&trigger.closest('.rp-portal,.rp-stock')) {
   toggle('saved',d.rpSave);
   if (state.page==='research'&&!view.detail&&view.tab==='personal'&&view.personal==='saved'&&!hasSearch()) refresh('#rp-subtab-saved');
   else updateSaveControls(d.rpSave);
   return;
  }
  if (!trigger.closest('.rp-portal')) return;
  if (d.rpBack!==undefined) {
   if (history.state?.rpBack) history.back();
   else {history.replaceState({mapsPage:'research'},'','#research');route();}
   return;
  }
  if (d.rpTab) return selectTab(d.rpTab);
  if (d.rpSubtab||d.rpPersonal) return selectPersonal(d.rpSubtab||d.rpPersonal);
  if (d.rpReader) {view.reader=d.rpReader;return refresh('#rp-reader-'+d.rpReader);}
  if (d.rpFilters!==undefined) {
   view.filtersOpen=!view.filtersOpen;
   trigger.setAttribute('aria-expanded',String(view.filtersOpen));
   document.getElementById('rp-filters').hidden=!view.filtersOpen;
   return;
  }
  if (d.rpReset!==undefined) {
   view.query='';view.filter={...defaults};return refresh('#rp-query');
  }
  if (d.rpAlertEdit) {
   view.alertEdit=d.rpAlertEdit;return refresh('[data-rp-alert-type]');
  }
  if (d.rpAlertCancel!==undefined) {
   view.alertEdit=null;return refresh('[data-rp-alert-edit="new"]');
  }
  if (d.rpAlertRemove) {
   prefs.alerts=prefs.alerts.filter(rule=>rule.id!==d.rpAlertRemove);
   if (view.alertEdit===d.rpAlertRemove) view.alertEdit=null;
   savePreferences();return refresh('[data-rp-alert-edit="new"]');
  }
  if (d.rpSimulate!==undefined) return simulateAlerts();
  if (d.rpInbox) {
   const item=prefs.inbox.find(row=>row.id===d.rpInbox);
   if (item) {item.read=true;savePreferences();openDetail(item.report,trigger);}
  }
 });
 document.addEventListener('input',event=>{
  if (event.target.id!=='rp-query') return;
  view.query=event.target.value;
  refreshResults();
 });
 document.addEventListener('change',event=>{
  const {target}=event, d=target.dataset;
  if (Object.hasOwn(defaults,d.rpFilter)) {
   view.filter[d.rpFilter]=target.value;return refreshResults();
  }
  if (Object.hasOwn(d,'rpArchive')) {view.archive=target.value;return refresh('[data-rp-archive]');}
  if (Object.hasOwn(d,'rpMonth')) {view.month=target.value;return refresh('[data-rp-month]');}
  if (Object.hasOwn(d,'rpRecRating')) {view.rating=target.value;return refresh('[data-rp-rec-rating]');}
  if (Object.hasOwn(d,'rpAlertType')) {
   document.querySelector('[data-rp-alert-value]').innerHTML=alertTargetOptions(target.value,'');
  }
  if (d.rpAlertEnabled) {
   const rule=prefs.alerts.find(item=>item.id===d.rpAlertEnabled);
   if (rule) {rule.enabled=target.checked;savePreferences();}
  }
 });
 document.addEventListener('submit',event=>{
  if (event.target.matches('.rp-search')) {event.preventDefault();return;}
  if (event.target.id!=='rp-alert-form') return;
  event.preventDefault();
  const values=new FormData(event.target), type=values.get('type'), value=values.get('value');
  if (!alertOptions[type]?.some(([key])=>key===value)) return;
  const rule=prefs.alerts.find(item=>item.id===view.alertEdit);
  if (rule) {
   if (rule.type!==type || rule.value!==value) {
    // A changed rule can match the same report for a different reason.
    Object.assign(rule,{id:crypto.randomUUID(),type,value});
   }
  } else prefs.alerts.push({id:crypto.randomUUID(),type,value,enabled:true});
  view.alertEdit=null;savePreferences();refresh('[data-rp-alert-edit="new"]');
 });
 document.addEventListener('keydown',event=>{
  const tab=event.target.closest('.rp-tabs > [role="tab"]');
  if (!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
  event.preventDefault();
  const items=[...tab.parentElement.children], current=items.indexOf(tab);
  const next=event.key==='Home'?0:event.key==='End'?items.length-1:(current+(event.key==='ArrowRight'?1:-1)+items.length)%items.length;
  const id=items[next].id;
  items[next].click();
  const selected=document.getElementById(id);
  selected?.focus({preventScroll:true});
  selected?.scrollIntoView({block:'nearest',inline:'nearest'});
 });
 window.addEventListener('popstate',route);
 window.addEventListener('hashchange',route);
 window.MAPSResearch={page,open,stockResearch,clearRoute};
 if (isResearchRoute(location.hash)) route();
 else if (state.page==='research') open();
})();
