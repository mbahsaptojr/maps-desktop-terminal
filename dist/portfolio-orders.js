'use strict';
(()=>{
 let draft=null;
 function open(code,side='Buy',keep=false,price){
  if(!keep)state.orderReturnPage=state.page;
  if(!keep)draft={code:code||'',side,price:Number.isFinite(price)?price:(code?stock(code).price:0),lot:1,expiry:'DAY',market:'Regular'};
  const valid=stocks.some(s=>s.code===draft.code);
  modal(draft.side+' stock',`<div class="form-field"><label for="portfolio-stock">Stock</label><select id="portfolio-stock"><option value="">Select a Stock</option>${stocks.map(s=>`<option value="${s.code}" ${s.code===draft.code?'selected':''}>${s.code} · ${esc(s.name)}</option>`).join('')}</select></div><div class="form-field"><label for="portfolio-market">Market</label>${orderMarketSelect('portfolio-market',draft.market)}</div><div class="side-toggle">${['Buy','Sell'].map(side=>`<button class="${draft.side===side?'active '+side.toLowerCase():''}" data-portfolio-side="${side}">${side}</button>`).join('')}</div><div class="field-row"><div class="form-field"><label for="portfolio-price">Price · IDR</label><input id="portfolio-price" type="number" min="1" step="1" value="${draft.price}" ${valid?'':'disabled'}></div><div class="form-field"><label for="portfolio-lot">Lot</label><input id="portfolio-lot" type="number" min="1" max="100000" step="1" value="${draft.lot}" ${valid?'':'disabled'}></div></div><div class="modal-details">${detailLine(draft.side==='Buy'?'Buying power':'Available lot',draft.side==='Buy'?money(buyingPower()):fmt(available(draft.code)))}${detailLine('Order value','<span id="portfolio-value"></span>')}${detailLine('Demo fee','<span id="portfolio-fee"></span>')}${detailLine(draft.side==='Buy'?'Estimated total':'Estimated proceeds','<strong id="portfolio-total"></strong>')}</div><p id="portfolio-error" class="ticket-error" role="alert"></p><p class="tiny muted">1 lot = 100 shares · simulated order</p>`,btn('Cancel','close','')+btn('Review '+draft.side.toLowerCase(),'portfolio-review',draft.side.toLowerCase(),valid?'':'disabled'));
  totals();
 }
 function totals(){if(!draft)return;const gross=draft.price*draft.lot*100,fee=gross*MAPSDemoTrading.fee(draft.side);for(const [id,value] of [['value',gross],['fee',fee],['total',gross+(draft.side==='Buy'?fee:-fee)]]){const el=overlay.querySelector('#portfolio-'+id);if(el)el.textContent=money(value)}}
 function review(){const error=validateOrder(draft);if(error){const el=overlay.querySelector('#portfolio-error');el.textContent=error;el.classList.add('visible');return}state.pendingOrder={...draft};state.orderOrigin='portfolio';const o=state.pendingOrder,gross=o.price*o.lot*100;modal('Review '+o.side.toLowerCase()+' order',`<div class="modal-summary"><h2>${o.code} · ${o.side}</h2><small>${stock(o.code).name}</small></div><div class="modal-details">${detailLine('Market',o.market)}${detailLine('Price',money(o.price))}${detailLine('Lot',fmt(o.lot))}${detailLine('Order value',money(gross))}${detailLine('Estimated '+(o.side==='Buy'?'total':'proceeds'),money(gross*(o.side==='Buy'?1.0015:.9975)))}</div><div class="notice">Simulated only. Executable limits become Done; other orders stay Open. Your Portfolio updates after execution.</div>`,btn('Back','portfolio-back','')+btn('Place sample '+o.side.toLowerCase(),'confirm-order',o.side.toLowerCase()))}
 Object.assign(actions,{
  'portfolio-buy':b=>open(b.dataset.code,'Buy'),
  'portfolio-sell':b=>open(b.dataset.code,'Sell'),
  'portfolio-review':review,
  'portfolio-back':()=>open(null,null,true),
  'amend-direct'(b){const o=state.orders.find(o=>o.id===b.dataset.id);if(!o||!['Open','Partial'].includes(o.status))return;state.detailOrder=o.id;actions['amend-order']()},
  'withdraw-direct'(b){withdrawConfirm([b.dataset.id])}
 });
 const newOrder=actions['new-order'];actions['new-order']=()=>state.page==='portfolio'?open(null):newOrder();
 document.addEventListener('input',e=>{if(!draft||!['portfolio-price','portfolio-lot'].includes(e.target.id))return;draft[e.target.id==='portfolio-price'?'price':'lot']=Number(e.target.value);totals();overlay.querySelector('#portfolio-error')?.classList.remove('visible')});
 document.addEventListener('change',e=>{if(e.target.id==='portfolio-market')draft.market=e.target.value;if(e.target.id==='portfolio-stock'){draft.code=e.target.value;draft.price=draft.code?stock(draft.code).price:0;open(null,null,true)}});
 document.addEventListener('click',e=>{const b=e.target.closest('[data-portfolio-side]');if(b&&draft){draft.side=b.dataset.portfolioSide;open(null,null,true)}});
 window.MAPSPortfolio={open};
})();
