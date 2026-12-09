const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
function boot(saved='[]'){
 const context=vm.createContext({window:{},document:{addEventListener(){}},localStorage:{getItem(){return saved}},URL});
 for(const file of ['dist/news-data.js','dist/news.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context);
 return {articles:context.window.MAPS_NEWS_ARTICLES,api:context.window.MAPSNews};
}
const {articles,api}=boot(),select=api.selectArticles,before=JSON.stringify(articles);
assert.equal(articles.length,30);assert.equal(new Set(articles.map(a=>a.id)).size,30);
assert.deepEqual([...new Set(articles.map(a=>a.category))],['Market','Company','Economy','Industry','Regulation']);
for(const article of articles){
 for(const key of ['id','title','summary','category','source','date'])assert(article[key]);
 assert(Number.isFinite(Date.parse(article.date)));assert(article.source.includes('Sample'));assert.equal(article.body.length,2);assert.equal(article.sourceUrl,null);
 assert(Array.isArray(article.relatedStocks));assert.equal(new Set(article.relatedStocks).size,article.relatedStocks.length);assert(article.relatedStocks.every(code=>/^[A-Z][A-Z0-9]{2,5}$/.test(code)));
 if(article.image){assert(article.image.startsWith('assets/news/'));assert(fs.existsSync('dist/'+article.image))}
}
let result=select({page:1});assert.equal(result.total,30);assert.equal(result.pages,3);assert.equal(result.rows.length,10);assert.equal(result.rows[0].id,'maps-demo-news-001');
for(let page=1;page<=3;page++){result=select({page});assert.equal(result.rows.length,10);for(let i=1;i<result.rows.length;i++)assert(Date.parse(result.rows[i-1].date)>=Date.parse(result.rows[i].date))}
assert.equal(select({page:99}).page,3);assert.equal(select({page:0}).page,1);
for(const category of ['Market','Company','Economy','Industry','Regulation'])assert.equal(select({category}).total,6);
assert.equal(select({query:'  IHSG  '}).rows[0].id,'maps-demo-news-001');assert.equal(select({query:'CUSTOMER VERIFICATION'}).rows[0].id,'maps-demo-news-002');
assert.equal(select({query:'credit monitoring'}).total,0,'Search uses title/summary, not article body');
assert(select({query:'BBCA'}).total>1);assert(select({query:'bbca'}).rows.every(article=>article.relatedStocks.includes('BBCA')),'Search includes related-stock tags');assert.deepEqual([...articles[0].relatedStocks],['BBCA','BBRI','BMRI']);assert(articles.some(article=>article.relatedStocks.length===0),'Market-wide stories do not invent issuer tags');
for(const code of ['BBCA','TLKM','BRPT']){
 const related=articles.filter(article=>article.relatedStocks.includes(code));
 assert.equal(select({code}).total,related.length);
 assert(select({code}).rows.every(article=>article.relatedStocks.includes(code)));
 assert(select({code,category:'Company'}).rows.every(article=>article.category==='Company'&&article.relatedStocks.includes(code)));
}
assert.equal(select({code:'BRPT',query:'BBCA'}).total,0,'Search cannot escape the issuer filter');
const saved=['maps-demo-news-001','maps-demo-news-002','maps-demo-news-006'];
assert.equal(select({savedOnly:true},saved).total,3);assert.equal(select({savedOnly:true,category:'Market',query:'bond'},saved).rows[0].id,'maps-demo-news-006');
assert.equal(select({savedOnly:true,category:'Economy'},saved).total,0);assert.equal(select({query:'no matching article',page:3}).page,1);
assert.equal(boot(JSON.stringify(saved)).api.selectArticles({savedOnly:true}).total,3);assert.equal(boot('{invalid').api.selectArticles({savedOnly:true}).total,0);assert.equal(boot('{}').api.selectArticles({savedOnly:true}).total,0);
for(const url of [null,'','/article','javascript:alert(1)','data:text/html,test'])assert.equal(api.validSourceUrl(url),null);
assert.equal(api.validSourceUrl('https://example.com/article'),'https://example.com/article');assert.equal(api.dateLabel(null),'Date unavailable');assert(api.dateLabel(articles[0].date).includes('WIB'));
assert.equal(JSON.stringify(articles),before,'Filtering and sorting do not mutate the fixture data');
console.log('Passed 30 fictional articles, stable IDs, categories/dates/local artwork, newest-first paging, title/summary search, combined saved filters, persisted/corrupt bookmarks and source URL validation.');
