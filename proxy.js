import {next,rewrite,ipAddress} from '@vercel/functions';
import {authPolicy,privateHeaders} from './server/prototype-auth.mjs';

export default async function proxy(request) {
  const result=await authPolicy(request,{ip:ipAddress(request)||'unknown'});
  if(result instanceof Response)return result;
  if(result.kind==='login')return rewrite(new URL('/login.html',request.url),{headers:privateHeaders});
  return next({headers:privateHeaders});
}
