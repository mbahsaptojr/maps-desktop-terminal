'use strict';
// The legacy Guide facade also serves old links and the existing docs action.
(() => {
  const { categories, tutorials } = MAPSLearningData;
  let view = { kind:'home', id:'', query:'' }, entryPage = 'trading', restoring = false;
  let signedInHere=false;
  const isAvailable=()=>{if(window.MAPSDemoLogin)return MAPSDemoLogin.isLoggedIn();try{return signedInHere||sessionStorage.getItem('maps-demo-login-v1')==='1';}catch{return signedInHere;}};
  const content = () => MAPSWidgets.guideContent() + guideContent();
  const articles = () => [...content().matchAll(/<div class="doc-section"><h3>(.*?)<\/h3>([\s\S]*?)(?=<div class="doc-section">|$)/g)].map(([, title, body]) => ({
    title, id:title === 'Trading Workflow' ? 'guide-explore-analyze-trade-review' : 'guide-' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, ''),
    body:body.replace(/<\/div>$/, '')
  }));
  const plain = html => { const el=document.createElement('div'); el.innerHTML=html; return el.textContent; };
  const progress = id => window.MAPSLearningTour?.progress(id) || { status:'Not Started', step:0 };
  const status = t => { const p=progress(t.id); return `<span class="learning-status" data-status="${p.status}">${p.status}${p.status==='In Progress' ? ` · Step ${p.step+1} of ${t.steps.length}` : ''}</span>`; };
  const launch = (t, restart=false) => `<button class="btn ${restart?'':'primary'}" data-learning-${restart?'restart':'start'}="${t.id}">${restart?'Restart':progress(t.id).status==='In Progress'?'Resume':progress(t.id).status==='Completed'?'Review':'Start'}${restart?'':icon('arrow-right')}</button>`;
  const tutorialCard = t => `<article class="panel learning-tutorial"><div>${status(t)}<h3>${esc(t.title)}</h3><p>${esc(t.description)}</p><small class="muted">${t.steps.length} steps</small></div><div class="learning-card-actions">${launch(t)}${progress(t.id).status!=='Not Started'?launch(t,true):''}</div></article>`;
  function searchResults() {
    const q=view.query.trim().toLowerCase(), ts=tutorials.filter(t=>(t.title+' '+t.description+' '+t.steps.map(s=>s.title+' '+s.text).join(' ')).toLowerCase().includes(q));
    const docs=articles().filter(a=>(a.title+' '+plain(a.body)).toLowerCase().includes(q));
    return `<div class="learning-search-results" role="region" aria-label="Learning search results"><p class="muted" role="status">${ts.length+docs.length} results for “${esc(view.query)}”</p><h2>Tutorials <span class="tag">${ts.length}</span></h2><div class="learning-tutorial-list">${ts.map(tutorialCard).join('')||'<p class="muted">No matching tutorials.</p>'}</div><h2>Reference & Help <span class="tag">${docs.length}</span></h2><div class="learning-reference-list">${docs.map(a=>`<button class="panel learning-reference-link" data-learning-reference="${a.id}">${icon('file-text')}<span>${esc(a.title)}</span>${icon('arrow-right')}</button>`).join('')||'<p class="muted">No matching reference articles.</p>'}</div></div>`;
  }
  function home() {
    const ongoing=tutorials.filter(t=>progress(t.id).status==='In Progress');
    return `${ongoing.length?`<section class="learning-continue"><h2>Continue Learning</h2><div class="learning-tutorial-list">${ongoing.map(tutorialCard).join('')}</div></section>`:''}<section><h2>Explore topics</h2><div class="learning-topic-grid">${categories.map(c=>{
      const rows=tutorials.filter(t=>t.category===c.id), done=rows.filter(t=>progress(t.id).status==='Completed').length;
      return `<button class="panel learning-topic" data-learning-category="${c.id}"><span class="learning-topic-icon">${icon(c.icon)}</span><h3>${esc(c.title)}</h3><p>${esc(c.description)}</p><span class="learning-topic-meta">${rows.length} tutorials · ${done} completed ${icon('arrow-right')}</span></button>`;
    }).join('')}</div></section><section class="panel learning-reference-banner"><div>${icon('book-open')}<h2>Reference & Help</h2><p>Read the original MAPS documentation, data assumptions and keyboard shortcuts.</p></div><button class="btn" data-learning-reference="${articles()[0].id}">Browse reference ${icon('arrow-right')}</button></section>`;
  }
  function reference() {
    const docs=articles(), selected=docs.find(a=>a.id===view.id)||docs[0]; view.id=selected.id;
    return `<label class="learning-reference-select">Topic<select id="learning-reference-topic" aria-label="Reference topic">${docs.map(a=>`<option value="${a.id}" ${a.id===selected.id?'selected':''}>${esc(a.title)}</option>`).join('')}</select></label><div class="guide-layout"><aside class="guide-toc panel"><h2>Reference & Help</h2><nav aria-label="Reference table of contents">${docs.map(a=>`<a href="#learning/reference/${a.id}" data-learning-reference="${a.id}" ${a.id===selected.id?'aria-current="location"':''}>${esc(a.title)}</a>`).join('')}</nav></aside><article class="guide-document panel" tabindex="0" aria-label="Guide documentation"><h2>MAPS Desktop guide</h2><section class="doc-section" id="${selected.id}" aria-label="${esc(selected.title)}"><h3>${esc(selected.title)}</h3>${selected.body}</section></article></div>`;
  }
  function page() {
    if(!isAvailable())return `<div class="guide-view learning-view">${MAPSWidgets.guideTabs()}<div class="learning-scroll"><div class="guide-page learning-page"><h1 id="guide-title" tabindex="-1">Learning Center</h1><section class="panel panel-pad"><p>Complete the demo QR sign-in to access Learning Center. Reload this page to reopen the existing login.</p><button class="btn" data-learning-signin>Reopen demo login</button></section></div></div></div>`;
    const category=categories.find(c=>c.id===view.id), isRef=view.kind==='reference';
    return `<div class="guide-view learning-view">${MAPSWidgets.guideTabs()}<div class="learning-scroll"><div class="guide-page learning-page ${view.kind==='home'?'learning-home':''} ${isRef?'learning-reference-page':''}"><header class="learning-heading"><div><h1 tabindex="-1" id="guide-title">${icon('graduation-cap')}Learning Center</h1><p class="muted">Learn the tools. Explore the documentation. Use your existing demo workspace.</p></div><button class="btn small" data-learning-reset>${icon('rotate-ccw')}Reset Learning Progress</button></header><nav class="learning-breadcrumb" aria-label="Learning navigation"><button data-learning-home ${view.kind==='home'?'aria-current="page"':''}>Learning Center</button>${view.kind==='category'&&category?`${icon('chevron-right')}<span>${esc(category.title)}</span>`:isRef?`${icon('chevron-right')}<span>Reference & Help</span>`:''}</nav><label class="learning-search">${icon('search')}<input id="learning-search" type="search" placeholder="Search tutorials and reference articles" aria-label="Search Learning Center" value="${esc(view.query)}"></label><div id="learning-content" class="learning-content">${view.query.trim()?searchResults():isRef?reference():view.kind==='category'&&category?`<h2>${esc(category.title)}</h2><p class="muted">${esc(category.description)}</p><div class="learning-tutorial-list">${tutorials.filter(t=>t.category===category.id).map(tutorialCard).join('')}</div>`:home()}</div><p class="learning-storage-note tiny muted">Learning progress is stored in this browser. Tutorial actions use your existing demo account and workspaces.</p></div></div></div>`;
  }
  function parseRoute() {
    const hash=location.hash;
    if(hash==='#guide')return {kind:'home',id:'',query:''};
    if(hash.startsWith('#guide-'))return {kind:'reference',id:hash.slice(1),query:''};
    if(!hash.startsWith('#learning'))return null;
    const [,kind,id]=hash.split('/');
    return {kind:kind==='category'&&categories.some(c=>c.id===id)?'category':kind==='reference'?'reference':'home',id:id||'',query:''};
  }
  function open(kind='home', id='', push=true) {
    if(state.page!=='guide') {
      entryPage=state.page;
      history.replaceState({...history.state,mapsGuidePage:entryPage},'',location.href);
    }
    view={kind,id,query:''};
    if(push)history.pushState({mapsGuidePage:'guide'},'',kind==='home'?'#learning':`#learning/${kind}/${id}`);
    closeModal(); state.page='guide'; render(); document.getElementById('guide-title')?.focus({preventScroll:true});
  }
  function afterRender() {
    if(state.page!=='guide') {
      if(!restoring && parseRoute())history.pushState({mapsGuidePage:state.page},'',location.pathname+location.search);
      else if(!restoring && history.state?.mapsGuidePage && history.state.mapsGuidePage!==state.page)history.replaceState({...history.state,mapsGuidePage:state.page},'',location.href);
      const map={trading:'workspaces',portfolio:'portfolio',matrix:'matrix',screener:'screener',research:'research',markets:'markets',broker:'broker',stream:'stream',chat:'chat',eipo:'eipo',news:'news',settings:'preferences'};
      const heading=document.querySelector('.wm-workspace-bar .workspace-actions, .wm-new-tab-intro .wm-library-actions, .wm-library-header .wm-library-actions, .page-heading, .hub-heading, .news-page-heading');
      if(heading && map[state.page] && !heading.querySelector('[data-learning-context]'))heading.insertAdjacentHTML('beforeend',`<button class="icon-btn learning-context" data-learning-context="${map[state.page]}" title="Tutorials for this page" aria-label="Tutorials for this page">${icon('circle-help')}</button>`);
      icons();
    }
    window.MAPSLearningTour?.afterRender();
  }
  document.addEventListener('click', e=>{
    if(e.target.closest('[data-learning-signin]')){location.reload();return;}
    const b=e.target.closest('[data-learning-home], [data-learning-category], [data-learning-reference], [data-learning-start], [data-learning-restart], [data-learning-reset], [data-learning-reset-confirm], [data-learning-context]');
    if(!b)return; e.preventDefault();
    if(b.hasAttribute('data-learning-home'))open();
    else if(b.dataset.learningCategory)open('category',b.dataset.learningCategory);
    else if(b.dataset.learningReference)open('reference',b.dataset.learningReference);
    else if(b.dataset.learningContext){const t=tutorials.find(t=>t.id===b.dataset.learningContext);open('category',t.category);}
    else if(b.dataset.learningStart||b.dataset.learningRestart)window.MAPSLearningTour.start(b.dataset.learningStart||b.dataset.learningRestart,!!b.dataset.learningRestart);
    else if(b.hasAttribute('data-learning-reset'))modal('Reset Learning Progress?', '<p>This clears tutorial progress only. Your workspaces, portfolio, orders, bookmarks and other application data are kept.</p>',btn('Cancel','close','')+'<button class="btn danger" data-learning-reset-confirm>Reset Learning Progress</button>');
    else if(b.hasAttribute('data-learning-reset-confirm')){MAPSLearningTour.reset();closeModal();render();toast('Learning progress reset.');}
  });
  document.addEventListener('input',e=>{
    if(e.target.id!=='learning-search')return;
    view.query=e.target.value;
    document.getElementById('learning-content').innerHTML=view.query.trim()?searchResults():view.kind==='reference'?reference():view.kind==='category'?`<h2>${esc(categories.find(c=>c.id===view.id)?.title||'Tutorials')}</h2><div class="learning-tutorial-list">${tutorials.filter(t=>t.category===view.id).map(tutorialCard).join('')}</div>`:home();icons();
  });
  document.addEventListener('change',e=>{
    if(e.target.id==='learning-reference-topic')open('reference',e.target.value);
  });
  document.addEventListener('keydown',e=>{
    if(!e.target.matches('.guide-toc a')||!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
    e.preventDefault();const links=[...document.querySelectorAll('.guide-toc a')],i=links.indexOf(e.target);
    links[e.key==='Home'?0:e.key==='End'?links.length-1:(i+(e.key==='ArrowDown'?1:links.length-1))%links.length].focus();
  });
  function restore() {
    const route=parseRoute();if(!route&&!history.state?.mapsGuidePage&&state.page!=='guide')return;
    restoring=true;closeModal();state.page=route?'guide':history.state?.mapsGuidePage||entryPage;if(route)view=route;render();restoring=false;
  }
  window.addEventListener('popstate',restore);
  window.addEventListener('hashchange',()=>{if(parseRoute())restore();});
  // Observe the existing demo sign-in; do not change its flag, timer or modal.
  window.addEventListener('maps-demo-login',()=>{signedInHere=true;if(state.page==='guide')render();});
  window.addEventListener('maps-demo-logout',()=>{signedInHere=false;if(state.page==='guide')render();});
  window.MAPSGuide={page,open:()=>open(),openReference:id=>open('reference',id),afterRender,articles,isAvailable};
  if(parseRoute()){view=parseRoute();state.page='guide';history.replaceState({...history.state,mapsGuidePage:'guide'},'',location.href);render();}
})();
