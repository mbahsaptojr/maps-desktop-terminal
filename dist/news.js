'use strict';
(() => {
  const articles = window.MAPS_NEWS_ARTICLES;
  const categories = ['All', ...new Set(articles.map(article => article.category))];
  const bookmarkKey = 'maps-news-bookmarks-v1';
  let bookmarks = new Set();
  try { const saved=JSON.parse(localStorage.getItem(bookmarkKey)||'[]'); if(Array.isArray(saved))bookmarks=new Set(saved.filter(id=>articles.some(article=>article.id===id))); } catch { /* Start with no bookmarks if stored data is invalid. */ }
  function selectArticles(options = {}, saved = bookmarks) {
    const ids = new Set(saved), query = (options.query||'').trim().toLocaleLowerCase();
    const rows = articles.filter(article => (!options.code||(article.relatedStocks||[]).includes(options.code)) && (!options.category||options.category==='All'||article.category===options.category)
      && (!options.savedOnly||ids.has(article.id)) && (article.title+' '+article.summary+' '+(article.relatedStocks||[]).join(' ')).toLocaleLowerCase().includes(query))
      .sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)||a.id.localeCompare(b.id));
    const pages=Math.max(1,Math.ceil(rows.length/10)), page=Math.max(1,Math.min(pages,Number(options.page)||1));
    return { rows:rows.slice((page-1)*10,page*10), total:rows.length, pages, page };
  }
  const validSourceUrl = value => { try { const url=new URL(value); return ['http:','https:'].includes(url.protocol)?url.href:null; } catch { return null; } };
  const formatter = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',dateStyle:'medium',timeStyle:'short'});
  const dateLabel = value => Number.isFinite(Date.parse(value)) ? formatter.format(new Date(value))+' WIB' : 'Date unavailable';
  const time = article => `<time datetime="${article.date}">${dateLabel(article.date)}</time>`;
  const categoryLabel = category => uiText(category==='All'?'All categories':category);
  const controllers = new Map();
  function createController(key, code = null) {
  const view = { query:'', category:'All', filtersOpen:false, savedOnly:false, page:1, articleId:null, reading:false };
  const scroll = { list:0, reader:0 };
  const prefix = key === 'main' ? '' : key + '-';
  const domId = id => prefix + id;
  const root = () => document.querySelector('[data-news-context="' + key + '"]');
  const byId = id => root()?.querySelector('#' + CSS.escape(domId(id)));
  const filterLabel = () => view.category==='All'?uiText('Filters'):uiText('Filters')+' ('+categoryLabel(view.category)+')';
  const badge = article => `<span class="news-category" data-category="${article.category}">${esc(uiText(article.category))}</span>`;
  const stockTags = article => article.relatedStocks?.length ? `<div class="news-stock-tags" role="group" aria-label="${uiText('Related stocks')}">${article.relatedStocks.map(code=>`
    <a href="#watchlist/${encodeURIComponent(code)}" data-news-stock="${esc(code)}" title="${esc(uiText('Open stock details')+' · '+code)}">${esc(code)}</a>`).join('')}</div>` : '';

  function bookmarkLabel(article) {
    return uiText(bookmarks.has(article.id)?'Unsave article':'Save article')+': '+article.title;
  }

  function bookmarkButton(article) {
    const saved=bookmarks.has(article.id), label=esc(bookmarkLabel(article));
    return `<button type="button" class="icon-btn news-bookmark" data-news-bookmark="${article.id}" aria-pressed="${saved}" aria-label="${label}" title="${label}">${icon(saved?'bookmark-check':'bookmark')}</button>`;
  }

  function headline(article) {
    const selected=article.id===view.articleId;
    return `<article class="news-row" data-news-open="${article.id}" data-selected="${selected}">
      <div class="news-row-copy"><div class="news-row-meta">${badge(article)}${time(article)}</div>
      <h2><button type="button" class="news-headline" id="${domId('news-title-'+article.id)}" aria-controls="${domId('news-reader')}"${selected?' aria-current="true"':''}>${esc(article.title)}</button></h2>
      ${stockTags(article)}</div>${bookmarkButton(article)}</article>`;
  }

  function emptyMessage() {
    return code && !view.query && view.category==='All' && !view.savedOnly ? uiText('No related news')+' · '+code : uiText(view.savedOnly?'No saved articles match this view':'No news matches this view');
  }

  function feed(result) {
    if (!result.total) return `<div class="empty news-empty">
      <strong>${esc(emptyMessage())}</strong><p>${esc(uiText(view.savedOnly?'Save articles using the bookmark icon, or adjust your search and category.':code&&!view.query&&view.category==='All'?'No articles are tagged with this stock yet.':'Try another keyword or category.'))}</p>
      <button type="button" class="btn" data-news-reset>${uiText('Reset filters')}</button></div>`;
    return `<div class="news-feed" aria-label="${uiText('News articles')}">${result.rows.map(headline).join('')}</div>
      <div class="news-list-footer"><span role="status">${(result.page-1)*10+1}–${Math.min(result.page*10,result.total)} of ${result.total} articles</span>
      ${result.pages>1?`<nav class="news-pagination" aria-label="${uiText('News pagination')}">
        <button type="button" class="btn" data-news-page="${result.page-1}" ${result.page===1?'disabled':''}>${uiText('Previous')}</button>
        ${Array.from({length:result.pages},(_,index)=>index+1).map(number=>`<button type="button" class="btn" data-news-page="${number}" aria-label="${uiText('News page')} ${number}"${result.page===number?' aria-current="page"':''}>${number}</button>`).join('')}
        <button type="button" class="btn" data-news-page="${result.page+1}" ${result.page===result.pages?'disabled':''}>${uiText('Next')}</button>
      </nav>`:''}</div>`;
  }

  function detail(article) {
    if (!article) return `<div class="empty news-empty"><strong>${esc(emptyMessage())}</strong></div>`;
    const url=validSourceUrl(article.sourceUrl), body=Array.isArray(article.body)&&article.body.length?article.body:[article.summary];
    return `<header class="news-reader-tools">
      <button type="button" class="btn news-back" data-news-back>${icon('arrow-left')}${uiText('Back to News')}</button>
      <span class="tag demo">${uiText('DEMO ARTICLE · FICTIONAL CONTENT')}</span>${bookmarkButton(article)}</header>
      <article class="news-detail">
        <h2 tabindex="-1" id="${domId('news-article-title')}">${esc(article.title)}</h2>
        <p class="news-detail-summary">${esc(article.summary)}</p>
        <div class="news-meta">${badge(article)}<span>${esc(article.source)}</span>${time(article)}</div>
        ${article.relatedStocks?.length?`<div class="news-related"><span>${uiText('Related stocks')}</span>${stockTags(article)}</div>`:''}
        ${article.image?`<figure><img src="${esc(article.image)}" alt="" width="840" height="480"><figcaption>${uiText('Illustration · sample content')}</figcaption></figure>`:''}
        <div class="news-article-body">${body.map(paragraph=>`<p>${esc(paragraph)}</p>`).join('')}</div>
        ${url?`<a class="btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${uiText('Read Original Article')} ${icon('external-link')}</a>`:''}
      </article>`;
  }

  function selection() {
    const result=selectArticles({...view,code});
    const article=result.rows.find(item=>item.id===view.articleId)||result.rows[0];
    view.page=result.page;
    view.articleId=article?.id??null;
    if (!article) view.reading=false;
    return {result,article};
  }

  function page() {
    const {result,article}=selection();
    return `<div class="news-view${code?' stock-news-view':''}" data-news-context="${key}"${code?` data-news-code="${esc(code)}"`:""}>${code?'':MAPSWidgets.guideTabs()}<div class="content-page news-page" data-reading="${view.reading}">
      <aside class="news-sidebar" aria-label="${uiText('News headlines')}">
        <div class="news-toolbar"><label class="rp-search news-search">${icon('search')}
          <input id="${domId('news-search')}" type="search" aria-label="${uiText('Search news')}" placeholder="${uiText('Search news')}" value="${esc(view.query)}">
        </label>
          <button type="button" class="btn news-filter-toggle" data-news-filters aria-expanded="${view.filtersOpen}" aria-controls="${domId('news-filters')}" aria-label="${esc(filterLabel())}">${icon('sliders-horizontal')}${uiText('Filters')}<span class="news-filter-count" aria-hidden="true" ${view.category==='All'?'hidden':''}>1</span></button>
          <button type="button" class="btn news-saved-filter" data-news-saved aria-pressed="${view.savedOnly}">${icon('bookmark')}${uiText('Saved')}</button>
        </div>
        <div id="${domId('news-filters')}" class="rp-filters news-filter-panel" ${view.filtersOpen?'':'hidden'}>
          <label>${uiText('Category')}<select id="${domId('news-category')}">${categories.map(category=>`<option value="${esc(category)}" ${view.category===category?'selected':''}>${esc(categoryLabel(category))}</option>`).join('')}</select></label>
          <button type="button" class="btn" data-news-reset>${icon('rotate-ccw')}${uiText('Reset filters')}</button>
        </div>
        <div id="${domId('news-results')}" class="news-results" role="region" aria-label="${uiText('News results')}" tabindex="0">${feed(result)}</div>
      </aside>
      <section id="${domId('news-reader')}" class="news-reader" aria-label="${uiText('News article')}" data-article="${view.articleId??''}">${detail(article)}</section>
    </div></div>`;
  }

  function beforeRender() {
    const list=byId('news-results');
    if (!list) return;
    scroll.list=list.scrollTop;
    scroll.reader=byId('news-reader').scrollTop;
  }

  function afterRender() {
    const list=byId('news-results');
    if (!list) return;
    list.scrollTop=scroll.list;
    byId('news-reader').scrollTop=scroll.reader;
  }

  function showReader(reading) {
    view.reading=reading;
    root().querySelector('.news-page').dataset.reading=String(reading);
  }

  function updateReader(article) {
    const reader=byId('news-reader'), id=article?.id??'';
    if (reader.dataset.article===id && article) return;
    reader.dataset.article=id;
    reader.innerHTML=detail(article);
    reader.scrollTop=0;
  }

  function refreshList(resetScroll) {
    const list=byId('news-results'), top=resetScroll?0:list.scrollTop;
    const {result,article}=selection();
    list.innerHTML=feed(result);
    list.scrollTop=top;
    byId('news-category').value=view.category;
    const filters=root().querySelector('[data-news-filters]');
    filters.setAttribute('aria-label',filterLabel());
    filters.querySelector('.news-filter-count').hidden=view.category==='All';
    root().querySelector('[data-news-saved]').setAttribute('aria-pressed',String(view.savedOnly));
    showReader(view.reading);
    updateReader(article);
    icons();
  }

  function changeFilters(changes) {
    Object.assign(view,{page:1,articleId:null,reading:false},changes);
    refreshList(true);
  }

  function toggleBookmark(button) {
    const id=button.dataset.newsBookmark, saved=!bookmarks.has(id);
    saved?bookmarks.add(id):bookmarks.delete(id);
    try { localStorage.setItem(bookmarkKey,JSON.stringify([...bookmarks])); } catch { toast('Bookmark storage is unavailable. Saved articles remain available for this session.'); }
    if (view.savedOnly) {
      const fromReader=button.closest('.news-reader');
      refreshList(false);
      const focus=fromReader?byId('news-article-title'):byId('news-title-'+view.articleId);
      (focus||byId('news-results')).focus({preventScroll:true});
      return;
    }
    const article=articles.find(item=>item.id===id), label=bookmarkLabel(article);
    root().querySelectorAll(`[data-news-bookmark="${id}"]`).forEach(control=>{
      control.setAttribute('aria-pressed',String(saved));
      control.setAttribute('aria-label',label);
      control.title=label;
      control.innerHTML=icon(saved?'bookmark-check':'bookmark');
    });
    icons();
  }

  function openArticle(row,keyboard) {
    const id=row.dataset.newsOpen;
    const previous=root().querySelector('.news-row[data-selected="true"]');
    if (previous) {
      previous.dataset.selected='false';
      previous.querySelector('.news-headline').removeAttribute('aria-current');
    }
    view.articleId=id;
    row.dataset.selected='true';
    row.querySelector('.news-headline').setAttribute('aria-current','true');
    showReader(true);
    updateReader(articles.find(article=>article.id===id));
    icons();
    if (keyboard||root().querySelector('[data-news-back]').getClientRects().length) byId('news-article-title').focus({preventScroll:true});
  }

  document.addEventListener('click',event=>{
    if (!code && event.target.closest('[data-page="news"]')) view.reading=false;
  },true);
  document.addEventListener('click',event=>{
    if (event.target.closest('[data-news-context]')?.dataset.newsContext!==key) return;
    const button=event.target.closest('button');
    if (button?.dataset.newsBookmark) { toggleBookmark(button); return; }
    if (button?.hasAttribute('data-news-back')) {
      showReader(false);
      byId('news-title-'+view.articleId)?.focus({preventScroll:true});
      return;
    }
    if (button?.hasAttribute('data-news-filters')) {
      view.filtersOpen=!view.filtersOpen;
      button.setAttribute('aria-expanded',String(view.filtersOpen));
      byId('news-filters').hidden=!view.filtersOpen;
      return;
    }
    if (button?.hasAttribute('data-news-saved')) { changeFilters({savedOnly:!view.savedOnly}); return; }
    if (button?.hasAttribute('data-news-reset')) {
      byId('news-search').value='';
      changeFilters({query:'',category:'All',savedOnly:false});
      byId('news-search').focus({preventScroll:true});
      return;
    }
    if (button?.dataset.newsPage) {
      changeFilters({page:Number(button.dataset.newsPage)});
      byId('news-results').focus({preventScroll:true});
      return;
    }
    const row=event.target.closest('[data-news-open]');
    if (row&&!event.target.closest('a')) openArticle(row,event.detail===0);
  });
  document.addEventListener('input',event=>{
    if (event.target.id===domId('news-search')) changeFilters({query:event.target.value});
  });
  document.addEventListener('change',event=>{
    if (event.target.id===domId('news-category')) changeFilters({category:event.target.value});
  });
  return {page,beforeRender,afterRender,pageForStock(nextCode){
    if(code!==nextCode){
      code=nextCode;
      Object.assign(view,{query:'',category:'All',filtersOpen:false,savedOnly:false,page:1,articleId:null,reading:false});
      scroll.list=scroll.reader=0;
    }
    return page();
  }};
  }
  const main=createController('main');
  controllers.set('main',main);
  function stockPanel(code, key='main') {
    const id='stock-news-'+encodeURIComponent(key).replace(/%/g,'_');
    let controller=controllers.get(id);
    if (!controller) {
      controller=createController(id,code);
      controllers.set(id,controller);
    }
    return controller.pageForStock(code);
  }
  window.MAPSNews={page:main.page,stockPanel,
    beforeRender:()=>controllers.forEach(controller=>controller.beforeRender()),
    afterRender:()=>controllers.forEach(controller=>controller.afterRender()),
    selectArticles,validSourceUrl,dateLabel};
})();
