const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const context = vm.createContext({ window: {} });
vm.runInContext(fs.readFileSync('dist/stock-logos.js', 'utf8'), context);
vm.runInContext(fs.readFileSync('dist/market-universe.js', 'utf8'), context);
const { MAPS_STOCK_LOGOS: d, MAPSLogos: L, MAPS_MARKET_UNIVERSE: u } = context.window;

assert.equal(d.schemaVersion, 1);
assert.equal(d.count, Object.keys(d.logos).length);
assert.equal(d.count, 839, 'Every CSV row with a logo URL is kept');
assert.deepEqual([...d.withoutLogo], ['BACH', 'EMMI', 'MKNT']);
assert(Object.values(d.logos).every(slug => /^[a-z0-9-]+$/.test(slug)), 'Slugs are safe for a URL path');
assert.equal(L.url('BBCA'), 'assets/logos/bank-central-asia.svg', 'Logos are served locally');
assert.equal(L.url('BMRI'), 'assets/stocks/BMRI.png', 'BMRI uses the solid local Mandiri badge');
assert(fs.existsSync('dist/'+L.url('BMRI')));
assert.equal(L.url('BACH'), null, 'Missing logos fall back to the monogram');
assert.equal(L.img('ZZZZ'), '');
assert.match(L.img('BBCA'), /^<img class="logo-img" src="assets\/logos\/bank-central-asia\.svg" alt=""[^>]*onerror=/);
for (const slug of new Set(Object.values(d.logos))) {
  const svg = fs.readFileSync(`dist/${d.base}${slug}.svg`, 'utf8');
  assert(svg.includes('<svg'), `${slug}.svg is an SVG`);
  assert(!/<script|<foreignObject|\son[a-z]+\s*=|javascript:|href\s*=\s*["']https?:/i.test(svg), `${slug}.svg has no active or remote content`);
}
const codes = new Set(u.rows.map(r => r[0]));
const covered = [...codes].filter(c => L.has(c)).length;
assert.equal(covered, 836, 'Logos cover 836 of the 911 universe stocks');
console.log(`Passed stock logos: ${d.count} TradingView logos as ${new Set(Object.values(d.logos)).size} local SVGs (no active content), ${covered}/${codes.size} universe stocks covered, monogram fallback for the rest.`);
