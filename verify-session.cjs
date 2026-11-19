const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('dist/app.js','utf8');const fn=source.slice(source.indexOf('function sessionInfo('),source.indexOf('function footerSessionInfo('));const ctx=vm.createContext({Intl,Date});vm.runInContext(fn,ctx);
const cases=[['2026-11-11T08:59:59+07:00','Session Open','Pre-opening'],['2026-11-11T09:00:00+07:00','Session Open','Session I'],['2026-11-11T12:00:00+07:00','Session Break','Midday break'],['2026-11-11T13:30:00+07:00','Session Open','Session II'],['2026-11-13T11:30:00+07:00','Session Break','Midday break'],['2026-11-13T13:59:59+07:00','Session Break','Midday break'],['2026-11-13T14:00:00+07:00','Session Open','Session II'],['2026-11-11T15:49:59+07:00','Session Open','Session II'],['2026-11-11T15:50:00+07:00','Session Open','Closing auction'],['2026-11-11T16:02:00+07:00','Session Open','Post-closing'],['2026-11-11T16:15:00+07:00','Session Closed','Outside trading hours'],['2026-11-14T10:00:00+07:00','Session Closed','Outside trading hours']];
for(const [date,label,phase] of cases){const actual=ctx.sessionInfo(new Date(date));assert.equal(actual.label,label,date);assert.equal(actual.phase,phase,date)}console.log('Passed 12 WIB schedule-boundary checks.');
const marketsSource=fs.readFileSync('dist/markets.js','utf8');
vm.runInContext(marketsSource.slice(marketsSource.indexOf('function negoOnly('),marketsSource.indexOf('function makeTrade(')),ctx);
for(const [date,expected] of [
 ['2026-11-19T16:14:59+07:00',false],
 ['2026-11-19T16:15:00+07:00',true],
 ['2026-11-19T16:29:59+07:00',true],
 ['2026-11-19T16:30:00+07:00',false],
 ['2026-11-21T16:20:00+07:00',false]
])assert.equal(ctx.negoOnly(new Date(date)),expected,date);
console.log('Passed 5 negotiation-only tape boundary checks.');
