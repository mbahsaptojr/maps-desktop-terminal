const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const context = vm.createContext({ window: {}, Intl, URL });
vm.runInContext(fs.readFileSync('dist/market-data.js', 'utf8'), context);
vm.runInContext(fs.readFileSync('dist/market-universe.js', 'utf8'), context);
const { MAPSMarketData: md, MAPS_MARKET_UNIVERSE: u } = context.window;

assert.equal(u.schemaVersion, 1);
assert.equal(u.count, u.rows.length);
assert.equal(u.count, 911, 'Every priced company in the workbook is listed');
const idx = Object.fromEntries(u.fields.map((f, i) => [f, i]));
const codes = u.rows.map(r => r[idx.code]);
assert.equal(new Set(codes).size, codes.length, 'Tickers are unique');
assert(codes.includes('TRUE'), 'Ticker TRUE is restored from the Excel Boolean cell');
assert(codes.every(c => /^[A-Z][A-Z0-9]{2,5}$/.test(c)), 'Tickers are valid IDX codes');
assert(u.rows.every(r => Number.isInteger(r[idx.price]) && r[idx.price] > 0), 'Prices are positive whole rupiah');
const bbca = u.rows.find(r => r[idx.code] === 'BBCA');
assert.equal(bbca[idx.price], 5475);
assert.equal(bbca[idx.sector], 'Banking');
assert.match(u.retrievedAt, /^2026-11-12T\d{2}:\d{2}:\d{2}\+07:00$/);

// Applying the universe updates curated stocks in place, keeps their sector, and appends the rest.
const stocks = [{ code: 'BBCA', name: 'Bank Central Asia', sector: 'Banking', price: 1, prev: 1 }, { code: 'GOTO', name: 'GoTo Gojek Tokopedia', sector: 'Technology', price: 1, prev: 1 }];
const state = md.applyUniverse(stocks, u, { mode: 'demo' });
assert.equal(state.mode, 'universe');
assert.equal(state.quoteCount, 911);
assert.equal(state.updated, 2);
assert.equal(stocks.length, 911);
const s = stocks.find(x => x.code === 'BBCA');
assert.equal(s.price, 5475);
assert.equal(s.prev, Math.round(5475 / (1 + bbca[idx.change])), 'Previous close derives from the reported change');
assert.equal(s.name, 'Bank Central Asia', 'Curated names are kept');
assert.equal(s.ohlcEstimated, true);
assert.equal(s.valueRaw, s.volumeRaw * s.price, 'Trading value is price × volume');
assert.equal(s.valueBasis, 'estimated');
assert(stocks.every(x => x.high >= x.low && x.price >= x.low && x.price <= x.high), 'Estimated ranges contain the price');
assert.equal(stocks.find(x => x.code === 'AADI').name, 'Adaro Andalan Indonesia', 'New names drop the PT/Tbk wrapper');
assert.equal(md.applyUniverse(stocks, null, state), state, 'Missing universe keeps the previous source');
console.log('Passed 911-stock universe: unique valid tickers, TRUE restored, whole-rupiah prices, derived previous close, estimated OHLC/value, curated names kept and source fallback.');
