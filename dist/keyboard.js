'use strict';
(()=>{
 const isMac=/mac|iphone|ipad/i.test(navigator.userAgentData?.platform||navigator.platform);
 const primary=e=>isMac?e.metaKey&&!e.ctrlKey:e.ctrlKey&&!e.metaKey;
 const editing=el=>!!el?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="combobox"]');
 const bindings=[
  {id:'stock',name:'Search stocks',key:'K',description:'Find a stock by symbol or company.'},
  {id:'commands',name:'Search actions',key:'K',shift:true,description:'Find actions, pages and open workspaces.'},
  {id:'maximize',name:'Maximize / restore panel',key:'F',shift:true,description:'Use the highlighted workspace panel.'},
  {id:'buy',name:'Buy',key:'B',description:'Open an order form for the active stock. No order is sent.'},
  {id:'sell',name:'Sell',key:'S',description:'Open an order form for the active stock. No order is sent.'},
  {id:'orders',name:'Open Orders',key:'O',description:'View account orders and their status.'},
  {id:'help',name:'Keyboard shortcuts',key:'/',description:'Search this shortcut list.'},
  {id:'save',name:'Save workspace',key:'S',shift:true,description:'Save the current workspace locally.'}
 ];
 const keys=(b,mac=isMac)=>`${mac?'⌘':'Ctrl'}${b.shift?(mac?' ⇧':' + Shift'):''}${mac?' ':' + '}${b.key}`;
 const context=()=>{
  if(state.page==='trading')return window.MAPSWidgets?.keyboardContext();
  if(state.page==='watchlist')return {code:window.MAPSStockDetail?.code()};
  return null;
 };
 const stockCode=()=>{const code=context()?.code;return stocks.some(s=>s.code===code)?code:null};
 let view=null,query='',selected=0;
 function documentation(){
  return `<section class="panel keyboard-documentation"><div class="panel-header"><h2>Keyboard shortcuts</h2>${icon('keyboard')}</div><div class="panel-pad"><p class="keyboard-note">${isMac?'macOS · Command (⌘)':'Windows / Linux · Ctrl'} detected. Shortcuts work while MAPS is focused.</p>${table(bindings)}<p class="keyboard-note">Click or focus a panel to activate it. Buy and Sell use that panel’s stock and only open a form. Panel actions pause while typing or while a dialog is open. Chart shortcuts require focus outside the embedded chart.</p><p class="keyboard-note">Save workspace uses ${keys(bindings.find(b=>b.id==='save'))}; ${keys(bindings.find(b=>b.id==='sell'))} opens Sell.</p><button class="btn" data-action="keyboard-help">Browse shortcuts <span class="key">${keys(bindings.find(b=>b.id==='help'))}</span></button></div></section>`;
 }
 function table(rows){
  return `<div class="keyboard-table-wrap"><table class="keyboard-table"><thead><tr><th scope="col">Action</th><th scope="col" ${isMac?'aria-current="true"':''}>macOS</th><th scope="col" ${!isMac?'aria-current="true"':''}>Windows / Linux</th></tr></thead><tbody>${rows.map(b=>`<tr><th scope="row">${b.name}<small>${b.description}</small></th><td><kbd>${keys(b,true)}</kbd></td><td><kbd>${keys(b,false)}</kbd></td></tr>`).join('')}<tr><th scope="row">Close dialog / restore panel</th><td><kbd>Esc</kbd></td><td><kbd>Esc</kbd></td></tr><tr><th scope="row">Navigate controls</th><td><kbd>Tab / ⇧ Tab</kbd></td><td><kbd>Tab / Shift + Tab</kbd></td></tr></tbody></table></div>`;
 }
 function buySell(side){
  const code=stockCode();
  if(!code){toast('Select a stock panel or open a stock detail first.');return}
  if(document.querySelector('#ft-dock [data-po-stock-search]')){toast('Close the current order form before opening another.');return}
  window.MAPSPortfolio.open(code,side);
  document.querySelector('#ft-dock #portfolio-lot, #overlay #portfolio-lot')?.focus({preventScroll:true});
 }
 function run(id){
  if(id==='stock')actions.search();
  else if(id==='commands')open('commands');
  else if(id==='help')open('help');
  else if(id==='maximize')window.MAPSWidgets?.maximizeActive();
  else if(id==='buy'||id==='sell')buySell(id==='buy'?'Buy':'Sell');
  else if(id==='orders')actions['order-center']();
  else if(id==='save')document.querySelector('[data-wm-action="save"]')?.click();
 }
 function commands(){
  const code=stockCode(),panel=window.MAPSWidgets?.keyboardContext();
  const items=bindings.filter(b=>b.id!=='commands').map(b=>({id:b.id,name:b.name+(code&&['buy','sell'].includes(b.id)?' '+code:''),detail:b.description,keys:keys(b),disabled:['buy','sell'].includes(b.id)?!code:b.id==='maximize'?!panel:b.id==='save'?!document.querySelector('[data-wm-action="save"]'):false,run:()=>run(b.id)}));
  for(const button of document.querySelectorAll('.rail [data-page]'))items.push({id:'page-'+button.dataset.page,name:'Open '+(button.getAttribute('aria-label')||button.textContent.trim()),detail:'Navigation',run:()=>button.click()});
  const add=document.querySelector('[data-wm-action="catalog"]');
  if(add)items.push({id:'add-widget',name:'Add widget',detail:'Workspace',disabled:add.disabled,run:()=>add.click()});
  for(const button of document.querySelectorAll('[data-wm-open]'))items.push({id:'workspace-'+button.dataset.wmOpen,name:'Switch workspace: '+button.textContent.trim(),detail:'Open workspace',run:()=>button.click()});
  return items;
 }
 let items=[];
 const results=()=>items.filter(item=>(item.name+' '+item.detail).toLowerCase().includes(query.toLowerCase().trim()));
 function paint(){
  const root=overlay.querySelector('[data-keyboard-results]');if(!root)return;
  if(view==='help'){
   const rows=bindings.filter(b=>(b.name+' '+b.description+' '+keys(b)).toLowerCase().includes(query.toLowerCase().trim()));
   root.innerHTML=rows.length?table(rows):'<p class="keyboard-empty" role="status">No matching shortcuts.</p>';
   return;
  }
  const rows=results();
  if(!rows[selected]||rows[selected].disabled)selected=rows.findIndex(r=>!r.disabled);
  root.innerHTML=rows.length?rows.map((r,i)=>`<div role="option" id="maps-command-${i}" aria-selected="${i===selected}" ${r.disabled?'aria-disabled="true"':''} class="keyboard-command ${i===selected?'selected':''}" data-keyboard-command="${i}"><div><strong>${esc(r.name)}</strong><small>${esc(r.detail)}${r.disabled?' · Select a workspace / stock panel first.':''}</small></div>${r.keys?`<kbd>${r.keys}</kbd>`:''}</div>`).join(''):'<p class="keyboard-empty" role="status">No matching actions. Try “Buy”, “Settings” or “workspace”.</p>';
  const input=overlay.querySelector('#maps-command-query');
  if(selected>=0&&rows.length)input.setAttribute('aria-activedescendant','maps-command-'+selected);else input.removeAttribute('aria-activedescendant');
 }
 function open(mode){
  window.MAPSStockPicker?.close();
  view=mode;query='';selected=0;items=commands();
  const help=mode==='help';
  modal(help?'Keyboard shortcuts':'Search actions',`<label class="keyboard-label" for="maps-command-query">${help?'Find a shortcut':'Find an action'}</label><input id="maps-command-query" class="keyboard-query" autocomplete="off" placeholder="${help?'Search shortcuts…':'Search actions or pages…'}" ${help?'':`role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="maps-command-results"`}><p class="keyboard-note">${help?'Shortcuts adapt to macOS and Windows / Linux.':stockCode()?'Active stock: '+esc(stockCode()):'Select a stock panel to enable Buy and Sell.'}</p><div data-keyboard-results id="maps-command-results" ${help?'':'role="listbox" aria-label="Actions"'}></div><p class="keyboard-note">${help?'Buy / Sell open a form. Review and confirmation are still required.':'↑ ↓ to navigate · Enter to open · Esc to close'}</p>`,'',true);
  paint();overlay.querySelector('#maps-command-query').focus();
 }
 function choose(index){const row=results()[index];if(!row||row.disabled)return;closeModal();view=null;row.run()}
 document.addEventListener('input',e=>{if(e.target.id==='maps-command-query'){query=e.target.value;selected=0;paint()}});
 document.addEventListener('click',e=>{const option=e.target.closest('[data-keyboard-command]');if(option)choose(Number(option.dataset.keyboardCommand))});
 document.addEventListener('keydown',e=>{
  if(e.target.id!=='maps-command-query'||view!=='commands'||e.isComposing)return;
  if(['ArrowDown','ArrowUp'].includes(e.key)){
   e.preventDefault();const rows=results(),enabled=rows.map((r,i)=>r.disabled?-1:i).filter(i=>i>=0);
   if(!enabled.length)return;
   selected=enabled[(enabled.indexOf(selected)+(e.key==='ArrowDown'?1:-1)+enabled.length)%enabled.length];paint();overlay.querySelector('#maps-command-'+selected)?.scrollIntoView({block:'nearest'});
  }else if(e.key==='Enter'){e.preventDefault();choose(selected)}
 });
 window.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.repeat||e.isComposing||e.altKey||!primary(e)||state.page==='login')return;
  const binding=bindings.find(b=>b.key.toLowerCase()===e.key.toLowerCase()&&!!b.shift===e.shiftKey);
  if(!binding||binding.id==='stock')return;
  const blocked=overlay.innerHTML||document.querySelector('[role="dialog"][aria-modal="true"]');
  if(blocked)return;
  if(!['commands','help'].includes(binding.id)&&editing(e.target))return;
  e.preventDefault();e.stopImmediatePropagation();run(binding.id);
 },true);
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!overlay.innerHTML&&document.querySelector('#ft-dock [data-po-stock-search]')){
   e.preventDefault();e.stopImmediatePropagation();window.MAPSFastTrade.close();
  }
 },true);
 actions['keyboard-help']=()=>open('help');
 actions['keyboard-commands']=()=>open('commands');
 window.MAPSKeyboard={documentation,open,isPrimary:primary,isMac};
 const baseAfterRender=window.MAPSWidgets.afterRender;
 window.MAPSWidgets.afterRender=function(){
  baseAfterRender();
  const search=document.querySelector('.global-search .key');if(search)search.textContent=keys(bindings[0]);
  document.querySelector('.global-search')?.setAttribute('aria-keyshortcuts',isMac?'Meta+K':'Control+K');
  const actionsSlot=document.querySelector('.top-actions');
  if(actionsSlot&&!actionsSlot.querySelector('[data-action="keyboard-commands"]')){
   actionsSlot.insertAdjacentHTML('afterbegin',`<button class="icon-btn" data-action="keyboard-commands" aria-label="Search actions" title="Search actions (${keys(bindings[1])})" aria-keyshortcuts="${isMac?'Meta':'Control'}+Shift+K">${icon(isMac?'command':'keyboard')}</button>`);icons();
  }
  for(const button of document.querySelectorAll('[data-wm-max]'))button.title=`${button.getAttribute('aria-label')} (${keys(bindings.find(b=>b.id==='maximize'))})`;
 };
 window.MAPSWidgets.afterRender();
})();
