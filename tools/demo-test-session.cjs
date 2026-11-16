// Existing feature suites use a demo-signed-in context; login has its own fresh-session suite.
const {chromium}=require('playwright');
const launch=chromium.launch.bind(chromium);
chromium.launch=async options=>{
 const browser=await launch(options),newContext=browser.newContext.bind(browser);
 browser.newContext=async options=>{
  const context=await newContext(options);
  await context.addInitScript(()=>sessionStorage.setItem('maps-demo-login-v1','1'));
  return context;
 };
 return browser;
};
