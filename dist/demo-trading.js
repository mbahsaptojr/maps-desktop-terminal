'use strict';
// Pure account operations shared by order tickets and the demo-fill control.
((root)=>{
 const markets=['Tunai','Regular','Nego'],marketCodes={Tunai:'TN',Regular:'RG',Nego:'NG'};
 const open=o=>['Open','Partial'].includes(o.status);
 const defaultFees=Object.freeze({Buy:.0015,Sell:.0025});
 const fee=side=>(root.MAPS_ORDER_FEES||defaultFees)[side==='Buy'?'Buy':'Sell'];
 const orderTotal=(gross,side)=>gross+(side==='Buy'?1:-1)*gross*fee(side);
 const tick=price=>price<200?1:price<500?2:price<2000?5:price<5000?10:25;
 const stepPrice=(price,direction)=>{let next=Math.max(1,Math.round(price)+Math.sign(direction));while(next>1&&next%tick(next))next+=Math.sign(direction);return next};
 const exerciseCash=account=>root.MAPSInstruments?.reservedCash(account)??0;
 const exerciseLots=(account,code)=>root.MAPSInstruments?.reservedLots(account,code)??0;
 const reserved=account=>exerciseCash(account)+account.orders.filter(o=>open(o)&&o.side==='Buy').reduce((sum,o)=>sum+o.price*(o.lot-o.filled)*100*(1+fee('Buy')),0);
 const available=(account,code)=>(account.holdings.find(h=>h.code===code)?.lot||0)-exerciseLots(account,code)-account.orders.filter(o=>open(o)&&o.side==='Sell'&&o.code===code).reduce((sum,o)=>sum+o.lot-o.filled,0);
 function validate(account,quotes,order,editingId){
  if(!order||!quotes.some(s=>s.code===order.code))return 'Select a stock.';
  if(order.market!=null&&!markets.includes(order.market))return 'Choose Cash Market, Regular Board or Negotiated Board.';
  if(!['Buy','Sell'].includes(order.side))return 'Choose Buy or Sell.';
  if(order.type!=null&&!['Limit','Market'].includes(order.type))return 'Choose Limit or Market.';
  if(!Number.isInteger(order.price)||order.price<=0)return 'Enter a whole IDR price greater than zero.';
  if(order.price%tick(order.price))return 'Use a price increment of Rp'+tick(order.price)+' at this price.';
  if(!Number.isInteger(order.lot)||order.lot<1||order.lot>100000)return 'Enter a whole quantity between 1 and 100,000 lots.';
  const old=account.orders.find(o=>o.id===editingId);
  if(old&&!open(old))return 'This order is no longer actionable.';
  if(old&&order.lot<old.filled)return 'Quantity cannot be less than already filled lots.';
  const remaining=order.lot-(old?.filled||0);
  if(order.side==='Buy'){
   const release=old?.side==='Buy'?old.price*(old.lot-old.filled)*100*(1+fee('Buy')):0;
   if(order.price*remaining*100*(1+fee('Buy'))>account.cash-reserved(account)+release+0.001)return 'Insufficient buying power after reserved orders and fees.';
  }else{
   const release=old?.side==='Sell'?old.lot-old.filled:0;
   if(remaining>Math.round((available(account,order.code)+release)*100)/100)return 'Insufficient available shares after outstanding sell orders.';
  }
  return '';
 }
 function fill(account,quotes,order){
  if(!open(order))return false;
  const lot=order.lot-order.filled;
  if(lot<=0)return false;
  const quote=quotes.find(s=>s.code===order.code);
  if(!quote)return false;
  // Market orders are requoted at confirmation; fills use that submitted price.
  const price=order.price,gross=price*lot*100,cost=gross*fee(order.side);
  let h=account.holdings.find(h=>h.code===order.code);
  if(order.side==='Buy'){
   if(gross+cost>account.cash-(reserved(account)-gross*(1+fee('Buy')))+.001)return false;
   if(!h){h={code:order.code,lot:0,avg:0};account.holdings.push(h)}
   h.avg=(h.avg*h.lot*100+gross+cost)/((h.lot+lot)*100);h.lot+=lot;account.cash-=gross+cost;
  }else{
   if(!h||Math.round((available(account,order.code)+lot)*100)/100<lot)return false;
   account.realized=(account.realized||0)+(price-h.avg)*lot*100-cost;
   h.lot=Math.round((h.lot-lot)*100)/100;account.cash+=gross-cost;
   account.holdings=account.holdings.filter(h=>h.lot>0);
  }
  order.filled+=lot;order.status='Filled';
  account.executions??=[];
  account.executions.unshift({id:'EX-'+order.id,orderId:order.id,code:order.code,side:order.side,market:order.market||'Regular',price,lot,fee:cost,time:new Date().toISOString()});
  return true;
 }
 function marketPrice(quotes,order){const last=quotes.find(s=>s.code===order.code)?.price;if(!last)return 0;return order.side==='Sell'?stepPrice(last,-1):last%tick(last)?stepPrice(last,1):last}
 function executable(quotes,order){const price=quotes.find(s=>s.code===order.code)?.price;if(order.type==='Market')return Number.isFinite(price);return order.side==='Buy'?order.price>=price:order.price<=price}
 const trading={markets,marketCodes,defaultFees,fee,orderTotal,tick,stepPrice,reserved,available,validate,fill,executable,marketPrice};
 if(typeof module!=='undefined'&&module.exports)module.exports=trading;
 else root.MAPSDemoTrading=trading;
})(typeof window==='undefined'?globalThis:window);
