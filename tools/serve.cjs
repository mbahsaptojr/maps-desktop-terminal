const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../dist'),envFile=path.resolve(__dirname,'../.env.local');
if(fs.existsSync(envFile))process.loadEnvFile(envFile);
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf','.pdf':'application/pdf'};
const policy=require('../server/prototype-auth.cjs');
require('./changelog.cjs').writeChangelog();
http.createServer(async(req,res)=>{
 try{
  const {authPolicy,privateHeaders}=policy;
  const origin=`http://${req.headers.host}`,url=new URL(req.url,origin);let body='';
  if(!['GET','HEAD'].includes(req.method)){for await(const chunk of req){body+=chunk;if(body.length>4096){res.writeHead(413);res.end();return}}}
  const request=new Request(url,{method:req.method,headers:req.headers,...(body?{body}:{})});
  const result=await authPolicy(request,{ip:req.socket.remoteAddress});
  if(result instanceof Response){res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()));return}
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});res.end();return}
  const pathname=result.kind==='login'?'/login.html':decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
  const file=path.resolve(root,'.'+pathname);
  if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return}
  fs.readFile(file,(error,data)=>{res.writeHead(error?404:200,{...privateHeaders,'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(req.method==='HEAD'?'':error?'Not found':data)});
 }catch{res.writeHead(400,{'Cache-Control':'no-store'});res.end('Invalid request')}
}).listen(Number(process.env.MAPS_PORT)||4173,'127.0.0.1',()=>console.log('MAPS protected preview: http://127.0.0.1:'+(process.env.MAPS_PORT||4173)));
