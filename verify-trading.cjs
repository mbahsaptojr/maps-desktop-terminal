const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({});vm.runInContext(fs.readFileSync('dist/demo-trading.js','utf8'),ctx);
const T=ctx.MAPSDemoTrading,quotes=[{code:'BMRI',price:5000}],account=()=>({cash:50000000,holdings:[],orders:[],executions:[],realized:0});
const order=(side,price,lot,id)=>({id,code:'BMRI',side,price,lot,filled:0,status:'Open'});
let a=account(),o=order('Buy',5000,10,'a');assert.equal(T.validate(a,quotes,o),'');a.orders.push(o);assert.equal(T.reserved(a),5007500);assert(T.executable(quotes,o));assert(T.fill(a,quotes,o));assert.equal(a.cash,44992500);assert.equal(a.holdings[0].avg,5007.5);assert.equal(a.holdings[0].lot,10);assert.equal(T.reserved(a),0);assert.equal(T.fill(a,quotes,o),false,'No duplicate settlement');
o=order('Buy',4900,10,'b');assert(!T.executable(quotes,o));a.orders.push(o);assert.equal(a.holdings[0].lot,10,'Pending buy does not change holdings');assert.equal(T.reserved(a),4907350);o.status='Withdrawn';assert.equal(T.reserved(a),0,'Cancel releases fee-inclusive cash');
o=order('Buy',5100,10,'c');a.orders.push(o);assert(T.fill(a,quotes,o));assert.equal(a.holdings[0].avg,5057.575,'Weighted cost includes both buy fees');
o=order('Sell',5000,5,'d');assert.equal(T.validate(a,quotes,o),'');a.orders.push(o);assert(T.fill(a,quotes,o));assert.equal(a.holdings[0].lot,15);assert.equal(a.holdings[0].avg,5057.575);assert(Math.abs(a.realized-(-35037.5))<.001);assert.equal(a.executions.length,3);
const h=a.holdings[0];o=order('Sell',5100,15,'e');a.orders.push(o);assert.equal(T.available(a,'BMRI'),0);assert.match(T.validate(a,quotes,order('Sell',5000,1,'f')),/Insufficient/);o.status='Withdrawn';assert.equal(T.available(a,'BMRI'),15);assert.equal(h.lot,15);
assert.equal(T.validate(a,quotes,{...o,code:null}),'Select a stock.');assert.match(T.validate(a,quotes,{...o,price:5001}),/increment/);assert.match(T.validate(a,quotes,{...o,lot:1.5}),/whole/);assert.match(T.validate(a,quotes,{...o,price:NaN}),/whole/);
a=account();a.cash=5000000;assert.match(T.validate(a,quotes,order('Buy',5000,10)),/Insufficient/,'Fee cannot be spent twice');
a=account();o=order('Buy',5000,10,'amend');a.orders.push(o);assert.equal(T.validate(a,quotes,{...o,price:5100},o.id),'','Amend releases own reservation');o.filled=4;o.status='Partial';assert.match(T.validate(a,quotes,{...o,lot:3},o.id),/already filled/);o.status='Withdrawn';assert.match(T.validate(a,quotes,o,o.id),/no longer/);
assert.deepEqual([199,200,499,500,1999,2000,4999,5000].map(T.tick),[1,2,2,5,5,10,10,25]);
assert.equal(T.stepPrice(5000,-1),4990);assert.equal(T.stepPrice(500,-1),498);assert.equal(T.stepPrice(199,1),200);assert.equal(T.stepPrice(1995,1),2000);assert.equal(T.stepPrice(1,-1),1);
console.log('Passed trading settlement, fees, reservations, weighted cost, realized P&L, duplicate fill, pending/cancel/amend, oversell and validation checks.');
for(const market of ['Tunai','Regular','Nego']){
 const cash=account(),buy={...order('Buy',5000,1,'market-'+market),market};assert.equal(T.validate(cash,quotes,buy),'');cash.orders.push(buy);assert(T.fill(cash,quotes,buy));assert.equal(cash.executions[0].market,market);
 const sell={...order('Sell',5000,1,'sell-'+market),market};assert.equal(T.validate(cash,quotes,sell),'');cash.orders.push(sell);assert(T.fill(cash,quotes,sell));assert.equal(cash.executions[0].market,market);assert.equal(buy.market,market);
}
assert.equal(T.validate(account(),quotes,{...order('Buy',5000,1),market:'Unknown'}),'Choose Cash Market, Regular Board or Negotiated Board.');
console.log('Passed all three market selections through validation and Buy/Sell executions, legacy Regular defaults and invalid-market rejection.');
{
 const liveQuotes=[{code:'BMRI',price:5000}],buy={...order('Buy',5000,1,'market-buy'),type:'Market',expiry:'FAK'},sell={...order('Sell',4990,1,'market-sell'),type:'Market',expiry:'FAK'};
 assert.equal(T.marketPrice(liveQuotes,buy),5000);assert.equal(T.marketPrice(liveQuotes,sell),4990);
 assert(T.executable(liveQuotes,buy));assert(T.executable(liveQuotes,sell));assert(!T.executable([] ,buy));
 const cash=account();assert.equal(T.validate(cash,liveQuotes,buy),'');cash.orders.push(buy);assert(T.fill(cash,liveQuotes,buy));assert.equal(cash.executions[0].price,5000);assert.equal(cash.orders[0].type,'Market');
 assert.equal(T.validate(cash,liveQuotes,sell),'');cash.orders.push(sell);assert(T.fill(cash,liveQuotes,sell));assert.equal(cash.holdings.length,0);
 liveQuotes[0].price=6000;buy.price=T.marketPrice(liveQuotes,buy);const small=account();small.cash=550000;assert.match(T.validate(small,liveQuotes,buy),/Insufficient/,'Requoted market orders recheck available cash');
 assert.match(T.validate(account(),liveQuotes,{...buy,type:'Unknown'}),/Limit or Market/);
 console.log('Passed market quote selection, both sides, settlement, missing quotes, requote buying-power validation and invalid order-type rejection.');
}
