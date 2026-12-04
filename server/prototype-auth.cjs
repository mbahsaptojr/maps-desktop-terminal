'use strict';
const {createHash, createHmac, randomBytes, timingSafeEqual} = require('node:crypto');

const {defaultFees} = require('../dist/demo-trading.js');

function orderFees(env) {
  return Object.fromEntries(Object.entries(defaultFees).map(([side, fallback]) => {
    const value = env['MAPS_DEMO_' + side.toUpperCase() + '_FEE_RATE'];
    const rate = value?.trim() ? Number(value) : NaN;
    return [side, Number.isFinite(rate) && rate >= 0 && rate < 1 ? rate : fallback];
  }));
}

const COOKIE = 'maps_prototype_session';
const lifetime = 8 * 60 * 60, failures = new Map();
const privateHeaders = {'Cache-Control':'private, no-store, max-age=0','CDN-Cache-Control':'no-store','Vercel-CDN-Cache-Control':'no-store',Vary:'Cookie','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Robots-Tag':'noindex, nofollow, noarchive'};
const publicFiles = new Set(['/login.html','/login-host.js','/demo-login.js','/demo-login.css','/login-globe.js','/styles.css','/assets/lucide.min.js','/assets/maps-logo.png','/assets/Spoqa-Regular.ttf','/assets/Spoqa-Medium.ttf','/assets/Spoqa-Bold.ttf']);
const equal = (a,b) => timingSafeEqual(createHash('sha256').update(String(a)).digest(),createHash('sha256').update(String(b)).digest());
const configured = env => !!env.MAPS_LOGIN_PASSWORD && typeof env.MAPS_SESSION_SECRET === 'string' && env.MAPS_SESSION_SECRET.length >= 32;
const signature = (payload,env) => createHmac('sha256',env.MAPS_SESSION_SECRET).update(payload).digest('base64url');
const cookie = (value,request,age=lifetime) => `${COOKIE}=${value}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Strict${new URL(request.url).protocol==='https:'?'; Secure':''}`;
const json = (value,status=200,headers={}) => Response.json(value,{status,headers:{...privateHeaders,...headers}});

function validSession(request,env=process.env,now=Date.now()) {
  if (!configured(env)) return false;
  const raw=(request.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
  if (!raw || raw.length>1024) return false;
  const [payload,sig,...extra]=raw.split('.');
  if (!payload || !sig || extra.length || !equal(sig,signature(payload,env))) return false;
  try {
    const value=JSON.parse(Buffer.from(payload,'base64url').toString());
    return value.user===(env.MAPS_LOGIN_USER||'DEMO') && Number.isFinite(value.exp) && value.exp>now && value.exp<=now+lifetime*1000 && typeof value.nonce==='string';
  } catch { return false; }
}

// The same gate runs before static files on Vercel and on the local preview server.
async function authPolicy(request,{env=process.env,now=Date.now(),ip='unknown'}={}) {
  const url=new URL(request.url),path=url.pathname,authenticated=validSession(request,env,now);
  if (path==='/api/auth/bootstrap.js') {
    const fees=authenticated?`window.MAPS_ORDER_FEES=Object.freeze(${JSON.stringify(orderFees(env))});`:'';
    return new Response(`window.MAPS_AUTHENTICATED=${authenticated};${fees}`,{headers:{...privateHeaders,'Content-Type':'text/javascript; charset=utf-8'}});
  }
  if (path==='/api/auth/session') return request.method==='GET'?json({authenticated}):json({error:'Method not allowed'},405,{Allow:'GET'});
  if (path==='/api/auth/login' || path==='/api/auth/logout') {
    if (request.method!=='POST') return json({error:'Method not allowed'},405,{Allow:'POST'});
    if (request.headers.get('origin')!==url.origin || !request.headers.get('content-type')?.startsWith('application/json')) return json({error:'Request not allowed'},403);
    if (path.endsWith('/logout')) return json({authenticated:false},200,{'Set-Cookie':cookie('',request,0)});
    if (!configured(env)) return json({error:'Sign-in is not configured yet. Please contact the administrator.'},503);
    const bucket=failures.get(ip);
    if (bucket && bucket.until>now && bucket.count>=10) return json({error:'Too many attempts. Please try again later.'},429,{'Retry-After':String(Math.ceil((bucket.until-now)/1000))});
    let input;
    try {const body=await request.text();if(body.length>2048)throw Error();input=JSON.parse(body);} catch {return json({error:'Invalid sign-in request'},400);}
    const user=typeof input?.userId==='string'?input.userId.trim():'',password=typeof input?.password==='string'?input.password:'';
    if (!equal(user,env.MAPS_LOGIN_USER||'DEMO') || !equal(password,env.MAPS_LOGIN_PASSWORD)) {
      if(failures.size>10000)for(const [key,item] of failures)if(item.until<=now)failures.delete(key);
      failures.set(ip,{count:bucket?.until>now?bucket.count+1:1,until:bucket?.until>now?bucket.until:now+10*60*1000});
      return json({error:'User ID or password is incorrect.'},401);
    }
    failures.delete(ip);
    const payload=Buffer.from(JSON.stringify({user,exp:now+lifetime*1000,nonce:randomBytes(16).toString('hex')})).toString('base64url');
    return json({authenticated:true},200,{'Set-Cookie':cookie(payload+'.'+signature(payload,env),request)});
  }
  if (path.startsWith('/api/auth/')) return json({error:'Not found'},404);
  if (publicFiles.has(path)) return {kind:'public'};
  if (authenticated) return {kind:'private'};
  if (path==='/' || path==='/index.html' || request.headers.get('accept')?.includes('text/html')) return {kind:'login'};
  return json({error:'Sign-in required'},401);
}

module.exports = { COOKIE, privateHeaders, publicFiles, validSession, authPolicy };
