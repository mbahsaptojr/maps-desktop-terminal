const fs=require('node:fs'),path=require('node:path'),{randomBytes}=require('node:crypto');
const file=path.resolve(__dirname,'../.env.local');
if(fs.existsSync(file)){console.log('Local authentication configuration already exists.');process.exit(0)}
const password=process.env.MAPS_SETUP_PASSWORD;
if(!password){console.error('Set MAPS_SETUP_PASSWORD before running setup.');process.exit(1)}
fs.writeFileSync(file,`MAPS_LOGIN_USER=DEMO\nMAPS_LOGIN_PASSWORD=${JSON.stringify(password)}\nMAPS_SESSION_SECRET=${randomBytes(48).toString('base64url')}\n`,{flag:'wx',mode:0o600});
console.log('Created ignored local authentication configuration.');
