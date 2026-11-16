'use strict';
(() => {
  const articles = window.MAPS_NEWS_ARTICLES;
  const categories = ['All', ...new Set(articles.map(article => article.category))];
  const bookmarkKey = 'maps-news-bookmarks-v1';
  const view = { query:'', category:'All', savedOnly:false, page:1, articleId:null };
  let bookmarks = new Set(), listScroll = 0, lastArticle = null;
  try { const saved=JSON.parse(localStorage.getItem(bookmarkKey)||'[]'); if(Array.isArray(saved))bookmarks=new Set(saved.filter(id=>articles.some(article=>article.id===id))); } catch { /* Start with no bookmarks if stored data is invalid. */ }
  function selectArticles(options = view, saved = bookmarks) {
    const ids = new Set(saved), query = (options.query||'').trim().toLocaleLowerCase();
    const rows = articles.filter(article => (!options.category||options.category==='All'||article.category===options.category)
      && (!options.savedOnly||ids.has(article.id)) && (article.title+' '+article.summary+' '+(article.relatedStocks||[]).join(' ')).toLocaleLowerCase().includes(query))
      .sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)||a.id.localeCompare(b.id));
    const pages=Math.max(1,Math.ceil(rows.length/10)), page=Math.max(1,Math.min(pages,Number(options.page)||1));
    return { rows:rows.slice((page-1)*10,page*10), total:rows.length, pages, page };
  }
  const validSourceUrl = value => { try { const url=new URL(value); return ['http:','https:'].includes(url.protocol)?url.href:null; } catch { return null; } };
  const dateLabel = value => Number.isFinite(Date.parse(value)) ? new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',dateStyle:'medium',timeStyle:'short'}).format(new Date(value))+' WIB' : 'Date unavailable';
  function bookmarkButton(article) {
    const saved=bookmarks.has(article.id);
    return `<button class="icon-btn news-bookmark ${saved?'is-saved':''}" data-news-bookmark="${article.id}" aria-pressed="${saved}" aria-label="${saved?'Unsave':'Save'} article: ${esc(article.title)}" title="${saved?'Unsave':'Save'} article">${icon(saved?'bookmark-check':'bookmark')}</button>`;
  }
  const badge = article => `<span class="news-category" data-category="${article.category}">${article.category}</span>`;
  const metadata = article => `<div class="news-meta"><time datetime="${article.date}">${icon('clock-3')}${dateLabel(article.date)}</time><span>${esc(article.source)}</span></div>`;
  const stockTags = article => `<div class="news-stock-tags" aria-label="Related stocks">${article.relatedStocks?.length?article.relatedStocks.map(code=>`<button data-news-stock="${code}" title="Filter demo news related to ${code}" aria-label="News related to ${code}">${code}</button>`).join(''):'<span class="news-market-tag">Market-wide</span>'}</div>`;
  const thumbnail = article => article.image ? `<img class="news-thumbnail" src="${article.image}" alt="" width="224" height="124" loading="lazy">` : `<div class="news-thumbnail news-image-empty" aria-label="No article image">${icon('newspaper')}</div>`;
  function feed() {
    const result=selectArticles();view.page=result.page;
    const rows=result.rows.map(article=>`<article class="news-row" data-news-open="${article.id}">${thumbnail(article)}<div class="news-row-copy">${badge(article)}<h2><button class="news-headline" data-news-open="${article.id}" id="news-title-${article.id}">${esc(article.title)}</button></h2><p>${esc(article.summary)}</p>${stockTags(article)}${metadata(article)}</div>${bookmarkButton(article)}</article>`).join('');
    const empty=`<div class="empty news-empty">${icon(view.savedOnly?'bookmark':'newspaper')}<strong>${view.savedOnly?'No saved articles match this view':'No news matches this view'}</strong><p>${view.savedOnly?'Save articles using the bookmark icon, or adjust your search and category.':'Try another keyword or category.'}</p><button class="btn" data-news-reset>Reset filters</button></div>`;
    return `<section class="panel news-feed" aria-label="News articles">${rows||empty}</section><div class="news-list-footer"><span role="status" aria-live="polite">${result.total?`${(result.page-1)*10+1}–${Math.min(result.page*10,result.total)} of ${result.total} articles`:'0 articles'} · Newest first</span><nav class="news-pagination" aria-label="News pagination"><button class="btn" data-news-page="${result.page-1}" ${result.page===1?'disabled':''}>Previous</button>${Array.from({length:result.pages},(_,i)=>`<button class="btn ${result.page===i+1?'is-current':''}" data-news-page="${i+1}" aria-label="News page ${i+1}" ${result.page===i+1?'aria-current="page"':''}>${i+1}</button>`).join('')}<button class="btn" data-news-page="${result.page+1}" ${result.page===result.pages?'disabled':''}>Next</button></nav></div>`;
  }
  function detail(article) {
    const url=validSourceUrl(article.sourceUrl), body=Array.isArray(article.body)&&article.body.length?article.body:[article.summary];
    return `<div class="news-detail-tools"><button class="btn" data-news-back>${icon('arrow-left')}Back to News</button></div><article class="panel news-detail"><div class="news-detail-heading"><div><span class="tag demo">DEMO ARTICLE · FICTIONAL CONTENT</span>${badge(article)}</div>${bookmarkButton(article)}</div><h2 tabindex="-1" id="news-article-title">${esc(article.title)}</h2>${metadata(article)}${stockTags(article)}${article.image?`<figure><img src="${article.image}" alt="Illustrative ${article.category.toLowerCase()} artwork" width="840" height="480"><figcaption>Illustration · sample content</figcaption></figure>`:''}<p class="news-detail-summary">${esc(article.summary)}</p><div class="news-article-body">${body.map(paragraph=>`<p>${esc(paragraph)}</p>`).join('')}</div>${url?`<a class="btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Read Original Article ${icon('external-link')}</a>`:''}</article>`;
  }
  function page() {
    const article=articles.find(article=>article.id===view.articleId);
    return `<div class="news-view">${MAPSWidgets.guideTabs()}<div class="content-page news-page" data-keep-scroll="news-${article?article.id:'list'}"><header class="news-page-heading">${icon('newspaper')}<div><div class="news-heading-title"><h1>News</h1><span class="tag demo">DEMO CONTENT</span></div><p>Latest market news, company updates, and key insights.</p><small>Fictional sample articles, sources and dates · product-display prototype</small></div></header>${article?detail(article):`<div class="news-toolbar"><div class="news-filters" role="group" aria-label="News categories">${categories.map(category=>`<button data-news-category="${category}" aria-pressed="${view.category===category}" class="${view.category===category?'active':''}">${category}</button>`).join('')}</div><button class="news-saved-filter ${view.savedOnly?'active':''}" data-news-saved aria-pressed="${view.savedOnly}">${icon('bookmark')}Saved</button><label class="news-search">${icon('search')}<input id="news-search" type="search" aria-label="Search news" placeholder="Search news" value="${esc(view.query)}"></label></div><div id="news-results" role="region" aria-label="News results" tabindex="-1">${feed()}</div>`}</div></div>`;
  }
  function refreshList() {
    const results=document.getElementById('news-results');if(!results)return;
    results.innerHTML=feed();
    document.querySelectorAll('[data-news-category]').forEach(button=>{const active=button.dataset.newsCategory===view.category;button.classList.toggle('active',active);button.setAttribute('aria-pressed',active)});
    const saved=document.querySelector('[data-news-saved]');saved?.classList.toggle('active',view.savedOnly);saved?.setAttribute('aria-pressed',view.savedOnly);icons();
  }
  function toggleBookmark(id) {
    bookmarks.has(id)?bookmarks.delete(id):bookmarks.add(id);
    try { localStorage.setItem(bookmarkKey,JSON.stringify([...bookmarks])); } catch { toast('Bookmark storage is unavailable. Saved articles remain available for this session.'); }
    if(view.articleId){render();document.querySelector(`[data-news-bookmark="${id}"]`)?.focus({preventScroll:true});}
    else {refreshList();(document.querySelector(`[data-news-bookmark="${id}"]`)||document.getElementById('news-results'))?.focus({preventScroll:true});}
  }
  document.addEventListener('click',e=>{
    // The sidebar returns to the list while retaining its filters and current page.
    if(e.target.closest('[data-page="news"]'))view.articleId=null;
  },true);
  document.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(button?.dataset.newsStock){Object.assign(view,{query:button.dataset.newsStock,category:'All',page:1,articleId:null});render();document.getElementById('news-results')?.focus({preventScroll:true});return;}
    if(button?.dataset.newsBookmark){e.preventDefault();toggleBookmark(button.dataset.newsBookmark);return;}
    if(button?.hasAttribute('data-news-back')){view.articleId=null;render();document.getElementById('workspace').scrollTop=listScroll;document.getElementById('news-title-'+lastArticle)?.focus({preventScroll:true});return;}
    if(button?.dataset.newsCategory){view.category=button.dataset.newsCategory;view.page=1;refreshList();return;}
    if(button?.hasAttribute('data-news-saved')){view.savedOnly=!view.savedOnly;view.page=1;refreshList();return;}
    if(button?.hasAttribute('data-news-reset')){Object.assign(view,{query:'',category:'All',savedOnly:false,page:1});document.getElementById('news-search').value='';refreshList();return;}
    if(button?.dataset.newsPage){view.page=Number(button.dataset.newsPage);refreshList();const results=document.getElementById('news-results');results.focus({preventScroll:true});results.scrollIntoView({block:'start'});return;}
    const article=e.target.closest('[data-news-open]');if(!article)return;
    listScroll=document.getElementById('workspace').scrollTop;lastArticle=view.articleId=article.dataset.newsOpen;render();document.getElementById('news-article-title')?.focus();
  });
  document.addEventListener('input',e=>{if(e.target.id==='news-search'){view.query=e.target.value;view.page=1;refreshList()}});
  window.MAPSNews={page,selectArticles,validSourceUrl,dateLabel};
})();
