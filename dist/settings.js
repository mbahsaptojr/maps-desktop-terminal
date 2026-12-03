'use strict';
(()=>{
 let section='hotkeys',hotkeyTab='general',menuDrag=null;
 const keyboard=()=>window.MAPSKeyboard;
 const categories=[['hotkeys','keyboard','Hotkeys'],['appearance','palette','Appearance'],['language','languages','Language'],['side-menu','panel-left','Side menu'],['workspace','panels-top-left','Workspace'],['tables','table-2','Table Settings'],['help','circle-help','Help & data']];
 const groups={general:[['Navigation',['stock','commands','help']],['Workspace',['maximize','save']]],trade:[['Trading',['buy','sell','orders']]]};
 const names={stock:'Search stocks',commands:'Search actions',help:'Show keyboard shortcuts',maximize:'Maximize / restore panel',save:'Save workspace',buy:'Open Buy window',sell:'Open Sell window',orders:'Open Orders window'};
 const descriptions={commands:'Find actions, pages and workspaces.',maximize:'Use the active workspace panel.',save:'Save this workspace in your browser.'};
 function hotkeys(){
  const k=keyboard();
  return `<header class="settings-content-header"><h2>${uiText('Hotkeys')}</h2><span class="settings-device">${k.isMac?'macOS':'Windows / Linux'}</span></header><div class="settings-hotkey-toolbar"><div class="settings-hotkey-tabs" role="tablist" aria-label="${uiText('Hotkey category')}">${[['general','General'],['trade','Trade']].map(([id,label])=>`<button id="settings-hotkey-${id}" role="tab" aria-selected="${hotkeyTab===id}" aria-controls="settings-hotkey-panel" tabindex="${hotkeyTab===id?0:-1}" data-settings-hotkey-tab="${id}">${uiText(label)}</button>`).join('')}</div><button class="settings-reset" data-settings-reset-hotkeys ${k.bindings.every(b=>k.isEnabled(b.id))?'disabled':''}>${uiText('Reset hotkeys')}</button></div><div id="settings-hotkey-panel" role="tabpanel" aria-labelledby="settings-hotkey-${hotkeyTab}" tabindex="0">${groups[hotkeyTab].map(([label,ids])=>`<section class="settings-hotkey-group" aria-label="${uiText(label)}">${hotkeyTab==='general'?`<h3>${icon(label==='Navigation'?'compass':'panels-top-left')}${uiText(label)}</h3>`:''}<div class="settings-hotkey-list">${ids.map(id=>{const b=k.bindings.find(b=>b.id===id);return `<div class="settings-hotkey-row ${k.isEnabled(id)?'':'is-disabled'}"><label class="settings-hotkey-label" for="settings-key-${id}"><input id="settings-key-${id}" type="checkbox" data-settings-enable-key="${id}" ${k.isEnabled(id)?'checked':''}><span>${uiText(names[id])}${descriptions[id]?`<small>${uiText(descriptions[id])}</small>`:''}</span></label><kbd>${k.keys(b)}</kbd></div>`}).join('')}</div></section>`).join('')}</div><p class="settings-footnote">${hotkeyTab==='trade'?'Open Buy, Sell or Orders from any page. Close the window to return to your work. Buy and Sell use your last selected stock; review is required before placing an order.':'Uncheck a shortcut to turn it off. Buttons and menus remain available.'}</p>`;
 }
 function appearance(){
  return `<header class="settings-content-header"><h2>${uiText('Appearance')}</h2></header><section class="settings-preference-group"><h3>${uiText('Color theme')}</h3><p>${uiText('Choose how MAPS looks on this device.')}</p><div class="login-theme settings-theme-switch" role="group" aria-label="Color theme">${[['dark','moon','Dark'],['light','sun','Light']].map(([id,image,label])=>`<button type="button" data-settings-theme="${id}" aria-pressed="${state.theme===id}" aria-label="${uiText(label)}" title="${uiText(label)}">${icon(image)}</button>`).join('')}</div></section>`;
 }
 function language(){
  return `<header class="settings-content-header"><h2>${uiText('Language')}</h2></header>
   <section class="settings-preference-group"><p>${uiText('Choose the display language for MAPS.')}</p>
   <div class="hub-chips" role="group" aria-label="${uiText('Language')}">${[['id','Bahasa Indonesia'],['en','English']].map(([id,label])=>`<button type="button" class="chip" data-settings-language="${id}" lang="${id}" aria-pressed="${state.language===id}">${uiText(label)}</button>`).join('')}</div></section>`;
 }
 function sideMenu(){
  const order=state.sideMenuOrder;
  const isDefault=order.every((id,index)=>id===defaultSideMenuOrder[index]);
  const rows=order.map((id,index)=>{
   const [glyph,label]=sideMenuPages.get(id);
   return `<li class="settings-menu-row" data-settings-menu-row="${id}">
    <span class="settings-menu-position" aria-hidden="true">${index+1}</span>
    <span class="settings-menu-label">${icon(glyph)}<span>${label}</span>${index===0?`<span class="settings-menu-home">${uiText('Home page')}</span>`:''}</span>
    <button type="button" class="icon-btn settings-menu-grip" data-settings-menu-grip="${id}" aria-label="Reorder ${uiText(label)}, position ${index+1} of ${order.length}" aria-keyshortcuts="ArrowUp ArrowDown" title="Drag to reorder">${icon('menu')}</button>
   </li>`;
  }).join('');
  return `<header class="settings-content-header"><h2>${uiText('Side menu')}</h2></header>
   <div class="settings-menu-header"><h3 id="settings-menu-order">${uiText('Menu order')}</h3><button type="button" class="settings-reset" data-settings-reset-menu ${isDefault?'disabled':''}>${uiText('Reset order')}</button></div>
   <ol class="settings-menu-list" role="list" aria-labelledby="settings-menu-order">${rows}</ol>`;
 }
 function workspace(){
  return `<header class="settings-content-header"><h2>${uiText('Workspace')}</h2></header><div class="settings-preference-row"><div><h3>${uiText('Workspace layout')}</h3><p>${uiText('Open a template or a saved workspace.')}</p></div><button class="btn" data-action="layout">${uiText('Browse workspaces')}</button></div><div class="settings-preference-row"><div><h3>${uiText('Price alerts')}</h3><p>${uiText('Manage your saved stock alerts.')}</p></div><button class="btn" data-action="alerts">${uiText('Manage alerts')}</button></div>`;
 }
 function help(){
  return `<header class="settings-content-header"><h2>${uiText('Help & data')}</h2></header><div class="settings-preference-row"><div><h3>${uiText('Learning Center')}</h3><p>${uiText('Guides for workspaces, trading and tools.')}</p></div><button class="btn" data-action="docs">${uiText('Open Learning Center')}</button></div><div class="settings-preference-row"><div><h3>${uiText('Market data')}</h3><p>${marketDataState.mode==='universe'?'StockAnalysis.com · '+marketDataState.quoteCount+' stocks':marketDataState.mode==='snapshot'?'Yahoo Finance · dated snapshot':'Demo data'}</p></div><button class="btn" data-action="market-data">${uiText('View source')}</button></div><div class="settings-preference-row settings-reset-account"><div><h3>${uiText('Reset sample account')}</h3><p>${uiText('Restore sample orders, holdings and cash.')}</p></div><button class="btn" data-action="reset-demo">${uiText('Reset account')}</button></div>`;
 }
 function page(){
  const tables=()=>`<header class="settings-content-header"><h2>Table Settings</h2></header><div class="settings-preference-row"><div><h3>Visible columns</h3><p>Choose columns for Running Trade and Order List across workspaces.</p></div>${tradeColumnsButton()}</div>`;
  const content={hotkeys,appearance,language,'side-menu':sideMenu,workspace,tables,help};
  return `<div class="settings-frame"><aside class="settings-sidebar"><h1>${uiText('Settings')}</h1><nav aria-label="${uiText('Settings categories')}">${categories.map(([id,image,label])=>`<button data-settings-section="${id}" ${section===id?'aria-current="page"':''}>${icon(image)}<span>${uiText(label)}</span></button>`).join('')}</nav></aside><section class="settings-content" aria-label="${uiText(categories.find(c=>c[0]===section)[2])}">${content[section]()}</section></div>`;
 }
 function open(){
  window.MAPSStockPicker?.close();
  modal(uiText('Settings'),page(),'',true);
  overlay.querySelector('.modal').classList.add('settings-dialog');
  overlay.querySelector('[data-settings-section="'+section+'"]')?.focus({preventScroll:true});
  syncTrigger();
 }
 function syncTrigger(){
  const trigger=app.querySelector('[data-page="settings"]');if(!trigger)return;
  const opened=!!overlay.querySelector('.settings-dialog');
  trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-expanded',String(opened));
  trigger.classList.toggle('active',opened);
 }
 function redraw(focus){
  const body=overlay.querySelector('.settings-dialog .modal-body');
  if(!body)return;
  endMenuDrag();
  const sidebar=body.querySelector('.settings-sidebar nav'),left=sidebar.scrollLeft;
  body.innerHTML=page();icons();window.MAPSWidgets?.afterRender();
  const nextSidebar=body.querySelector('.settings-sidebar nav');
  nextSidebar.scrollLeft=left;
  if(focus){
   const target=body.querySelector(focus);
   target?.focus({preventScroll:true});
   if(target?.closest('.settings-sidebar'))target.scrollIntoView({block:'nearest',inline:'nearest'});
  }
 }
 function updateMenuOrder(order,focus){
  state.sideMenuOrder=order;
  const menu=app.querySelector('#main-navigation'),scrollTop=menu.scrollTop;
  menu.append(...order.map(id=>menu.querySelector(`[data-page="${id}"]`)));
  menu.scrollTop=scrollTop;
  persist();
  const top=overlay.querySelector('.settings-content').scrollTop;
  redraw(focus);
  overlay.querySelector('.settings-content').scrollTop=top;
  document.activeElement.scrollIntoView({block:'nearest'});
 }
 function moveMenuItem(id,to){
  const order=[...state.sideMenuOrder],from=order.indexOf(id);
  if(from<0||to<0||to>=order.length||from===to)return;
  order.splice(from,1);
  order.splice(to,0,id);
  updateMenuOrder(order,`[data-settings-menu-grip="${id}"]`);
 }
 function menuDropIndex(drag){
  const bounds=drag.content.getBoundingClientRect();
  if(drag.x<bounds.left||drag.x>bounds.right||drag.y<bounds.top||drag.y>bounds.bottom)return -1;
  const y=drag.y+drag.content.scrollTop-drag.scrollStart;
  const next=drag.rows.findIndex(row=>y<row.center);
  return next<0?drag.rows.length:next;
 }
 function paintMenuDrag(){
  const drag=menuDrag;
  if(!drag.handle.isConnected){endMenuDrag();return}
  const bounds=drag.content.getBoundingClientRect();
  let to=menuDropIndex(drag);
  if(to>=0){
   const edge=42,up=drag.y-bounds.top,down=bounds.bottom-drag.y;
   const scroll=up<edge?-Math.ceil((edge-up)/4):down<edge?Math.ceil((edge-down)/4):0;
   if(scroll){drag.content.scrollTop+=scroll;to=menuDropIndex(drag)}
  }
  const offset=drag.y-drag.startY+drag.content.scrollTop-drag.scrollStart;
  drag.row.style.setProperty('--menu-row-offset',offset+'px');
  const preview=to<0?drag.from:to;
  if(preview!==drag.preview){
   drag.preview=preview;
   const first=Math.min(preview,drag.from),last=Math.max(preview,drag.from);
   const shift=preview<drag.from?drag.height:-drag.height;
   drag.rows.forEach(({element},index)=>{
    element.style.setProperty('--menu-row-offset',index>=first&&index<last?shift+'px':'0px');
   });
  }
  drag.frame=requestAnimationFrame(paintMenuDrag);
 }
 function endMenuDrag(commit=false){
  if(!menuDrag)return;
  const drag=menuDrag;
  menuDrag=null;
  cancelAnimationFrame(drag.frame);
  drag.row.parentElement?.classList.remove('is-reordering');
  drag.row.classList.remove('is-dragging');
  drag.row.style.removeProperty('--menu-row-offset');
  drag.rows.forEach(({element})=>element.style.removeProperty('--menu-row-offset'));
  if(drag.handle.hasPointerCapture(drag.pointer))drag.handle.releasePointerCapture(drag.pointer);
  if(commit&&drag.active&&drag.handle.isConnected)moveMenuItem(drag.id,menuDropIndex(drag));
 }
 document.addEventListener('pointerdown',e=>{
  const handle=e.target.closest('[data-settings-menu-grip]');
  if(!handle||menuDrag||!e.isPrimary||e.button!==0)return;
  const row=handle.closest('.settings-menu-row'),id=handle.dataset.settingsMenuGrip;
  menuDrag={handle,row,id,from:state.sideMenuOrder.indexOf(id),content:row.closest('.settings-content'),
   rows:[],pointer:e.pointerId,startY:e.clientY};
  handle.setPointerCapture(e.pointerId);
 });
 document.addEventListener('pointermove',e=>{
  if(menuDrag?.pointer!==e.pointerId)return;
  const drag=menuDrag;
  drag.x=e.clientX;drag.y=e.clientY;
  if(!drag.active&&Math.abs(drag.y-drag.startY)>4){
   drag.active=true;
   drag.scrollStart=drag.content.scrollTop;
   drag.height=drag.row.getBoundingClientRect().height;
   drag.rows=[...drag.row.parentElement.children].filter(element=>element!==drag.row).map(element=>{
    const rect=element.getBoundingClientRect();
    return {element,center:rect.top+rect.height/2};
   });
   drag.row.parentElement.classList.add('is-reordering');
   drag.row.classList.add('is-dragging');
   drag.frame=requestAnimationFrame(paintMenuDrag);
  }
 });
 document.addEventListener('pointerup',e=>{
  if(menuDrag?.pointer!==e.pointerId)return;
  menuDrag.x=e.clientX;menuDrag.y=e.clientY;
  endMenuDrag(true);
 });
 for(const type of ['pointercancel','lostpointercapture'])document.addEventListener(type,e=>{
  if(menuDrag?.pointer===e.pointerId)endMenuDrag();
 });
 window.addEventListener('blur',()=>endMenuDrag());
 window.addEventListener('resize',()=>endMenuDrag());
 document.addEventListener('click',e=>{
  if(e.target.classList?.contains('modal-backdrop')&&overlay.querySelector('.settings-dialog')){closeModal();return}
  const action=e.target.closest('[data-action]');
  if(action&&action.dataset.action!=='close'&&action.closest('.settings-dialog'))closeModal();
 },true);
 document.addEventListener('click',e=>{
  const category=e.target.closest('[data-settings-section]');
  if(category){section=category.dataset.settingsSection;redraw(`[data-settings-section="${section}"]`);return}
  const tab=e.target.closest('[data-settings-hotkey-tab]');
  if(tab){hotkeyTab=tab.dataset.settingsHotkeyTab;redraw(`[data-settings-hotkey-tab="${hotkeyTab}"]`);return}
  if(e.target.closest('[data-settings-reset-hotkeys]')){keyboard().reset();redraw('[data-settings-hotkey-tab="'+hotkeyTab+'"]');return}
  const resetMenu=e.target.closest('[data-settings-reset-menu]');
  if(resetMenu&&!resetMenu.disabled){updateMenuOrder([...defaultSideMenuOrder],'[data-settings-menu-grip]');return}
  const languageChoice=e.target.closest('[data-settings-language]');
  if(languageChoice){
   state.language=languageChoice.dataset.settingsLanguage;
   persist();render();
   overlay.querySelector('#modal-title').textContent=uiText('Settings');
   window.lastFocus=app.querySelector('[data-page="settings"]');
   redraw(`[data-settings-language="${state.language}"]`);return;
  }
  const theme=e.target.closest('[data-settings-theme]');
  if(theme){state.theme=theme.dataset.settingsTheme;persist();render();window.lastFocus=app.querySelector('[data-page="settings"]');redraw(`[data-settings-theme="${state.theme}"]`)}
 });
 document.addEventListener('change',e=>{
  const id=e.target.dataset.settingsEnableKey;
  if(id){keyboard().setEnabled(id,e.target.checked);redraw('#settings-key-'+id)}
 });
 document.addEventListener('keydown',e=>{
  if(menuDrag&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();endMenuDrag();return}
  const grip=e.target.closest('[data-settings-menu-grip]');
  if(grip&&['ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault();
   const id=grip.dataset.settingsMenuGrip,index=state.sideMenuOrder.indexOf(id);
   moveMenuItem(id,index+(e.key==='ArrowUp'?-1:1));return;
  }
  const tab=e.target.closest('[data-settings-hotkey-tab]');
  if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();hotkeyTab=e.key==='Home'?'general':e.key==='End'?'trade':hotkeyTab==='general'?'trade':'general';redraw(`[data-settings-hotkey-tab="${hotkeyTab}"]`);
 });
 actions['go-settings']=open;
 window.MAPSSettings={page,open};
 const previousAfterRender=window.MAPSWidgets.afterRender;
 window.MAPSWidgets.afterRender=function(){previousAfterRender();syncTrigger()};
 new MutationObserver(syncTrigger).observe(overlay,{childList:true});
 syncTrigger();
})();
