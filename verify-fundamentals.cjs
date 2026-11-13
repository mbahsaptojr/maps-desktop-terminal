const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const root='dist/data/fundamentals/',manifest=JSON.parse(fs.readFileSync(root+'index.json'));
assert.equal(manifest.schema,1);assert.equal(new Set(manifest.companies.map(r=>r.code)).size,manifest.companies.length);
const totals={numericValues:0,nullPositions:0,profileCompanies:0,fundamentalCompanies:0,marketCompanies:0,officers:0,ttmWebValues:0,companiesWithReports:0};let zeros=0,negative=0;
for(const summary of manifest.companies){
 const r=JSON.parse(fs.readFileSync(root+summary.code+'.json'));assert.equal(r.code,summary.code);assert(/^[A-Z][A-Z0-9]{2,5}$/.test(r.code));
 totals.profileCompanies+=Number(!!r.profile);totals.fundamentalCompanies+=Number(!!r.fundamental);totals.marketCompanies+=Number(!!r.market);totals.officers+=r.officers.length;totals.ttmWebValues+=r.ttmWeb.length;let hasReports=false;
 for(const [name,b] of Object.entries(r.reports)){
  assert.deepEqual(b.periods,[...new Set(b.periods)].sort().reverse());assert.equal(new Set(b.rows.map(row=>row.key)).size,b.rows.length);
  for(const row of b.rows){assert.equal(row.values.length,b.periods.length);for(const i of row.nulls){assert.equal(row.values[i],null);totals.nullPositions++}for(const value of row.values){if(value===null)continue;assert.equal(typeof value,'string');assert(Number.isFinite(Number(value)));totals.numericValues++;hasReports=true;zeros+=Number(Number(value)===0);negative+=Number(Number(value)<0);assert(row.unit);assert(b.currency)}}
 }
 assert.equal(summary.hasReports,hasReports);totals.companiesWithReports+=Number(hasReports);
}
for(const [k,n] of Object.entries(totals))assert.equal(n,manifest.counts[k],k);
assert.equal(totals.numericValues,785400);assert.equal(totals.nullPositions,214772);assert(zeros>0&&negative>0);
assert.equal(totals.companiesWithReports,manifest.sourceVerification.companies_with_annual_or_quarterly_reports);
const bbca=JSON.parse(fs.readFileSync(root+'BBCA.json')),aadi=JSON.parse(fs.readFileSync(root+'AADI.json')),ifii=JSON.parse(fs.readFileSync(root+'IFII.json')),npgf=JSON.parse(fs.readFileSync(root+'NPGF.json')),trinity=JSON.parse(fs.readFileSync(root+'TRUE.json'));
assert.equal(bbca.fundamental.values['ROE (%)'],.211989);assert.equal(bbca.fundamental.values['Harga (IDR)'],5475);assert.equal(aadi.reports['income-annual'].currency,'USD');assert.equal(aadi.profile.currency,'IDR');assert.equal(npgf.ttmWeb.length,20);assert(!manifest.companies.find(r=>r.code==='IFII').hasReports);assert(ifii.profile.longName.includes('Fibreboard'));assert(trinity.name.includes('Triniti'));
const ctx=vm.createContext({window:{},document:{addEventListener(){}},Map,URL,Intl});vm.runInContext(fs.readFileSync('dist/fundamentals.js','utf8'),ctx);const f=ctx.window.MAPSFundamentals.format;
assert.equal(f.percent(.211989),'21.2%');assert.equal(f.percent(0),'0%');assert.equal(f.number(null),'—');assert.equal(f.reportValue(null,'USD','USD','millions'),'—');assert.equal(f.reportValue('0','USD','USD','millions'),'0');assert.equal(f.reportValue('1234500','USD','USD','millions'),'1.23');assert.equal(f.reportValue('1234500','shares','USD','millions'),'1,234,500');assert.equal(f.reportValue('1.25','USD/share','USD','millions'),'1.25');
console.log('Passed all '+manifest.companies.length+' company files: exact source counts, 785,400 numeric values, 214,772 null positions, genuine zeroes/negatives, units/currencies, report coverage, TRUE symbol and percentage formatting.');
