const fs=require('node:fs'),path=require('node:path');
const env=path.resolve(__dirname,'../.env.local');if(fs.existsSync(env))process.loadEnvFile(env);
module.exports=async function authenticate(target,base=process.env.MAPS_TEST_URL||'http://127.0.0.1:4173'){
 const response=await target.request.post(base+'/api/auth/login',{headers:{Origin:base},data:{userId:process.env.MAPS_LOGIN_USER||'DEMO',password:process.env.MAPS_LOGIN_PASSWORD}});
 if(!response.ok())throw Error('Test login failed: '+response.status());
};
