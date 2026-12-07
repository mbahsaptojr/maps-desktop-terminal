'use strict';
(() => {
  const key='maps-learning-progress-v1', tutorials=MAPSLearningData.tutorials;
  let records={}, active=null, paused=false, preparing=false, pendingAction=false, pendingLogin=null, timer, actionTimer, frame, generation=0, returnFocus;
  const portal=document.createElement('div');portal.id='learning-tour';document.body.append(portal);
  try {
    const saved=JSON.parse(localStorage.getItem(key)||'{}');
    for(const t of tutorials) {
      const p=saved?.[t.id];if(!p||!['In Progress','Completed'].includes(p.status))continue;
      records[t.id]={status:p.status,step:Math.max(0,Math.min(t.steps.length-1,Number.isInteger(p.step)?p.step:0))};
    }
  } catch { /* Invalid/unavailable storage leaves progress in memory. */ }
  const progress=id=>records[id]||{status:'Not Started',step:0};
  const tutorial=()=>tutorials.find(t=>t.id===active);
  const step=()=>tutorial()?.steps[progress(active).step];
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(records));}catch{toast('Learning storage unavailable; progress is kept for this visit.');}};
  const target=selector=>[...document.querySelectorAll(selector||':not(*)')].find(el=>el.getClientRects().length && getComputedStyle(el).visibility!=='hidden');
  function stop() {
    generation++;clearTimeout(timer);clearTimeout(actionTimer);cancelAnimationFrame(frame);active=null;paused=false;pendingAction=false;pendingLogin=null;portal.replaceChildren();
    restoreDialogFocus();if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
  }
  function restoreDialogFocus(){if(overlay.querySelector('.modal'))document.addEventListener('keydown',trapFocus);}
  function pause() {if(!active||paused)return;paused=true;generation++;clearTimeout(timer);pendingAction=false;restoreDialogFocus();draw();}
  function navigate(s,t) {
    if((s.page||t.page)==='settings'){if(!overlay.querySelector('.settings-dialog'))MAPSSettings.open();return;}
    if(s.research)MAPSFundamentals.openResearch(state.stock||stocks[0].code,s.research);
    else if(state.page!==(s.page||t.page)){state.page=s.page||t.page;render();}
  }
  function showStep() {
    const t=tutorial(),s=step();if(!s)return;
    const token=++generation;clearTimeout(actionTimer);preparing=true;pendingAction=false;
    document.removeEventListener('keydown',trapFocus);
    if(s.closeDialog)closeModal();
    navigate(s,t);
    if(s.fastTrade&&!target('[data-ft-lot]'))MAPSFastTrade.open(state.stock||stocks[0].code);
    for(const p of s.prepare||[]) {
      if(p.unless&&target(p.unless))continue;
      if(p.ticket)MAPSPortfolio.open(state.stock||stocks[0].code,'Buy');
      else if(p.action)actions[p.action]?.();else target(p.click)?.click();
    }
    document.removeEventListener('keydown',trapFocus);
    preparing=false;
    const el=target(s.target);el?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
    draw();clearTimeout(timer);timer=setTimeout(()=>{if(active&&!paused&&generation===token){target(s.target)?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});schedule();}},350);
    if(!s.keepTargetFocus||!el)portal.querySelector('.learning-tooltip')?.focus({preventScroll:true});
  }
  function withLogin(launch,intent) {
    if(MAPSDemoLogin.isLoggedIn()){launch();return;}
    if(pendingLogin)return;
    if(state.page!=='guide')MAPSGuide.open();
    pendingLogin=launch;portal.replaceChildren();MAPSDemoLogin.show({tutorial:intent});
  }
  function start(id,restart=false,savedStep) {
    const t=tutorials.find(t=>t.id===id);if(!t)return;
    const p=progress(id),index=Number.isInteger(savedStep)?Math.max(0,Math.min(t.steps.length-1,savedStep)):restart||p.status==='Completed'?0:p.step;
    withLogin(()=>{returnFocus=document.activeElement;active=id;paused=false;records[id]={status:'In Progress',step:index};save();showStep();},{id,step:index});
  }
  function move(delta) {
    const t=tutorial();if(!t)return;
    records[active]={status:'In Progress',step:Math.max(0,Math.min(t.steps.length-1,progress(active).step+delta))};save();showStep();
  }
  function position() {
    if(!active||paused)return;
    const box=portal.querySelector('.learning-tooltip'),ring=portal.querySelector('.learning-spotlight');if(!box||!ring)return;
    const el=target(step().target),r=el?.getBoundingClientRect();
    if(r&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth) {
      const left=Math.max(3,r.left-4),top=Math.max(3,r.top-4),right=Math.min(innerWidth-3,r.right+4),bottom=Math.min(innerHeight-3,r.bottom+4);
      Object.assign(ring.style,{display:'block',left:left+'px',top:top+'px',width:Math.max(0,right-left)+'px',height:Math.max(0,bottom-top)+'px'});
    } else ring.style.display='none';
    const w=box.offsetWidth,h=box.offsetHeight,gap=12,margin=12;
    const choices=r?[[r.right+gap,r.top],[r.left-w-gap,r.top],[r.left,r.bottom+gap],[r.left,r.top-h-gap]]:[];
    let p=choices.find(([x,y])=>x>=margin&&x+w<=innerWidth-margin&&y>=margin&&y+h<=innerHeight-margin);
    if(!p&&r)p=r.top>innerHeight-r.bottom?[r.left,r.top-h-gap]:[r.left,r.bottom+gap];
    p||=[(innerWidth-w)/2,(innerHeight-h)/2];
    box.style.left=Math.max(margin,Math.min(innerWidth-w-margin,p[0]))+'px';box.style.top=Math.max(margin,Math.min(innerHeight-h-margin,p[1]))+'px';
  }
  function draw() {
    if(!active)return;
    const t=tutorial(),p=progress(active),s=step();
    if(paused) {portal.innerHTML=`<aside class="learning-resume panel" aria-label="Paused tutorial"><div><strong>Tutorial paused</strong><small>${esc(t.title)} · Step ${p.step+1} of ${t.steps.length}</small></div><button class="btn primary small" data-tour="resume">Resume</button><button class="btn small" data-tour="exit">Exit</button></aside>`;return;}
    const missing=!target(s.target);
    portal.innerHTML=`<div class="learning-dimmer ${missing?'no-target':''}"></div><div class="learning-spotlight" aria-hidden="true"></div><section class="learning-tooltip panel" role="region" tabindex="-1" aria-label="Tutorial step" aria-live="polite"><div class="learning-step-meta"><span>${esc(t.title)}</span><span>${p.step+1} / ${t.steps.length}</span></div><h2>${esc(s.title)}</h2><p>${esc(s.text)}</p>${missing?'<p class="learning-missing" role="status">This control is unavailable in the current view or layout. You can open it yourself, or use Next / Skip Step. Saved configurations are left as they are.</p>':''}<div class="learning-tour-links"><button data-tour="learn">Learn More</button><button data-tour="exit">Exit Tutorial</button></div><div class="learning-tour-controls"><button class="btn small" data-tour="skip">Skip Step</button><div class="learning-tour-navigation"><button class="btn small" data-tour="previous" ${p.step===0?'disabled':''}>Previous</button><button class="btn primary small" data-tour="${p.step===t.steps.length-1?'finish':'next'}">${p.step===t.steps.length-1?'Finish':'Next'}</button></div></div></section>`;position();
  }
  function afterRender() {
    if(pendingLogin&&!['guide','login'].includes(state.page))pendingLogin=null;
    if(!active||paused||preparing||pendingAction)return;
    if(state.page!==(step().page||tutorial().page)){pause();return;}schedule();
  }
  function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
    if(!active||paused||preparing)return;
    const missing=!target(step().target),note=!!portal.querySelector('.learning-missing');if(missing!==note)draw();else position();
  });}
  // Capture before app handlers replace a clicked control. Only the configured
  // expected event advances. The picker reports a completed selection directly.
  function expected(e) {
    if(!active||paused||preparing||(pendingAction&&e.type!=='input')||e.target.closest('#learning-tour'))return;
    const s=step(),a=s.expected;if(!a||a.event!==e.type||(!e.isTrusted&&!['maps-global-stock-opened','maps-global-stock-selected'].includes(e.type)))return;
    const el=e.target.closest(a.selector);if(!el||el.disabled)return;
    if(e.type==='input'&&!el.value.trim()){clearTimeout(actionTimer);pendingAction=false;return;}
    if(state.page!==(s.page||tutorial().page))return;
    pendingAction=true;const token=generation;clearTimeout(actionTimer);
    actionTimer=setTimeout(()=>{
      if(!active||paused||generation!==token)return;pendingAction=false;
      if(e.type==='input'&&state.page!==(s.page||tutorial().page)){afterRender();return;}
      if((a.result&&!target(a.result))||(a.gone&&target(a.gone))){afterRender();return;}
      if(progress(active).step<tutorial().steps.length-1)move(1);else draw();
    },e.type==='input'?650:120);
  }
  for(const type of ['click','input','change','maps-global-stock-opened','maps-global-stock-selected'])window.addEventListener(type,expected,true);
  portal.addEventListener('click',e=>{
    const action=e.target.closest('[data-tour]')?.dataset.tour;if(!action)return;
    if(action==='exit')stop();else if(action==='resume')withLogin(()=>{paused=false;showStep();},{id:active,step:progress(active).step});
    else if(action==='previous')move(-1);
    else if(action==='skip'&&progress(active).step===tutorial().steps.length-1)stop();
    else if(action==='next'||action==='skip')move(1);
    else if(action==='finish'){records[active]={status:'Completed',step:tutorial().steps.length-1};save();stop();toast('Tutorial completed.');}
    else if(action==='learn'){const id=step().reference||tutorial().reference;pause();MAPSGuide.openReference(id);}
  });
  window.addEventListener('keydown',e=>{if(active&&!paused&&e.key==='Escape'){e.preventDefault();pause();}});
  const restoredIntent=location.hash==='#login'&&history.state?.mapsTutorialLogin;
  if(restoredIntent&&tutorials.some(t=>t.id===restoredIntent.id)&&Number.isInteger(restoredIntent.step))pendingLogin=()=>start(restoredIntent.id,false,restoredIntent.step);
  window.addEventListener('maps-demo-login',event=>{const launch=pendingLogin;pendingLogin=null;if(launch&&state.page==='guide'){event.preventDefault();launch();}});
  window.addEventListener('maps-demo-login-dismissed',()=>{pendingLogin=null;if(active&&paused)draw();});
  window.addEventListener('maps-demo-logout',stop);
  window.addEventListener('resize',schedule);window.addEventListener('scroll',schedule,true);
  new MutationObserver(changes=>{if(changes.some(change=>!portal.contains(change.target)))afterRender();}).observe(document.body,{childList:true,subtree:true});
  window.MAPSLearningTour={start,progress,afterRender,reset(){stop();records={};try{localStorage.removeItem(key);}catch{/* in-memory reset */}}};
  if(state.page==='guide')render(); // Restore card statuses, never reopen a tour.
})();
