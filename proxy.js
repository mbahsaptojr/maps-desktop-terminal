'use strict';
const {next,rewrite,ipAddress} = require('@vercel/functions');
const {authPolicy,privateHeaders} = require('./server/prototype-auth.cjs');

module.exports = async function proxy(request) {
  const result=await authPolicy(request,{ip:ipAddress(request)||'unknown'});
  if(result instanceof Response)return result;
  if(result.kind==='login')return rewrite(new URL('/login.html',request.url),{headers:privateHeaders});
  return next({headers:privateHeaders});
};
