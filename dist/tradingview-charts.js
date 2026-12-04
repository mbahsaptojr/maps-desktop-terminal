'use strict';
(() => {
 const source='https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
 const charts=new Map();
 const parking=document.createElement('div');parking.hidden=true;parking.id='tv-chart-parking';document.body.appendChild(parking);
 const move=(parent,node)=>{if(node.parentElement===parent)return;if(parent.moveBefore&&node.isConnected)parent.moveBefore(node,null);else parent.appendChild(node)};
 function config(slot){
  const interval=({'1D':'D','1W':'W','1M':'M','3M':'D','1Y':'W'})[slot.dataset.frame]||'D';
  return {autosize:true,symbol:'IDX:'+slot.dataset.code,interval,timezone:'Asia/Jakarta',theme:document.body.dataset.theme==='light'?'light':'dark',style:'1',locale:'en',allow_symbol_change:false,hide_top_toolbar:false,hide_side_toolbar:false,calendar:false,support_host:'https://www.tradingview.com'};
 }
 function dispose(entry){clearTimeout(entry.timer);entry.observer?.disconnect();entry.host.remove()}
 function create(slot,options){
  const host=document.createElement('div');host.className='wm-tv-host tradingview-widget-container';host.dataset.symbol=options.symbol;
  host.innerHTML='<div class="tradingview-widget-container__widget wm-tv-chart"></div><div class="wm-tv-status" role="status"><span>Loading '+options.symbol+' chart from TradingView…</span></div>';
  slot.appendChild(host);
  const entry={host,options,slotId:slot.dataset.tvChart};
  const fail=()=>{if(!host.isConnected)return;host.dataset.loadState='error';const status=host.querySelector('.wm-tv-status');status.innerHTML='<strong>TradingView could not load</strong><span>Check your connection or allow TradingView, then retry.</span><button class="btn" type="button" data-tv-retry>Retry chart</button><a target="_blank" rel="noopener noreferrer" href="https://www.tradingview.com/chart/?symbol='+encodeURIComponent(options.symbol)+'">Open on TradingView</a>';status.hidden=false;host.querySelector('[data-tv-retry]').onclick=()=>{const current=host.parentElement,key=current.dataset.tvKey;dispose(entry);charts.set(key,create(current,options))}};
  const ready=()=>{clearTimeout(entry.timer);host.dataset.loadState='ready';host.querySelector('.wm-tv-status').hidden=true};
  entry.observer=new MutationObserver(()=>{const frame=host.querySelector('iframe');if(!frame||entry.frame===frame)return;entry.frame=frame;frame.title=options.symbol+' TradingView Advanced Chart';frame.addEventListener('load',ready,{once:true})});
  entry.observer.observe(host,{childList:true,subtree:true});
  const script=document.createElement('script');script.src=source;script.async=true;script.type='text/javascript';script.textContent=JSON.stringify(options);script.onerror=fail;
  entry.timer=setTimeout(fail,25000);host.appendChild(script);return entry;
 }
 function beforeRender(){for(const entry of charts.values())if(entry.host.isConnected)move(parking,entry.host)}
 function afterRender(){
  const used=new Set();
  for(const slot of document.querySelectorAll('[data-tv-chart]')){
   const options=config(slot),key=JSON.stringify([slot.closest('[data-workspace-id]')?.dataset.workspaceId,slot.dataset.tvChart,options]);slot.dataset.tvKey=key;used.add(key);
   const entry=charts.get(key);if(entry)move(slot,entry.host);else charts.set(key,create(slot,options));
  }
  for(const [key,entry] of charts)if(!used.has(key)){if(entry.slotId==='stock-detail'&&state.page==='watchlist'&&entry.options.symbol==='IDX:'+window.MAPSStockDetail?.code()&&entry.options.theme===(state.theme==='light'?'light':'dark'))continue;dispose(entry);charts.delete(key)}
 }
 window.MAPSTradingView={beforeRender,afterRender};afterRender();
})();
