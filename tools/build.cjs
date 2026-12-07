const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
for(const file of ['proxy.js','server/prototype-auth.cjs','dist/login-host.js','dist/demo-login.js','dist/keyboard.js','dist/settings.js']){
 const check=spawnSync(process.execPath,['--check',file],{stdio:'inherit'});if(check.status!==0)process.exit(check.status||1);
}
require('./build-stock-comparison.cjs');
const config=JSON.parse(fs.readFileSync('vercel.json','utf8'));
if(config.proxy?.entrypoint!=='proxy.js')throw Error('Authentication gate must run before static files');
const client=fs.readFileSync('dist/demo-login.js','utf8');
if(/demoAccount|data-login-fill|data-demo-login[ >]/.test(client)||(process.env.MAPS_LOGIN_PASSWORD&&client.includes(process.env.MAPS_LOGIN_PASSWORD)))throw Error('Public login must not include credentials or an alternate sign-in bypass');
const html=fs.readFileSync('dist/login.html','utf8');
if(/src="(?:app|market-universe|fundamentals|widgets)\.js/.test(html))throw Error('Public login must not load private application scripts');
for(const match of html.matchAll(/(?:src|href)="\/(?!api\/)([^"#]+)"/g))if(!fs.existsSync(path.join('dist',match[1])))throw Error('Missing login asset: '+match[1]);
import('../proxy.js').then(()=>{
 require('./changelog.cjs').writeChangelog();
 console.log('Built static application and validated the server authentication entrypoint.');
}).catch(error=>{console.error(error.message);process.exitCode=1});
