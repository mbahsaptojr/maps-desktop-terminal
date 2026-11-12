'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const [input,flag]=process.argv.slice(2);if(!input||flag&&flag!=='--dry-run'){console.error('Usage: node tools/import-yahoo-snapshot.cjs <normalized-firecrawl-snapshot.json> [--dry-run]');process.exit(1)}
try{
 const root=path.resolve(__dirname,'..'),text=fs.readFileSync(path.resolve(input),'utf8');if(Buffer.byteLength(text)>2_000_000)throw new Error('Snapshot is larger than 2 MB.');const snapshot=JSON.parse(text),ctx=vm.createContext({Intl,URL,Date});
 vm.runInContext(fs.readFileSync(path.join(root,'dist/market-data.js'),'utf8'),ctx);
 const expected=['BBCA','BBRI','BMRI','TLKM','ASII','ANTM','ICBP','GOTO','BBNI','BRIS','BBTN','UNVR','INDF','CPIN','JPFA','KLBF','MIKA','HEAL','AMMN','MDKA','INCO','PGAS','AKRA','ADRO','PTBA','ITMG','UNTR','SMGR','INTP','EXCL','ISAT','TOWR','TBIG','BUKA','EMTK','SCMA','ACES','MAPI','ERAA','BSDE'];
 const result=ctx.MAPSMarketData.validate(snapshot,expected);
 if(flag!=='--dry-run'){const out=path.join(root,'dist/market-snapshot.js'),temp=out+'.tmp';fs.writeFileSync(temp,'window.MAPS_YAHOO_SNAPSHOT = '+JSON.stringify(snapshot,null,2).replace(/</g,'\\u003c')+';\n');fs.renameSync(temp,out)}
 console.log(JSON.stringify({valid:true,quotes:result.quotes.length,source:result.source,retrievedAt:result.retrievedAt,written:flag!=='--dry-run'}));
}catch(error){console.error(error.message);process.exit(1)}
