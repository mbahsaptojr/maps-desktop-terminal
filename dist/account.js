'use strict';
(() => {
  let menu=null, trigger=null;
  function close(focus=false) {
    menu?.remove();menu=null;
    document.getElementById('account-trigger')?.setAttribute('aria-expanded','false');
    if(focus&&trigger?.isConnected)trigger.focus({preventScroll:true});
    trigger=null;
  }
  function position() {
    if(!menu)return;
    if(!trigger?.isConnected){close();return;}
    const r=trigger.getBoundingClientRect(),top=r.bottom+8;
    menu.style.top=top+'px';menu.style.maxHeight=Math.max(0,Math.min(620,innerHeight-top-12))+'px';
    menu.style.left=Math.max(12,Math.min(innerWidth-menu.offsetWidth-12,r.right-menu.offsetWidth))+'px';
  }
  function toggle(button) {
    if(menu){close();return;}
    trigger=button||document.getElementById('account-trigger');if(!trigger)return;
    menu=document.createElement('section');menu.id='account-dropdown';menu.className='account-dropdown panel';menu.setAttribute('aria-label','Account management');
    const section=(id,title,iconName,body)=>`<button class="account-menu-item" id="account-${id}-toggle" data-account-section="${id}" aria-expanded="false" aria-controls="account-${id}">${icon(iconName)}<span>${title}</span>${icon('chevron-down')}</button><div id="account-${id}" class="account-expanded" role="region" aria-labelledby="account-${id}-toggle" hidden>${body}</div>`;
    const profile=`<div class="modal-details account-profile">${[['Name',demoAccount.name],['Client ID',demoAccount.clientId],['Email',demoAccount.email],['Account type',demoAccount.type],['Status',demoAccount.status]].map(([label,value])=>detailLine(label,esc(value))).join('')}</div>`;
    menu.innerHTML=section('profile','My Profile','user-round',profile)+section('overview','Account Overview','wallet',accountOverview()+btn('View portfolio','go-portfolio',''))+`<button class="account-menu-item" data-account-security>${icon('shield')}<span>Account Security</span></button><button class="account-menu-item" data-account-settings>${icon('settings-2')}<span>Settings</span></button><button class="account-menu-item account-logout" data-account-logout>${icon('log-out')}<span>Log Out</span></button>`;
    const release=window.MAPSChangelog?.summary(state.language);
    if(release)menu.insertAdjacentHTML('beforeend',`<a class="account-menu-item account-changelog" href="/changelog.html" target="_blank" rel="noopener" aria-label="${esc(release.title+' · '+release.version+' · '+release.updated)}"><span><strong>${esc(release.version)}</strong><time datetime="${esc(release.timestamp)}">${esc(release.updated)}</time></span>${icon('arrow-up-right')}</a>`);
    document.body.append(menu);trigger.setAttribute('aria-expanded','true');icons();position();menu.querySelector('button').focus({preventScroll:true});
  }
  document.addEventListener('click',e=>{
    const section=e.target.closest('[data-account-section]');
    if(section&&menu?.contains(section)){
      const open=section.getAttribute('aria-expanded')!=='true';
      menu.querySelectorAll('[data-account-section]').forEach(button=>{const expanded=button===section&&open;button.setAttribute('aria-expanded',String(expanded));document.getElementById(button.getAttribute('aria-controls')).hidden=!expanded;});
      menu.scrollTop=0;position();return;
    }
    if(e.target.closest('[data-account-security]')){close(true);modal('Account Security','<div class="modal-details"><div><strong>Reset Trading PIN</strong><p class="muted">Available when the account service is connected.</p></div><div><strong>Change Password</strong><p class="muted">The account service handles the 90-day password change cycle.</p></div></div>',btn('Close','close',''));return}
    if(e.target.closest('[data-account-settings]')){close();actions['go-settings']();}
    if(e.target.closest('.account-changelog'))close(true);
    if(e.target.closest('[data-account-logout]')){
      close(true);modal('Log out of MAPS Desktop?', '<p>End this demo login session? Your portfolio, orders, workspaces and preferences will stay in this browser.</p>',btn('Cancel','close','')+btn('Log Out','account-logout-confirm','danger'));
    }
  });
  document.addEventListener('pointerdown',e=>{if(menu&&!menu.contains(e.target)&&!trigger?.contains(e.target))close();},true);
  document.addEventListener('focusin',e=>{if(menu&&!menu.contains(e.target)&&!trigger?.contains(e.target))close();});
  window.addEventListener('keydown',e=>{if(menu&&e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);}},true);
  window.addEventListener('resize',position);window.addEventListener('scroll',e=>{if(menu&&!menu.contains(e.target))position();},true);
  new MutationObserver(()=>{if(menu&&!trigger?.isConnected)close();}).observe(app,{childList:true});
  actions['account-logout-confirm']=()=>MAPSDemoLogin.logout();
  window.MAPSAccount={toggle};
})();
