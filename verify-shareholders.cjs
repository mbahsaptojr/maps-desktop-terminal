const fs = require('node:fs'), assert = require('node:assert/strict');
const d = JSON.parse(fs.readFileSync('dist/data/shareholders.json', 'utf8'));
assert.equal(d.schema, 1);
assert.equal(d.date, '2026-02-27');
const codes = Object.keys(d.stocks), rows = codes.flatMap(c => d.stocks[c].rows.map(r => [c, ...r]));
assert.equal(codes.length, 955, 'Every issuer in the CSV is present');
assert.equal(rows.length, 7257, 'Every holding row is kept');
assert(codes.every(c => /^[A-Z][A-Z0-9]{2,5}$/.test(c)), 'Valid IDX codes');
assert(rows.every(([, i, shares, pct, a, b]) => Number.isInteger(i) && i >= 0 && i < d.investors.length && shares > 0 && pct >= 1 && pct <= 100), 'Rows reference investors and hold 1–100%');
assert(codes.every(c => d.stocks[c].rows.reduce((t, r) => t + r[2], 0) <= 100.05), 'Holdings never exceed 100% per stock');
assert(codes.every(c => d.stocks[c].rows.every((r, k, a) => !k || a[k - 1][2] >= r[2])), 'Rows sorted by percentage');
assert(d.investors.every(v => v[1] in d.types && ['L', 'A', ''].includes(v[2])), 'Known investor types and local/foreign flags');
// TLKM matches the source: six holders, Danantara 51.57% first.
const name = i => d.investors[i][0], tlkm = d.stocks.TLKM.rows;
assert.equal(tlkm.length, 6);
assert.equal(name(tlkm[0][0]), 'PERUSAHAAN PERSEROAN (PERSERO) PT DANANTARA ASSET MANAGEMENT');
assert.equal(tlkm[0][2], 51.57);
assert.equal(tlkm[0][1], 51086330024);
// Listed issuers holding other issuers are linked: Astra owns AALI, UNTR and AUTO.
const astraHoldings = codes.filter(c => d.stocks[c].rows.some(r => d.investors[r[0]][5] === 'ASII' && c !== 'ASII'));
['AALI', 'UNTR', 'AUTO'].forEach(c => assert(astraHoldings.includes(c), `ASII → ${c} link`));
// The one inconsistent source row is kept with its stated total and noted.
assert(d.notes.some(n => n.startsWith('MAYA · MAYAPADA KARUNIA PT')));
console.log(`Passed shareholders: ${codes.length} issuers, ${rows.length} holdings ≥1%, ${d.investors.length} investors (${d.investors.filter(v => v[5]).length} listed issuers linked), TLKM and ASII group checks, source mismatch noted.`);
