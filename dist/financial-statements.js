'use strict';
(() => {
 const names={income:'Income Statement',balance:'Balance Sheet',cashflow:'Cash Flow',key:'Key Stats',ratios:'Ratios'};
 const layouts={
  income:[
   ['TotalRevenue','Revenue',[
    ['InterestIncome','Interest Income',[['NetInterestIncome','Net Interest Income'],['InterestExpense','Interest Expense']]],
    ['OperatingRevenue','Operating Revenue',[['GainOnSaleOfSecurity','Gain on Sale of Securities'],['OtherRevenue','Other Revenue']]]
   ]],
   ['CostOfRevenue','Cost of Revenue'],['GrossProfit','Gross Profit'],
   ['SellingAndMarketingExpense','Selling Expenses'],
   ['GeneralAndAdministrativeExpense','General & Administrative Expenses',[
    ['SalariesAndWages','Salaries and Wages'],['RentAndLandingFees','Rent and Facilities']
   ]],
   ['OperatingIncome','Operating Profit'],['OperatingExpense','Operating Expenses',[
    ['ResearchAndDevelopment','Research and Development'],['OtherOperatingExpenses','Other Operating Expenses']
   ]],
   ['EBITDA','EBITDA'],['PretaxIncome','Earnings Before Tax'],['TaxProvision','Tax Expenses'],
   ['NetIncome','Net Profit'],['MinorityInterests','Minority Interest'],
   ['NetIncomeCommonStockholders','Net Profit Attributed to Owners'],['BasicEPS','EPS']
  ],
  balance:[
   ['TotalAssets','Assets',[
    ['CurrentAssets','Current Assets',[
     ['CashAndCashEquivalents','Cash and Cash Equivalents'],['CashFinancial','Cash'],
     ['Receivables','Receivables'],['Inventory','Inventory'],['PrepaidAssets','Prepaid Assets']
    ]],
    ['TotalNonCurrentAssets','Non-current Assets',[
     ['InvestmentsAndAdvances','Investments and Advances'],['NetPPE','Property, Plant and Equipment'],
     ['GoodwillAndOtherIntangibleAssets','Goodwill and Intangibles'],['NetLoan','Net Loans']
    ]]
   ]],
   ['TotalLiabilitiesNetMinorityInterest','Liabilities',[
    ['CurrentLiabilities','Current Liabilities',[['AccountsPayable','Accounts Payable'],['CurrentDebt','Current Debt'],['TotalTaxPayable','Tax Payable']]],
    ['TotalNonCurrentLiabilitiesNetMinorityInterest','Non-current Liabilities',[['LongTermDebtAndCapitalLeaseObligation','Long-term Debt and Lease Obligations'],['TotalDebt','Total Debt']]]
   ]],
   ['StockholdersEquity','Equity',[
    ['CapitalStock','Capital Stock'],['AdditionalPaidInCapital','Additional Paid-in Capital'],
    ['RetainedEarnings','Retained Earnings'],['MinorityInterest','Minority Interest']
   ]]
  ],
  cashflow:[
   ['OperatingCashFlow','Cash Flow from Operating Activities',[
    ['NetIncomeFromContinuingOperations','Net Income from Continuing Operations'],
    ['DepreciationAndAmortization','Depreciation and Amortization'],
    ['ChangeInWorkingCapital','Change in Working Capital',[
     ['ChangeInInventory','Change in Inventory'],['ChangeInReceivables','Change in Receivables'],['ChangeInPayablesAndAccruedExpense','Change in Payables']
    ]],
    ['OtherCashReceiptsfromOperatingActivities','Other Cash Receipts'],['OtherCashPaymentsfromOperatingActivities','Other Cash Payments']
   ]],
   ['InvestingCashFlow','Cash Flow from Investing Activities',[
    ['CapitalExpenditure','Capital Expenditure'],['NetPPEPurchaseAndSale','Net Purchase and Sale of Property and Equipment'],
    ['NetInvestmentPurchaseAndSale','Net Purchase and Sale of Investments']
   ]],
   ['FinancingCashFlow','Cash Flow from Financing Activities',[
    ['NetIssuancePaymentsOfDebt','Net Debt Issuance'],['CashDividendsPaid','Cash Dividends Paid'],
    ['NetCommonStockIssuance','Net Common Stock Issuance']
   ]],
   ['ChangesInCash','Net Change in Cash'],['BeginningCashPosition','Beginning Cash Balance'],
   ['EndCashPosition','Ending Cash Balance'],['FreeCashFlow','Free Cash Flow']
  ]
 };
 const createView=()=>({kind:'income',mode:'quarterly',year:'',compare:false,peer:'',period:'',expanded:[],query:'',unit:'billions'});
 const shortDate=period=>String(period).slice(0,10);
 const quarter=period=>Math.ceil(Number(String(period).slice(5,7))/3);
 const numeric=value=>(typeof value==='number'||typeof value==='string'&&value.trim())&&Number.isFinite(Number(value))?Number(value):null;
 const divide=(a,b)=>a!==null&&b? a/b : null;
 const format=(value,digits=2)=>value===null?'—':value.toLocaleString('en-US',{maximumFractionDigits:digits});
 const label=key=>key.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/([A-Z])([A-Z][a-z])/g,'$1 $2');
 const actualStatement=kind=>kind==='key'||kind==='ratios'?'income':kind;
 const report=(record,kind,frequency)=>record?.reports[actualStatement(kind)+'-'+frequency];
 const amount=(record,kind,frequency,key,index)=>numeric(report(record,kind,frequency)?.rows.find(row=>row.key===key)?.values[index]);
 const option=(value,text,current)=>`<option value="${esc(value)}" ${String(value)===String(current)?'selected':''}>${esc(uiText(text))}</option>`;
 const selector=(field,title,options)=>`<label>${uiText(title)}<select data-financial-field="${field}" aria-label="${uiText(title)}">${options}</select></label>`;
 const empty=(title,body='')=>`<div class="empty"><strong>${uiText(title)}</strong>${body?`<p>${uiText(body)}</p>`:''}</div>`;

 function columns(record,kind,year,mode){
  const quarterly=report(record,kind,'quarterly'),annual=report(record,kind,'annual');
  const periods=new Map();
  (quarterly?.periods||[]).forEach((period,index)=>{
   if(period.slice(0,4)===year)periods.set(quarter(period),{date:shortDate(period),index});
  });
  const yearly=annual?.periods.findIndex(period=>period.slice(0,4)===year)??-1;
  const choices=new Map(periods);
  if(mode==='cumulative'&&yearly>=0){
   const period=annual.periods[yearly];
   choices.set(quarter(period),{date:shortDate(period),annualIndex:yearly});
  }
  return [...choices].sort(([a],[b])=>b-a).map(([q,entry])=>({
   ...entry,q,label:mode==='cumulative'?q*3+'M':'Q'+q,
   quarters:Array.from({length:q},(_,i)=>periods.get(i+1)?.index)
  }));
 }

 function statementValue(row,annualRow,column,mode){
  if(!column)return null;
  if(mode==='quarterly')return numeric(row?.values[column.index]);
  if(column.annualIndex!==undefined)return numeric(annualRow?.values[column.annualIndex]);
  const unit=row?.unit||'';
  if(column.q>1&&(unit==='shares'||/per share|ratio|percent|\/share/i.test(unit)||/EPS|AverageShares|TaxRate|CashPosition/i.test(row?.key||'')))return null;
  const values=column.quarters.map(index=>numeric(row?.values[index]));
  return values.some(value=>value===null)?null:values.reduce((sum,value)=>sum+value,0);
 }

 function metricTree(kind,keys){
  const used=new Set();
  const visit=([key,name,descendants=[]])=>{
   const children=descendants.map(visit).filter(Boolean);
   if(!keys.has(key)&&!children.length)return null;
   used.add(key);
   return {key,name,children};
  };
  const rows=layouts[kind].map(visit).filter(Boolean);
  const other=[...keys].filter(key=>!used.has(key)).map(key=>({key,name:label(key),children:[]}));
  if(other.length)rows.push({key:'other-metrics',name:'Other Line Items',children:other});
  return rows;
 }

 function table(view,headers,rows,read,currencies){
  const query=view.query.trim().toLowerCase();
  const find=items=>items.flatMap(row=>{
   if(!query||row.name.toLowerCase().includes(query)||row.key.toLowerCase().includes(query))return [row];
   const children=find(row.children||[]);
   return children.length?[{...row,children}]:[];
  });
  const showRows=(items,depth=0)=>items.map(row=>{
   const children=row.children||[],expand=children.length&&(query||view.expanded.includes(row.key));
   const name=`<span>${esc(uiText(row.name))}</span>`;
   const heading=children.length?`<button type="button" data-financial-row="${esc(row.key)}" aria-expanded="${Boolean(expand)}">${icon(expand?'chevron-up':'chevron-down')}${name}</button>`:name;
   return `<tr class="${children.length?'financial-parent':''}"><th scope="row" style="--statement-depth:${depth}">${heading}</th>${headers.map((_,index)=>{
    const value=read(row,index),display=value?.text??(value?.value!=null?format(value.value/(view.unit==='billions'&&value.unit===currencies[index]?1e9:1)):'—');
    return `<td class="${value?.value<0?'down':''}"${value?.value!=null?` title="${esc(format(value.value,6)+' '+(value.unit||''))}"`:''}>${esc(display)}</td>`;
   }).join('')}</tr>${expand?showRows(children,depth+1):''}`;
  }).join('');
  const filtered=find(rows);
  return `<div class="financial-table"><table class="data"><thead><tr><th scope="col">${uiText('Metric')}</th>${headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${showRows(filtered)}</tbody></table>${filtered.length?'':empty('No matching metrics')}</div>`;
 }

 function statementTable(record,peer,view,mode,primaryColumns,peerColumns,period){
  const active=[record,...(peer?[peer]:[])];
  const pairs=active.map(r=>({
   annual:new Map((report(r,view.kind,'annual')?.rows||[]).map(row=>[row.key,row])),
   quarterly:new Map((report(r,view.kind,'quarterly')?.rows||[]).map(row=>[row.key,row]))
  }));
  const keys=new Set(pairs.flatMap(pair=>[...pair.annual.keys(),...pair.quarterly.keys()]));
  const headers=peer?active.map(r=>r.code+' · '+(report(r,view.kind,mode==='quarterly'?'quarterly':'annual')?.currency||report(r,view.kind,'quarterly')?.currency||'—')):primaryColumns.map(c=>c.label);
  const col=(index)=>peer?(index===0?primaryColumns:peerColumns).find(c=>c.date===period):primaryColumns[index];
  const currency=r=>report(r,view.kind,'quarterly')?.currency||report(r,view.kind,'annual')?.currency||'';
  const read=(row,index)=>{
   const pair=pairs[peer?index:0],q=pair.quarterly.get(row.key),a=pair.annual.get(row.key);
   return {value:statementValue(q,a,col(index),mode),unit:q?.unit||a?.unit||''};
  };
  if(!keys.size||!headers.length)return empty('No statements for this period','Choose another year or reporting view.');
  return table(view,headers,metricTree(view.kind,keys),read,headers.map((_,i)=>currency(active[peer?i:0])));
 }

 function ratioMetrics(record,column){
  const index=column?.index;
  const at=(kind,key)=>amount(record,kind,'quarterly',key,index);
  const income=at('income','NetIncome'),revenue=at('income','TotalRevenue');
  const equity=at('balance','StockholdersEquity'),assets=at('balance','TotalAssets');
  const current=at('balance','CurrentAssets'),liabilities=at('balance','CurrentLiabilities');
  const shares=at('balance','OrdinarySharesNumber');
  return {eps:at('income','BasicEPS'),book:divide(equity,shares),netMargin:divide(income,revenue),
   gross:divide(at('income','GrossProfit'),revenue),roe:divide(income,equity),roa:divide(income,assets),
   debtEquity:divide(at('balance','TotalDebt'),equity),current:divide(current,liabilities)};
 }

 function snapshotRatios(record){
  const v=record.fundamental?.values||{};
  return {pe:[numeric(v['PER (x)']),'×'],pb:[numeric(v['PBV (x)']),'×'],epsTtm:[numeric(v['EPS TTM (IDR)']),''],
   dy:[numeric(v['Dividend Yield (%)']), '%'],roeTtm:[numeric(v['ROE (%)']), '%']};
 }

 function statsTable(record,peer,view,primary,secondary,period){
  const groups=[
   ['Valuation',[['pe','PER (TTM)'],['pb','PBV']]],
   ['Per Share',[['eps','EPS'],['epsTtm','EPS (TTM)'],['book','Book Value per Share']]],
   ['Profitability',[['gross','Gross Margin','%'],['netMargin','Net Margin','%'],['roe','ROE','%'],['roeTtm','ROE (TTM)'],['roa','ROA','%']]],
   ['Liquidity and Solvency',[['debtEquity','Debt / Equity','×'],['current','Current Ratio','×']]]
  ];
  const snapshotKeys=new Set(['pe','pb','epsTtm','roeTtm','dy']);
  const items=groups.flatMap(([group,rows])=>{
   const metrics=rows.filter(([key])=>!snapshotKeys.has(key));
   return metrics.length?[{key:group,name:group},...metrics.map(([key,name,unit])=>({key,name,unit}))]:[];
  });
  const records=peer?[record,peer]:[record];
  const columns=peer?[(primary.find(x=>x.date===period)),(secondary.find(x=>x.date===period))]:primary;
  const headers=peer?records.map(x=>x.code):columns.map(x=>x.label);
  const read=(row,index)=>{
   const r=records[peer?index:0];
   const value=ratioMetrics(r,columns[index])[row.key]??null;
   const text=value===null?'—':format(row.unit==='%'?value*100:value)+(row.unit||'');
   return {value,text};
  };
  const latest=[
   ['pe','PER (TTM)'],['pb','PBV'],['epsTtm','EPS (TTM)'],['roeTtm','ROE (TTM)'],['dy','Dividend Yield']
  ];
  const snapshots=table(view,records.map(r=>r.code),latest.map(([key,name])=>({key,name})),(row,i)=>{
   const [value,unit]=snapshotRatios(records[i])[row.key];
   return {value,text:value===null?'—':format(unit==='%'?value*100:value)+unit};
  },[]);
  const dividends=view.kind==='key'?`<h4>${uiText('Dividend')}</h4>${table(view,records.map(r=>r.code),[{key:'dy',name:'Dividend Yield'}, {key:'paid',name:'Cash Dividends Paid · FY'}],(row,i)=>{
   const r=records[i];
   if(row.key==='dy'){
    const [value]=snapshotRatios(r).dy;
    return {value,text:value===null?'—':format(value*100)+'%'};
   }
   const b=report(r,'cashflow','annual'),idx=b?.periods.findIndex(p=>p.slice(0,4)===view.year);
   const value=idx>=0?amount(r,'cashflow','annual','CashDividendsPaid',idx):null;
   return {value,text:value===null?'—':format(value/1e9)+' B '+(b.currency||'')};
  },[])}`:'';
  return `${dividends}<h4>${uiText('Latest Ratios')}</h4>${snapshots}<h4>${uiText('Quarterly Ratios')}</h4>${headers.length?table(view,headers,items,read,[]):empty('No ratios for this period')}`;
 }

 function incomeVisual(record,view,available){
  const top=available[0];
  if(!top)return empty('No income statement for this period');
  const q=report(record,'income','quarterly'),a=report(record,'income','annual');
  const read=key=>statementValue(q?.rows.find(r=>r.key===key),a?.rows.find(r=>r.key===key),top,'cumulative');
  const values=[['Revenue',read('TotalRevenue')],['Gross Profit',read('GrossProfit')],
   ['Operating Profit',read('OperatingIncome')],['Net Profit',read('NetIncome')]];
  const currency=q?.currency||a?.currency||'';
  if(values.every(([,value])=>value===null))return empty('No income figures for this period');
  const cards=values.map(([name,value],i)=>`<div class="financial-visual-stage" style="--flow-stage:${i}"><small>${uiText(name)}</small><strong class="${value<0?'down':''}">${value===null?'—':format(value/1e9)+' B '+esc(currency)}</strong></div>`).join('');
  const [revenue,gross,operating,net]=values.map(([,v])=>v);
  const breaks=[revenue!==null&&gross!==null&&revenue>=gross&&gross>=0?revenue-gross:null,
   gross!==null&&operating!==null&&gross>=operating&&operating>=0?gross-operating:null,
   operating!==null&&net!==null&&operating>=net&&net>=0?operating-net:null];
  const chart=values.every(([,v])=>v!==null)&&breaks.every(v=>v!==null)&&revenue>0;
  const band=(x,y,endY,height,fill)=>`<path d="M${x},${y} C${x+68},${y} ${x+112},${endY} ${x+180},${endY} L${x+180},${endY+height} C${x+112},${endY+height} ${x+68},${y+height} ${x},${y+height} Z" fill="${fill}"/>`;
  const flows=chart?values.slice(0,3).map(([,v],i)=>{
   const x=20+i*180,y=32+i*22,height=190*v/revenue,carried=190*values[i+1][1]/revenue;
   return band(x,y,y+22,carried,'var(--flow-main)')+
    band(x,y+carried,240-i*9,height-carried,'var(--flow-cost)');
  }).join(''):'';
  return `<section class="financial-visual"><h4>${uiText('Income Statement Flow')}</h4><p class="muted">${esc(view.year)} · ${esc(top.label)}</p>${chart?`<svg viewBox="0 0 580 440" role="img" aria-label="${uiText('Revenue to net profit flow')}">${flows}</svg>`:''}<div class="financial-visual-stages">${cards}</div></section>`;
 }

 function valuationBand(record,year,pe){
  const values=record.fundamental?.values;
  const eps=numeric(values?.['EPS TTM (IDR)']);
  const date=String(values?.['Diambil pada (WIB)']||'').slice(0,10);
  if(!(eps>0)||date.slice(0,4)!==year||pe===null||!MAPSHub.stockBy(record.code))return '';
  const days=MAPSHub.periodRange('1Y').days.filter(day=>{
   const iso=MAPSHub.isoDay(day);
   return iso.startsWith(year)&&iso<=date;
  }).slice(-60);
  if(days.length<2)return '';
  const series=days.map(day=>MAPSHub.closeOn(record.code,day)/eps);
  const mean=series.reduce((sum,value)=>sum+value,0)/series.length;
  const sd=Math.sqrt(series.reduce((sum,value)=>sum+(value-mean)**2,0)/series.length);
  if(!sd)return '';
  const ticks=[-2,-1,0,1,2];
  const marker=Math.max(0,Math.min(100,(pe-(mean-2*sd))/(4*sd)*100));
  const labels=ticks.map(offset=>`<span>${offset===0?uiText('Mean'):(offset>0?'+':'')+offset+'σ'} <strong>${format(mean+offset*sd)}×</strong></span>`).join('');
  return `<p class="muted">${uiText('Illustrative band and trend · simulated closing prices, fixed EPS (TTM)')}</p><div class="financial-band-scale"><div class="financial-band-track" role="img" aria-label="${esc('Snapshot PER '+format(pe)+'×; illustrative mean '+format(mean)+'×')}"><i style="left:calc(${marker}% - 1px)"></i></div><div class="financial-band-labels">${labels}</div></div>${MAPSHub.lineChart([{values:series,color:'var(--orange)'}],{
   labels:days.map(day=>MAPSHub.dateFmt(day,{day:'2-digit',month:'short'})),ariaLabel:'Illustrative PER over time',
   domain:[mean-2*sd,mean+2*sd],reference:{value:mean,label:'Mean'},format:v=>format(v)+'×',w:620,h:200
  })}`;
 }

 function ratioVisual(record,columns,year){
  const rows=[...columns].reverse().map(c=>({label:c.label,value:ratioMetrics(record,c).roe})).filter(r=>r.value!==null);
  const [pe]=snapshotRatios(record).pe;
  const trend=rows.length>=2?MAPSHub.lineChart([{values:rows.map(x=>x.value*100),color:'var(--orange)'}],{
   labels:rows.map(x=>x.label),ariaLabel:'Quarterly ROE',format:x=>format(x)+'%',w:620,h:210
  }):empty('Historical ROE is unavailable for this year');
  const band=valuationBand(record,year,pe);
  return `<section class="financial-visual"><h4>${uiText('Valuation Band · PER TTM')}</h4><strong class="financial-ratio-value">${pe===null?'—':format(pe)+'×'}</strong>${band||`<p class="muted">${uiText('Historical PER is unavailable in the current data.')}</p>`}<h4>${uiText('Quarterly ROE')}</h4>${trend}</section>`;
 }

 function panel(record,view,peer,peers,loadingPeer,loadingIndex,comparisonOnly=false){
  const hasComparison=comparisonOnly||view.compare;
  const modes=view.kind==='key'||view.kind==='balance'?['quarterly']:view.kind==='ratios'?['quarterly',...(hasComparison?[]:['visual'])]:['cumulative','quarterly',...(view.kind==='income'&&!hasComparison?['visual']:[])];
  const selected=modes.includes(view.mode)?view.mode:modes[0];
  const mode=selected==='visual'?(view.kind==='income'?'cumulative':'quarterly'):selected;
  const years=[...new Set(['annual','quarterly'].flatMap(freq=>(report(record,view.kind,freq)?.periods||[]).map(p=>p.slice(0,4))))].sort().reverse();
  const year=years.includes(view.year)?view.year:years[0]||'';
  const first=columns(record,view.kind,year,mode),second=columns(peer,view.kind,year,mode);
  const common=first.filter(a=>second.some(b=>a.date===b.date));
  const period=common.some(c=>c.date===view.period)?view.period:common[0]?.date;
  const navigation=comparisonOnly?'':`<div class="financial-report-nav" role="group" aria-label="${uiText('Financial view')}">${[['statements','Financial Statements'],['compare','Compare Financial Statements']].map(([key,name])=>{
   const active=(key==='compare')===hasComparison;
   return `<button type="button" class="btn small ${active?'active':''}" data-financial-compare="${key}" aria-pressed="${active}">${uiText(name)}</button>`;
  }).join('')}</div>`;
  const fields=selector('kind','Statement',Object.entries(names).map(([key,name])=>option(key,name,view.kind)).join(''))+
   selector('year','Year',years.length?years.map(y=>option(y,y,year)).join(''):option('','—',''))+
   (hasComparison?selector('peer','Compare with',option('','Select an issuer',view.peer)+peers.filter(r=>r.code!==record.code&&r.hasReports).map(r=>option(r.code,r.code+' · '+r.name,view.peer)).join('')):'')+
   (hasComparison&&common.length?selector('period','Period',common.map(c=>option(c.date,c.label+' · '+c.date,period)).join('')):'');
  const views=['cumulative','quarterly','visual'].map(kind=>`<button type="button" class="btn small ${selected===kind?'active':''}" data-financial-mode="${kind}" aria-pressed="${kind===selected}" ${modes.includes(kind)?'':'disabled'}>${uiText(kind[0].toUpperCase()+kind.slice(1))}</button>`).join('');
  let body;
  if(hasComparison&&!view.peer)body=loadingIndex||empty('Select an issuer','Choose a second issuer to compare the statements.');
  else if(hasComparison&&!peer)body=loadingPeer;
  else if(hasComparison&&!period)body=empty('No common reporting period','Choose a different issuer, statement, year or reporting view.');
  else if(selected==='visual')body=view.kind==='income'?incomeVisual(record,{...view,year},first):ratioVisual(record,first,year);
  else if(view.kind==='key'||view.kind==='ratios')body=statsTable(record,hasComparison?peer:null,{...view,year},first,second,period);
  else body=statementTable(record,hasComparison?peer:null,view,mode,first,second,period);
  const currency=report(record,view.kind,'quarterly')?.currency||report(record,view.kind,'annual')?.currency;
  const showUnits=currency&&view.kind!=='key'&&view.kind!=='ratios'&&selected!=='visual';
  const units=hasComparison?'Billions · reporting currency':currency+' Billion';
  const tools=selected!=='visual'&&(hasComparison?period:first.length)?`<div class="financial-report-tools"><label>${uiText('Find a metric')}<input type="search" data-financial-field="query" value="${esc(view.query)}" placeholder="${uiText('Search metrics')}"></label>${showUnits?selector('unit','Monetary display',option('billions',units,view.unit)+option('original','Original units',view.unit)):''}</div>`:'';
  return `<div class="financial-report">${navigation}<div class="financial-report-filters">${fields}</div><div class="financial-report-modes" role="group" aria-label="Reporting view">${views}</div><div class="financial-report-title"><h3>${uiText(names[view.kind])}</h3></div>${tools}<div data-financial-body>${body}</div></div>`;
 }

 window.MAPSFinancialStatements={createView,panel};
})();
