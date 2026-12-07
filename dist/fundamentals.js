'use strict';
(()=>{
 const cache=new Map(),pending=new Map(),errors=new Map(),missing=new Set();
 let index=null,indexError=null,indexPending=null;
 const widgetReports=new Map(),createReportView=()=>({statement:'income',frequency:'annual',scale:'millions',metricQuery:'',visual:false});
 const financialWidgets=new Map();
 const paths={income:'Laba rugi',balance:'Neraca',cashflow:'Arus kas'};
 const valid=code=>typeof code==='string'&&/^[A-Z][A-Z0-9]{2,5}$/.test(code);
 const num=v=>v===null||v===undefined||v===''||typeof v==='boolean'||!Number.isFinite(Number(v))?null:Number(v);
 const number=(v,d=2)=>num(v)===null?'—':Number(v).toLocaleString('en-US',{maximumFractionDigits:d});
 const percent=v=>num(v)===null?'—':number(Number(v)*100,2)+'%';
 const ratio=v=>num(v)===null?'—':number(v,2)+'×';
 const compact=v=>{const n=num(v);if(n===null)return '—';const a=Math.abs(n);return a>=1e12?number(n/1e12,2)+' T':a>=1e9?number(n/1e9,2)+' B':a>=1e6?number(n/1e6,2)+' M':number(n,2)};
 const label=key=>key.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/([A-Z])([A-Z][a-z])/g,'$1 $2');
 const sourceDate=value=>{if(!value)return 'Waktu tidak tersedia';const text=String(value),zoned=/(Z|[+-]\d{2}:?\d{2})$/.test(text),date=new Date(zoned?text:text.replace(' ','T')+'+07:00');return Number.isNaN(date.getTime())?esc(text):new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'medium',timeStyle:'short'}).format(date)+' WIB'};
 const safeUrl=url=>{try{const u=new URL(url);return ['https:','http:'].includes(u.protocol)?esc(u.href):null}catch{return null}};
 const link=(url,title)=>safeUrl(url)?`<a href="${safeUrl(url)}" target="_blank" rel="noopener noreferrer">${esc(title)}</a>`:esc(title);
 const empty=(title,text)=>`<div class="empty"><strong>${title}</strong><p>${text}</p></div>`;
 const source=(r,kind='fundamental')=>{const f=r.fundamental,p=r.profile;return kind==='fundamental'&&f?`${esc(f.sourceFile)} · ${esc(f.sheet)} baris ${f.row} · ${sourceDate(f.values['Diambil pada (WIB)'])}`:p?`STOCK-PROFILE.zip · ${sourceDate(p.RetrievedUTC)}`:'Sumber belum tersedia'};
 function changed(code){
  if(![...app.querySelectorAll('[data-fund-code]')].some(el=>el.dataset.fundCode===code))return;
  if(state.page!=='watchlist'){render();return}
  const tab=document.activeElement.closest('.sd-tabs > [data-sd-tab]');
  const tablist=tab?.parentElement.dataset.keepScroll;
  MAPSHub.rerender();
  if(tablist)app.querySelector(`[data-keep-scroll="${CSS.escape(tablist)}"] [data-value="${CSS.escape(tab.dataset.value)}"]`)?.focus({preventScroll:true});
 }
 function ensureIndex(){if(index||indexPending||indexError)return;indexPending=fetch('data/fundamentals/index.json').then(r=>{if(!r.ok)throw Error('Daftar emiten tidak dapat dimuat.');return r.json()}).then(data=>{if(data.schema!==1||!Array.isArray(data.companies))throw Error('Format daftar emiten tidak valid.');index=data}).catch(e=>{indexError=e.message}).finally(()=>{indexPending=null;changed('index')})}
 function ensure(code){if(!valid(code)||cache.has(code)||errors.has(code))return;if(pending.has(code))return pending.get(code);const request=fetch('data/fundamentals/'+code+'.json').then(r=>{if(r.status===404)missing.add(code);if(!r.ok)throw Error('Data '+code+' belum tersedia atau tidak dapat dimuat.');return r.json()}).then(data=>{if(data.code!==code||!data.reports)throw Error('Identitas data tidak sesuai saham yang dipilih.');cache.set(code,data)}).catch(e=>errors.set(code,e.message)).finally(()=>{pending.delete(code);changed(code)});pending.set(code,request);return request}
 function loading(code){ensure(code);return errors.has(code)?`<div class="empty" role="alert"><strong>${esc(errors.get(code))}</strong><button class="btn" data-fund-retry="${code}">Coba lagi</button></div>`:'<div class="empty" role="status">Memuat data fundamental…</div>'}
 function metrics(r){const v=r.fundamental?.values||{};return [['Kapitalisasi pasar',compact(v['Kapitalisasi Pasar (IDR)'])+' IDR','Kapitalisasi Pasar (IDR)'],['PER',ratio(v['PER (x)']),'PER (x)'],['PBV',ratio(v['PBV (x)']),'PBV (x)'],['ROE',percent(v['ROE (%)']),'ROE (%)'],['Dividend yield',percent(v['Dividend Yield (%)']),'Dividend Yield (%)'],['Debt / Equity',ratio(v['Debt / Equity (x)']),'Debt / Equity (x)'],['Pendapatan TTM',compact(v['Pendapatan TTM (IDR)'])+' IDR','Pendapatan TTM (IDR)'],['Laba bersih TTM',compact(v['Laba Bersih TTM (IDR)'])+' IDR','Laba Bersih TTM (IDR)'],['EPS TTM',number(v['EPS TTM (IDR)'],2)+' IDR/saham','EPS TTM (IDR)']]}
 function widget(code,id,view){
  if(!valid(code))return empty('Select a Stock','Pilih saham untuk melihat fundamental.');
  const options={keyOnly:true};
  financialWidgets.set(id,{view,options});
  return `<div class="fundamental-widget fund-research-widget" data-fund-code="${esc(code)}" data-financial-code="${esc(code)}" data-financial-widget="${esc(id)}"><div class="fund-widget-title"><h3>${uiText('Key Stats')} · ${esc(code)}</h3></div>${financialContent(code,view,options)}<div class="fund-widget-actions"><button class="btn" data-fund-report="${esc(code)}">${uiText('Financial Statements')} ${icon('arrow-up-right')}</button></div></div>`;
 }
 function overview(r){const summary=r.fundamental?`${keyStats(r)}<p class="fund-source">${source(r)} · ${link(r.fundamental.values.Sumber,'StockAnalysis')}</p>`:empty('Ringkasan fundamental belum tersedia','Lihat rasio atau laporan yang tersedia untuk emiten ini.');return summary}
 // Key Stats in compact rows, grouped like a broker terminal. The nine source metrics are clickable rows
 // (.fund-card, opening the raw value); the rest are calculated from the latest annual report (FY).
 function keyStats(r){const rep=k=>r.reports[k+'-annual'],at=(k,key,i=0)=>{const b=rep(k),row=b?.rows.find(x=>x.key===key);return row?num(row.values[i]):null},first=(k,...keys)=>{for(const key of keys){const x=at(k,key);if(x!==null)return x}return null},fy=rep('income')?.periods?.[0]?.slice(0,4),cur=rep('income')?.currency||'IDR',idr=cur==='IDR',v=r.fundamental?.values||{},m=r.market?.values||{},q=typeof stocks!=='undefined'?stocks.find(s=>s.code===r.code):null;
  const div=(a,b)=>a===null||b===null||b===0?null:a/b,pc=x=>x===null?'—':number(x*100,2)+'%',yoy=key=>{const a=at('income',key,0),b=at('income',key,1);return a===null||b===null||b===0?null:(a-b)/Math.abs(b)},money=x=>x===null?'—':compact(x)+(idr?'':' '+cur),rp=x=>x===null||x===undefined?'—':'Rp '+number(x,0),sgn=x=>x===null?'—':(x>0?'+':'')+pc(x),tone=x=>x===null?'':x>0?'up':x<0?'down':'';
  const src=key=>{const label=metrics(r).find(x=>x[2]===key);return {key,value:label?label[1]:'—'}};
  const mcap=num(v['Kapitalisasi Pasar (IDR)']),rev=first('income','TotalRevenue','OperatingRevenue'),ni=first('income','NetIncome','NetIncomeCommonStockholders'),eq=first('balance','CommonStockEquity','StockholdersEquity'),shares=first('balance','OrdinarySharesNumber','ShareIssued'),cash=first('balance','CashAndCashEquivalents','CashCashEquivalentsAndShortTermInvestments'),debt=at('balance','TotalDebt'),ebit=at('income','EBIT'),ocf=first('cashflow','OperatingCashFlow','CashFlowFromContinuingOperatingActivities','CashFlowsfromusedinOperatingActivitiesDirect'),fcf=at('cashflow','FreeCashFlow'),revTTM=num(v['Pendapatan TTM (IDR)']);
  const ev=idr&&mcap!==null&&debt!==null?mcap+debt-(cash||0):null,F=fy?' (FY'+fy+')':'';
  const groups=[
   ['Valuasi saat ini',[['Harga terakhir',q?rp(q.price):'—'],['Kapitalisasi pasar',src('Kapitalisasi Pasar (IDR)')],['Enterprise value'+F,ev===null?'—':compact(ev)],['PER (TTM)',src('PER (x)')],['Earnings yield (TTM)',num(v['PER (x)'])?pc(1/num(v['PER (x)'])):'—'],['Price to sales (TTM)',ratio(div(mcap,revTTM))],['PBV',src('PBV (x)')],['Price to cash flow'+F,idr?ratio(div(mcap,ocf)):'—'],['Price to free cash flow'+F,idr?ratio(div(mcap,fcf)):'—'],['EV / EBIT'+F,ratio(div(ev,ebit))],['Dividend yield',src('Dividend Yield (%)')],['Saham beredar'+F,shares===null?'—':compact(shares)]]],
   ['Per saham',[['EPS (TTM)',src('EPS TTM (IDR)')],['Pendapatan per saham (TTM)',idr&&div(revTTM,shares)!==null?rp(div(revTTM,shares)):'—'],['Kas per saham'+F,div(cash,shares)===null?'—':number(div(cash,shares),2)+(idr?'':' '+cur)],['Nilai buku per saham'+F,div(eq,shares)===null?'—':number(div(eq,shares),2)+(idr?'':' '+cur)]]],
   ['Profitabilitas'+F,[['Pendapatan (TTM)',src('Pendapatan TTM (IDR)')],['Laba bersih (TTM)',src('Laba Bersih TTM (IDR)')],['Gross margin',pc(div(at('income','GrossProfit'),rev))],['Operating margin',pc(div(at('income','OperatingIncome'),rev))],['EBITDA margin',pc(div(at('income','EBITDA'),rev))],['Net margin',pc(div(ni,rev))]]],
   ['Efektivitas manajemen',[['ROE (TTM)',src('ROE (%)')],['ROA'+F,pc(div(ni,at('balance','TotalAssets')))],['ROCE'+F,pc(div(ebit,at('balance','TotalAssets')===null||at('balance','CurrentLiabilities')===null?null:at('balance','TotalAssets')-at('balance','CurrentLiabilities')))]]],
   ['Pertumbuhan'+(fy?' (FY'+fy+' vs '+(fy-1)+')':''),[['Pendapatan YoY',sgn(yoy('TotalRevenue')),tone(yoy('TotalRevenue'))],['Laba bersih YoY',sgn(yoy('NetIncome')),tone(yoy('NetIncome'))],['EPS YoY',sgn(yoy('BasicEPS')),tone(yoy('BasicEPS'))]]],
   ['Solvabilitas'+F,[['Debt / Equity',src('Debt / Equity (x)')],['Current ratio',ratio(div(at('balance','CurrentAssets'),at('balance','CurrentLiabilities')))],['Total utang',money(debt)],['Utang bersih',money(at('balance','NetDebt'))],['Interest coverage',ratio(div(ebit,at('income','InterestExpense')))]]],
   ['Arus kas'+F,[['Arus kas operasi',money(ocf)],['Belanja modal',money(at('cashflow','CapitalExpenditure'))],['Free cash flow',money(fcf)]]],
   ['Harga',[['52W high',rp(m['52W High'])],['52W low',rp(m['52W Low'])],['Prev close',rp(m['Prev Close'])],['Volume',m.Volume==null?'—':compact(m.Volume)]]]];
  const row=([label,x,t])=>typeof x==='object'?`<button class="fund-card ks-row" data-fund-metric="${esc(x.key)}" data-fund-stock="${r.code}" title="Lihat nilai asli dan sumber"><span>${label} <i aria-hidden="true">ⓘ</i></span><strong>${x.value}</strong></button>`:x==='—'?'':`<div class="ks-row"><span>${label}</span><strong class="${t||''}">${x}</strong></div>`;
  return `<section class="fund-keystats" aria-label="Fundamental metrics"><div class="fund-keystats-head"><span class="tiny muted">${idr?'':'Laporan dalam '+esc(cur)+' · '}Harga acuan sumber Rp ${number(v['Harga (IDR)'],0)}</span></div><div class="fund-keystats-grid">${groups.map(([title,rows])=>[title,rows.map(row).join('')]).filter(([,h])=>h).map(([title,h])=>`<div class="fund-ks-group"><h4>${title}</h4>${h}</div>`).join('')}</div></section>`}
 function profile(r){const p=r.profile;if(!p)return empty('Profil belum tersedia','Sumber unggahan tidak menyertakan profil perusahaan ini.');return `<section class="fund-event"><div class="fund-event-head"><span class="fund-pill">Profil perusahaan</span><h3>${esc(p.longName||r.code)}</h3></div><p class="fund-business">${esc(p.longBusinessSummary||'Ringkasan usaha belum tersedia.')}</p><div class="fund-meta">${[['Sektor',p.sector],['Industri',p.industry],['Mata uang laporan',p.financialCurrency],['Mata uang harga',p.currency],['Karyawan',p.fullTimeEmployees?number(p.fullTimeEmployees,0):null],['Lokasi',[p.address1,p.address2,p.city,p.country].filter(Boolean).join(', ')],['Website',p.website]].map(([k,v])=>`<div><small>${k}</small><strong>${k==='Website'&&v?link(v,v):esc(v||'—')}</strong></div>`).join('')}</div><p class="fund-source">${source(r,'profile')} · ${link(p.Source,'Yahoo Finance')}</p></section><section class="panel fund-officers"><div class="panel-header"><h3>Manajemen</h3></div><div class="table-wrap"><table class="data"><thead><tr><th>Nama</th><th>Jabatan</th></tr></thead><tbody>${r.officers.map(o=>`<tr><td>${esc(o.Name)}</td><td>${esc(o.Title)}</td></tr>`).join('')}</tbody></table>${!r.officers.length?empty('Data manajemen belum tersedia','Tidak ada pengurus pada sumber unggahan.') :''}</div></section>`}
 function reportValue(value,unit,currency,scale){if(value===null)return '—';const n=num(value);if(n===null)return esc(value);const div=scale==='millions'&&unit===currency?1e6:1;return number(n/div,div===1?6:2)}
 function reportRows(r,b,reportView){const q=reportView.metricQuery.toLowerCase();const important=['TotalRevenue','NetIncome','TotalAssets','TotalLiabilitiesNetMinorityInterest','StockholdersEquity','OperatingCashFlow','InvestingCashFlow','FinancingCashFlow','FreeCashFlow'];const rank=key=>important.includes(key)?important.indexOf(key):-1;return [...b.rows].sort((a,b)=>{const x=rank(a.key),y=rank(b.key);return (x<0?99:x)-(y<0?99:y)||a.key.localeCompare(b.key)}).filter(row=>(row.key+' '+label(row.key)).toLowerCase().includes(q)).map(row=>`<tr><td><button class="fund-metric-row" data-report-metric="${esc(row.key)}">${esc(label(row.key))}</button><small>${esc(row.unit||'Unit tidak tersedia')}</small></td>${row.values.map((v,i)=>`<td><button data-report-value="${esc(row.key)}" data-period-index="${i}" title="${v===null?(row.nulls.includes(i)?'Null pada sumber':'Pos/periode tidak tersedia'):esc(v)+' '+esc(row.unit||'')}">${reportValue(v,row.unit,b.currency,reportView.scale)}</button></td>`).join('')}</tr>`).join('')}
 function availability(r,reportView){return r.availability.find(a=>a.Statement.toLowerCase().includes(reportView.statement==='cashflow'?'cash':reportView.statement)&&a.Frequency===reportView.frequency)}
 function reports(r,reportView,widgetId){
  const statementChoices=`<div class="fund-filters" role="group" aria-label="${uiText('Statement')}">${[...Object.entries(paths),['key',uiText('Key Stats')]].map(([key,name])=>`<button class="${reportView.statement===key?'active':''}" data-report-kind="${key}">${name.replace(/\b(rugi|kas)\b/g,w=>w[0].toUpperCase()+w.slice(1))}</button>`).join('')}</div>`;
  if(reportView.statement==='key'){
   const options={keyOnly:true};
   const view=reportView.keyStatsView||=MAPSFinancialStatements.createView();
   financialWidgets.set(widgetId,{view,options});
   return `<div class="fund-filterbar">${statementChoices}</div><div data-financial-code="${esc(r.code)}" data-financial-widget="${esc(widgetId)}">${financialContent(r.code,view,options)}</div>`;
  }
  const id=widgetId?'report-'+widgetId:'report',rowsId=widgetId?id+'-rows':'fund-report-rows';const b=r.reports[reportView.statement+'-'+reportView.frequency],a=availability(r,reportView);const canVisual=reportView.statement!=='balance',visual=canVisual&&reportView.visual;return `<div class="fund-filterbar">${statementChoices}<div class="fund-filters" role="group" aria-label="Frekuensi laporan">${[['annual','Tahunan'],['quarterly','Kuartalan']].map(([key,name])=>`<button class="${reportView.frequency===key?'active':''}" data-report-frequency="${key}">${name}</button>`).join('')}</div>${canVisual?`<button class="btn small ${visual?'active':''}" type="button" data-report-visual aria-pressed="${Boolean(visual)}">${uiText('Visual')}</button>`:''}</div>${visual?MAPSFinancialStatements.latestStatementVisual(r,reportView.statement,reportView.frequency):b&&b.rows.some(row=>row.values.some(v=>v!==null))?`<section class="fund-event"><div class="fund-event-head"><span class="fund-pill">${reportView.frequency==='annual'?'Tahunan':'Kuartalan'}</span><h3>${paths[reportView.statement]}</h3><span>${esc(b.currency||'Mata uang tidak tersedia')}</span></div><div class="fund-report-tools"><div class="form-field"><label for="${id}-search">Cari pos laporan</label><input id="${id}-search" data-statement-search type="search" value="${esc(reportView.metricQuery)}" placeholder="${widgetId?'Cari pos laporan (Contoh: Revenue, Assets)':'Contoh: Revenue, Assets'}"></div><div class="form-field"><label for="${id}-scale">Tampilan moneter</label><select id="${id}-scale" data-statement-scale><option value="millions" ${reportView.scale==='millions'?'selected':''}>Juta ${esc(b.currency||'')}</option><option value="original" ${reportView.scale==='original'?'selected':''}>Satuan asli</option></select></div></div><p class="tiny muted">Tanggal akhir periode sesuai sumber. Satuan saham, per saham dan rasio tetap dalam satuan asli. Klik nilai untuk rincian.</p><div class="table-wrap fund-report-table"><table class="data"><thead><tr><th>Pos / unit</th>${b.periods.map(p=>`<th>${esc(p)}</th>`).join('')}</tr></thead><tbody id="${rowsId}">${reportRows(r,b,reportView)}</tbody></table></div><p class="fund-source">STOCK-PROFILE.zip · ${esc(b.sourceFile||'')} · ${sourceDate(b.retrieved)} · ${link(b.source,'Yahoo Finance')}</p></section>`:empty('Laporan '+paths[reportView.statement].toLowerCase()+' '+(reportView.frequency==='annual'?'tahunan':'kuartalan')+' belum tersedia',a?esc(a.PageCheckStatus==='UNCONFIRMED'?'Pengambilan/verifikasi sumber belum selesai.':a.PageEvidence||a.Status):'Tidak ada data laporan pada unggahan.')}${!widgetId&&r.ttmWeb.length?`<section class="fund-event"><h3>TTM dari tampilan web</h3><p class="tiny muted">Nilai dibulatkan persis tampilan sumber; bukan laporan tahunan/kuartalan.</p><div class="fund-meta">${r.ttmWeb.map(t=>`<div><small>${esc(t.YahooMetricLabel)}</small><strong>${esc(t.YahooDisplayedValue)} ${esc(t.FinancialCurrency)}</strong></div>`).join('')}</div></section>`:''}`}

 function analystPanel(code){
  return `<section class="panel panel-pad analyst-recommendations"><h3>Analyst Recommendations · ${esc(code)}</h3><p>Mirae Asset Research</p><p class="muted">Coverage, rating, target price and report date are unavailable in the connected data.</p></section>`;
 }
 function openResearch(code,tab='Fundamental'){if(valid(code))window.MAPSStockDetail?.openSection(code,tab)}
 function metricDetail(code,key){const r=cache.get(code),v=r?.fundamental?.values;if(!v)return;const raw=v[key];modal(key,`<span class="fund-pill">${code}</span><div class="modal-details">${detailLine('Nilai asli sumber',raw===null||raw===undefined?'—':esc(raw))}${detailLine('Tampilan',esc(metrics(r).find(m=>m[2]===key)?.[1]||'—'))}</div><p class="fund-source">${source(r)} · ${link(v.Sumber,'Lihat sumber')}</p>${key.includes('(%)')?'<p>Nilai pada file berupa rasio pecahan. Persentase = nilai asli × 100.</p>':''}`,btn('Tutup','close',''))}
 function reportContext(target){
  const root=target.closest('[data-report-widget]');
  const widget=root&&widgetReports.get(root.dataset.reportWidget);
  return widget?{...widget,root,widget:true}:null;
 }
 function reportChanged(context,redraw=true){if(context.widget)window.MAPSWidgets?.reportChanged(redraw);else if(redraw)render()}
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,context=reportContext(b),reportView=context?.view;if(d.fundAnalyst)openResearch(d.fundAnalyst,'Analyst Recommendations');else if(d.fundReport)openResearch(d.fundReport,'Laporan keuangan');else if(d.reportKind&&context){reportView.statement=d.reportKind;reportView.metricQuery='';reportChanged(context)}else if(d.reportVisual!==undefined&&context){reportView.visual=!reportView.visual;reportChanged(context);app.querySelector(`[data-report-widget="${CSS.escape(context.root.dataset.reportWidget)}"] [data-report-visual]`)?.focus({preventScroll:true})}else if(d.reportFrequency&&context){reportView.frequency=d.reportFrequency;reportView.metricQuery='';reportChanged(context)}else if(d.fundRetry){errors.delete(d.fundRetry);render()}else if(d.fundIndexRetry!==undefined){indexError=null;ensureIndex();render()}else if(d.fundMetric)metricDetail(d.fundStock,d.fundMetric);else if(context&&(d.reportValue||d.reportMetric)){const r=cache.get(context.code),b=r?.reports[reportView.statement+'-'+reportView.frequency],row=b?.rows.find(row=>row.key===(d.reportValue||d.reportMetric));if(!row)return;const i=Number(d.periodIndex||0),value=row.values[i];modal(label(row.key),`<span class="fund-pill">${r.code}</span><div class="modal-details">${detailLine('Periode',esc(b.periods[i]))}${detailLine('Nilai asli',value===null?'—':esc(value))}${detailLine('Unit',esc(row.unit||'Tidak tersedia'))}${detailLine('Status',value!==null?'Nilai numerik dari sumber':row.nulls.includes(i)?'Null dikembalikan Yahoo; bukan nol':'Pos/periode tidak tersedia')}</div><p class="fund-source">${esc(b.sourceFile||'')} · ${link(b.source,'Yahoo Finance')}</p>`,btn('Tutup','close',''))}});
 document.addEventListener('input',e=>{if(e.target.hasAttribute('data-statement-search')){const context=reportContext(e.target),v=context.view;v.metricQuery=e.target.value;const r=cache.get(context.code),b=r.reports[v.statement+'-'+v.frequency];context.root.querySelector('.fund-report-table tbody').innerHTML=reportRows(r,b,v);reportChanged(context,false)}});
 document.addEventListener('change',e=>{if(e.target.hasAttribute('data-statement-scale')){const context=reportContext(e.target);context.view.scale=e.target.value;reportChanged(context)}});
 function statementWidget(code,id,reportView=createReportView()){
  widgetReports.set(id,{code,view:reportView});const r=cache.get(code);
  return `<div class="fundamental-widget fund-statement-widget" data-fund-code="${code}" data-report-widget="${id}">${r?`<div class="fund-statement-heading"><h3>Laporan Keuangan · ${code}</h3><p class="tiny muted">Tahunan dan kuartalan dari unggahan Yahoo Finance.</p></div>${reports(r,reportView,id)}`:loading(code)}</div>`;
 }

 function financialContent(code,financialView,options={}){
  const record=cache.get(code);
  if(!record)return loading(code);
  const comparing=!options.statementsOnly&&(options.comparisonOnly||financialView.compare);
  const peerCode=comparing&&financialView.peer!==code?financialView.peer:'';
  if(comparing)ensureIndex();
  return MAPSFinancialStatements.panel(record,{...financialView,peer:peerCode},cache.get(peerCode),index?.companies||[],
   peerCode&&!cache.has(peerCode)?`<div data-fund-code="${esc(peerCode)}">${loading(peerCode)}</div>`:'',
   comparing&&!index?`<div data-fund-code="index">${indexError?`<div role="alert">${esc(indexError)} <button class="btn" data-fund-index-retry>Coba lagi</button></div>`:'<div class="empty" role="status">Loading issuers…</div>'}</div>`:'',
   {...options,overview});
 }

 function financialPanel(code,financialView,widgetId){
  const options=widgetId?{comparisonOnly:true}:{statementsOnly:true};
  if(widgetId)financialWidgets.set(widgetId,{view:financialView,options});
  const widgetLabel=widgetId?`<h3 class="financial-comparison-title">${uiText('Compare Financial Statements')}</h3>`:'';
  return `<div class="financial-panel" data-fund-code="${esc(code)}" data-financial-code="${esc(code)}" ${widgetId?`data-financial-widget="${esc(widgetId)}"`:''}>${widgetLabel}${financialContent(code,financialView,options)}</div>`;
 }

 function financialContext(target){
  const root=target.closest('[data-financial-code]');
  if(!root)return null;
  const widgetId=root.dataset.financialWidget;
  return {root,widgetId,code:root.dataset.financialCode,...(widgetId?financialWidgets.get(widgetId):{view:window.MAPSStockDetail?.reportViewFor(root),options:{statementsOnly:true}})};
 }

 function updateFinancial(context,control,action){
  const financialView=context.view;
  if(!financialView)return;
  const {financialField,financialMode,financialRow,financialCompare}=control.dataset;
  if(action==='input'){
   if(financialField!=='query')return;
   financialView.query=control.value;
   const range=document.createRange();
   range.selectNodeContents(context.root);
   const replacement=range.createContextualFragment(financialContent(context.code,financialView,context.options));
   const body=context.root.querySelector('[data-financial-body]');
   const next=replacement.querySelector('[data-financial-body]');
   if(body&&next)body.replaceChildren(...next.childNodes);
   if(context.widgetId)window.MAPSWidgets?.reportChanged(false);
   return;
  }
  if(action==='change'){
   if(!financialField||financialField==='query')return;
   financialView[financialField]=control.value;
   if(financialField==='kind')financialView.expanded=[];
  }else if(financialRow){
   const expanded=financialView.expanded;
   financialView.expanded=expanded.includes(financialRow)?expanded.filter(key=>key!==financialRow):[...expanded,financialRow];
  }else if(financialMode)financialView.mode=financialMode;
  else if(financialCompare){
   financialView.compare=financialCompare==='compare';
   if(financialView.compare&&financialView.kind==='key')financialView.kind='income';
  }
  else return;
  const detailKey=context.root.closest('.sd-detail-content')?.dataset.keepScroll;
  if(context.widgetId)window.MAPSWidgets?.reportChanged(true);
  else if(detailKey)MAPSHub.rerender();
  else render();
  const attr=financialRow?'row':financialMode?'mode':financialCompare?'compare':'field';
  const value=financialRow||financialMode||financialCompare||financialField;
  const root=app.querySelector(context.widgetId?`[data-financial-widget="${CSS.escape(context.widgetId)}"]`:`[data-keep-scroll="${CSS.escape(detailKey||'')}"] [data-financial-code]`);
  root?.querySelector(`[data-financial-${attr}="${CSS.escape(value)}"]`)?.focus({preventScroll:true});
 }

 for(const event of ['click','change','input']){
  document.addEventListener(event,e=>{
   const target=e.target.closest('[data-financial-field],[data-financial-mode],[data-financial-row],[data-financial-compare]');
   const context=target&&financialContext(target);
   if(context)updateFinancial(context,target,event);
  });
 }
 document.addEventListener('keydown',e=>{
  const tab=e.target.closest('[role="tab"][data-financial-compare]');
  if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  const tabs=[...tab.parentElement.querySelectorAll('[role="tab"]')];
  const index=tabs.indexOf(tab);
  const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
  e.preventDefault();
  tabs[next].click();
 });

 function detail(code,tab,reportView){if(tab==='Financial')return financialPanel(code,reportView);ensure(code);const r=cache.get(code);if(!r)return loading(code);if(tab==='Profile')return profile(r);return overview(r)}
 window.MAPSFundamentals={detail,analystPanel,widget,statementWidget,createReportView,openResearch,financialPanel,ensure,get:code=>cache.get(code),status:code=>pending.has(code)?'loading':missing.has(code)?'missing':errors.has(code)?'error':null,format:{number,percent,ratio,reportValue}};
})();
