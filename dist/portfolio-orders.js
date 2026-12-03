'use strict';
(()=>{
 let draft=null,recentSymbols=[],mountedHost=null;
 const root=()=>mountedHost?.isConnected?mountedHost:overlay;
 try{const saved=JSON.parse(localStorage.getItem('maps-order-recent-stocks')||'[]');if(Array.isArray(saved))recentSymbols=MAPSInstruments.normalizeCodes(saved.filter(code=>typeof code==='string'))}catch{}
 const selected=()=>stocks.find(s=>s.code===draft?.code);
 const capacity=()=>!selected()||!Number.isFinite(draft.price)||draft.price<=0?0:Math.min(100000,Math.max(0,draft.side==='Buy'?Math.floor(buyingPower()/(draft.price*100*(1+MAPSDemoTrading.fee('Buy')))):Math.floor(available(draft.code))));
 const sizePercent=()=>draft[draft.side==='Buy'?'cashPercent':'sellPercent']||1;
 function applySize(percent){
  draft[draft.side==='Buy'?'cashPercent':'sellPercent']=percent;
  draft.lot=Math.floor(capacity()*percent/100);
  root().querySelector('#portfolio-lot').value=draft.lot;
  root().querySelector('#portfolio-size').value=percent;
  root().querySelector('#portfolio-size-value').textContent=percent+'%';
  totals();
 }
 function priceControl(field,label,value,disabled=false){return `<div class="form-field"><label for="portfolio-${field}">${label}</label><div class="stepper"><button type="button" data-po-step="${field},-1" aria-label="Decrease ${field==='price'?'price':'quantity'}" ${disabled?'disabled':''}>${icon('minus')}</button><input id="portfolio-${field}" type="number" min="${field==='price'?1:0}" ${field==='lot'?'max="100000"':''} step="1" value="${value}" ${disabled?'disabled':''}><button type="button" data-po-step="${field},1" aria-label="Increase ${field==='price'?'price':'quantity'}" ${disabled?'disabled':''}>${icon('plus')}</button></div></div>`}
 function stockTrigger(){return MAPSStockPicker.trigger(draft.code,'Search order stock','data-po-stock-search="open"')}
 function openStockSearch(){
  const slot=root().querySelector('[data-po-stock-slot]');if(!slot)return;
  MAPSStockPicker.open({slot,label:'Order stock search',caption:'Order ticket',getCode:()=>draft.code,getRecent:()=>recentSymbols,setRecent:codes=>{recentSymbols=codes;try{localStorage.setItem('maps-order-recent-stocks',JSON.stringify(codes))}catch{}},restore:stockTrigger,onSelect:(code,remember)=>{remember();draft.code=code;draft.price=stock(code).price;open(null,null,true);root().querySelector('[data-po-stock-search]')?.focus({preventScroll:true})}});
 }
 function open(code,side='Buy',keep=false,price,host=null,amendOrder){
  if(!host&&window.MAPSFastTrade?.openOrder){window.MAPSStockPicker?.close();closeModal();return MAPSFastTrade.openOrder(keep?draft?.code:code,side,keep,price)}
  mountedHost=host;
  window.MAPSStockPicker?.close();
  if(!keep){state.orderReturnPage=state.page;draft={code:code||'',side,price:Number.isFinite(price)?price:(code?stock(code).price:0),lot:1,expiry:'DAY',market:'Regular',type:'Limit',marketTab:'Orderbook'};if(amendOrder)Object.assign(draft,{amendId:amendOrder.id,lot:amendOrder.lot,expiry:amendOrder.expiry||'DAY',market:amendOrder.market||'Regular',type:amendOrder.type||'Limit'})}
  const s=selected(),valid=!!s;
  const amending=!!draft.amendId;
  const remaining=amendOrder&&['Open','Partial'].includes(amendOrder.status)?amendOrder.lot-amendOrder.filled:0;
  const releasedCash=amendOrder?.side==='Buy'?remaining*amendOrder.price*100*(1+MAPSDemoTrading.fee('Buy')):0;
  if(valid&&draft.type==='Market'&&!amending)draft.price=MAPSDemoTrading.marketPrice(stocks,draft);
  const change=s?s.price-s.prev:0;
  const show=(title,body)=>{if(host){host.classList.add('po-order-modal','po-order-dock');host.innerHTML=body;host.querySelector('.po-market-panel')?.remove();icons()}else modal(title,body,'',true)};
  show(draft.side+' stock',`
   ${amending?`<div class="trade-amend-heading"><h2 class="panel-title">Amend ${esc(draft.side)} Order</h2><button type="button" class="btn" data-action="portfolio-amend-back">Back to Order</button></div>`:''}
   <div class="po-stock-quote"><div class="po-stock-name"><span data-po-stock-slot>${amending?`<span class="stock-code">${MAPSHub.logo(s)}<strong>${esc(draft.code)}</strong></span>`:stockTrigger()}</span>${valid?'':'<small>Select a stock to start an order</small>'}</div>${valid?`<div class="po-stock-price"><strong>${fmt(s.price)}</strong><span class="${cls(change)}">${change>=0?'+':''}${fmt(change)} (${signed(pct(s))})</span></div>`:''}${amending?'':`<button class="icon-btn" data-po-reset="reset" aria-label="Reset order" title="Reset order">${icon('rotate-ccw')}</button>`}</div>
   <div class="po-order-layout">
    <section class="ticket po-order-form" aria-label="Order details">
     <div class="ticket-body po-form-content">
      ${amending?'':`<div class="side-toggle" role="group" aria-label="Order action">${['Buy','Sell'].map(side=>`<button class="${draft.side===side?'active '+side.toLowerCase():''}" data-portfolio-side="${side}" aria-pressed="${draft.side===side}">${side}</button>`).join('')}</div>`}
      <div class="ticket-meta"><label for="portfolio-type" class="muted">Order Type</label><select id="portfolio-type" ${amending?'disabled':''}>${['Limit','Market'].map(type=>`<option value="${type}" ${draft.type===type?'selected':''}>${type} Order</option>`).join('')}</select></div>
      <div class="ticket-meta"><label for="portfolio-expiry" class="muted">Validity</label><select id="portfolio-expiry" ${amending||draft.type==='Market'?'disabled':''}>${draft.type==='Market'?'<option value="FAK">Fill and Kill (FAK)</option>':`${orderValidityOptions(draft.expiry)}`}</select></div>
      <div class="field-row ticket-input-row${draft.type==='Market'?' ticket-market-fields':''}">${priceControl('lot','Quantity (lots)',draft.lot,!valid)}${draft.type==='Limit'?priceControl('price','Price',draft.price,!valid):''}</div>
      ${amending?'' : `<div class="order-size-slider"><label for="portfolio-size">${draft.side==='Buy'?'Max Cash':'Available lots'}</label><output id="portfolio-size-value" for="portfolio-size">${sizePercent()}%</output><input id="portfolio-size" type="range" min="1" max="100" value="${sizePercent()}" ${valid?'':'disabled'}></div><div class="qty-shortcuts">${[25,50,75,100].map(n=>`<button data-po-percent="${n}" ${valid?'':'disabled'}>${n===100?'Max':n+'%'}</button>`).join('')}</div>`}
      <div class="ticket-meta"><span class="muted">${draft.side==='Buy'?'Max Cash':'Available lots'}</span><span>${draft.side==='Buy'?money(Math.max(0,state.cash-reserved()+releasedCash)):fmt(Math.max(0,MAPSDemoTrading.available(state,draft.code)+remaining))+' lots'}</span></div>${draft.side==='Buy'?`<div class="ticket-meta"><span class="muted">Max Limit</span><span>${state.tradingLimit==null?'—':money(state.tradingLimit)}</span></div>`:''}
     </div>
     <div class="ticket-body po-form-submit">
      <div class="ticket-total">
       <div class="between"><span class="muted">${draft.type==='Market'?'Estimated order value':'Order value'}</span><span id="portfolio-value"></span></div>
       <div class="between"><span class="muted">Est. fee (${draft.side==='Buy'?'0.15':'0.25'}%)</span><span id="portfolio-fee"></span></div>
       <div class="between${draft.side==='Buy'?' order-profit-placeholder':''}" ${draft.side==='Buy'?'aria-hidden="true"':''}><span class="muted">Estimated profit / loss</span><strong id="portfolio-profit"></strong></div>
       <div class="between grand"><span>${draft.side==='Buy'?'Estimated total':'Estimated proceeds'}</span><strong id="portfolio-total"></strong></div>
      </div>
      <p id="portfolio-error" class="ticket-error" role="alert"></p>
      ${amending?btn('Amend','portfolio-amend-review','full primary'):btn(draft.side+(valid?' '+draft.code:''),'portfolio-review','full '+draft.side.toLowerCase(),valid?'':'disabled')}
     </div>
    </section>
    <aside class="po-market-panel" aria-label="Market context"><div class="po-market-heading"><div role="tablist" aria-label="Order market data">${['Orderbook','Running trade'].map(tab=>`<button id="po-market-tab-${tab==='Orderbook'?'book':'tape'}" role="tab" aria-controls="po-market-content" tabindex="${draft.marketTab===tab?0:-1}" data-po-market-tab="${tab}" aria-selected="${draft.marketTab===tab}" class="${draft.marketTab===tab?'active':''}">${tab==='Running trade'?'Running Trade':tab}</button>`).join('')}</div><button class="icon-btn" data-po-refresh="refresh" aria-label="Refresh market data" title="Refresh market data">${icon('refresh-cw')}</button></div><div id="po-market-content" class="po-market-content" role="tabpanel" tabindex="0" aria-labelledby="po-market-tab-${draft.marketTab==='Orderbook'?'book':'tape'}">${marketContent()}</div></aside>
   </div>`);
  if(!host)overlay.querySelector('.modal').classList.add('po-order-modal');totals();
 }

 function marketContent(code=draft?.code,tab=draft?.marketTab){
  const s=stocks.find(s=>s.code===code);if(!s)return `<div class="empty">${icon('chart-no-axes-combined')}<strong>No stock selected</strong><p>Choose a stock to see its market depth and recent trades.</p></div>`;
  if(tab==='Running trade'){
   const rows=(window.MAPSLive?.tape(s.code,20)||[]).slice(0,40),time=t=>new Date(t.time).toLocaleTimeString('en-GB',{timeZone:'Asia/Jakarta'});
   return `<div class="po-market-table" data-po-tape-code="${s.code}"><table class="po-tape-wide"><thead><tr><th>Time</th><th>Price</th><th>Action</th><th>Lot</th></tr></thead><tbody>${rows.map(t=>`<tr data-trade-id="${t.id}"><td>${time(t)}</td><td>${fmt(t.price)}</td><td class="${t.side==='Buy'?'up':'down'}">${t.side}</td><td>${fmt(t.lot)}</td></tr>`).join('')}</tbody></table><div class="po-tape-mobile">${rows.map(t=>`<div data-trade-id="${t.id}"><strong class="${t.side==='Buy'?'up':'down'}">${fmt(t.price)} <span>${t.side}</span></strong><small>${time(t)} · ${fmt(t.lot)} lot</small></div>`).join('')}</div>${rows.length?'':'<div class="empty"><strong>No recent trades</strong><p>Refresh to check for trades in this session.</p></div>'}</div>`;
  }
  const priceButton=(price,side)=>`<button data-po-book-price="${price}" aria-label="Use ${side==='ask'?'offer':side} price ${fmt(price)}">${fmt(price)}</button>`;
  const {rows,bids,asks,buyLots,sellLots,peak,depth}=bookLadder(s,priceButton,{sparse:true});
  const ladder=[...asks.map((level,i)=>({...level,best:i===0,side:'ask'})).reverse(),...bids.map((level,i)=>({...level,best:i===0,side:'bid'}))];
  return `${bookSummary(s)}<div class="po-market-table" data-po-book-code="${s.code}"><table class="po-book po-book-wide"><thead><tr><th>Freq</th><th>Lot</th><th>Bid</th><th>Offer</th><th>Lot</th><th>Freq</th></tr></thead><tbody>${rows}</tbody></table><table class="po-book-mobile"><thead><tr><th>Price</th><th>Lot</th><th>Freq</th></tr></thead><tbody>${ladder.map(l=>`<tr class="po-ladder-${l.side}"><td><button class="${bookPriceTone(s,l.price)}" data-po-book-price="${l.price}" aria-label="Use ${l.side==='ask'?'offer':l.side} price ${fmt(l.price)}">${fmt(l.price)}</button></td><td>${bookLot(s,l.price,l.lot,l.side==='bid'?'Buy':'Sell',l.lot/peak*100)}</td><td class="book-frequency">${bookFrequency(l.lot,l.best)}</td></tr>`).join('')}</tbody></table></div><div class="po-book-footer"><div class="po-book-summary"><span class="up">${fmt(buyLots)}</span><span>Total depth</span><span class="down">${fmt(sellLots)}</span></div>${bookDepth(depth)}</div>`;
 }

 function refreshMarketData(){
  document.querySelectorAll('[data-po-book-code]').forEach(book=>{
   if(book.closest('[hidden]'))return;
   MAPSLive.syncBook(book.closest('.po-market-content'),marketContent(book.dataset.poBookCode,'Orderbook'));
  });
  document.querySelectorAll('[data-po-tape-code]').forEach(host=>{
   if(host.closest('[hidden]'))return;
   const next=document.createElement('template');
   next.innerHTML=marketContent(host.dataset.poTapeCode,'Running trade');
   for(const selector of ['.po-tape-wide tbody','.po-tape-mobile']){
    MAPSLive.syncTape(host.querySelector(selector),next.content.querySelector(selector).innerHTML);
   }
  });
 }
 function paintMarket(){const host=root().querySelector('.po-market-content');if(host){host.innerHTML=marketContent();host.setAttribute('aria-labelledby','po-market-tab-'+(draft.marketTab==='Orderbook'?'book':'tape'))}root().querySelectorAll('[data-po-market-tab]').forEach(b=>{const active=b.dataset.poMarketTab===draft.marketTab;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1});icons()}
 function totals(){
  if(!draft)return;const s=selected(),gross=draft.price*draft.lot*100,fee=gross*MAPSDemoTrading.fee(draft.side);
  for(const [id,value] of [['value',gross],['fee',fee],['total',gross+(draft.side==='Buy'?fee:-fee)]]){const el=root().querySelector('#portfolio-'+id);if(el)el.textContent=money(value)}
  paintEstimatedSellProfit(root().querySelector('#portfolio-profit'),estimatedSellProfit(draft.code,draft.price,draft.lot));
  const review=root().querySelector('[data-action="portfolio-review"]');if(review)review.disabled=!s||!Number.isInteger(draft.lot)||draft.lot<1||capacity()===0;
  const amend=root().querySelector('[data-action="portfolio-amend-review"]'),order=state.orders.find(o=>o.id===draft.amendId);
  if(amend)amend.disabled=!order||!['Open','Partial'].includes(order.status)
   ||!Number.isInteger(draft.lot)||draft.lot<Math.max(1,order.filled)||!Number.isInteger(draft.price)||draft.price<1
   ||(draft.lot===order.lot&&draft.price===order.price);
 }
 function review(){
  if(draft.type==='Market'&&selected()){draft.price=MAPSDemoTrading.marketPrice(stocks,draft);root().querySelector('#portfolio-price')?.setAttribute('value',draft.price)}
  totals();const order=Object.fromEntries(['code','side','price','lot','expiry','market','type'].map(key=>[key,draft[key]]));if(order.type==='Market')order.expiry='FAK';
  const error=validateOrder(order);
  if(error){const el=root().querySelector('#portfolio-error');el.textContent=error;el.classList.add('visible');return}
  const duplicate=state.orders.some(o=>['Open','Partial'].includes(o.status)&&o.code===order.code&&o.side===order.side&&(o.type||'Limit')===order.type&&o.price===order.price&&o.lot===order.lot);
  state.pendingOrder=order;state.orderOrigin='portfolio';const o=order,gross=o.price*o.lot*100,fee=gross*MAPSDemoTrading.fee(o.side);
  modal('Review '+o.side.toLowerCase()+' order',`<div class="modal-summary"><h2>${o.code} · ${o.side}</h2><small>${stock(o.code).name}</small></div><div class="modal-details">${detailLine('Order Type',o.type+' Order')}${detailLine(o.type==='Market'?'Estimated price':'Price',money(o.price))}${detailLine('Quantity (lots)',fmt(o.lot))}${detailLine('Validity',orderValidityLabel(o.expiry))}${detailLine('Order value',money(gross))}${detailLine('Estimated fee',money(fee))}${detailLine('Estimated '+(o.side==='Buy'?'total':'proceeds'),money(gross+(o.side==='Buy'?fee:-fee)))}</div>${duplicate?'<div class="notice">An identical order is already open. Confirm only if you want to place another.</div>':''}<div class="notice">Simulated only. ${o.type==='Market'?'Market orders use the current sample quote when confirmed; the final price and total may change.':'Executable limits become Done; other orders stay Open.'} Your Portfolio updates after execution.</div>`,btn('Back','portfolio-back','')+btn(submitOrderLabel(o.side),'confirm-order',o.side.toLowerCase()));
 }
 Object.assign(actions,{'portfolio-buy':b=>open(b.dataset.code||headerOrderCode(),'Buy'),'portfolio-sell':b=>open(b.dataset.code||headerOrderCode(),'Sell'),'portfolio-review':review,'portfolio-amend-back'(){open(draft.code,draft.side)},'portfolio-amend-review'(){const o=state.orders.find(o=>o.id===draft?.amendId);reviewAmend(o,draft.price,draft.lot,root().querySelector('#portfolio-error'),'close')},'portfolio-back':()=>open(null,null,true),'amend-direct'(b){const o=state.orders.find(o=>o.id===b.dataset.id);if(!o||!['Open','Partial'].includes(o.status))return;state.detailOrder=o.id;actions['amend-order']()},'withdraw-direct'(b){withdrawConfirm([b.dataset.id])}});
 const newOrder=actions['new-order'];actions['new-order']=()=>state.page==='portfolio'?open(null):newOrder();
 document.addEventListener('input',e=>{
  if(!draft||!e.target.closest('.po-order-modal'))return;const id=e.target.id;
  if(id==='portfolio-size'){applySize(Number(e.target.value));return}
  if(['portfolio-price','portfolio-lot'].includes(id)){draft[id==='portfolio-price'?'price':'lot']=Number(e.target.value);totals();root().querySelector('#portfolio-error')?.classList.remove('visible')}
 });
 document.addEventListener('change',e=>{
  if(!draft||!e.target.closest('.po-order-modal'))return;
  if(e.target.id==='portfolio-expiry')draft.expiry=e.target.value;
  if(e.target.id==='portfolio-type'){
   draft.type=e.target.value;draft.expiry=draft.type==='Market'?'FAK':'DAY';
   open(null,null,true);root().querySelector('#portfolio-type')?.focus({preventScroll:true});
  }
 });
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||!draft||!b.closest('.po-order-modal'))return;const d=b.dataset;
  if(d.poStockSearch){openStockSearch();return}
  if(d.portfolioSide){draft.side=d.portfolioSide;open(null,null,true)}
  if(d.poStep){const [field,dir]=d.poStep.split(',');draft[field]=field==='price'?MAPSDemoTrading.stepPrice(draft.price,Number(dir)):Math.max(0,Math.min(100000,draft.lot+Number(dir)));root().querySelector('#portfolio-'+field).value=draft[field];totals()}
  if(d.poPercent)applySize(Number(d.poPercent))
  if(d.poBookPrice){draft.price=Number(d.poBookPrice);draft.type='Limit';if(draft.expiry==='FAK')draft.expiry='DAY';open(null,null,true)}
  if(d.poReset){draft.price=selected()?.price||0;draft.lot=1;draft.type='Limit';draft.expiry='DAY';open(null,null,true)}
  if(d.poMarketTab){draft.marketTab=d.poMarketTab;paintMarket()}
  if(d.poRefresh)open(null,null,true)
 });
 document.addEventListener('keydown',e=>{const tab=e.target.closest('[data-po-market-tab]');if(!tab||!draft||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();draft.marketTab=e.key==='Home'?'Orderbook':e.key==='End'?'Running trade':draft.marketTab==='Orderbook'?'Running trade':'Orderbook';paintMarket();root().querySelector('[data-po-market-tab="'+draft.marketTab+'"]').focus()});
 window.MAPSPortfolio={open,marketContent,refreshMarketData,syncStock:code=>{if(draft&&stocks.some(s=>s.code===code)){draft.code=code;draft.price=stock(code).price}},usePrice:(code,price)=>{if(draft?.code===code){draft.price=price;if(!draft.amendId)draft.type='Limit';if(draft.expiry==='FAK')draft.expiry='DAY';open(null,null,true)}else open(code,'Buy',false,price)},mount:(host,code,side='Buy',keep=true,price,amendOrder)=>open(code,side,keep&&draft?.code===code&&draft?.amendId===amendOrder?.id,price,host,amendOrder)};
})();
