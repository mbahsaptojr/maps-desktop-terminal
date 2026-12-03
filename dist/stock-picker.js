'use strict';
// Shared stock selection for global search, workspace panels and Broker Analysis.
(()=>{
 let current=null;
 const countKey='maps-stock-search-counts-v1';
 let searchCounts={};try{searchCounts=JSON.parse(localStorage.getItem(countKey)||'{}')||{}}catch{}
 const searchCount=code=>Number(searchCounts[code])||0;
 function trigger(code,label,attributes=''){
  const logo=window.MAPSLogos?.url(code);
  return `<button type="button" class="wm-symbol-trigger" ${attributes} aria-label="${esc(label)}" aria-haspopup="listbox" aria-expanded="false">${logo?`<img class="wm-stock-logo" src="${logo}" alt="" width="22" height="22">`:''}<span>${code||'Select a Stock'}</span>${icon('chevron-down')}</button>`;
 }
 function close(focus=false){
  const p=current;if(!p)return;current=null;p.popup.remove();p.slot.closest('.wm-widget')?.classList.remove('wm-searching');
  if(p.slot.isConnected){p.slot.innerHTML=p.restore();icons();if(focus)p.slot.querySelector('button')?.focus({preventScroll:true})}
  p.onClose?.();
 }
 function place(){
  if(!current)return;const {slot,popup}=current;if(!slot.isConnected){close();return}
  const r=slot.getBoundingClientRect(),width=Math.min(460,innerWidth-24),left=Math.max(12,Math.min(r.left,innerWidth-width-12)),below=innerHeight-r.bottom-16,above=r.top-16,up=below<180&&above>below,space=Math.max(100,Math.min(360,up?above:below));
  Object.assign(popup.style,{width:width+'px',left:left+'px',maxHeight:space+'px',top:up?'auto':r.bottom+7+'px',bottom:up?innerHeight-r.top+7+'px':'auto'});
 }
 function rows(){
  const p=current,q=p.query.trim().toLowerCase(),allowed=s=>!p.filter||p.filter(s);
  return q?stocks.filter(s=>allowed(s)&&(s.code+' '+s.name).toLowerCase().includes(q)).sort((a,b)=>Number(b.code.toLowerCase()===q)-Number(a.code.toLowerCase()===q)||Number(b.code.toLowerCase().startsWith(q))-Number(a.code.toLowerCase().startsWith(q))||a.code.localeCompare(b.code)).slice(0,50):(p.getRecent()||[]).map(code=>stocks.find(s=>s.code===code)).filter(s=>s&&allowed(s));
 }
 function draw(){
  const p=current;if(!p)return;const q=p.query.trim();
  p.slot.querySelector('[data-panel-clear-query]').hidden=!p.input.value;
  p.rows=rows();p.index=Math.max(0,Math.min(p.index,p.rows.length-1));
  p.popup.innerHTML=`<div class="panel-search-caption"><span>${q?'Search results':'Recent Search'}</span>${!q&&p.rows.length?'<button type="button" data-panel-clear-recent>Clear All</button>':`<small>${q?p.rows.length+' stocks':p.caption||'This panel'}</small>`}</div><div role="listbox" id="panel-stock-results" aria-label="Stock search results">${p.rows.length?p.rows.map((s,i)=>`<button type="button" role="option" aria-selected="${i===p.index}" id="panel-stock-option-${i}" class="panel-stock-result ${i===p.index?'active':''}" data-panel-stock="${s.code}" tabindex="-1"><span class="panel-stock-logo">${window.MAPSLogos?.url(s.code)?`<img src="${MAPSLogos.url(s.code)}" alt="" width="28" height="28">`:s.code.slice(0,2)}</span><strong>${s.code}</strong><span>${esc(s.name)}</span>${s.code===p.getCode()?icon('check'):''}</button>`).join(''):`<div class="panel-search-empty">${q?'No stocks match “'+esc(q)+'”.':esc(p.emptyRecent||'No recent searches in this panel.')}<small>${q?'Try a stock code or company name.':'Type a stock code or company name to search '+stocks.length+' stocks.'}</small></div>`}</div><div class="panel-search-hint">↑ ↓ Navigate <span>↵ Select · Esc Close</span></div>`;
  p.input.setAttribute('aria-activedescendant',p.rows.length?'panel-stock-option-'+p.index:'');icons();place();
 }
 function open(options){
  close();if(!options.slot)return null;const p={query:'',index:0,rows:[],...options};p.slot.closest('.wm-widget')?.classList.add('wm-searching');
  p.slot.innerHTML=`<div class="wm-panel-search-field">${icon('search')}<input ${p.inputId?`id="${esc(p.inputId)}" `:''}role="combobox" aria-label="${esc(p.label)}" placeholder="${esc(p.placeholder||'')}" aria-autocomplete="list" aria-expanded="true" aria-controls="panel-stock-results" value="${p.getCode()||''}" spellcheck="false" autocomplete="off"><button type="button" data-panel-clear-query aria-label="Clear stock search" hidden>${icon('circle-x')}</button></div>`;
  p.popup=document.createElement('div');p.popup.className='panel-stock-popup';p.popup.setAttribute('aria-label',p.label);document.body.append(p.popup);p.input=p.slot.querySelector('input');current=p;draw();p.input.focus();p.input.select();return p;
 }
 function choose(code){const p=current;if(!p||!p.rows.some(s=>s.code===code))return;const recent=[code,...(p.getRecent()||[]).filter(c=>c!==code)].slice(0,8);const queried=!!p.query.trim();close();p.onSelect(code,()=>{p.setRecent(recent);if(queried){searchCounts[code]=searchCount(code)+1;try{localStorage.setItem(countKey,JSON.stringify(searchCounts))}catch{}}})}
 document.addEventListener('pointerdown',e=>{const p=current;if(!p)return;if(!p.slot.contains(e.target)&&!p.popup.contains(e.target))close();else if(p.popup.contains(e.target)||e.target.closest('[data-panel-clear-query]'))e.preventDefault()},true);
 document.addEventListener('click',e=>{const el=e.target.closest('[data-panel-stock],[data-panel-clear-recent],[data-panel-clear-query]'),p=current;if(!el||!p)return;e.preventDefault();e.stopImmediatePropagation();if(el.dataset.panelStock){choose(el.dataset.panelStock);return}if(el.hasAttribute('data-panel-clear-recent'))p.setRecent([]);else{p.input.value='';p.query=''}p.index=0;draw();p.input.focus()},true);
 document.addEventListener('input',e=>{if(current&&e.target===current.input){e.stopImmediatePropagation();current.query=e.target.value;current.index=0;draw()}},true);
 document.addEventListener('keydown',e=>{const p=current;if(!p||e.target!==p.input)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close(true)}else if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();const n=p.rows.length;p.index=n?(p.index+(e.key==='ArrowDown'?1:-1)+n)%n:0;draw();p.popup.querySelector('.panel-stock-result.active')?.scrollIntoView({block:'nearest'})}else if(e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();const s=p.rows[p.index];if(s)choose(s.code)}},true);
 document.addEventListener('focusout',()=>queueMicrotask(()=>{const p=current;if(p&&!p.slot.contains(document.activeElement)&&!p.popup.contains(document.activeElement))close()}),true);
 addEventListener('resize',place);addEventListener('scroll',place,true);
 window.MAPSStockPicker={trigger,open,close,draw,searchCount};
})();
