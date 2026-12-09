"use strict";
// Comparison uses issuer classifications only; financial inputs are simulated in the panel.
const fs = require('node:fs');
const path = require('node:path');
const data = path.join(__dirname, '../dist/data');
const root = path.join(data, 'fundamentals');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const manifest = read(path.join(root, 'index.json'));
const records = Object.fromEntries(manifest.companies.map(({code}) => {
 const record = read(path.join(root, code + '.json'));
 return [code, {
  industry: record.profile?.industry || record.fundamental?.values?.Industri || '',
  sector: record.profile?.sector || record.market?.values?.Sektor || ''
 }];
}));
fs.writeFileSync(path.join(data, 'stock-comparison.json'), JSON.stringify({schema:1, records}) + '\n');
console.log('Built Comparison classifications for ' + Object.keys(records).length + ' issuers.');
