'use strict';
(() => {
  const sessionKey='maps-demo-login-v1', isLoginRoute=()=>location.hash==='#login';
  let loggedIn=false, tutorialRequest=isLoginRoute()?history.state?.mapsTutorialLogin:null;
  let returnUrl=history.state?.mapsLoginReturn||'#learning', returnView=history.state?.mapsLoginView;
  try {loggedIn=sessionStorage.getItem(sessionKey)==='1';} catch {/* Keep the existing in-memory demo fallback. */}
  function mockQR() {
    // Decorative local pattern, reused from the QR modal; no encoded credentials.
    let seed=2401,cells='';const finders=[[0,0],[25,0],[0,25]];
    for(let y=0;y<32;y++)for(let x=0;x<32;x++){
      if(finders.some(([left,top])=>x>=left-1&&x<=left+7&&y>=top-1&&y<=top+7))continue;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;if(seed>>>31)cells+=`M${x+4} ${y+4}h1v1h-1z`;
    }
    return `<svg class="demo-login-code" viewBox="0 0 40 40" aria-hidden="true" focusable="false" shape-rendering="crispEdges"><rect width="40" height="40" fill="#fff"/><path d="${cells}" fill="#19191a"/>${finders.map(([x,y])=>`<rect x="${x+4}" y="${y+4}" width="7" height="7" fill="#19191a"/><rect x="${x+5}" y="${y+5}" width="5" height="5" fill="#fff"/><rect x="${x+6}" y="${y+6}" width="3" height="3" fill="#19191a"/>`).join('')}</svg><span class="demo-login-logo" aria-hidden="true"><img src="assets/maps-logo.png" alt=""></span>`;
  }
  function globe() {
    return '<div class="login-globe" aria-hidden="true"><canvas id="maps-connected-globe"></canvas></div>';
  }
  function themeSwitch() {
    const options=[['light','sun','Light mode'],['dark','moon','Dark mode']];
    return `<div class="login-theme" role="group" aria-label="Color theme">${options.map(([theme,glyph,label])=>
      `<button type="button" data-login-theme="${theme}" aria-pressed="${state.theme===theme}" aria-label="${label}" title="${label}">${icon(glyph)}</button>`
    ).join('')}</div>`;
  }
  function page() {
    return `<main class="demo-login-page" aria-labelledby="login-page-title"><section class="login-brand" aria-label="MAPS branding">${globe()}<div class="login-brand-copy"><p class="login-welcome">Welcome to,</p><img class="login-brand-logo" src="assets/maps-logo.png" alt="MAPS" width="210" height="70"><p class="login-service">Mirae Asset Portfolio Service</p><h2 class="login-tagline">Your World of Wealth</h2></div></section><section class="login-panel"><div class="login-panel-tools">${themeSwitch()}${tutorialRequest?`<button class="icon-btn login-cancel" data-demo-login-cancel aria-label="Cancel sign-in">${icon('x')}</button>`:''}</div><div class="login-panel-content"><h1 id="login-page-title" tabindex="-1">Login to MAPS</h1><div class="login-qr-card"><button type="button" class="demo-login-qr" data-demo-login aria-label="Demo QR sign-in">${mockQR()}</button><p>Scan QR code to sign in</p></div><div class="login-divider" aria-hidden="true"><span>or</span></div><button type="button" class="btn login-user-id" data-demo-login>Login with User ID ${icon('arrow-right')}</button><p class="login-demo-note">Product demonstration only.<br>No credentials or real authentication.</p></div></section></main>`;
  }
  function clearTutorialRequest() {
    tutorialRequest=null;window.dispatchEvent(new Event('maps-demo-login-dismissed'));
  }
  function show(options={}) {
    if(loggedIn||state.page==='login')return;
    tutorialRequest=options.tutorial||null;
    returnUrl=location.pathname+location.search+location.hash;returnView=state.page==='guide'?MAPSGuide.snapshot():null;
    closeModal();history.replaceState({mapsGuidePage:'login',mapsTutorialLogin:tutorialRequest,mapsLoginReturn:returnUrl,mapsLoginView:returnView},'','#login');
    state.page='login';render();document.getElementById('login-page-title')?.focus({preventScroll:true});
  }
  function cancel() {
    if(!tutorialRequest)return;
    clearTutorialRequest();history.replaceState({mapsGuidePage:'guide'},'',returnUrl);
    if(returnView)MAPSGuide.restoreView(returnView);else MAPSGuide.open();
    document.getElementById('guide-title')?.focus({preventScroll:true});
  }
  function openLanding() {
    MAPSStockDetail.open(undefined,true);
  }
  function signIn() {
    loggedIn=true;
    try {sessionStorage.setItem(sessionKey,'1');} catch {toast('Demo sign-in lasts until this page is refreshed. Session storage is unavailable.');}
    const fromTutorial=!!tutorialRequest;tutorialRequest=null;
    // Let the existing walkthrough claim this login before applying the normal landing page.
    if(fromTutorial){history.replaceState({mapsGuidePage:'guide'},'',returnUrl);state.page='guide';}
    const event=new Event('maps-demo-login',{cancelable:true});window.dispatchEvent(event);
    if(!event.defaultPrevented)openLanding();
  }
  const baseRender=window.render;
  window.render=function(){
    if(!loggedIn&&state.page!=='guide'&&state.page!=='login'){
      state.page='login';history.replaceState({mapsGuidePage:'login'},'','#login');
    }
    const login=state.page==='login';
    window.MAPSLoginGlobe?.destroy();
    if(tutorialRequest&&!login)clearTutorialRequest();
    document.body.classList.toggle('demo-login-open',login);
    if(login){document.body.dataset.theme=state.theme;app.innerHTML=page();icons();window.MAPSLoginGlobe?.mount();window.MAPSTradingView?.afterRender();}else baseRender();
  };
  document.addEventListener('click',e=>{
    const themeButton=e.target.closest('[data-login-theme]');
    if(themeButton&&state.page==='login'){
      const theme=themeButton.dataset.loginTheme;
      if(state.theme===theme)return;
      state.theme=theme;
      document.body.dataset.theme=theme;
      persist();
      themeButton.parentElement.querySelectorAll('[data-login-theme]').forEach(button=>{
        button.setAttribute('aria-pressed',String(button===themeButton));
      });
    }else if(e.target.closest('[data-demo-login]')){e.preventDefault();signIn();}
    else if(e.target.closest('[data-demo-login-cancel]'))cancel();
  });
  window.addEventListener('keydown',e=>{
    if(state.page!=='login')return;
    if(e.key==='Escape'&&tutorialRequest){e.preventDefault();cancel();}
    else if((e.ctrlKey||e.metaKey)&&['k','s','z'].includes(e.key.toLowerCase())){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  function route() {
    if(!isLoginRoute())return;
    if(loggedIn){openClassic();return;}
    state.page='login';render();
  }
  window.addEventListener('popstate',route);window.addEventListener('hashchange',route);
  window.MAPSDemoLogin={isLoggedIn:()=>loggedIn,show,logout(){
    loggedIn=false;try{sessionStorage.removeItem(sessionKey);}catch{toast('Session storage is unavailable. Signed out for this page.');}
    closeModal();window.dispatchEvent(new Event('maps-demo-logout'));show();
  }};
  if(isLoginRoute())route();else if(!loggedIn&&state.page!=='guide')show();else render();
})();
