'use strict';
(function(root){
const REQUIRED_SOURCE='Yahoo Finance';
const number=(v,name,{nullable=false,nonnegative=false,positive=false}={})=>{if(v===null||v===undefined){if(nullable)return null;throw new Error(name+' is required.')}if(typeof v!=='number'||!Number.isFinite(v))throw new Error(name+' must be a finite number.');if(nonnegative&&v<0||positive&&v<=0)throw new Error(name+' is outside its valid range.');return v};
const iso=(v,name)=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}T/.test(v)||!Number.isFinite(Date.parse(v)))throw new Error(name+' must be an ISO date with timezone.');if(!/(Z|[+-]\d{2}:\d{2})$/.test(v))throw new Error(name+' must include timezone.');return v};
const compact=n=>n===null?'—':new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2}).format(n);
function validate(snapshot,expectedCodes=[]){
 if(!snapshot||typeof snapshot!=='object'||Array.isArray(snapshot))throw new Error('Snapshot must be an object.');
 if(snapshot.schemaVersion!==1)throw new Error('Unsupported snapshot schema.');
 if(snapshot.source!==REQUIRED_SOURCE||snapshot.fetchedVia!=='Firecrawl')throw new Error('Snapshot must identify Yahoo Finance via Firecrawl.');
 const retrievedAt=iso(snapshot.retrievedAt,'retrievedAt');if(Date.parse(retrievedAt)>Date.now()+300000)throw new Error('Snapshot retrieval time is in the future.');
 if(!Array.isArray(snapshot.quotes)||!snapshot.quotes.length||snapshot.quotes.length>200)throw new Error('Snapshot needs 1–200 quotes.');
 const seen=new Set(),quotes=snapshot.quotes.map((q,i)=>{
  if(typeof q.symbol!=='string'||! /^[A-Z0-9-]{2,20}\.JK$/.test(q.symbol))throw new Error('Quote '+i+' needs an Indonesian Yahoo ticker ending .JK.');
  if(seen.has(q.symbol))throw new Error('Duplicate quote: '+q.symbol);seen.add(q.symbol);
  if(q.currency!=='IDR')throw new Error(q.symbol+' must use IDR.');
  const asOf=iso(q.asOf,q.symbol+' asOf');if(Date.parse(asOf)>Date.parse(retrievedAt)+300000)throw new Error(q.symbol+' market timestamp is later than retrieval time.');
  const price=number(q.price,q.symbol+' price',{positive:true}),previousClose=number(q.previousClose,q.symbol+' previousClose',{positive:true});
  const open=number(q.open,'open',{nullable:true,positive:true}),high=number(q.high,'high',{nullable:true,positive:true}),low=number(q.low,'low',{nullable:true,positive:true});
  if(high!==null&&low!==null&&high<low)throw new Error(q.symbol+' high is below low.');
  const volume=number(q.volume,'volume',{nullable:true,nonnegative:true});if(volume!==null&&!Number.isSafeInteger(volume))throw new Error(q.symbol+' volume must be an integer share count.');
  const marketCap=number(q.marketCap,'marketCap',{nullable:true,nonnegative:true}),pe=number(q.peTTM,'peTTM',{nullable:true}),pb=number(q.priceToBook,'priceToBook',{nullable:true}),roe=number(q.roePercent,'roePercent',{nullable:true});
  let url;try{url=new URL(q.sourceUrl)}catch{throw new Error(q.symbol+' source URL is invalid.')}
  if(url.protocol!=='https:'||url.hostname!=='finance.yahoo.com'||decodeURIComponent(url.pathname).replace(/\/$/,'')!=='/quote/'+q.symbol)throw new Error(q.symbol+' source must link to its Yahoo Finance quote page.');
  const tradingValue=number(q.tradingValue,'tradingValue',{nullable:true,nonnegative:true});if(tradingValue!==null&&q.tradingValueBasis!=='reported')throw new Error(q.symbol+' trading value needs an explicit reported basis.');
  return {code:q.symbol.slice(0,-3),yahooSymbol:q.symbol,currency:'IDR',price,prev:previousClose,open,high,low,volumeRaw:volume,volume:compact(volume),valueRaw:tradingValue,value:compact(tradingValue),valueBasis:tradingValue!==null?'reported':'unavailable',cap:compact(marketCap),marketCapRaw:marketCap,pe,pb,roe,quoteAsOf:asOf,quoteRetrievedAt:retrievedAt,sourceUrl:'https://finance.yahoo.com/quote/'+q.symbol+'/',quoteSource:REQUIRED_SOURCE,marketState:typeof q.marketState==='string'?q.marketState.slice(0,30):null,delayMinutes:number(q.delayMinutes,'delayMinutes',{nullable:true,nonnegative:true})};
 });
 const missing=expectedCodes.filter(code=>!seen.has(code+'.JK'));if(missing.length)throw new Error('Snapshot is incomplete. Missing: '+missing.join(', '));
 return {schemaVersion:1,source:REQUIRED_SOURCE,fetchedVia:'Firecrawl',retrievedAt,quotes};
}
function activate(stocks,snapshot){const base={mode:'demo',source:'Demonstration dataset',retrievedAt:null,quoteCount:0,error:null,prepared:true};if(snapshot===null||snapshot===undefined)return base;try{const valid=validate(snapshot,stocks.map(s=>s.code)),map=new Map(valid.quotes.map(q=>[q.code,q]));for(const s of stocks)Object.assign(s,map.get(s.code));return {...base,mode:'snapshot',source:REQUIRED_SOURCE,retrievedAt:valid.retrievedAt,quoteCount:stocks.length}}catch(error){return {...base,error:error.message}}}
// The universe file (tools/import-market-universe.py) is the price reference and the list of
// every available stock. It updates the curated sample stocks in place (keeping their sector
// labels) and appends every other listed company. Open/high/low are not in the source, so they
// are estimated from the previous close and the last price and flagged ohlcEstimated.
function applyUniverse(stocks,universe,previous){
 if(!universe||universe.schemaVersion!==1||!Array.isArray(universe.rows)||!Array.isArray(universe.fields))return previous;
 const idx=Object.fromEntries(universe.fields.map((f,i)=>[f,i])),byCode=new Map(stocks.map(s=>[s.code,s]));
 const num=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
 let added=0,updated=0;
 for(const row of universe.rows){
  const code=row[idx.code],price=num(row[idx.price]);if(typeof code!=='string'||!price||price<=0)continue;
  const change=num(row[idx.change])??0,prev=Math.max(1,Math.round(price/(1+change)));
  const volume=num(row[idx.volume]),cap=num(row[idx.marketCap]),value=volume===null?null:volume*price;
  const roe=num(row[idx.roe]),dy=num(row[idx.dividendYield]);
  const fields={price,prev,open:prev,high:Math.max(price,prev),low:Math.min(price,prev),ohlcEstimated:true,
   volumeRaw:volume,volume:compact(volume),valueRaw:value,value:compact(value),valueBasis:value===null?'unavailable':'estimated',
   cap:compact(cap),marketCapRaw:cap,pe:num(row[idx.pe]),pb:num(row[idx.pb]),roe:roe===null?null:Math.round(roe*1000)/10,
   dividendYield:dy===null?null:dy*100,industry:row[idx.industry]||null,epsTTM:num(row[idx.epsTTM]),
   revenueTTM:num(row[idx.revenueTTM]),netIncomeTTM:num(row[idx.netIncomeTTM]),debtToEquity:num(row[idx.debtToEquity]),
   quoteAsOf:universe.retrievedAt,quoteRetrievedAt:universe.retrievedAt,quoteSource:'StockAnalysis.com',
   sourceUrl:'https://stockanalysis.com/quote/idx/'+code+'/',delayMinutes:null,yahooSymbol:code+'.JK'};
  const existing=byCode.get(code);
  if(existing){Object.assign(existing,fields);updated++}
  else{stocks.push({code,name:String(row[idx.name]||code).replace(/^PT\s+/,'').replace(/\s+Tbk\.?$/i,''),sector:row[idx.sector]||'Other',...fields});added++}
 }
 return {mode:'universe',source:'StockAnalysis.com',retrievedAt:universe.retrievedAt,quoteCount:updated+added,updated,added,sourceFile:universe.sourceFile,error:null,prepared:true};
}
root.MAPSMarketData={validate,activate,applyUniverse,compact};
})(typeof window==='undefined'?globalThis:window);
