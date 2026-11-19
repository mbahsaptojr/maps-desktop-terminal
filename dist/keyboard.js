'use strict';
(()=>{
 const isMac=/mac|iphone|ipad/i.test(navigator.userAgentData?.platform||navigator.platform);
 const primary=e=>isMac?e.metaKey&&!e.ctrlKey:e.ctrlKey&&!e.metaKey;
 const editing=el=>!!el?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="combobox"]');
 const bindings=[
  {id:'stock',name:'Search stocks',key:'K',description:'Find a stock by symbol or company.'},
  {id:'commands',name:'Search actions',key:'K',shift:true,description:'Find actions, pages and open workspaces.'},
  {id:'maximize',name:'Maximize / restore panel',key:'F',shift:true,description:'Use the highlighted workspace panel.'},
  {id:'buy',name:'Open Buy window',key:'B',description:'Open Buy from any page using your last selected stock.'},
  {id:'sell',name:'Open Sell window',key:'S',description:'Open Sell from any page using your last selected stock.'},
  {id:'orders',name:'Open Orders',key:'O',description:'View orders in a window without leaving the page.'},
  {id:'help',name:'Keyboard shortcuts',key:'/',description:'Search this shortcut list.'},
  {id:'save',name:'Save workspace',key:'S',shift:true,description:'Save the current workspace locally.'}
 ];
 const keys=(b,mac=isMac)=>`${mac?'⌘':'Ctrl'}${b.shift?(mac?' ⇧':' + Shift'):''}${mac?' ':' + '}${b.key}`;
 const context=()=>{
  if(state.page==='trading')return window.MAPSWidgets?.keyboardContext();
  if(state.page==='watchlist')return {code:window.MAPSStockDetail?.code()};
  return null;
 };
 let lastStockCode=null;
 const validCode=code=>stocks.some(s=>s.code===code);
 const stockCode=()=>{
  const code=context()?.code;
  if(validCode(code))lastStockCode=code;
  return [code,lastStockCode,state.stock,window.MAPSStockDetail?.code(),stocks[0]?.code].find(validCode)||null;
 };
 const preferenceKey='maps-keyboard-preferences-v1';
 let preferences={};
 try{const saved=JSON.parse(localStorage.getItem(preferenceKey)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))preferences=saved}catch{}
 const isEnabled=id=>preferences[id]!==false;
 function savePreferences(){try{localStorage.setItem(preferenceKey,JSON.stringify(preferences))}catch{toast('Hotkey changes will last for this session.')}}
 function setEnabled(id,enabled){if(!bindings.some(b=>b.id===id))return;preferences[id]=!!enabled;savePreferences()}
 function reset(){preferences={};savePreferences();toast('Hotkeys reset to defaults.')}
 let view=null,query='',selected=0;
 function table(rows){
  return `<div class="keyboard-table-wrap"><table class="keyboard-table"><thead><tr><th scope="col">Action</th><th scope="col" ${isMac?'aria-current="true"':''}>macOS</th><th scope="col" ${!isMac?'aria-current="true"':''}>Windows / Linux</th></tr></thead><tbody>${rows.map(b=>`<tr><th scope="row">${b.name}<small>${b.description}</small></th><td><kbd>${keys(b,true)}</kbd></td><td><kbd>${keys(b,false)}</kbd></td></tr>`).join('')}<tr><th scope="row">Close dialog / restore panel</th><td><kbd>Esc</kbd></td><td><kbd>Esc</kbd></td></tr><tr><th scope="row">Navigate controls</th><td><kbd>Tab / ⇧ Tab</kbd></td><td><kbd>Tab / Shift + Tab</kbd></td></tr></tbody></table></div>`;
 }
 function buySell(side){
  const code=stockCode();
  if(!code){toast('Select a stock panel or open a stock detail first.');return}
  const existing=document.querySelector('#ft-dock [data-po-stock-search]');
  if(existing)document.querySelector(`#ft-dock [data-portfolio-side="${side}"]`)?.click();
  else window.MAPSPortfolio.open(code,side);
  document.querySelector('#ft-dock #portfolio-lot, #overlay #portfolio-lot')?.focus({preventScroll:true});
 }
 let orderQuery='',orderStatusFilter='All';
 function paintOrders(){
  const host=overlay.querySelector('[data-keyboard-order-list]');if(!host)return;
  const query=orderQuery.trim().toUpperCase();
  const rows=state.orders.filter(o=>(orderStatusFilter==='All'||orderStatus(o.status)===orderStatusFilter)&&(!query||(o.code+' '+o.id).toUpperCase().includes(query)));
  host.innerHTML=rows.length?`<table class="data"><thead><tr><th>Stock</th><th>Order</th><th>Price</th><th>Lot</th><th>Status</th><th>Order ID</th><th></th></tr></thead><tbody>${rows.map(o=>`<tr><td><strong>${esc(o.code)}</strong></td><td class="${o.side==='Buy'?'up':'down'}">${esc(o.side)}</td><td>${fmt(o.price)}</td><td>${fmt(o.lot)}</td><td>${status(o.status)}</td><td>${esc(o.id)}</td><td><button class="row-action" data-order-detail="${esc(o.id)}">Details</button></td></tr>`).join('')}</tbody></table>`:'<div class="empty"><strong>No matching orders</strong><p>Try another stock or status.</p><button class="btn" data-keyboard-order-reset>Clear filters</button></div>';
  const count=overlay.querySelector('[data-keyboard-order-count]');if(count)count.textContent=rows.length+' '+(rows.length===1?'order':'orders');
 }
 function openOrders(){
  window.MAPSStockPicker?.close();
  orderQuery='';orderStatusFilter='All';
  modal('Orders',`<div class="keyboard-order-tools"><label for="keyboard-order-query">Find an order<input id="keyboard-order-query" type="search" placeholder="Stock or order ID" autocomplete="off"></label><label for="keyboard-order-status">Status<select id="keyboard-order-status">${['All','Open','Done','Rejected','Withdrawn','Ammend'].map(value=>`<option>${value}</option>`).join('')}</select></label></div><div class="table-wrap keyboard-order-list" data-keyboard-order-list></div><div class="keyboard-order-footer"><span data-keyboard-order-count role="status"></span><button class="btn" data-keyboard-order-refresh>${icon('refresh-cw')}Refresh</button></div>`,'',true);
  overlay.querySelector('.modal').classList.add('keyboard-orders-modal');paintOrders();
 }
 document.addEventListener('input',e=>{if(e.target.id==='keyboard-order-query'){orderQuery=e.target.value;paintOrders()}});
 document.addEventListener('change',e=>{if(e.target.id==='keyboard-order-status'){orderStatusFilter=e.target.value;paintOrders()}});
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-keyboard-order-refresh]'))paintOrders();
  if(e.target.closest('[data-keyboard-order-reset]')){orderQuery='';orderStatusFilter='All';overlay.querySelector('#keyboard-order-query').value='';overlay.querySelector('#keyboard-order-status').value='All';paintOrders()}
 });
 function run(id){
  if(id==='stock')actions.search();
  else if(id==='commands')open('commands');
  else if(id==='help')open('help');
  else if(id==='maximize')window.MAPSWidgets?.maximizeActive();
  else if(id==='buy'||id==='sell')buySell(id==='buy'?'Buy':'Sell');
  else if(id==='orders')openOrders();
  else if(id==='save')document.querySelector('[data-wm-action="save"]')?.click();
 }
 function commands(){
  const code=stockCode(),panel=window.MAPSWidgets?.keyboardContext();
  const items=bindings.filter(b=>b.id!=='commands').map(b=>({id:b.id,name:b.name+(code&&['buy','sell'].includes(b.id)?' '+code:''),detail:b.description,keys:isEnabled(b.id)?keys(b):'',disabled:['buy','sell'].includes(b.id)?!code:b.id==='maximize'?!panel:b.id==='save'?!document.querySelector('[data-wm-action="save"]'):false,run:()=>run(b.id)}));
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
  modal(help?'Keyboard shortcuts':'Search actions',`<label class="keyboard-label" for="maps-command-query">${help?'Find a shortcut':'Find an action'}</label><div class="wm-panel-search-field keyboard-query-field">${icon('search')}<input id="maps-command-query" autocomplete="off" placeholder="${help?'Search shortcuts…':'Search actions or pages…'}" ${help?'':`role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="maps-command-results"`}></div><p class="keyboard-note">${help?'Shortcuts adapt to macOS and Windows / Linux.':stockCode()?'Active stock: '+esc(stockCode()):'Select a stock panel to enable Buy and Sell.'}</p><div data-keyboard-results id="maps-command-results" ${help?'':'role="listbox" aria-label="Actions"'}></div><p class="keyboard-note">${help?'Buy / Sell open a form. Review and confirmation are still required.':'↑ ↓ to navigate · Enter to open · Esc to close'}</p>`,'',true);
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
  if(!binding||binding.id==='stock'||!isEnabled(binding.id))return;
  const settingsOpen=!!overlay.querySelector('.settings-dialog');
  const blocked=!settingsOpen&&(overlay.innerHTML||document.querySelector('[role="dialog"][aria-modal="true"]'));
  if(blocked)return;
  if(!['commands','help','buy','sell','orders'].includes(binding.id)&&editing(e.target))return;
  e.preventDefault();e.stopImmediatePropagation();if(settingsOpen)closeModal();run(binding.id);
 },true);
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!overlay.innerHTML&&document.querySelector('#ft-dock [data-po-stock-search]')){
   e.preventDefault();e.stopImmediatePropagation();window.MAPSFastTrade.close();
  }
 },true);
 actions['keyboard-help']=()=>open('help');
 actions['keyboard-commands']=()=>open('commands');
 window.MAPSKeyboard={open,isPrimary:primary,isMac,bindings,keys,isEnabled,setEnabled,reset};
 const baseAfterRender=window.MAPSWidgets.afterRender;
 window.MAPSWidgets.afterRender=function(){
  baseAfterRender();
  if(validCode(context()?.code))lastStockCode=context().code;
  const search=document.querySelector('.global-search .key');if(search){search.textContent=keys(bindings[0]);search.hidden=!isEnabled('stock')}
  const searchButton=document.querySelector('.global-search');
  if(isEnabled('stock'))searchButton?.setAttribute('aria-keyshortcuts',isMac?'Meta+K':'Control+K');else searchButton?.removeAttribute('aria-keyshortcuts');
  const actionsSlot=document.querySelector('.top-actions');
  if(actionsSlot&&!actionsSlot.querySelector('[data-action="keyboard-commands"]')){
   actionsSlot.insertAdjacentHTML('afterbegin',`<button class="icon-btn" data-action="keyboard-commands" aria-label="Search actions" title="Search actions (${keys(bindings[1])})" aria-keyshortcuts="${isMac?'Meta':'Control'}+Shift+K">${icon(isMac?'command':'keyboard')}</button>`);icons();
  }
  const commandButton=actionsSlot?.querySelector('[data-action="keyboard-commands"]');
  if(commandButton){commandButton.title='Search actions'+(isEnabled('commands')?' ('+keys(bindings[1])+')':'');if(isEnabled('commands'))commandButton.setAttribute('aria-keyshortcuts',`${isMac?'Meta':'Control'}+Shift+K`);else commandButton.removeAttribute('aria-keyshortcuts')}
  for(const button of document.querySelectorAll('[data-wm-max]'))button.title=button.getAttribute('aria-label')+(isEnabled('maximize')?' ('+keys(bindings.find(b=>b.id==='maximize'))+')':'');
 };
 window.MAPSWidgets.afterRender();
})();
