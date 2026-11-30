'use strict';
(() => {
  const sessionKey='maps-demo-login-v1', isLoginRoute=()=>location.hash==='#login';
  let method='qr';
  let loggedIn=window.MAPS_AUTHENTICATED===true, tutorialRequest=isLoginRoute()?history.state?.mapsTutorialLogin:null;
  let returnUrl=history.state?.mapsLoginReturn||'#learning', returnView=history.state?.mapsLoginView;
  try{sessionStorage.removeItem(sessionKey)}catch{} // Old browser-only flags never grant access.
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
    return '<div class="login-globe"><canvas id="maps-connected-globe" tabindex="0" aria-label="Interactive world globe. Press Enter or Space to highlight Indonesia, or use the arrow keys to rotate."></canvas></div>';
  }
  function themeSwitch() {
    const options=[['light','sun','Light mode'],['dark','moon','Dark mode']];
    return `<div class="login-theme" role="group" aria-label="Color theme">${options.map(([theme,glyph,label])=>
      `<button type="button" data-login-theme="${theme}" aria-pressed="${state.theme===theme}" aria-label="${label}" title="${label}">${icon(glyph)}</button>`
    ).join('')}</div>`;
  }
  function userIdForm() {
    return `<div class="login-id-heading"><span class="login-id-icon" aria-hidden="true">${icon('user-round')}</span><h2>Sign in with User ID</h2><p>Enter your User ID and password to continue.</p></div><form id="demo-user-login" class="login-id-form" autocomplete="off" novalidate><div class="login-id-field"><label for="login-user-id">User ID</label><div class="login-input-wrap">${icon('user-round')}<input id="login-user-id" name="userId" type="text" placeholder="Enter User ID" autocomplete="off" autocapitalize="none" spellcheck="false" required aria-describedby="login-id-error"></div></div><div class="login-id-field"><label for="login-password">Password</label><div class="login-input-wrap">${icon('lock-keyhole')}<input id="login-password" name="password" type="password" placeholder="Enter password" autocomplete="off" required aria-describedby="login-id-error"><button type="button" class="login-password-toggle" data-login-password aria-label="Show password" aria-pressed="false">${icon('eye')}</button></div></div><p id="login-id-error" class="login-id-error" role="alert" hidden></p><button type="submit" class="btn login-user-id login-submit">Login ${icon('arrow-right')}</button></form><button type="button" class="login-back-qr" data-login-method="qr">${icon('arrow-left')}Back to QR login</button>`;
  }
  function page() {
    return `<main class="demo-login-page ${method==='user-id'?'login-user-id-open':''}" aria-labelledby="login-page-title"><section class="login-brand" aria-label="MAPS branding">${globe()}<div class="login-brand-copy"><p class="login-welcome">Welcome to,</p><img class="login-brand-logo" src="assets/maps-logo.png" alt="MAPS" width="210" height="70"><p class="login-service">Mirae Asset Portfolio Service</p><h2 class="login-tagline">Your World of Wealth</h2></div></section><section class="login-panel"><div class="login-panel-tools">${themeSwitch()}${tutorialRequest?`<button class="icon-btn login-cancel" data-demo-login-cancel aria-label="Cancel sign-in">${icon('x')}</button>`:''}</div><div class="login-panel-content"><h1 id="login-page-title" tabindex="-1">Login to MAPS</h1><div class="login-method-stage"><div id="login-qr-view" class="login-method-view" ${method==='qr'?'':'hidden inert'}><div class="login-qr-card"><button type="button" class="demo-login-qr" data-login-method="user-id" aria-label="Continue to User ID and password" aria-controls="login-id-view" aria-expanded="false">${mockQR()}</button></div><div class="login-divider" aria-hidden="true"><span>or</span></div><button type="button" class="btn login-user-id" data-login-method="user-id" aria-controls="login-id-view" aria-expanded="false">Login with User ID ${icon('arrow-right')}</button></div><div id="login-id-view" class="login-method-view" ${method==='user-id'?'':'hidden inert'}>${userIdForm()}</div></div><p class="login-demo-note">Private prototype.<br>Sign in with your assigned User ID and password.</p></div></section></main>`;
  }
  function clearLoginError(){const error=document.getElementById('login-id-error');if(error){error.hidden=true;error.textContent=''}for(const id of ['login-user-id','login-password'])document.getElementById(id)?.removeAttribute('aria-invalid')}
  function switchMethod(next){
    if(state.page!=='login'||!['qr','user-id'].includes(next)||method===next)return;
    const root=document.querySelector('.demo-login-page'),stage=root.querySelector('.login-method-stage'),before=stage.getBoundingClientRect().height;
    stage.getAnimations().forEach(animation=>animation.cancel());method=next;clearLoginError();
    root.classList.toggle('login-user-id-open',next==='user-id');
    root.querySelectorAll('[data-login-method="user-id"]').forEach(trigger=>trigger.setAttribute('aria-expanded',String(next==='user-id')));
    for(const [id,mode] of [['login-qr-view','qr'],['login-id-view','user-id']]){const view=document.getElementById(id);view.hidden=mode!==next;view.inert=mode!==next}
    const view=document.getElementById(next==='qr'?'login-qr-view':'login-id-view');
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){stage.animate([{height:before+'px'},{height:stage.getBoundingClientRect().height+'px'}],{duration:300,easing:'cubic-bezier(.2,.7,.2,1)'});view.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],{duration:280,easing:'ease-out'})}
    if(next==='qr'){const form=document.getElementById('demo-user-login');form.reset();document.getElementById('login-password').type='password';const toggle=root.querySelector('[data-login-password]');toggle.setAttribute('aria-label','Show password');toggle.setAttribute('aria-pressed','false');toggle.innerHTML=icon('eye');icons();root.querySelector('[data-login-method="user-id"]').focus({preventScroll:true})}
    else document.getElementById('login-user-id').focus({preventScroll:true});
  }
  async function submitUserId(){
    const userId=document.getElementById('login-user-id'),password=document.getElementById('login-password'),error=document.getElementById('login-id-error'),button=document.querySelector('#demo-user-login [type=submit]');if(button.disabled)return;clearLoginError();
    if(!userId.value.trim()||!password.value){error.textContent='Enter your User ID and password.';error.hidden=false;for(const field of [userId,password])if(!field.value.trim())field.setAttribute('aria-invalid','true');(!userId.value.trim()?userId:password).focus({preventScroll:true});return}
    button.disabled=true;button.setAttribute('aria-busy','true');
    try{const response=await fetch('/api/auth/login',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({userId:userId.value.trim(),password:password.value})});const result=await response.json();if(!response.ok||result.authenticated!==true){error.textContent=result.error||'Unable to sign in. Please try again.';error.hidden=false;password.setAttribute('aria-invalid','true');password.focus({preventScroll:true});return}password.value='';signIn()}
    catch{error.textContent='Unable to connect. Please try again.';error.hidden=false}
    finally{button.disabled=false;button.removeAttribute('aria-busy')}
  }
  function clearTutorialRequest() {
    tutorialRequest=null;window.dispatchEvent(new Event('maps-demo-login-dismissed'));
  }
  function show(options={}) {
    if(loggedIn||state.page==='login')return;
    method='qr';tutorialRequest=options.tutorial||null;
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
    if(window.MAPS_LOGIN_HOST)MAPSStockDetail.open(undefined,true);
    else if(window.MAPSStockDetail)openHomePage();
  }
  function signIn() {
    loggedIn=true;
    window.MAPS_AUTHENTICATED=true;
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
    }else if(e.target.closest('[data-login-method]')&&state.page==='login'){e.preventDefault();switchMethod(e.target.closest('[data-login-method]').dataset.loginMethod);}
    else if(e.target.closest('[data-login-password]')&&state.page==='login'){const input=document.getElementById('login-password'),button=e.target.closest('[data-login-password]'),show=input.type==='password';input.type=show?'text':'password';button.setAttribute('aria-label',show?'Hide password':'Show password');button.setAttribute('aria-pressed',String(show));button.innerHTML=icon(show?'eye-off':'eye');icons();}
    else if(e.target.closest('[data-demo-login-cancel]'))cancel();
  });
  document.addEventListener('submit',e=>{if(e.target.id!=='demo-user-login')return;e.preventDefault();if(state.page==='login'&&method==='user-id')submitUserId()});
  document.addEventListener('input',e=>{if(e.target.closest('#demo-user-login'))clearLoginError()});
  window.addEventListener('keydown',e=>{
    if(state.page!=='login')return;
    if(e.key==='Escape'&&method==='user-id'){e.preventDefault();switchMethod('qr');}
    else if(e.key==='Escape'&&tutorialRequest){e.preventDefault();cancel();}
    else if((e.ctrlKey||e.metaKey)&&['k','s','z'].includes(e.key.toLowerCase())){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  function route() {
    if(!isLoginRoute())return;
    if(loggedIn){openLanding();return;}
    state.page='login';render();
  }
  window.addEventListener('popstate',route);window.addEventListener('hashchange',route);
  window.MAPSDemoLogin={isLoggedIn:()=>loggedIn,show,async logout(){
    try{const response=await fetch('/api/auth/logout',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:'{}'});if(!response.ok)throw Error()}catch{toast('Unable to sign out. Please try again.');return}
    window.MAPS_AUTHENTICATED=false;loggedIn=false;method='qr';try{sessionStorage.removeItem(sessionKey);}catch{toast('Session storage is unavailable. Signed out for this page.');}
    closeModal();window.dispatchEvent(new Event('maps-demo-logout'));show();
  }};
  if(window.MAPS_LOGIN_HOST&&loggedIn)openLanding();else if(isLoginRoute())route();else if(!loggedIn&&state.page!=='guide')show();else render();
})();
