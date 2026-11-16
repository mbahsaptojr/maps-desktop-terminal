const assert=require('node:assert/strict'),M=require('./dist/broker-model.js');
const a={bVal:1000000,sVal:2000000,bLot:10,sLot:10},b={bVal:3000000,sVal:500000,bLot:20,sLot:2};
const t=M.totals([a,b]);assert.equal(t.nVal,1500000);assert.equal(t.nLot,18);assert.equal(t.avg,6500000/4200);
assert.equal(M.totals([a]).nLot,0);assert(Number.isFinite(M.totals([a]).avg),'A zero net-lot does not create an invalid net-price average');
assert.equal(M.totals([{bVal:0,sVal:0,bLot:0,sLot:0}]).avg,null);
const rows=[{b:{code:'A'},a},{b:{code:'B'},a:b},{b:{code:'C'},a:{...a,bVal:2000000,sVal:2000000}}];
assert.deepEqual(M.rank(rows,'b','Value','Net').map(x=>x.b.code),['B']);assert.deepEqual(M.rank(rows,'s','Value','Net').map(x=>x.b.code),['A']);
assert.deepEqual(M.rank(rows,'b','Volume','Net').map(x=>x.b.code),['B']);assert.equal(M.rank(rows,'b','Value','Gross')[0].amount,3000000);
assert.deepEqual(M.cumulative([a,b]),[-1000000,1500000]);assert.deepEqual(M.cumulative([a,b],'Volume'),[0,18]);
for(const n of [0,1,-12,999999999]){const path=M.intraday(n,13,Array.from({length:13},(_,i)=>i+1));assert.equal(path.at(-1),n);assert(path.every(Number.isFinite));}
console.log('Passed broker net/gross rankings, volume basis, no reversed/zero net rows, cumulative reconciliation, intraday endpoints and gross weighted averages with cancelling net lots.');
