const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context=vm.createContext({window:{},document:{addEventListener(){}},sessionStorage:{getItem(){return null}}});
vm.runInContext(fs.readFileSync('dist/portfolio-instruments.js','utf8'),context);
context.MAPSInstruments=context.window.MAPSInstruments;
vm.runInContext(fs.readFileSync('dist/demo-trading.js','utf8'),context);
context.MAPSDemoTrading=context.window.MAPSDemoTrading;
vm.runInContext(fs.readFileSync('dist/multi-asset-portfolio.js','utf8'),context);
const snapshot=context.window.MAPSMultiAssetPortfolio.snapshot;
const account={cash:10000000,realized:1000000,holdings:[{code:'BBCA',lot:10,avg:5000}],orders:[{code:'BBCA',side:'Buy',price:5500,lot:1,filled:0,status:'Open'}]};
const quotes=[{code:'BBCA',name:'Bank Central Asia',price:5500}],before=JSON.stringify(account);
const all=snapshot(account,quotes,'All Assets');
assert.equal(all.assets.stocks.marketValue,5500000);
assert.equal(all.assets.stocks.investedCost,5000000);
assert.equal(all.assets.bonds.marketValue,227750000);
assert.equal(all.assets.bonds.investedCost,226150000);
assert.equal(all.nominal,225000000);
assert.equal(all.couponYtd,14500000,'Only received 2026 coupons as of the sample valuation date');
assert.equal(all.assets.funds.marketValue,126936500);
assert.equal(all.assets.funds.investedCost,123950000);
assert.equal(all.total.marketValue,360186500);
assert.equal(all.total.investedCost,355100000);
assert.equal(all.total.pnl,5086500,'Cash, realized gains and coupon receipts do not enter unrealized P&L');
assert.equal(all.availableCash,9449175,'Open buy reserves include fees');
for(const scenario of ['All Assets','Stocks Only','Bonds & Mutual Funds Only','Empty Portfolio']){
 const data=snapshot(account,quotes,scenario),rows=Object.values(data.rows).flat();
 assert.equal(data.total.marketValue,rows.reduce((a,r)=>a+r.marketValue,0));
 assert.equal(data.total.investedCost,rows.reduce((a,r)=>a+r.investedCost,0));
 assert.equal(data.total.pnl,data.total.marketValue-data.total.investedCost);
 assert.equal(data.availableCash,all.availableCash,'Scenario selection does not change the demo cash account');
 for(const row of rows){assert.equal(row.pnl,row.marketValue-row.investedCost);assert(Number.isFinite(row.returnPct))}
 for(const kind of Object.keys(data.rows)) assert.equal(data.assets[kind].marketValue,data.rows[kind].reduce((a,r)=>a+r.marketValue,0));
 if(scenario==='Stocks Only'){assert.equal(data.total.marketValue,5500000);assert.equal(data.total.pnl,500000)}
 if(scenario==='Bonds & Mutual Funds Only'){assert.equal(data.rows.stocks.length,0);assert.equal(data.total.marketValue,354686500);assert.equal(data.total.investedCost,350100000)}
 if(scenario==='Empty Portfolio'){assert.equal(rows.length,0);assert.equal(data.total.returnPct,0);assert.equal(data.total.pnl,0)}
}
assert.equal(JSON.stringify(account),before,'Scenarios never rewrite stock holdings or orders');
account.holdings[0].lot=0;
assert.equal(snapshot(account,quotes,'Stocks Only').rows.stocks.length,0);
const instruments=context.MAPSInstruments;
const trade=context.MAPSDemoTrading;
const accountWithInstruments={cash:30000000,realized:0,holdings:instruments.initialHoldings(),orders:[],exercises:[
 {code:'INTP-R',quantity:104,amount:520000,status:'Process'}
]};
const instrumentQuotes=instruments.quotes();
const mixed=snapshot(accountWithInstruments,instrumentQuotes,'All Assets');
assert.equal(mixed.assets.etfs.marketValue,21600000,'ETF positions use the stock lot multiplier');
assert.equal(mixed.assets.etfs.investedCost,21000000);
assert.equal(snapshot(accountWithInstruments,instrumentQuotes,'Stocks Only').rows.etfs.length,0);
assert.equal(mixed.availableCash,29480000,'Processing exercise reserves cash');
assert.equal(trade.available(accountWithInstruments,'INTP-R'),48.96,'Processing exercise reserves rights units');
const oversell={code:'INTP-R',side:'Sell',price:300,lot:49};
assert.match(trade.validate(accountWithInstruments,instrumentQuotes,oversell),/Insufficient/);
const etfOrder={code:'XCEG',side:'Sell',price:108,lot:1,filled:0,status:'Open'};
assert.equal(trade.validate(accountWithInstruments,instrumentQuotes,etfOrder),'');
accountWithInstruments.orders.push(etfOrder);
assert(trade.executable(instrumentQuotes,etfOrder));
assert(trade.fill(accountWithInstruments,instrumentQuotes,etfOrder));
assert.equal(accountWithInstruments.cash,30010773,'ETF proceeds deduct the ordinary sell fee from the lot value');
assert.equal(accountWithInstruments.holdings.find(row=>row.code==='XCEG').lot,1999);
const oldEtfTrade={code:'GOLD-ETF',price:10754000,lot:1,side:'Sell'};
const legacy={cash:48750000,holdings:[{code:'GOLD-ETF',lot:2,avg:10500000}],orders:[{...oldEtfTrade,id:'LEGACY',filled:1,status:'Filled',basket:true}],executions:[{...oldEtfTrade,fee:26885}]};
const migrated=instruments.migrateEtfAccount(legacy);
assert.equal(migrated.cash,legacy.cash);
assert.equal(migrated.holdings[0].code,'XCEG');
assert.equal(migrated.holdings[0].lot*migrated.holdings[0].avg*100,21000000);
assert.equal(migrated.orders[0].filled,1000);
assert.equal(migrated.orders[0].basket,undefined);
assert.equal(migrated.executions[0].price*migrated.executions[0].lot*100,10754000);
assert.equal(migrated.executions[0].fee,26885);
assert.deepEqual(migrated,instruments.migrateEtfAccount(migrated),'Account migration is idempotent');
console.log('Passed multi-asset fixtures, remaining cost, P&L, YTD coupons, weighted returns, cash reservations, all scenarios, reconciliation and account isolation.');
