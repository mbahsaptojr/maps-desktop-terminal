const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const context = vm.createContext({ window: {} });
vm.runInContext(fs.readFileSync('dist/global-markets.js', 'utf8'), context);
const g = context.window.MAPS_GLOBAL_MARKETS;
assert.equal(g.schemaVersion, 1);
assert.equal(g.sourceFile, 'INDONESIA-CAPITAL-MARKET.xlsx');
assert.equal(g.indices.length, 18);
assert.equal(g.commodities.length, 17);
const ihsg = g.indices.find(x => x.ticker === 'IDX:COMPOSITE');
assert.equal(ihsg.value, 5344.41);
assert.equal(ihsg.prevClose, 5250.9);
assert(Math.abs(ihsg.value - ihsg.prevClose - ihsg.change) < 0.01, 'IHSG change equals value − previous close');
for (const x of [...g.indices, ...g.commodities]) {
  const v = x.value ?? x.price;
  assert(v > 0 && x.prevClose > 0, x.name + ' has positive values');
  assert(x.low <= x.high && x.low52 <= x.high52, x.name + ' ranges are ordered');
  assert(Math.abs(x.changePct - x.change / x.prevClose) < 0.001, x.name + ' % change is a fraction of previous close');
  assert.match(x.updatedAt, /^2026-11-13T\d{2}:\d{2}:\d{2}\+07:00$/);
}
assert(g.commodities.every(c => /^NYSEARCA:/.test(c.ticker)), 'Commodities are ETF proxies');
assert(g.notes.some(n => /ETF proxies/.test(n)), 'Proxy caveat is documented');
console.log('Passed global markets: 18 indices incl. IHSG 5,344.41, 17 ETF-proxy commodities, consistent change/ranges and WIB timestamps.');
