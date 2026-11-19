'use strict';
(()=>{
 let draft=null,recentSymbols=[],mountedHost=null;
 const root=()=>mountedHost?.isConnected?mountedHost:overlay;
 try{const saved=JSON.parse(localStorage.getItem('maps-order-recent-stocks')||'[]');if(Array.isArray(saved))recentSymbols=saved.filter(code=>typeof code==='string')}catch{}
 const selected=()=>stocks.find(s=>s.code===draft?.code);
 const capacity=()=>!selected()||!Number.isFinite(draft.price)||draft.price<=0?0:Math.min(100000,Math.max(0,draft.side==='Buy'?Math.floor(buyingPower()/(draft.price*100*(1+MAPSDemoTrading.fee('Buy')))):available(draft.code)));
 function priceControl(field,label,value,disabled=false){return `<div class="form-field"><label for="portfolio-${field}">${label}</label><div class="stepper"><button type="button" data-po-step="${field},-1" aria-label="Decrease ${field==='price'?'price':'quantity'}" ${disabled?'disabled':''}>${icon('minus')}</button><input id="portfolio-${field}" type="number" min="${field==='price'?1:0}" ${field==='lot'?'max="100000"':''} step="1" value="${value}" ${disabled?'disabled':''}><button type="button" data-po-step="${field},1" aria-label="Increase ${field==='price'?'price':'quantity'}" ${disabled?'disabled':''}>${icon('plus')}</button></div></div>`}
 function stockTrigger(){return MAPSStockPicker.trigger(draft.code,'Search order stock','data-po-stock-search="open"')}
 function openStockSearch(){
  const slot=root().querySelector('[data-po-stock-slot]');if(!slot)return;
  MAPSStockPicker.open({slot,label:'Order stock search',caption:'Order ticket',getCode:()=>draft.code,getRecent:()=>recentSymbols,setRecent:codes=>{recentSymbols=codes;try{localStorage.setItem('maps-order-recent-stocks',JSON.stringify(codes))}catch{}},restore:stockTrigger,onSelect:(code,remember)=>{remember();draft.code=code;draft.price=stock(code).price;open(null,null,true);root().querySelector('[data-po-stock-search]')?.focus({preventScroll:true})}});
 }
 function open(code,side='Buy',keep=false,price,host=null){
  if(!host&&window.MAPSFastTrade?.openOrder){window.MAPSStockPicker?.close();closeModal();return MAPSFastTrade.openOrder(keep?draft?.code:code,side,keep,price)}
  mountedHost=host;
  window.MAPSStockPicker?.close();
  if(!keep){state.orderReturnPage=state.page;draft={code:code||'',side,price:Number.isFinite(price)?price:(code?stock(code).price:0),lot:1,expiry:'DAY',market:'Regular',type:'Limit',marketTab:'Orderbook',preventDuplicate:true}}
  const s=selected(),valid=!!s;
  if(valid&&draft.type==='Market')draft.price=MAPSDemoTrading.marketPrice(stocks,draft);
  const change=s?s.price-s.prev:0;
  const show=(title,body)=>{if(host){host.classList.add('po-order-modal','po-order-dock');host.innerHTML=body;host.querySelector('.po-market-panel')?.remove();icons()}else modal(title,body,'',true)};
  show(draft.side+' stock',`
   <div class="po-stock-quote"><div class="po-stock-name"><span data-po-stock-slot>${stockTrigger()}</span>${valid?'':'<small>Select a stock to start an order</small>'}</div>${valid?`<div class="po-stock-price"><strong>${fmt(s.price)}</strong><span class="${cls(change)}">${change>=0?'+':''}${fmt(change)} (${signed(pct(s))})</span></div>`:''}<button class="icon-btn" data-po-reset="reset" aria-label="Reset order" title="Reset order">${icon('rotate-ccw')}</button></div>
   <div class="po-order-layout">
    <section class="po-order-form" aria-label="Order details"><div class="po-form-content">
     <div class="po-side-toggle" role="group" aria-label="Order action">${['Buy','Sell'].map(side=>`<button class="${draft.side===side?'active '+side.toLowerCase():''}" data-portfolio-side="${side}" aria-pressed="${draft.side===side}">${side}</button>`).join('')}</div>
     <div class="po-order-types" role="group" aria-label="Order type">${['Limit','Market'].map(type=>`<button data-po-type="${type}" class="${draft.type===type?'active':''}" aria-pressed="${draft.type===type}">${type}</button>`).join('')}</div>
     <div class="po-order-fields">${draft.type==='Limit'?priceControl('price','Price',draft.price,!valid):''}${priceControl('lot',draft.side==='Buy'?'Buy quantity':'Sell quantity',draft.lot,!valid)}</div>
     <div class="po-funds"><span>${icon(draft.side==='Buy'?'wallet':'layers')}${draft.side==='Buy'?'Cash available':'Lot available'}</span><strong>${draft.side==='Buy'?money(buyingPower()):fmt(available(draft.code))+' lots'}</strong></div>
     <div class="po-sizing"><label for="portfolio-percent">${draft.side==='Buy'?'Use buying power':'Use available lot'}<output id="portfolio-percent-label" for="portfolio-percent">0%</output></label><input id="portfolio-percent" type="range" min="0" max="100" step="1" value="0" ${valid?'':'disabled'}><div class="po-quantity-shortcuts">${[25,50,75,100].map(n=>`<button data-po-percent="${n}" ${valid?'':'disabled'}>${n===100?'Max':n+'%'}</button>`).join('')}</div></div>
     <p id="po-capacity-note" class="po-capacity-note" role="status"></p>
     <div class="po-execution-settings"><div class="form-field"><label for="portfolio-expiry">Validity</label><select id="portfolio-expiry" ${draft.type==='Market'?'disabled':''}>${draft.type==='Market'?'<option value="FAK">Fill and Kill (FAK)</option>':`<option value="DAY" ${draft.expiry==='DAY'?'selected':''}>Good for day</option><option value="GTC" ${draft.expiry==='GTC'?'selected':''}>Good till cancelled</option>`}</select></div></div>
     <label class="po-prevent-duplicate" for="portfolio-prevent-duplicate"><input id="portfolio-prevent-duplicate" type="checkbox" ${draft.preventDuplicate?'checked':''}><span>Prevent same order</span></label>


     <p id="portfolio-error" class="ticket-error" role="alert"></p>
    </div><div class="po-form-submit"><div class="po-estimate"><div>${detailLine('Order value','<span id="portfolio-value"></span>')}${detailLine('Est. fee ('+(draft.side==='Buy'?'0.15':'0.25')+'%)','<span id="portfolio-fee"></span>')}</div><div class="po-sell-profit${draft.side==='Buy'?' order-profit-placeholder':''}" ${draft.side==='Buy'?'aria-hidden="true"':''}><span>Estimated profit / loss</span><strong id="portfolio-profit"></strong></div><div class="po-estimate-total"><span>${draft.side==='Buy'?'Estimated total':'Estimated proceeds'}</span><strong id="portfolio-total"></strong></div></div>${btn(draft.side,'portfolio-review',draft.side.toLowerCase(),valid?'':'disabled')}</div></section>
    <aside class="po-market-panel" aria-label="Market context"><div class="po-market-heading"><div role="tablist" aria-label="Order market data">${['Orderbook','Running trade'].map(tab=>`<button id="po-market-tab-${tab==='Orderbook'?'book':'tape'}" role="tab" aria-controls="po-market-content" tabindex="${draft.marketTab===tab?0:-1}" data-po-market-tab="${tab}" aria-selected="${draft.marketTab===tab}" class="${draft.marketTab===tab?'active':''}">${tab}</button>`).join('')}</div><button class="icon-btn" data-po-refresh="refresh" aria-label="Refresh market data" title="Refresh market data">${icon('refresh-cw')}</button></div><div id="po-market-content" class="po-market-content" role="tabpanel" tabindex="0" aria-labelledby="po-market-tab-${draft.marketTab==='Orderbook'?'book':'tape'}">${marketContent()}</div></aside>
   </div>`);
  if(!host)overlay.querySelector('.modal').classList.add('po-order-modal');totals();
 }

 function marketContent(code=draft?.code,tab=draft?.marketTab){
  const s=stocks.find(s=>s.code===code);if(!s)return `<div class="empty">${icon('chart-no-axes-combined')}<strong>No stock selected</strong><p>Choose a stock to see its market depth and recent trades.</p></div>`;
  if(tab==='Running trade'){
   const rows=(window.MAPSLive?.tape(s.code,20)||[]).slice(0,40),time=t=>new Date(t.time).toLocaleTimeString('en-GB',{timeZone:'Asia/Jakarta'});
   return `<div class="po-market-table"><table class="po-tape-wide"><thead><tr><th>Time</th><th>Price</th><th>Action</th><th>Lot</th></tr></thead><tbody>${rows.map(t=>`<tr><td>${time(t)}</td><td>${fmt(t.price)}</td><td class="${t.side==='Buy'?'up':'down'}">${t.side}</td><td>${fmt(t.lot)}</td></tr>`).join('')}</tbody></table><div class="po-tape-mobile">${rows.map(t=>`<div><strong class="${t.side==='Buy'?'up':'down'}">${fmt(t.price)} <span>${t.side}</span></strong><small>${time(t)} · ${fmt(t.lot)} lot</small></div>`).join('')}</div>${rows.length?'':'<div class="empty"><strong>No recent trades</strong><p>Refresh to check for trades in this session.</p></div>'}</div>`;
  }
  let bids=0,asks=0;
  const levels=Array.from({length:10},(_,i)=>{let bid=s.price,ask=MAPSDemoTrading.stepPrice(s.price,1);for(let n=0;n<i;n++)bid=MAPSDemoTrading.stepPrice(bid,-1);for(let n=0;n<i;n++)ask=MAPSDemoTrading.stepPrice(ask,1);const bidLot=window.MAPSFastTrade?.depth(s.code,bid)||1280+i*361,askLot=window.MAPSFastTrade?.depth(s.code,ask)||810+i*479;bids+=bidLot;asks+=askLot;return {bid,ask,bidLot,askLot}});
  const rows=levels.map(({bid,ask,bidLot,askLot},i)=>`<tr><td class="book-frequency">${bookFrequency(bidLot,i===0)}</td><td class="po-bid-depth"><span style="width:${Math.min(100,bidLot/6000*100)}%"></span><b>${fmt(bidLot)}</b></td><td><button data-po-book-price="${bid}" aria-label="Use bid price ${fmt(bid)}">${fmt(bid)}</button></td><td><button data-po-book-price="${ask}" aria-label="Use ask price ${fmt(ask)}">${fmt(ask)}</button></td><td class="po-ask-depth"><span style="width:${Math.min(100,askLot/6000*100)}%"></span><b>${fmt(askLot)}</b></td><td class="book-frequency">${bookFrequency(askLot,i===0)}</td></tr>`).join('');
  const ladder=[...levels.slice(0,5).reverse().map((l,i)=>({price:l.ask,lot:l.askLot,best:i===4,side:'ask'})),...levels.slice(0,5).map((l,i)=>({price:l.bid,lot:l.bidLot,best:i===0,side:'bid'}))];
  return `<dl class="po-quote-stats">${[['Open',s.open],['Prev',s.prev],['High',s.high],['Low',s.low],['Volume',s.volume],['Value',s.value]].map(([label,value])=>`<div><dt>${label}</dt><dd>${typeof value==='number'?fmt(value):value||'—'}</dd></div>`).join('')}</dl><div class="po-market-table"><table class="po-book po-book-wide"><thead><tr><th>Freq</th><th>Lot</th><th>Bid</th><th>Ask</th><th>Lot</th><th>Freq</th></tr></thead><tbody>${rows}</tbody><tfoot><tr><td></td><td>${fmt(bids)}</td><td colspan="2">Total depth</td><td>${fmt(asks)}</td><td></td></tr></tfoot></table><table class="po-book-mobile"><thead><tr><th>Price</th><th>Lot</th><th>Freq</th></tr></thead><tbody>${ladder.map(l=>`<tr class="po-ladder-${l.side}"><td><button data-po-book-price="${l.price}" aria-label="Use ${l.side} price ${fmt(l.price)}">${fmt(l.price)}</button></td><td>${fmt(l.lot)}</td><td class="book-frequency">${bookFrequency(l.lot,l.best)}</td></tr>`).join('')}</tbody></table></div>${bookDepth(Math.round(bids/(bids+asks)*100))}`;
 }

 function paintMarket(){const host=root().querySelector('.po-market-content');if(host){host.innerHTML=marketContent();host.setAttribute('aria-labelledby','po-market-tab-'+(draft.marketTab==='Orderbook'?'book':'tape'))}root().querySelectorAll('[data-po-market-tab]').forEach(b=>{const active=b.dataset.poMarketTab===draft.marketTab;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1});icons()}
 function totals(){
  if(!draft)return;const s=selected(),gross=draft.price*draft.lot*100,fee=gross*MAPSDemoTrading.fee(draft.side);
  for(const [id,value] of [['value',gross],['fee',fee],['total',gross+(draft.side==='Buy'?fee:-fee)]]){const el=root().querySelector('#portfolio-'+id);if(el)el.textContent=money(value)}
  const max=capacity(),percent=max?Math.min(100,Math.round(draft.lot/max*100)):0,slider=root().querySelector('#portfolio-percent'),label=root().querySelector('#portfolio-percent-label');
  if(slider)slider.value=percent;if(label)label.textContent=percent+'%';
  const note=root().querySelector('#po-capacity-note');if(note)note.textContent=!s?'':draft.price<=0?'Enter a valid price to calculate available lots.':draft.side==='Sell'&&!max?'No available '+draft.code+' shares in this account.':draft.lot>max?(draft.side==='Buy'?'Insufficient buying power for this quantity, including fees.':'Insufficient available lot for this quantity.'):'';
  paintEstimatedSellProfit(root().querySelector('#portfolio-profit'),estimatedSellProfit(draft.code,draft.price,draft.lot));
  const review=root().querySelector('[data-action="portfolio-review"]');if(review)review.disabled=!s||!Number.isInteger(draft.lot)||draft.lot<1||max===0;
 }
 function review(){
  if(draft.type==='Market'&&selected()){draft.price=MAPSDemoTrading.marketPrice(stocks,draft);root().querySelector('#portfolio-price')?.setAttribute('value',draft.price)}
  totals();const order=Object.fromEntries(['code','side','price','lot','expiry','market','type'].map(key=>[key,draft[key]]));if(order.type==='Market')order.expiry='FAK';
  const duplicate=draft.preventDuplicate&&state.orders.some(o=>['Open','Partial'].includes(o.status)&&o.code===order.code&&o.side===order.side&&(o.type||'Limit')===order.type&&o.price===order.price&&o.lot===order.lot);
  const error=duplicate?'An identical order is already open. Change the order or turn off Prevent same order.':validateOrder(order);if(error){const el=root().querySelector('#portfolio-error');el.textContent=error;el.classList.add('visible');return}
  state.pendingOrder=order;state.orderOrigin='portfolio';const o=order,gross=o.price*o.lot*100,fee=gross*MAPSDemoTrading.fee(o.side);
  modal('Review '+o.side.toLowerCase()+' order',`<div class="modal-summary"><h2>${o.code} · ${o.side}</h2><small>${stock(o.code).name}</small></div><div class="modal-details">${detailLine('Order type',o.type)}${detailLine(o.type==='Market'?'Estimated price':'Price',money(o.price))}${detailLine('Lot',fmt(o.lot))}${detailLine('Validity',o.expiry)}${detailLine('Order value',money(gross))}${detailLine('Estimated fee',money(fee))}${detailLine('Estimated '+(o.side==='Buy'?'total':'proceeds'),money(gross+(o.side==='Buy'?fee:-fee)))}</div><div class="notice">Simulated only. ${o.type==='Market'?'Market orders use the current sample quote when confirmed; the final price and total may change.':'Executable limits become Done; other orders stay Open.'} Your Portfolio updates after execution.</div>`,btn('Back','portfolio-back','')+btn(o.side,'confirm-order',o.side.toLowerCase()));
 }
 Object.assign(actions,{'portfolio-buy':b=>open(b.dataset.code,'Buy'),'portfolio-sell':b=>open(b.dataset.code,'Sell'),'portfolio-review':review,'portfolio-back':()=>open(null,null,true),'amend-direct'(b){const o=state.orders.find(o=>o.id===b.dataset.id);if(!o||!['Open','Partial'].includes(o.status))return;state.detailOrder=o.id;actions['amend-order']()},'withdraw-direct'(b){withdrawConfirm([b.dataset.id])}});
 const newOrder=actions['new-order'];actions['new-order']=()=>state.page==='portfolio'?open(null):newOrder();
 document.addEventListener('input',e=>{
  if(!draft||!e.target.closest('.po-order-modal'))return;const id=e.target.id;
  if(['portfolio-price','portfolio-lot'].includes(id)){draft[id==='portfolio-price'?'price':'lot']=Number(e.target.value);totals();root().querySelector('#portfolio-error')?.classList.remove('visible')}
  if(id==='portfolio-percent'){draft.lot=Math.floor(capacity()*Number(e.target.value)/100);root().querySelector('#portfolio-lot').value=draft.lot;totals()}
 });
 document.addEventListener('change',e=>{
  if(!draft||!e.target.closest('.po-order-modal'))return;
  if(e.target.id==='portfolio-expiry')draft.expiry=e.target.value;
  if(e.target.id==='portfolio-prevent-duplicate')draft.preventDuplicate=e.target.checked;
 });
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||!draft||!b.closest('.po-order-modal'))return;const d=b.dataset;
  if(d.poStockSearch){openStockSearch();return}
  if(d.portfolioSide){draft.side=d.portfolioSide;open(null,null,true)}
  if(d.poType){draft.type=d.poType;draft.expiry=d.poType==='Market'?'FAK':'DAY';open(null,null,true)}
  if(d.poStep){const [field,dir]=d.poStep.split(',');draft[field]=field==='price'?MAPSDemoTrading.stepPrice(draft.price,Number(dir)):Math.max(0,Math.min(100000,draft.lot+Number(dir)));root().querySelector('#portfolio-'+field).value=draft[field];totals()}
  if(d.poPercent){draft.lot=Math.floor(capacity()*Number(d.poPercent)/100);root().querySelector('#portfolio-lot').value=draft.lot;totals()}
  if(d.poBookPrice){draft.price=Number(d.poBookPrice);draft.type='Limit';if(draft.expiry==='FAK')draft.expiry='DAY';open(null,null,true)}
  if(d.poReset){draft.price=selected()?.price||0;draft.lot=1;draft.type='Limit';draft.expiry='DAY';open(null,null,true)}
  if(d.poMarketTab){draft.marketTab=d.poMarketTab;paintMarket()}
  if(d.poRefresh)open(null,null,true)
 });
 document.addEventListener('keydown',e=>{const tab=e.target.closest('[data-po-market-tab]');if(!tab||!draft||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();draft.marketTab=e.key==='Home'?'Orderbook':e.key==='End'?'Running trade':draft.marketTab==='Orderbook'?'Running trade':'Orderbook';paintMarket();root().querySelector('[data-po-market-tab="'+draft.marketTab+'"]').focus()});
 window.MAPSPortfolio={open,marketContent,syncStock:code=>{if(draft&&stocks.some(s=>s.code===code)){draft.code=code;draft.price=stock(code).price}},usePrice:(code,price)=>{if(draft?.code===code){draft.price=price;draft.type='Limit';if(draft.expiry==='FAK')draft.expiry='DAY';open(null,null,true)}else open(code,'Buy',false,price)},mount:(host,code,side='Buy',keep=true,price)=>open(code,side,keep&&draft?.code===code,price,host)};
})();
