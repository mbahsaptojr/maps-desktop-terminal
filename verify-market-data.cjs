'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({Intl,URL,Date});vm.runInContext(fs.readFileSync('dist/market-data.js','utf8'),ctx);const api=ctx.MAPSMarketData;
// These values are a validation fixture only. They are never bundled as Yahoo market data.
const fixture=()=>({schemaVersion:1,source:'Yahoo Finance',fetchedVia:'Firecrawl',retrievedAt:'2026-11-11T12:00:00Z',quotes:[{symbol:'BBCA.JK',currency:'IDR',price:100,previousClose:90,asOf:'2026-11-11T09:00:00Z',sourceUrl:'https://finance.yahoo.com/quote/BBCA.JK/',open:null,high:110,low:80,volume:1000,marketCap:null,peTTM:null,priceToBook:null,roePercent:null,tradingValue:null,delayMinutes:null}]});
let tests=0;const valid=api.validate(fixture(),['BBCA']);assert.equal(valid.quotes[0].price,100);assert.equal(valid.quotes[0].pe,null);assert.equal(valid.quotes[0].value,'—');tests++;
for(const mutate of [s=>s.source='Other',s=>s.fetchedVia='Other',s=>s.retrievedAt='bad',s=>s.quotes[0].currency='USD',s=>s.quotes[0].price=0,s=>s.quotes[0].price='100',s=>s.quotes[0].previousClose=null,s=>s.quotes[0].volume=1.5,s=>s.quotes[0].volume=-1,s=>s.quotes[0].sourceUrl='https://example.com/quote/BBCA.JK/',s=>s.quotes[0].sourceUrl='https://finance.yahoo.com/quote/BBRI.JK/',s=>s.quotes[0].asOf='2026-11-11T12:00:00',s=>s.quotes[0].asOf='2026-11-12T12:00:00Z',s=>s.quotes.push({...s.quotes[0]}),s=>{s.quotes[0].high=50;s.quotes[0].low=80},s=>s.quotes[0].tradingValue=123]){const data=fixture();mutate(data);assert.throws(()=>api.validate(data,['BBCA']));tests++}
assert.throws(()=>api.validate(fixture(),['BBCA','BMRI']));tests++;
let stocks=[{code:'BBCA',price:999,pe:20,pb:3,roe:15}];const mode=api.activate(stocks,fixture());assert.equal(mode.mode,'snapshot');assert.equal(stocks[0].price,100);assert.equal(stocks[0].pe,null);tests++;
stocks=[{code:'BBCA',price:999}];const invalid=fixture();invalid.quotes[0].currency='USD';const rejected=api.activate(stocks,invalid);assert.equal(rejected.mode,'demo');assert.equal(stocks[0].price,999);tests++;
assert.equal(api.activate(stocks,null).mode,'demo');tests++;
console.log(`Passed ${tests} market snapshot validation and fallback checks. Validation fixtures do not change the bundled snapshot.`);
