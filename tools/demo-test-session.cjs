// Feature suites authenticate against the same server gate as the browser UI.
const {chromium}=require('playwright'),authenticate=require('./auth-test-session.cjs');
const launch=chromium.launch.bind(chromium);
chromium.launch=async options=>{
 const browser=await launch(options),newContext=browser.newContext.bind(browser);
 browser.newContext=async options=>{const context=await newContext(options);await authenticate(context);return context};
 browser.newPage=async options=>{const context=await browser.newContext(options);return context.newPage()};
 return browser;
};
