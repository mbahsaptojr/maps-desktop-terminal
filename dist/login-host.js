// Public login host; application scripts and data are served only after authentication.
const app=document.getElementById('app');
let loginSaved={};try{loginSaved=JSON.parse(localStorage.getItem('maps-studio-v1')||'{}')}catch{}
window.MAPS_LOGIN_HOST=true;
const state={page:'trading',theme:loginSaved.theme==='light'?'light':'dark'};
function icon(name){return `<i data-lucide="${name}" aria-hidden="true"></i>`}
function icons(){window.lucide?.createIcons()}
function persist(){try{const saved=JSON.parse(localStorage.getItem('maps-studio-v1')||'{}');localStorage.setItem('maps-studio-v1',JSON.stringify({...saved,theme:state.theme}))}catch{}}
function closeModal(){}
function toast(message){const el=document.getElementById('toast');el.textContent=message;el.classList.add('show')}
function render(){}
window.MAPSTradingView={afterRender(){}};
window.MAPSGuide={snapshot(){},open(){location.replace('/#learning')},restoreView(){location.replace('/#learning')}};
window.MAPSStockDetail={open(){let target=location.hash&&location.hash!=='#login'?'/'+location.search+location.hash:history.state?.mapsLoginReturn||(location.pathname==='/changelog.html'?'/changelog.html':'/');const url=new URL(target,location.origin);if(url.origin!==location.origin||url.hash==='#login')target='/';history.replaceState(null,'',target);location.reload()}};
