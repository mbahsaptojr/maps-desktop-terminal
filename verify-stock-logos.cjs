const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const context = vm.createContext({ window: {} });
vm.runInContext(fs.readFileSync('dist/figma-stock-icons.js', 'utf8'), context);
vm.runInContext(fs.readFileSync('dist/stock-logos.js', 'utf8'), context);
vm.runInContext(fs.readFileSync('dist/market-universe.js', 'utf8'), context);
const { MAPS_STOCK_LOGOS: d, MAPS_FIGMA_STOCK_ICONS: figma, MAPSLogos: L, MAPS_MARKET_UNIVERSE: u } = context.window;

assert.equal(d.schemaVersion, 1);
assert.equal(d.count, Object.keys(d.logos).length);
assert.equal(d.count, 839, 'Every CSV row with a logo URL is kept');
assert.deepEqual([...d.withoutLogo], ['BACH', 'EMMI', 'MKNT']);
assert(Object.values(d.logos).every(slug => /^[a-z0-9-]+$/.test(slug)), 'Slugs are safe for a URL path');
assert.equal(L.url('BBCA'), 'assets/stocks/figma/BBCA.png', 'Figma icons take precedence');
assert.equal(L.url('BMRI'), 'assets/stocks/figma/BMRI.png', 'BMRI uses its Figma Mandiri badge');
assert.equal(L.url('ZZZZ'), null, 'Unmatched tickers fall back to the monogram');
assert.equal(L.img('ZZZZ'), '');
assert.match(L.img('BBCA'), /^<img class="logo-img" src="assets\/stocks\/figma\/BBCA\.png" alt=""[^>]*onerror=/);
assert.equal(Object.keys(figma.nodes).length, 976);
for (const [code,nodeId] of Object.entries(figma.nodes)) {
  assert.match(code, /^[A-Z0-9]+$/);
  assert.match(nodeId, /^63:\d+$/);
  const image=fs.readFileSync('dist/'+L.url(code));
  assert.equal(image.subarray(0,8).toString('hex'),'89504e470d0a1a0a',code+' is a PNG');
  assert.equal(image.readUInt32BE(16),40,code+' width');
  assert.equal(image.readUInt32BE(20),40,code+' height');
}
for (const slug of new Set(Object.values(d.logos))) {
  const svg = fs.readFileSync(`dist/${d.base}${slug}.svg`, 'utf8');
  assert(svg.includes('<svg'), `${slug}.svg is an SVG`);
  assert(!/<script|<foreignObject|\son[a-z]+\s*=|javascript:|href\s*=\s*["']https?:/i.test(svg), `${slug}.svg has no active or remote content`);
}
const codes = new Set(u.rows.map(r => r[0]));
const figmaMissing = [...codes].filter(code=>!Object.hasOwn(figma.nodes,code));
assert.deepEqual(figmaMissing, ['DKHH','ELIT','ERAL']);
for(const code of figmaMissing)assert.equal(L.url(code),d.base+d.logos[code]+'.svg');
assert([...codes].every(L.has),'Every stock in the universe has a local logo');
console.log(`Passed logo inventory: ${Object.keys(figma.nodes).length} Figma icons, ${codes.size-figmaMissing.length}/${codes.size} IDX ticker matches, and local fallback SVGs for the remaining three.`);
