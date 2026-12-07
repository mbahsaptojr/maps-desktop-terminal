'use strict';

(() => {
 const D = MAPSResearchData;
 const reports = new Map(D.reports.map(item => [item.id,item]));
 const analysts = new Map(D.analysts.map(item => [item.id,item]));
 const recommendations = new Map(D.recommendations.map(item => [item.ticker,item]));
 const newest = (a,b) => b.date.localeCompare(a.date);
 const ordered = [...D.reports].sort(newest);
 const latestEditions = D.publications.map((_,i) => ordered.find(report => report.series === i));
 const storageKey = 'maps-research-v1';
 const defaults = {category:'',sector:'',analyst:'',from:'',to:'',language:'',rating:'',sort:'relevance'};
 const view = {
  tab:'overview',personal:'watchlist',query:'',scope:'tab',filter:{...defaults},filtersOpen:false,
  archive:'',month:'',archiveDate:'',equityTicker:'',sectorFilter:'',fixedTopic:'',rating:'',changesOnly:false,
  detail:null,preview:'bbca',reader:'summary',alertEdit:null,
 };
 const tabControls = {
  archive:'[data-rp-archive]',month:'[data-rp-month]',archiveDate:'[data-rp-archive-date]',
  equityTicker:'[data-rp-equity-ticker]',sectorFilter:'[data-rp-sector-filter]',fixedTopic:'[data-rp-fixed-topic]',
  rating:'[data-rp-rec-rating]',changesOnly:'[data-rp-changes-only]',
 };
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
 const fixedTopics = {rates:['Rates','Suku bunga'],auctions:['Auctions','Lelang'],credit:['Credit','Kredit']};
 const strategyTopics = {outlook:['Outlook','Prospek'],theme:['Investment Theme','Tema Investasi'],model:['Model Portfolio','Portofolio Model']};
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
 const choiceField = (name,text,choices,selected) => `<label class="rp-field">${esc(text)}<select data-rp-${name}>${choices.map(([key,title])=>option(key,title,selected)).join('')}</select></label>`;
 const button = (name,text,iconName='',value='',style='') => `<button type="button" class="btn ${style}" data-rp-${name}="${esc(value)}">${iconName?icon(iconName):''}${esc(text)}</button>`;
 const stock = (ticker,style='ticker') => {
  const action=tr('View stock','Lihat saham');
  return `<a class="${style==='action'?'btn rp-view-stock':style==='icon'?'icon-btn small rp-stock-link':'rp-ticker'}" href="#watchlist/${ticker}" data-detail-stock="${ticker}" aria-label="${action} ${ticker}" title="${action} ${ticker}">${style==='action'?action:style==='icon'?icon('chart-candlestick'):ticker}</a>`;
 };
 const tickers = items => items.length ? `<div class="rp-tickers">${items.map(ticker=>stock(ticker)).join('')}</div>` : '';
 const reportTickers = report => report.tickers.length?`<div class="rp-tickers">${report.tickers.map(ticker=>stock(ticker,report.title.startsWith(ticker+':')?'icon':'ticker')).join('')}</div>`:'';
 const time = value => `<time datetime="${value}">${date(value)}</time>`;
 const empty = (text,action='') => `<div class="rp-empty"><p>${esc(text)}</p>${action}</div>`;
 const title = (tag,text) => `<${tag}>${esc(text)}</${tag}>`;
 const sectionHead = (text,action='') => `<header class="rp-section-head">${title('h2',text)}${action}</header>`;
 const artwork = report => {
  const src = report.artwork ? `/assets/research/artwork/${report.artwork}.png` : `/assets/news/${D.images[report.category]}.svg`;
  return `<img class="rp-art" src="${src}" alt="" width="420" height="240">`;
 };
 const reportTitle = (report,tag='h3',trailingIcon='') => `<${tag}><button type="button" class="rp-title-link" lang="${report.language}" data-rp-report="${report.id}">${esc(report.title)}${trailingIcon?icon(trailingIcon):''}</button></${tag}>`;
 const categoryBadge = report => ['equity','daily','strategy'].includes(report.category)?'':
  `<span class="rp-category-badge" data-category="${report.category}">${esc(category(report.category))}</span>`;
 const metadata = report => `<div class="rp-meta">${time(report.date)}</div>`;
 const author = id => `<span>${esc(analysts.get(id).name)}</span>`;
 const saveButton = (id,compact=false) => {
  const saved = prefs.saved.includes(id);
  const text = saved ? tr('Remove from saved reports','Hapus dari laporan tersimpan') : tr('Save report','Simpan laporan');
  return `<button type="button" class="${compact?'icon-btn':'btn'} rp-save" data-rp-save="${id}" aria-label="${text}" aria-pressed="${saved}" title="${text}">${icon(saved?'bookmark-check':'bookmark')}${compact?'':esc(saved?tr('Saved','Tersimpan'):text)}</button>`;
 };
 const linkedRating = report => D.recommendations.find(item => item.reportId === report.id);

 function rows(items,{summary=false,tags=true,titleFirst=false,extra}={}) {
  if (!items.length) return empty(tr('No research to show here yet.','Belum ada riset untuk ditampilkan.'));
  return `<ul class="rp-rows${titleFirst?' rp-publication-rows':''}">${items.map(report => {
   const headline=reportTitle(report);
   const category=categoryBadge(report);
   const chips=tags?reportTickers(report):'';
   const labels=titleFirst&&(category||chips)?`<div class="rp-row-labels">${category}${chips}</div>`:category;
   const preview=report.summary?.trim()||(titleFirst?report.highlights?.find(text=>text?.trim()):'');
   return `<li class="rp-row"><div class="rp-row-copy">
   ${titleFirst?headline+labels:labels+headline}
   ${(summary||titleFirst)&&preview?`<p class="rp-row-preview" lang="${report.language}">${esc(preview)}</p>`:''}
   ${titleFirst?'':chips}${extra?extra(report):''}</div><div class="rp-row-side">${metadata(report)}${saveButton(report.id,true)}</div></li>`;
  }).join('')}</ul>`;
 }
 function visualCard(report,{preview=report.summary,after='',labelText='',titleFirst=false}={}) {
  const headline=reportTitle(report);
  const badges=categoryBadge(report)+(labelText?`<span class="rp-card-label">${esc(labelText)}</span>`:'');
  const labels=badges?`<div class="rp-inline">${badges}</div>`:'';
  return `<article class="rp-visual panel">${artwork(report)}<div class="rp-card-body">
   ${titleFirst?headline+labels:labels+headline}<p lang="${report.language}">${esc(preview)}</p>${after}
   <div class="rp-card-foot">${metadata(report)}${saveButton(report.id,true)}</div>
  </div></article>`;
 }
 const takeaway = (report,text=report.highlights[0]) => `<p class="rp-takeaway" lang="${report.language}">${esc(text)}</p>`;
 function miniDaily() {
  const sameDate=latestEditions.every(report=>report.date===latestEditions[0].date);
  const heading=tr('Daily Briefings','Ringkasan Harian');
  return `<section class="rp-daily panel" aria-label="${heading}">
   ${dashboardHead(heading,sameDate?date(latestEditions[0].date):'')}
   <ul>${latestEditions.map(report=>{
    const publication={...report,title:D.publications[report.series]};
    const brief=report.highlights.reduce((shortest,text)=>text.length<shortest.length?text:shortest);
    return `<li><div>${reportTitle(publication)}${sameDate?'':`<span class="rp-edition">${time(report.date)}</span>`}</div>${saveButton(report.id,true)}${takeaway(report,brief)}</li>`;
   }).join('')}</ul>
   ${button('tab',tr('All reports','Semua laporan'),'arrow-right','daily','rp-quiet small')}</section>`;
 }
 function coverageRank(report,tickers) {
  if (report.category==='equity'&&report.tickers.length===1&&tickers.includes(report.tickers[0])) return 2;
  return report.tickers.some(ticker=>tickers.includes(ticker)) ? 1 : 0;
 }
 function matchingReports(key) {
  const tickers=D[key];
  return ordered.filter(report=>coverageRank(report,tickers))
   .sort((a,b)=>coverageRank(b,tickers)-coverageRank(a,tickers)||newest(a,b));
 }
 function matchReason(key,report) {
  const matches=D[key].filter(ticker=>report.tickers.includes(ticker)&&!report.title.startsWith(ticker+':')).join(', ');
  if(!matches)return '';
  return `<p class="rp-match-reason">${esc(key==='watchlist'?tr('Matches '+matches+' on your watchlist.','Cocok dengan '+matches+' di watchlist Anda.'):
   tr('Matches '+matches+' in your portfolio.','Cocok dengan '+matches+' di portofolio Anda.'))}</p>`;
 }
 function personalPreview(key) {
  const name=key==='watchlist'?tr('Watchlist Matches','Riset terkait Watchlist'):tr('Portfolio Matches','Riset terkait portofolio');
  return `<section class="panel rp-match-card" aria-label="${name}">${dashboardHead(name,`${D[key].length} ${tr('tickers','kode')}`)}
   <div class="rp-context-body">${tickers(D[key])}<ul class="rp-context-list">${matchingReports(key).slice(0,2).map(report=>
    `<li><button class="rp-title-link" type="button" data-rp-preview="${report.id}" lang="${report.language}">${esc(report.title)}</button></li>`).join('')}</ul>
   ${button('personal',tr('View all','Lihat semua'),'arrow-right',key,'rp-quiet small')}</div></section>`;
 }
 const dashboardHead=(name,meta='')=>`<header class="panel-header rp-dashboard-head"><h2 class="panel-title">${esc(name)}</h2>${meta?`<span>${esc(meta)}</span>`:''}</header>`;
 function feed(items,selected) {
  return `<section class="panel rp-feed" aria-label="${tr('Research Feed','Feed Riset')}">${dashboardHead(tr('Research Feed','Feed Riset'),`${items.length} ${tr('reports','laporan')}`)}
   <ul class="rp-feed-list">${items.map(report=>{
    const item=linkedRating(report);
    return `<li><button type="button" class="rp-feed-select" data-rp-preview="${report.id}" aria-current="${report.id===selected}" lang="${report.language}">
     <span class="rp-feed-meta">${categoryBadge(report)}${time(report.date)}</span>
     <strong>${esc(report.title)}</strong>
     ${item?`<span class="rp-feed-rating">${ratingBadge(item.rating)}<span class="${item.upside<0?'down':'up'}">${signed(item.upside)} ${item.upside<0?tr('downside','potensi turun'):tr('upside','potensi naik')}</span></span>`:
      report.summary&&['sector','fixed'].includes(report.category)?`<span class="rp-feed-summary">${esc(report.summary)}</span>`:''}
    </button>${saveButton(report.id,true)}</li>`;
   }).join('')}</ul></section>`;
 }
 function reportPreview(report) {
  if(!report)return `<div class="panel rp-preview">${empty(tr('No reports match your filters.','Tidak ada laporan yang cocok.'))}</div>`;
  const rating=linkedRating(report),ticker=rating?.ticker||(report.tickers.length===1?report.tickers[0]:'');
  const forecast=report.forecast;
  return `<article class="panel rp-preview rp-feature" aria-label="${tr('Report preview','Pratinjau laporan')}" data-rp-preview-id="${report.id}">
   <header class="rp-preview-head"><div class="rp-meta">${categoryBadge(report)}${author(report.analyst)}${time(report.date)}</div>
    ${rating?`<span class="rp-demo-rating">${tr('Demo rating','Rekomendasi demo')} ${ratingBadge(rating.rating)}</span>`:''}</header>
   <div class="rp-preview-copy" lang="${report.language}"><h2 tabindex="-1">${esc(report.title)}</h2>${report.summary?`<p>${esc(report.summary)}</p>`:''}</div>
   ${rating?ratingValues(rating):''}
   ${forecast?`<div class="rp-preview-table"><table class="data"><caption class="sr-only">${tr('Illustrative estimates','Estimasi ilustratif')}</caption>
    <thead><tr><th scope="col">${tr('Metric','Metrik')}</th>${forecast.years.map(year=>`<th scope="col">${esc(year)}</th>`).join('')}</tr></thead>
    <tbody>${forecast.metrics.map(([metric,...values])=>`<tr><th scope="row">${esc(metric)}</th>${values.map(value=>`<td>${esc(value)}</td>`).join('')}</tr>`).join('')}</tbody>
   </table></div>`:''}
   ${report.highlights.length?`<section class="rp-thesis"><h3>${tr('Key Thesis Highlights','Poin Utama')}</h3><ul lang="${report.language}">${report.highlights.map(item=>`<li>${icon('circle-check')}<span>${esc(item)}</span></li>`).join('')}</ul></section>`:''}
   <footer class="rp-preview-actions"><div class="rp-inline">${ticker?`<button type="button" class="btn small buy" data-action="portfolio-buy" data-code="${esc(ticker)}" aria-label="Buy ${esc(ticker)}">Buy</button>
    ${button('chart',tr('Open Chart','Buka Chart'),'chart-candlestick',ticker,'small')}`:''}</div>
    <div class="rp-inline">${button('report',tr('Read analysis','Baca analisis'),'',report.id,'orange small')}${saveButton(report.id,true)}</div></footer>
  </article>`;
 }
 function overview() {
  const recentDaily=ordered.filter(report=>report.category==='daily'&&!latestEditions.includes(report)).slice(0,2);
  const headlines=ordered.filter(report=>report.category!=='daily');
  const items=[...new Set(['bbca','banks','auction','outlook',...recentDaily.map(report=>report.id),...headlines.map(report=>report.id)])]
   .slice(0,12).map(id=>reports.get(id));
  const selected=reports.get(view.preview)||items[0];
  return `<div class="rp-overview">
   <div class="rp-personal-previews">${miniDaily()}${personalPreview('watchlist')}${personalPreview('portfolio')}</div>
   ${feed(items,selected?.id)}${reportPreview(selected)}</div>`;
 }
 function daily() {
  const months = [...new Set(ordered.filter(r => r.category==='daily').map(r => r.date.slice(0,7)))];
  const archive = ordered.filter(report => report.category==='daily' && !latestEditions.includes(report)
   && (!view.archive||String(report.series)===view.archive) && (!view.month||report.date.startsWith(view.month))
   && (!view.archiveDate||report.date===view.archiveDate));
  const editionsByDay = new Map();
  for (const report of archive) {
   if (!editionsByDay.has(report.date)) editionsByDay.set(report.date,[]);
   editionsByDay.get(report.date).push(report);
  }
  const monthLabel = month => new Intl.DateTimeFormat(tr('en-GB','id-ID'),{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01'));
  const publicationChoices = [['',tr('All publications','Semua publikasi')],...D.publications.map((name,i)=>[String(i),name])];
  const monthChoices = [['',tr('All months','Semua bulan')],...months.map(month=>[month,monthLabel(month)])];
  return `<section class="rp-latest-editions">${sectionHead(tr('Latest editions','Edisi terbaru'))}<div class="rp-cards">${latestEditions.map(report=>visualCard(report,{titleFirst:true})).join('')}</div></section>
   <section class="rp-panel panel rp-publication-archive">${sectionHead(tr('Publication archive','Arsip publikasi'))}
   <div class="rp-inline rp-archive">${choiceField('archive',tr('Publication','Publikasi'),publicationChoices,view.archive)}
   ${choiceField('month',tr('Month','Bulan'),monthChoices,view.month)}
   <label class="rp-field">${tr('Publication date','Tanggal publikasi')}<input type="date" data-rp-archive-date value="${esc(view.archiveDate)}"></label>
   ${view.archive||view.month||view.archiveDate?button('archive-reset',tr('Clear archive filters','Reset filter arsip'),'rotate-ccw','','rp-quiet'):''}</div>
   ${archive.length?[...editionsByDay].map(([day,items])=>`<section class="rp-archive-day" data-rp-archive-day="${day}">
   <h3>${time(day)}</h3>${rows(items,{titleFirst:true})}</section>`).join(''):
   empty(tr('No archived editions match these filters.','Tidak ada edisi arsip yang cocok.'))}</section>`;
 }
 const reportsFor = key => ordered.filter(report => report.category === key);
 function equity() {
  const ticker = view.equityTicker;
  const items = reportsFor('equity').filter(report=>!ticker||report.tickers.includes(ticker));
  const choices = [['',tr('All covered stocks','Semua saham dalam cakupan')],...Object.entries(D.companies).map(([code,[company]])=>[code,code+' · '+company])];
  return `<section class="rp-panel panel rp-coverage">${sectionHead(tr('Stock coverage','Cakupan saham'))}
   <div class="rp-inline rp-tab-controls">${choiceField('equity-ticker',tr('Find research by ticker','Cari riset berdasarkan kode saham'),choices,ticker)}
   ${ticker?stock(ticker,'action'):''}</div>
   ${ticker&&items.length?`<p class="rp-caption rp-coverage-date">${tr('Latest research','Riset terbaru')} · ${time(items[0].date)}</p>`:''}</section>
   <section class="rp-panel panel">${sectionHead(tr('Company analysis','Analisis perusahaan'))}${rows(items,{titleFirst:true})}</section>`;
 }
 function sectorPage() {
  const outlooks=reportsFor('sector');
  const sectors=[...new Set(outlooks.map(report=>report.sector))];
  const choices=[['',tr('All sectors','Semua sektor')],...sectors.map(key=>[key,sector(key)])];
  const coverage = report => `<div class="rp-sector-coverage">
   <span class="rp-caption">${tr('Covered tickers','Saham dalam cakupan')}</span>
   <ul>${report.tickers.map(ticker=>`<li>${button('company-research',tr('Find '+ticker+' research','Cari riset '+ticker),'search',ticker)}
   ${stock(ticker,'action')}</li>`).join('')}</ul></div>`;
  const cards=outlooks.filter(report=>!view.sectorFilter||report.sector===view.sectorFilter);
  return `<section>${sectionHead(tr('Sector outlooks','Prospek sektor'),choiceField('sector-filter',tr('Sector','Sektor'),choices,view.sectorFilter))}
   <div class="rp-cards">${cards.map(report=>visualCard(report,{labelText:sector(report.sector),after:coverage(report)})).join('')}</div></section>`;
 }
 function economy() {
  const sampleDate=ordered[0].date;
  const nextEvent=D.calendar.find(event=>event.date>=sampleDate);
  return `<div class="rp-overview-grid rp-economy"><section class="rp-panel panel">${sectionHead(tr('Macro research','Riset makroekonomi'))}${rows(reportsFor('economy'),{summary:true})}</section>
   <section class="rp-panel panel">${sectionHead(tr('Economic calendar','Kalender ekonomi'))}
   <p class="rp-caption">${tr('Illustrative schedule as of','Jadwal ilustratif per')} ${time(sampleDate)}</p>
   <ul class="rp-calendar">${D.calendar.map(event=>`<li ${event===nextEvent?'class="is-next"':''}>
    <div class="rp-calendar-date">${time(event.date)}${event.time?`<time datetime="${event.date}T${event.time}+07:00">${esc(event.time)} WIB</time>`:''}</div>
    <div><strong>${esc(label(event.title))}</strong>${event===nextEvent?`<span class="rp-calendar-next">${tr('Next event','Acara berikutnya')}</span>`:''}
    ${event.reportId?button('report',tr('Related research','Riset terkait'),'arrow-right',event.reportId,'rp-quiet'):''}</div><span>${esc(event.source)}</span></li>`).join('')}</ul></section></div>`;
 }
 function fixed() {
  const choices=[['',tr('All topics','Semua topik')],...Object.entries(fixedTopics).map(([key,name])=>[key,label(name)])];
  const items=reportsFor('fixed').filter(report=>!view.fixedTopic||report.topic===view.fixedTopic);
  const details = report => `<div class="rp-inline rp-report-details"><span>${esc(label(fixedTopics[report.topic]))}</span>
   ${report.tenor?`<span>${tr('Tenor','Tenor')} · ${esc(label(report.tenor))}</span>`:''}
   ${report.auctionDate?`<span>${tr('Auction date','Tanggal lelang')} · ${time(report.auctionDate)}</span>`:''}</div>`;
  return `<section class="rp-panel panel">${sectionHead(tr('Fixed Income research','Riset pendapatan tetap'),
   choiceField('fixed-topic',tr('Topic','Topik'),choices,view.fixedTopic))}${rows(items,{summary:true,extra:details})}</section>`;
 }
 function strategy() {
  return `<section>${sectionHead(tr('Market outlook & themes','Prospek pasar & tema'))}
   <div class="rp-cards">${reportsFor('strategy').map(report=>visualCard(report,{
    labelText:label(strategyTopics[report.topic]),preview:report.highlights[0],
    after:report.horizon?`<div class="rp-report-details">${tr('Horizon','Horizon')} · ${esc(report.horizon)}</div>`:'',
   })).join('')}</div></section>`;
 }
 function ratingBadge(rating) {
  return `<span class="rp-rating rp-rating-${rating.toLowerCase()}">${rating}</span>`;
 }
 function ratingValues(item,targetLabel=tr('Target','Target harga')) {
  return `<dl class="rp-rating-values"><div><dt>${tr('Reference','Harga acuan')}</dt><dd>${price(item.price)}</dd></div><div><dt>${targetLabel}</dt><dd>${price(item.target)}</dd></div>
   <div><dt>${item.upside<0?tr('Downside','Potensi turun'):tr('Upside','Potensi naik')}</dt><dd class="rp-return">${signed(item.upside)}</dd></div></dl>`;
 }
 function recommendationChanges(item) {
  const previous = item.history.filter(entry=>entry.date<item.date).sort(newest)[0];
  if (!previous) return [];
  const changes=[];
  if (ratings.includes(previous.rating)&&previous.rating!==item.rating) changes.push([tr('Rating','Rekomendasi'),previous.rating,item.rating]);
  if (Number.isFinite(previous.target)&&previous.target!==item.target) changes.push([tr('Target price','Target harga'),price(previous.target),price(item.target)]);
  return changes;
 }
 function recommendationCard(item) {
  const report = reports.get(item.reportId), changes=recommendationChanges(item);
  return `<article class="rp-rec panel" data-rp-recommendation="${item.ticker}"><div class="rp-rec-top"><div>${stock(item.ticker)} <h3>${esc(D.companies[item.ticker][0])}</h3></div>
   <div class="rp-rec-rating"><span class="rp-caption">${tr('Demo rating','Rekomendasi demo')}</span>${ratingBadge(item.rating)}</div></div>
   ${ratingValues(item)}${changes.length?`<ul class="rp-rec-changes">${changes.map(([name,from,to])=>`<li>${esc(name)} <strong>${esc(from)} → ${esc(to)}</strong></li>`).join('')}</ul>`:''}
   <p lang="${report.language}">${esc(report.summary)}</p>
   <div class="rp-meta">${author(item.analyst)}${time(item.date)}</div>
   <details><summary>${tr('Rating and target history','Riwayat rekomendasi dan target')}</summary><ul>${item.history.map(previous=>`<li>${time(previous.date)} · ${previous.rating} · ${price(previous.target)}</li>`).join('')}</ul></details>
   ${button('report',tr('Read research','Baca riset'),'arrow-right',item.reportId,'rp-quiet')}</article>`;
 }
 function recommendationPage() {
  const items = [...D.recommendations].sort(newest).filter(item=>(!view.rating||item.rating===view.rating)
   && (!view.changesOnly||recommendationChanges(item).length));
  const choices=[['',tr('All ratings','Semua rekomendasi')],...ratings.map(rating=>[rating,rating])];
  return `<section>${sectionHead(tr('Analyst recommendations','Rekomendasi analis'),`<div class="rp-inline">
   ${choiceField('rec-rating',tr('Rating','Rekomendasi'),choices,view.rating)}
   <label class="rp-inline rp-checkbox"><input type="checkbox" data-rp-changes-only ${view.changesOnly?'checked':''}>${tr('Changes only','Hanya perubahan')}</label></div>`)}
   ${items.length?`<div class="rp-cards">${items.map(recommendationCard).join('')}</div>`:
   empty(tr('No recommendations match these filters.','Tidak ada rekomendasi yang cocok.'))}</section>`;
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
   <p class="rp-caption">${tr('Test rules against the sample catalog. Alerts stay in this browser.','Uji aturan dengan katalog contoh. Notifikasi tersimpan di browser ini.')}</p>
   ${alertForm()}${prefs.alerts.length?`<ul class="rp-alert-list">${prefs.alerts.map(rule=>`<li>
    <div><strong>${esc(alertValue(rule.type,rule.value))}</strong><span>${esc(label(alertTypes[rule.type]))}</span></div>
    <label class="rp-inline rp-checkbox"><input type="checkbox" data-rp-alert-enabled="${esc(rule.id)}" aria-label="${esc(tr('Enable','Aktifkan')+' '+alertValue(rule.type,rule.value))}" ${rule.enabled?'checked':''}>${tr('Enabled','Aktif')}</label>
    <div class="rp-inline">${button('alert-edit',tr('Edit','Edit'),'',rule.id,'rp-quiet')}${button('alert-remove',tr('Delete','Hapus'),'',rule.id,'rp-quiet')}</div></li>`).join('')}</ul>`:empty(tr('No alert rules yet.','Belum ada aturan notifikasi.'))}
   ${button('simulate',tr('Test alert rules','Uji aturan notifikasi'),'bell-ring')}</section>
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
   ${prefs[key].length?rows(prefs[key].map(id=>reports.get(id)),{titleFirst:true})
    :key==='saved'?empty(tr('Save a report to find it here.','Simpan laporan agar muncul di sini.'),button('tab',tr('Browse reports','Jelajahi laporan'),'arrow-right','overview')):
    empty(tr('Reports you open will appear here.','Laporan yang Anda buka akan muncul di sini.'))}</section>`;
  } else {
   body=`<section class="rp-panel panel">${sectionHead(label(personalTabs[key]))}${tickers(D[key])}
   ${rows(matchingReports(key),{titleFirst:true,extra:report=>matchReason(key,report)})}</section>`;
  }
  return `${tablist(personalTabs,key,'subtab',tr('My Research sections','Bagian Riset Saya'),'rp-subtabs')}<div id="rp-subtab-content" role="tabpanel" aria-labelledby="rp-subtab-${key}">${body}</div>`;
 }

 const clean = value => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
 const words = value => clean(value).match(/[\p{L}\p{N}]+/gu)||[];
 const allScopeLabel = () => tr('All Research','Semua riset');
 const thisScopeLabel = () => tr('This tab','Tab ini');
 const scopedSearch = () => view.tab!=='overview'&&view.scope==='tab';
 const scopeDescription = () => scopedSearch() ? thisScopeLabel()+' · '+(view.tab==='personal'?label(personalTabs[view.personal]):category(view.tab)) : allScopeLabel();
 const companyQueries=Object.entries(D.companies).map(([ticker,[company]])=>[ticker,words(company).join(' ')]);
 function queryTickers(query) {
  const phrase=' '+query.join(' ')+' ';
  return companyQueries.filter(([ticker,company])=>query.includes(ticker.toLowerCase())||phrase.includes(' '+company+' ')).map(([ticker])=>ticker);
 }
 function inSearchScope(report) {
  if (!scopedSearch()) return true;
  if (view.tab==='recommendations') return Boolean(linkedRating(report));
  if (view.tab==='personal') {
   const key=view.personal;
   if (key==='alerts') return prefs.inbox.some(item=>item.report===report.id);
   return key==='saved'||key==='history' ? prefs[key].includes(report.id) : Boolean(coverageRank(report,D[key]));
  }
  return report.category===view.tab;
 }
 const searchable = new Map(D.reports.map(report => [report.id,clean([
  report.title,report.summary,report.keywords,analysts.get(report.analyst).name,
  ...D.categories[report.category],...(D.sectors[report.sector]||[]),
  ...report.tickers.flatMap(code=>[code,D.companies[code][0]]),
  ...report.highlights,...(report.series!=null?[D.publications[report.series]]:[]),
 ].join(' '))]));
 function filteredReports() {
  const query=words(view.query), f=view.filter;
  if (view.query.trim()&&!query.length) return [];
  const items = ordered.filter(report=>inSearchScope(report)&&query.every(word=>searchable.get(report.id).includes(word))
   && (!f.category||report.category===f.category) && (!f.sector||report.sector===f.sector)
   && (!f.analyst||report.analyst===f.analyst) && (!f.language||report.language===f.language)
   && (!f.from||report.date>=f.from) && (!f.to||report.date<=f.to) && (!f.rating||linkedRating(report)?.rating===f.rating));
  if (f.sort==='oldest') items.sort((a,b)=>newest(b,a));
  if (f.sort==='title') items.sort((a,b)=>a.title.localeCompare(b.title));
  if (f.sort==='relevance'&&query.length) {
   const tickers=queryTickers(query);
   const score=report=>coverageRank(report,tickers)*(query.length+1)
    +query.filter(word=>clean(report.title).includes(word)).length;
   items.sort((a,b)=>score(b)-score(a)||newest(a,b));
  }
  return items;
 }
 const hasSearch = () => view.query.trim() || Object.entries(view.filter).some(([key,value])=>value!==defaults[key]);
 const selectFilter = (key,text,choices) => `<label>${esc(text)}<select data-rp-filter="${key}">${choices.map(([value,name])=>option(value,name,view.filter[key])).join('')}</select></label>`;
 const any = () => ['',tr('All','Semua')];
 function toolbar() {
  return `<div class="rp-tools">
   <form class="rp-search" role="search">${icon('search')}<input id="rp-query" type="search" placeholder="${tr('Search titles, tickers, analysts…','Cari judul, kode saham, analis…')}" aria-label="${tr('Search Research','Cari Riset')}" value="${esc(view.query)}"></form>
   ${view.tab==='overview'?'':
   choiceField('scope',tr('Search scope','Cakupan pencarian'),[['tab',thisScopeLabel()],['all',allScopeLabel()]],view.scope)}
   <button type="button" class="btn" data-rp-filters aria-expanded="${view.filtersOpen}" aria-controls="rp-filters">${icon('sliders-horizontal')}${tr('Filters','Filter')}</button>
   </div>`;
 }
 function filterPanel() {
  return `<div class="rp-filters panel" id="rp-filters" ${view.filtersOpen?'':'hidden'}>
   ${selectFilter('category',tr('Category','Kategori'),[any(),...reportCategories.map(key=>[key,category(key)])])}
   ${selectFilter('sector',tr('Sector','Sektor'),[any(),...Object.keys(D.sectors).map(key=>[key,sector(key)])])}
   ${selectFilter('analyst',tr('Analyst','Analis'),[any(),...D.analysts.map(person=>[person.id,person.name])])}
   ${selectFilter('language',tr('Language','Bahasa'),[any(),...Object.entries(languageNames)])}
   ${selectFilter('rating',tr('Recommendation','Rekomendasi'),[any(),...ratings.map(r=>[r,r])])}
   <label>${tr('Published from','Terbit mulai')}<input type="date" data-rp-filter="from" value="${esc(view.filter.from)}"></label>
   <label>${tr('Published through','Terbit hingga')}<input type="date" data-rp-filter="to" value="${esc(view.filter.to)}"></label>
   ${selectFilter('sort',tr('Sort by','Urutkan'),[['relevance',tr('Relevance','Relevansi')],['newest',tr('Newest first','Terbaru')],['oldest',tr('Oldest first','Terlama')],['title',tr('Title A–Z','Judul A–Z')]])}
   ${button('reset',tr('Reset filters','Reset filter'),'rotate-ccw','', 'rp-quiet')}</div>`;
 }
 function results() {
  const items=filteredReports(), heading=tr('Research results','Hasil riset');
  const inverted = view.filter.from && view.filter.to && view.filter.from > view.filter.to;
  const exactTicker=view.query.trim().toUpperCase();
  const actions=`<div class="rp-inline">${Object.hasOwn(D.companies,exactTicker)?stock(exactTicker,'action'):''}
   ${button('reset',tr('Reset search','Reset pencarian'),'x','','rp-quiet')}</div>`;
  return `<section class="rp-panel panel" aria-label="${heading}">${sectionHead(heading,actions)}
   <p class="rp-caption" role="status">${items.length} ${tr(items.length===1?'report':'reports','laporan')} · <span data-rp-active-scope>${esc(scopeDescription())}</span></p>
   ${items.length?rows(items,{summary:true}):empty(inverted ? tr('The start date must be on or before the end date.','Tanggal mulai harus sebelum atau sama dengan tanggal akhir.') :
   tr('No reports match your search and filters.','Tidak ada laporan yang cocok dengan pencarian dan filter Anda.'),
   scopedSearch()&&!inverted?button('expand-search',tr('Search All Research','Cari di semua riset'),'search'):'')}</section>`;
 }
 function tablist(items,current,kind,name,style) {
  const focusable=Object.hasOwn(items,current)?current:Object.keys(items)[0];
  return `<div class="rp-tabs ${style}" role="tablist" aria-label="${esc(name)}">${Object.entries(items).map(([key,text])=>
   `<button type="button" id="rp-${kind}-${key}" role="tab" aria-selected="${key===current}" aria-controls="rp-${kind}-content" tabindex="${key===focusable?0:-1}" data-rp-${kind}="${key}">${esc(label(text))}</button>`).join('')}</div>`;
 }
 const pages={overview,daily,equity,sector:sectorPage,economy,fixed,strategy,recommendations:recommendationPage,personal};
 function resultPanel() {
  return hasSearch()?results():pages[view.tab]();
 }
 const primaryTabs={overview:D.categories.overview,recommendations:['Recommendation','Rekomendasi'],personal:D.categories.personal};
 const publicationTabs=Object.entries(D.categories).filter(([key])=>!Object.hasOwn(primaryTabs,key));
 function listing() {
  const primary=Object.hasOwn(primaryTabs,view.tab);
  const publications=`<select id="rp-publication" data-rp-publication aria-label="${tr('Publications','Publikasi')}">
   ${option('',tr('Publications','Publikasi'),primary?'':view.tab)}${publicationTabs.map(([key,text])=>option(key,label(text),view.tab)).join('')}</select>`;
  return `<div class="rp-toolbar"><div class="rp-navigation">
   ${tablist(primaryTabs,view.tab,'tab',tr('Research sections','Bagian riset'),'rp-main-tabs')}${publications}</div>${toolbar()}</div>
   ${filterPanel()}<div id="rp-tab-content" class="rp-content" role="${primary?'tabpanel':'region'}" aria-labelledby="${primary?'rp-tab-'+view.tab:'rp-publication'}">${resultPanel()}</div>`;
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
   ${categoryBadge(report)}<h1 id="rp-detail-title" tabindex="-1" lang="${report.language}">${esc(report.title)}</h1>
   <div class="rp-meta">${author(report.analyst)}${time(report.date)}</div>${reportTickers(report)}</div>
   <div class="rp-inline rp-reader-actions">${saveButton(report.id)}${download(report)}</div></header>
   ${tablist(readerTabs,view.reader,'reader',tr('Report sections','Bagian laporan'),'rp-subtabs')}
   <div id="rp-reader-content" role="tabpanel" aria-labelledby="rp-reader-${view.reader}">${body}</div></article>`;
 }
 function detail() {
  const report=reports.get(view.detail);
  const markup=report?reader(report):`<h1 id="rp-detail-title" tabindex="-1">${tr('Research item unavailable','Item riset tidak tersedia')}</h1>`;
  return `<dialog class="rp-report-view" aria-labelledby="rp-detail-title">
   <div class="rp-detail-tools modal-header"><div class="rp-inline">${history.state?.rpParentReport?button('back',tr('Back','Kembali'),'arrow-left','','rp-quiet'):''}<p>${esc(notice())}</p></div>
   <button type="button" class="icon-btn" data-rp-close aria-label="${tr('Close report','Tutup laporan')}">${icon('x')}</button></div>
   <div class="rp-report-body modal-body">${markup}</div></dialog>`;
 }
 const portalContent = () => listing()+(view.detail?detail():'');
 function page() {
  return `${MAPSWidgets.guideTabs()}<div class="rp-portal content-page">${portalContent()}</div>`;
 }
 function afterRender() {
  const drawer=document.querySelector('.rp-report-view:not([open])');
  if (drawer) drawer.showModal();
 }

 function stockResearch(ticker) {
  const item = recommendations.get(ticker);
  if (!item) return '';
  const coverage=tr('Research Portal coverage','Cakupan Portal Riset');
  const issuer=MAPSHub.stockBy(ticker)||{code:ticker};
  return `<section class="rp-stock" aria-label="${coverage}">
   ${sectionHead(coverage)}
   <article class="panel rp-issuer-rec" data-rp-recommendation="${ticker}">
    <header class="rp-issuer-rec-head">
     <div class="rp-issuer-identity">${MAPSHub.logo(issuer)}<div>
      <strong class="rp-issuer-ticker">${esc(ticker)}</strong>
      <h3>${esc(D.companies[ticker][0])}</h3>
     </div></div>
     ${ratingBadge(item.rating)}
    </header>
    ${ratingValues(item,tr('Target Price','Target harga'))}
   </article>
  </section>`;
 }

 function refresh(focus,scrollTop) {
  const portal=document.querySelector('.rp-portal');
  if (!portal) return;
  const current=workspace(), offset=scrollTop??current.scrollTop;
  portal.innerHTML=portalContent();
  icons();
  current.scrollTop=offset;
  afterRender();
  if (focus) (portal.querySelector('.rp-report-view')||portal).querySelector(focus)?.focus({preventScroll:true});
 }
 function refreshResults() {
  const results=document.getElementById('rp-tab-content');
  if (!results) return;
  results.innerHTML=resultPanel();
  icons();
 }
 const listingFocus=()=>Object.hasOwn(primaryTabs,view.tab)?'#rp-tab-'+view.tab:'#rp-publication';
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
  if (hash==='#research'&&history.state?.rpListing) Object.assign(view,history.state.rpListing);
  view.detail=match?.[1]??null;
  view.reader=Object.hasOwn(readerTabs,history.state?.rpReader)?history.state.rpReader:'summary';
  if (reports.has(view.detail)) rememberReport(view.detail);
  const scroll=history.state?.rpScroll??0, focus=history.state?.rpFocus || (view.detail?'#rp-detail-title':listingFocus());
  if (state.page==='research'&&document.querySelector('.rp-portal')) refresh(focus,scroll);
  else {
   state.page='research';
   state.selected.clear();
   render();
   workspace().scrollTop=scroll;
   document.querySelector(focus)?.focus({preventScroll:true});
  }
  if (view.detail) document.querySelector('.rp-report-view')?.classList.add('rp-report-enter');
 }
 function open() {
  if (location.hash!=='#research') history.pushState({mapsPage:'research'},'','#research');
  route();
 }
 function openDetail(id,trigger) {
  const focus=trigger.dataset.rpReport ? `[data-rp-report="${id}"]` : null;
  const hash='#research/report/'+id;
  if (location.hash !== hash) {
   const listing = state.page==='research'&&!view.detail ? {...view,filter:{...view.filter}} : undefined;
   history.replaceState({...history.state,rpScroll:workspace().scrollTop,rpFocus:focus,rpReader:view.reader,rpListing:listing},'');
   const rpParentReport=state.page==='research'&&!!view.detail;
   const previousDepth=history.state?.rpDepth||0;
   const rpDepth=rpParentReport?(previousDepth?previousDepth+1:0):1;
   history.pushState({mapsPage:'research',rpParentReport,rpDepth,rpScroll:workspace().scrollTop},'',hash);
  }
  route();
 }
 function closeDetail() {
  const depth=history.state?.rpDepth||0;
  if (depth) history.go(-depth);
  else {history.replaceState({mapsPage:'research',rpScroll:workspace().scrollTop},'','#research');route();}
 }
 function clearRoute() {
  if (state.page!=='research' && isResearchRoute(location.hash)) {
   activeRoute='';
   history.pushState({mapsPage:state.page},'',location.pathname+location.search);
  }
 }
 function selectTab(tab,focus) {
  view.tab=tab;
  view.query='';
  view.scope='tab';
  view.filter={...defaults};
  view.filtersOpen=false;
  refresh(focus||listingFocus(),0);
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
  if (event.target.matches('.rp-report-view')) return closeDetail();
  const trigger=event.target.closest('button');
  if (!trigger) return;
  const d=trigger.dataset;
  if (d.rpReport&&reports.has(d.rpReport)) return openDetail(d.rpReport,trigger);
  if (d.rpSave&&reports.has(d.rpSave)&&trigger.closest('.rp-portal')) {
   toggle('saved',d.rpSave);
   if (state.page==='research'&&!view.detail&&view.tab==='personal'&&view.personal==='saved') {
    if (!hasSearch()) return refresh('#rp-subtab-saved');
    if (scopedSearch()) return refresh('#rp-query');
   }
   return updateSaveControls(d.rpSave);
  }
  if (!trigger.closest('.rp-portal')) return;
  if (d.rpClose!==undefined) return closeDetail();
  if (d.rpBack!==undefined) return history.back();
  if(d.rpPreview&&reports.has(d.rpPreview)){
   view.preview=d.rpPreview;
   const preview=document.querySelector('.rp-preview');
   if(!preview)return;
   preview.outerHTML=reportPreview(reports.get(view.preview));
   for(const row of document.querySelectorAll('.rp-feed-select'))row.setAttribute('aria-current',String(row.dataset.rpPreview===view.preview));
   icons();
   if(matchMedia('(max-width:700px)').matches)document.querySelector('.rp-preview-copy h2')?.focus();
   return;
  }
  if(d.rpChart)return MAPSStockDetail.openSection(d.rpChart,'Chart');
  if (d.rpTab) return selectTab(d.rpTab);
  if (d.rpCompanyResearch&&Object.hasOwn(D.companies,d.rpCompanyResearch)) {
   view.equityTicker=d.rpCompanyResearch;
   return selectTab('equity',tabControls.equityTicker);
  }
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
  if (d.rpExpandSearch!==undefined) {
   view.scope='all';return refresh('#rp-query');
  }
  if (d.rpArchiveReset!==undefined) {
   Object.assign(view,{archive:'',month:'',archiveDate:''});return refresh(tabControls.archive);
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
 document.addEventListener('cancel',event=>{
  if (!event.target.matches('.rp-report-view')) return;
  event.preventDefault();
  closeDetail();
 },true);
 document.addEventListener('input',event=>{
  if (event.target.id!=='rp-query') return;
  view.query=event.target.value;
  refreshResults();
 });
 document.addEventListener('change',event=>{
  const {target}=event, d=target.dataset;
  if(Object.hasOwn(d,'rpPublication'))return selectTab(target.value||'overview');
  if (Object.hasOwn(defaults,d.rpFilter)) {
   view.filter[d.rpFilter]=target.value;return refreshResults();
  }
  if (Object.hasOwn(d,'rpScope')) {
   view.scope=target.value;return refreshResults();
  }
  const control=Object.entries(tabControls).find(([,selector])=>target.matches(selector));
  if (control) {
   const [key,selector]=control;
   view[key]=target.type==='checkbox'?target.checked:target.value;
   return refresh(selector);
  }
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
 window.MAPSResearch={page,open,stockResearch,clearRoute,afterRender};
 if (isResearchRoute(location.hash)) route();
 else if (state.page==='research') open();
})();
