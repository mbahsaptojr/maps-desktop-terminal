'use strict';
(()=>{
 let section='hotkeys',hotkeyTab='general';
 const keyboard=()=>window.MAPSKeyboard;
 const categories=[['hotkeys','keyboard','Hotkeys'],['appearance','palette','Appearance'],['workspace','panels-top-left','Workspace'],['help','circle-help','Help & data']];
 const groups={general:[['Navigation',['stock','commands','help']],['Workspace',['maximize','save']]],trade:[['Trading',['buy','sell','orders']]]};
 const names={stock:'Search stocks',commands:'Search actions',help:'Show keyboard shortcuts',maximize:'Maximize / restore panel',save:'Save workspace',buy:'Open Buy window',sell:'Open Sell window',orders:'Open Orders window'};
 const descriptions={commands:'Find actions, pages and workspaces.',maximize:'Use the active workspace panel.',save:'Save this workspace in your browser.'};
 function hotkeys(){
  const k=keyboard();
  return `<header class="settings-content-header"><h2>Hotkeys</h2><span class="settings-device">${k.isMac?'macOS':'Windows / Linux'}</span></header><div class="settings-hotkey-toolbar"><div class="settings-hotkey-tabs" role="tablist" aria-label="Hotkey category">${[['general','General'],['trade','Trade']].map(([id,label])=>`<button id="settings-hotkey-${id}" role="tab" aria-selected="${hotkeyTab===id}" aria-controls="settings-hotkey-panel" tabindex="${hotkeyTab===id?0:-1}" data-settings-hotkey-tab="${id}">${label}</button>`).join('')}</div><button class="settings-reset" data-settings-reset-hotkeys ${k.bindings.every(b=>k.isEnabled(b.id))?'disabled':''}>Reset hotkeys</button></div><div id="settings-hotkey-panel" role="tabpanel" aria-labelledby="settings-hotkey-${hotkeyTab}" tabindex="0">${groups[hotkeyTab].map(([label,ids])=>`<section class="settings-hotkey-group" aria-label="${label}">${hotkeyTab==='general'?`<h3>${icon(label==='Navigation'?'compass':'panels-top-left')}${label}</h3>`:''}<div class="settings-hotkey-list">${ids.map(id=>{const b=k.bindings.find(b=>b.id===id);return `<div class="settings-hotkey-row ${k.isEnabled(id)?'':'is-disabled'}"><label class="settings-hotkey-label" for="settings-key-${id}"><input id="settings-key-${id}" type="checkbox" data-settings-enable-key="${id}" ${k.isEnabled(id)?'checked':''}><span>${names[id]}${descriptions[id]?`<small>${descriptions[id]}</small>`:''}</span></label><kbd>${k.keys(b)}</kbd></div>`}).join('')}</div></section>`).join('')}</div><p class="settings-footnote">${hotkeyTab==='trade'?'Open Buy, Sell or Orders from any page. Close the window to return to your work. Buy and Sell use your last selected stock; review is required before placing an order.':'Uncheck a shortcut to turn it off. Buttons and menus remain available.'}</p>`;
 }
 function appearance(){
  return `<header class="settings-content-header"><h2>Appearance</h2></header><section class="settings-preference-group"><h3>Color theme</h3><p>Choose how MAPS looks on this device.</p><div class="settings-theme-options" role="group" aria-label="Color theme">${[['dark','moon','Dark'],['light','sun','Light']].map(([id,image,label])=>`<button class="settings-theme-option" data-settings-theme="${id}" aria-pressed="${state.theme===id}">${icon(image)}${label}${state.theme===id?icon('check'):''}</button>`).join('')}</div></section>`;
 }
 function workspace(){
  return `<header class="settings-content-header"><h2>Workspace</h2></header><div class="settings-preference-row"><div><h3>Workspace layout</h3><p>Open a template or a saved workspace.</p></div><button class="btn" data-action="layout">Browse workspaces</button></div><div class="settings-preference-row"><div><h3>Price alerts</h3><p>Manage your saved stock alerts.</p></div><button class="btn" data-action="alerts">Manage alerts</button></div>`;
 }
 function help(){
  return `<header class="settings-content-header"><h2>Help & data</h2></header><div class="settings-preference-row"><div><h3>Learning Center</h3><p>Guides for workspaces, trading and tools.</p></div><button class="btn" data-action="docs">Open Learning Center</button></div><div class="settings-preference-row"><div><h3>Market data</h3><p>${marketDataState.mode==='universe'?'StockAnalysis.com · '+marketDataState.quoteCount+' stocks':marketDataState.mode==='snapshot'?'Yahoo Finance · dated snapshot':'Demo data'}</p></div><button class="btn" data-action="market-data">View source</button></div><div class="settings-preference-row settings-reset-account"><div><h3>Reset sample account</h3><p>Restore sample orders, holdings and cash.</p></div><button class="btn" data-action="reset-demo">Reset account</button></div>`;
 }
 function page(){
  return `<div class="settings-frame"><aside class="settings-sidebar"><h1>Settings</h1><nav aria-label="Settings categories">${categories.map(([id,image,label])=>`<button data-settings-section="${id}" ${section===id?'aria-current="page"':''}>${icon(image)}<span>${label}</span></button>`).join('')}</nav></aside><section class="settings-content" aria-label="${categories.find(c=>c[0]===section)[2]}">${section==='hotkeys'?hotkeys():section==='appearance'?appearance():section==='workspace'?workspace():help()}</section></div>`;
 }
 function open(){
  window.MAPSStockPicker?.close();
  modal('Settings',page(),'',true);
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
  if(body){body.innerHTML=page();icons();window.MAPSWidgets?.afterRender()}
  if(focus)overlay.querySelector(focus)?.focus({preventScroll:true});
 }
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
  const theme=e.target.closest('[data-settings-theme]');
  if(theme){state.theme=theme.dataset.settingsTheme;persist();render();window.lastFocus=app.querySelector('[data-page="settings"]');redraw(`[data-settings-theme="${state.theme}"]`)}
 });
 document.addEventListener('change',e=>{
  const id=e.target.dataset.settingsEnableKey;
  if(id){keyboard().setEnabled(id,e.target.checked);redraw('#settings-key-'+id)}
 });
 document.addEventListener('keydown',e=>{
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
