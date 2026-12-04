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
assert.equal(M.netPrice(356e6,600),356e6/60000);
assert.equal(M.netPrice(-356e6,-600),356e6/60000);
assert.equal(M.netPrice(356e6,-600),null);
assert.equal(M.netPrice(356e6,0),null);
const transaction=(code,nVal,nLot)=>({s:{code},a:{bVal:3e6,sVal:3e6-nVal,nVal,nLot,bLot:20,sLot:20-nLot}});
const trades=[transaction('AAA',150,1),transaction('BBB',-250,-2),transaction('CCC',200,2),transaction('DDD',0,1)];
assert.deepEqual(M.topTransactions(trades,2).map(row=>row.s.code),['BBB','CCC']);
assert.deepEqual(M.topTransactions(trades,4).map(row=>row.s.code),['BBB','CCC','AAA']);
const shared=M.sharedTransactions([M.topTransactions(trades,2),[trades[1],trades[0]]]);
assert.deepEqual(shared.map(list=>list.map(row=>row.s.code)),[['BBB'],['BBB']]);
const sell=M.sideRows(trades,'s','Net');
assert.deepEqual(sell.map(row=>[row.s.code,row.value,row.lot,row.avg]),[['BBB',250,2,1.25]]);
assert.deepEqual(M.sideRows(trades,'b','Net',{key:'value',direction:1}).map(row=>row.s.code),['AAA','CCC']);
assert.equal(M.brokerAction([transaction('AAA',0,0)]).label,'Neutral');
assert.equal(M.brokerAction([transaction('AAA',2e6,18)]).label,'Big Acc');
assert.equal(M.brokerAction([transaction('AAA',-4e6,-18)]).label,'Big Dist');
assert.equal(M.pricePosition(1,6030,6100).quadrant,'Bought Low');
assert.equal(M.pricePosition(1,10639,9950).quadrant,'Underwater');
assert.equal(M.pricePosition(-1,3722,3630).quadrant,'Sold High');
assert.equal(M.pricePosition(-1,3722,3870).quadrant,'Sold Low');
assert.deepEqual(M.pricePosition(1,25,25),{change:0,quadrant:'At reference'});
assert.equal(M.pricePosition(1,25,null),null);
assert.equal(M.plotY(20e9,80e9),.5);
assert.equal(M.plotY(-20e9,80e9),-.5);
const pairs = [
  { buyer: 'YP', seller: 'YP', value: 180000, lot: 3 },
  { buyer: 'YP', seller: 'AK', value: 60000, lot: 1 },
  { buyer: 'AK', seller: 'YP', value: 120000, lot: 2 },
  { buyer: 'CC', seller: 'CC', value: 600000, lot: 10 }
];
for (const basis of ['Value', 'Volume']) {
  const chart = M.sankey(pairs, basis, { limit: 2 });
  assert.equal(chart.total, basis === 'Value' ? 960000 : 16);
  assert.equal(chart.flows.reduce((total, flow) => total + flow.value, 0), 960000);
  assert.equal(chart.flows.reduce((total, flow) => total + flow.lot, 0), 16);
  assert(chart.flows.some(flow => flow.buyer.code === 'YP' && flow.seller.code === 'YP'));
  assert(chart.flows.some(flow => flow.buyer.code === 'Others' && flow.seller.code === 'YP'));
  for (const [nodes, side] of [[chart.buyers, 'buyer'], [chart.sellers, 'seller']]) {
    for (const node of nodes) {
      const thickness = chart.flows.filter(flow => flow[side] === node).reduce((sum, flow) => sum + flow.height, 0);
      assert(Math.abs(thickness - node.height) < 1e-9);
    }
  }
}
assert.deepEqual(M.sankey([], 'Value').flows, []);
console.log('Passed broker net/gross rankings, volume basis, no reversed/zero net rows, cumulative reconciliation, intraday endpoints and gross weighted averages with cancelling net lots.');
console.log('Passed net reference prices, combined Top N and Shared Stock, price quadrants, square-root scale and Broker Action thresholds.');
