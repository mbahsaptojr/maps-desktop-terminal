'use strict';
(() => {
  const sessionKey = 'maps-demo-login-v1';
  let loggedIn = false, timer = null, observer = null;
  try { loggedIn = sessionStorage.getItem(sessionKey) === '1'; } catch { /* Keep the demo usable without browser storage. */ }
  function stopCountdown() {
    if (timer !== null) clearInterval(timer);
    timer = null; observer?.disconnect(); observer = null;
  }
  function mockQR(revision) {
    // A 32-module decorative pattern, not a valid QR format or encoded payload.
    let seed = 2401 + revision * 97, cells = '';
    const finders = [[0,0],[25,0],[0,25]];
    for (let y=0;y<32;y++) for (let x=0;x<32;x++) {
      if (finders.some(([left,top])=>x>=left-1&&x<=left+7&&y>=top-1&&y<=top+7)) continue;
      seed = (Math.imul(seed,1664525)+1013904223)>>>0;
      if (seed>>>31) cells += `M${x+4} ${y+4}h1v1h-1z`;
    }
    return `<svg class="demo-login-code" viewBox="0 0 40 40" aria-hidden="true" focusable="false" data-revision="${revision}" shape-rendering="crispEdges"><rect width="40" height="40" fill="#fff"/><path d="${cells}" fill="#19191a"/>${finders.map(([x,y])=>`<rect x="${x+4}" y="${y+4}" width="7" height="7" fill="#19191a"/><rect x="${x+5}" y="${y+5}" width="5" height="5" fill="#fff"/><rect x="${x+6}" y="${y+6}" width="3" height="3" fill="#19191a"/>`).join('')}</svg><span class="demo-login-logo" aria-hidden="true"><img src="assets/maps-logo.png" alt=""></span>`;
  }
  function show() {
    if (loggedIn || overlay.querySelector('.demo-login-modal')) return;
    stopCountdown();
    modal('Login to MAPS Desktop', `<p class="demo-login-description" id="demo-login-description">Scan this QR code using your camera to securely sign in on desktop.</p><button type="button" class="demo-login-qr" data-demo-login aria-label="Demo QR sign-in">${mockQR(0)}</button><p class="demo-login-instruction">Open camera → Scan QR code</p><p class="demo-login-countdown" role="timer" aria-live="off">QR refreshes in 60s</p>`);
    overlay.querySelector('.modal').classList.add('demo-login-modal');
    overlay.querySelector('.modal').setAttribute('aria-describedby','demo-login-description');
    overlay.querySelector('.modal-backdrop').classList.add('demo-login-backdrop');
    const qr=overlay.querySelector('[data-demo-login]'), countdown=overlay.querySelector('.demo-login-countdown');
    let expiresAt=Date.now()+60000, revision=0;
    timer=setInterval(()=>{
      if(!qr.isConnected){stopCountdown();return;}
      let remaining=Math.max(0,Math.ceil((expiresAt-Date.now())/1000));
      if(!remaining){expiresAt=Date.now()+60000;remaining=60;qr.innerHTML=mockQR(++revision);}
      countdown.textContent=`QR refreshes in ${remaining}s`;
    },1000);
    observer=new MutationObserver(()=>{if(!qr.isConnected){stopCountdown();if(!loggedIn)window.dispatchEvent(new Event('maps-demo-login-dismissed'));}});
    observer.observe(overlay,{childList:true});
  }
  document.addEventListener('click',event=>{
    if(!event.target.closest('[data-demo-login]'))return;
    loggedIn=true;stopCountdown();
    try { sessionStorage.setItem(sessionKey,'1'); } catch { toast('Demo sign-in lasts until this page is refreshed. Session storage is unavailable.'); }
    closeModal();
    window.dispatchEvent(new Event('maps-demo-login'));
  });
  window.MAPSDemoLogin={
    isLoggedIn:()=>loggedIn,
    show,
    logout(){
      loggedIn=false;
      try { sessionStorage.removeItem(sessionKey); } catch { toast('Session storage is unavailable. Signed out for this page.'); }
      closeModal();window.dispatchEvent(new Event('maps-demo-logout'));if(state.page!=='guide')show();
    }
  };
  if(state.page!=='guide')show();
})();
