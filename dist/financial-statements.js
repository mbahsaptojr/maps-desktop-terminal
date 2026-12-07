'use strict';
(() => {
 const names={income:'Income Statement',balance:'Balance Sheet',cashflow:'Cash Flow',key:'Key Stats'};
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
 const createView=()=>({kind:'income',mode:'quarterly',year:'',compare:false,peer:'',period:'',expanded:[],query:'',unit:'billions',valuation:'pe'});
 const shortDate=period=>String(period).slice(0,10);
 const quarter=period=>Math.ceil(Number(String(period).slice(5,7))/3);
 const numeric=value=>(typeof value==='number'||typeof value==='string'&&value.trim())&&Number.isFinite(Number(value))?Number(value):null;
 const divide=(a,b)=>a!==null&&b? a/b : null;
 const format=(value,digits=2)=>value===null?'—':value.toLocaleString('en-US',{maximumFractionDigits:digits});
 const label=key=>key.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/([A-Z])([A-Z][a-z])/g,'$1 $2');
 const report=(record,kind,frequency)=>record?.reports[kind+'-'+frequency];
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
  const at=(kind,key)=>{
   const index=report(record,kind,'quarterly')?.periods.findIndex(date=>shortDate(date)===column.date);
   return index>=0?amount(record,kind,'quarterly',key,index):null;
  };
  const income=at('income','NetIncome'),revenue=at('income','TotalRevenue');
  const equity=at('balance','StockholdersEquity'),assets=at('balance','TotalAssets');
  const current=at('balance','CurrentAssets'),liabilities=at('balance','CurrentLiabilities');
  const shares=at('balance','OrdinarySharesNumber');
  return {eps:at('income','BasicEPS'),book:divide(equity,shares),netMargin:divide(income,revenue),
   gross:divide(at('income','GrossProfit'),revenue),roe:divide(income,equity),roa:divide(income,assets),
   debtEquity:divide(at('balance','TotalDebt'),equity),current:divide(current,liabilities)};
 }

 const valuationSnapshot=(record,key)=>numeric(record.fundamental?.values?.[key==='pb'?'PBV (x)':'PER (x)']);

 function statsTable(record){
  const groups=[
   ['Per Share',[['eps','EPS'],['book','Book Value per Share']]],
   ['Profitability',[['gross','Gross Margin','%'],['netMargin','Net Margin','%'],['roe','ROE','%'],['roa','ROA','%']]],
   ['Liquidity and Solvency',[['debtEquity','Debt / Equity','×'],['current','Current Ratio','×']]]
  ];
  const rows=groups.flatMap(([name,metrics])=>[{key:name,name},...metrics.map(([key,name,unit])=>({key,name,unit}))]);
  const view=createView(), income=report(record,'income','quarterly');
  const quarters=(income?.periods||[]).slice(0,6);
  const metrics=quarters.map(date=>ratioMetrics(record,{date:shortDate(date)}));
  const annual=report(record,'cashflow','annual');
  const paid=amount(record,'cashflow','annual','CashDividendsPaid',0);
  const dividends=paid===null?'':`<p class="tiny muted">${uiText('Cash Dividends Paid')} · ${esc(shortDate(annual.periods[0]))} · ${format(paid/1e9)} B ${esc(annual.currency||'')}</p>`;
  const history=quarters.length?table(view,quarters.map(shortDate),rows,(row,i)=>{
   const value=metrics[i][row.key]??null;
   return {value,text:value===null?'—':format(row.unit==='%'?value*100:value)+(row.unit||'')};
  },[]):empty('Quarterly ratios are unavailable');
  return `<h4>${uiText('Quarterly Ratios')}</h4>${history}${dividends}`;
 }


 const flowItem=(label,value,sign,tone)=>({label,value,flow:value===null?null:sign*value,tone});


 let incomeChartId=0;

 function incomeSankey(read,currency){
  const revenue=read('TotalRevenue'),gross=read('GrossProfit'),operating=read('OperatingIncome');
  const pretax=read('PretaxIncome'),net=read('NetIncome');
  const cost=read('CostOfRevenue'),opex=read('OperatingExpense'),tax=read('TaxProvision');
  const expenseLabel=(name,reported,alternative,value)=>reported!==null&&Math.abs(reported-value)<Math.max(1,revenue*1e-8)?name:alternative;
  const stages=[{name:'Revenue',value:revenue}];
  if(revenue>0&&net>0&&net<=revenue){
   if(gross>net&&gross<=revenue){
    stages.push({name:'Gross Profit',value:gross,expense:expenseLabel('Cost of Revenue',cost,'Net Cost of Revenue',revenue-gross)});
   }
   if(operating>net&&operating<=stages.at(-1).value){
    stages.push({name:'Operating Profit',value:operating,expense:expenseLabel('Operating Expenses',opex,'Net Operating Expenses',stages.at(-1).value-operating)});
   }
   if(stages.length===1&&pretax>net&&pretax<=revenue){
    stages.push({name:'Earnings Before Tax',value:pretax,expense:'Net Expenses Before Tax'});
   }
   const previous=stages.at(-1);
   stages.push({name:'Net Profit',value:net,expense:previous.name==='Earnings Before Tax'?
    expenseLabel('Tax Expenses',tax,'Tax and Other Items',previous.value-net):'Expenses and Tax'});
   return incomeBridge(stages,currency);
  }
  // Signed or partial statements still use the reconciliation chart with reported line items.
  return sankeyFigure({
   items:[flowItem('Revenue',revenue,1,'base'),flowItem('Cost of Revenue',cost,-1,'cost'),
    flowItem('Operating Expenses',opex,-1,'expense'),flowItem('Tax Expenses',tax,-1,'tax'),
    flowItem(net<0?'Net Loss':'Net Profit',net,-1,'result')],
   totals:[['Gross Profit',gross],['Earnings Before Tax',pretax]],remainder:'Other Net Items'
  },'income',currency);
 }

 function incomeBridge(stages,currency){
  const id='income-ribbon-'+(++incomeChartId);
  const width=940,height=356,bar=10,palette=['blue','lilac','teal'];
  const expenseBottom=height-60,scale=176/stages[0].value;
  const nodes=stages.map((stage,i)=>({...stage,x:144+i*610/(stages.length-1),
   y:i===0?94:66+i*10,h:stage.value*scale,tone:i===stages.length-1?'green':palette[i]}));
  const gradient=(name,from,to)=>`<linearGradient id="${name}"><stop stop-color="var(--income-${from})"/><stop offset="1" stop-color="var(--income-${to})"/></linearGradient>`;
  const ribbon=(from,to,thickness,paint)=>{
   const dx=(to.x-from.x)*.52;
   return `<path d="M${from.x} ${from.y} C${from.x+dx} ${from.y} ${to.x-dx} ${to.y} ${to.x} ${to.y} L${to.x} ${to.y+thickness} C${to.x-dx} ${to.y+thickness} ${from.x+dx} ${from.y+thickness} ${from.x} ${from.y+thickness} Z" fill="url(#${paint})"/>`;
  };
  const pos=(x,y)=>`--income-x:${x/width*100}%;--income-y:${y/height*100}%`;
  const label=(name,value,x,y,tone,position)=>`<div class="financial-income-label is-${position}" style="${pos(x,y)};--income-label-color:var(--income-${tone})"><dt>${uiText(name)}</dt><dd>${flowAmount(value,currency)}</dd></div>`;
  const node=(x,y,h,tone)=>`<rect x="${x}" y="${y}" width="${bar}" height="${Math.max(1,h)}" rx="1" fill="var(--income-${tone})"/>`;
  const legs=nodes.slice(1).map((next,i)=>{
   const prev=nodes[i],amount=prev.value-next.value,thickness=amount*scale;
   const costTone=i===0?'amber':'rose',costY=expenseBottom-thickness;
   const main=id+'-main-'+i,cost=id+'-cost-'+i;
   return {
    defs:gradient(main,prev.tone,next.tone)+gradient(cost,prev.tone,costTone),
    path:ribbon({x:prev.x+bar,y:prev.y},next,next.h,main)+(amount>0?
     ribbon({x:prev.x+bar,y:prev.y+next.h},{x:next.x,y:costY},thickness,cost):''),
    node:amount>0?node(next.x,costY,thickness,costTone):'',
    label:amount>0?label(next.expense,amount,next.x,expenseBottom+9,costTone,'expense'):''
   };
  });
  const primary=nodes.map((n,i)=>label(n.name,n.value,i===0?n.x-10:n.x,i===0?n.y+n.h/2:n.y-7,n.tone,i===0?'revenue':'primary')).join('');
  return `<figure class="financial-sankey financial-income-sankey" data-financial-sankey="income"><div class="financial-income-scroll" tabindex="0" role="region" aria-label="${uiText('Income Statement Flow')}"><div class="financial-income-plot" style="--income-height:${height}px">
   <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true"><defs>${legs.map(leg=>leg.defs).join('')}</defs><g class="financial-income-ribbons">${legs.map(leg=>leg.path).join('')}</g>${nodes.map(n=>node(n.x,n.y,n.h,n.tone)).join('')}${legs.map(leg=>leg.node).join('')}</svg>
   <dl class="financial-income-labels">${primary}${legs.map(leg=>leg.label).join('')}</dl>
  </div></div></figure>`;
 }


 function cashFlow(read){
  return {
   items:[
    flowItem('Beginning Cash Balance',read('BeginningCashPosition'),1,'base'),
    flowItem('Operating Cash Flow',read('OperatingCashFlow')??read('CashFlowsfromusedinOperatingActivitiesDirect'),1,'operating'),
    flowItem('Investing Cash Flow',read('InvestingCashFlow'),1,'cost'),
    flowItem('Financing Cash Flow',read('FinancingCashFlow'),1,'expense'),
    flowItem('Exchange Rate Effect',read('EffectOfExchangeRateChanges'),1,'tax'),
    flowItem('Ending Cash Balance',read('EndCashPosition'),-1,'result')
   ],
   totals:[['Net Change in Cash',read('ChangesInCash')]],
   remainder:'Other Cash Movements'
  };
 }

 const flowAmount=(value,currency)=>value===null?'—':format(value/1e9)+(currency?' '+currency:'');

 function sankeyFigure({items,totals,remainder},kind,currency){
  const reported=items.filter(item=>item.flow!==null);
  if(!reported.length)return empty('No figures for this period');
  const data=reported.filter(item=>item.flow!==0);
  const difference=data.reduce((sum,item)=>sum+item.flow,0);
  const epsilon=Math.max(1,...data.map(item=>Math.abs(item.flow)))*1e-10;
  const reconciled=data.length>1&&Math.abs(difference)>epsilon;
  if(reconciled){
   data.push(flowItem(remainder,-difference,1,'other'));
  }
  const left=data.filter(item=>item.flow>0),right=data.filter(item=>item.flow<0);
  if(!left.length||!right.length)return `<dl class="financial-sankey-totals">${reported.map(item=>flowTotal(item.label,item.value,currency)).join('')}</dl>`;

  const width=860,height=Math.max(228,Math.max(left.length,right.length)*42+20),gap=8;
  const total=left.reduce((sum,item)=>sum+item.flow,0);
  const block=height-30-gap*(Math.max(left.length,right.length)-1);
  const scale=block/total;
  const center=width/2,spine=10,edge=210;
  function drawSide(side,incoming){
   const occupied=side.length*gap-gap+block;
   let y=(height-occupied)/2,hub=(height-block)/2;
   const entries=side.map(item=>{
    const thickness=Math.abs(item.flow)*scale;
    const entry={...item,thickness,y,hub,labelY:y+thickness/2};
    y+=thickness+gap;
    hub+=thickness;
    return entry;
   });
   // Space labels independently so a small flow still has a readable name and value.
   entries.forEach((entry,i)=>{entry.labelY=Math.max(entry.labelY,i?entries[i-1].labelY+40:19)});
   for(let i=entries.length-1;i>=0;i--){
    entries[i].labelY=Math.min(entries[i].labelY,i+1<entries.length?entries[i+1].labelY-40:height-19);
   }
   const from=incoming?edge:center+spine/2,to=incoming?center-spine/2:width-edge;
   const bend=(to-from)*.48;
   const ribbons=entries.map(({y,hub,thickness,tone})=>{
    const a=incoming?y:hub,b=incoming?hub:y;
    return `<path class="financial-sankey-ribbon is-${tone}" d="M${from} ${a} C${from+bend} ${a} ${to-bend} ${b} ${to} ${b} L${to} ${b+thickness} C${to-bend} ${b+thickness} ${from+bend} ${a+thickness} ${from} ${a+thickness} Z"/>`;
   }).join('');
   const x=incoming?edge:width-edge;
   const markers=entries.map(({y,thickness,tone,labelY})=>{
    const tip=incoming?x-22:x+22,outer=incoming?x-34:x+34;
    return `<path class="financial-sankey-leader is-${tone}" d="M${x} ${y+thickness/2} L${tip} ${labelY} H${outer}"/><rect class="financial-sankey-end is-${tone}" x="${incoming?x-4:x}" y="${y}" width="4" height="${Math.max(1,thickness)}" rx="1"/>`;
   }).join('');
   const labels=entries.map(item=>`<div class="financial-sankey-label ${incoming?'is-left':'is-right'} is-${item.tone}" style="--label-y:${item.labelY/height*100}%"><dt>${uiText(item.label)}</dt><dd class="${item.value<0?'down':''}">${flowAmount(item.value,currency)}</dd></div>`).join('');
   return {ribbons,markers,labels};
  }
  const sources=drawSide(left,true),uses=drawSide(right,false);
  const details=[...totals,...reported.filter(item=>item.flow===0).map(item=>[item.label,item.value])].filter(([,value])=>value!==null);
  return `<figure class="financial-sankey" data-financial-sankey="${kind}">
   <div class="financial-sankey-scroll" tabindex="0" role="region" aria-label="${uiText('Financial flow diagram')}"><div class="financial-sankey-plot" style="--flow-height:${height}px">
    <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${sources.ribbons}${uses.ribbons}<rect class="financial-sankey-spine" x="${center-spine/2}" y="${(height-block)/2}" width="${spine}" height="${block}" rx="2"/>${sources.markers}${uses.markers}</svg>
    <dl class="financial-sankey-labels">${sources.labels}${uses.labels}</dl>
   </div></div>
   ${details.length?`<dl class="financial-sankey-totals">${details.map(([label,value])=>flowTotal(label,value,currency)).join('')}</dl>`:''}
   ${reconciled?`<figcaption class="tiny muted">${uiText(remainder)} · ${uiText('Difference between reported line items')}</figcaption>`:''}
  </figure>`;
 }

 function flowTotal(label,value,currency){
  return `<div><dt>${uiText(label)}</dt><dd class="${value<0?'down':''}">${flowAmount(value,currency)}</dd></div>`;
 }


 function statementVisual(record,kind,period,mode='cumulative'){
  if(!period)return empty('No figures for this period');
  const quarterly=report(record,kind,'quarterly'),annual=report(record,kind,'annual');
  const currency=(period.annualIndex!=null?annual?.currency:quarterly?.currency)||annual?.currency||'';
  const read=key=>{
   const row=quarterly?.rows.find(r=>r.key===key),yearly=annual?.rows.find(r=>r.key===key);
   if(kind==='cashflow'&&mode==='cumulative'&&period.annualIndex===undefined&&/CashPosition$/.test(key)){
    return numeric(row?.values[key==='BeginningCashPosition'?period.quarters[0]:period.index]);
   }
   return statementValue(row,yearly,period,mode);
  };
  const content=kind==='income'?incomeSankey(read,currency):sankeyFigure(cashFlow(read),kind,currency);
  const dates=esc(record.code)+' · '+esc(period.date)+' · '+uiText(mode==='quarterly'?'Quarterly':'Cumulative');
  return `<section class="financial-visual"><header class="financial-visual-head"><p class="muted financial-visual-period">${dates}</p><span class="tiny muted">${currency?esc(currency)+' · ':''}${uiText('Billions')}</span></header>${content}</section>`;
 }

 const valuationMetrics=[
  {key:'pe',label:'PER TTM',basis:'Fixed EPS (TTM)'},
  {key:'pb',label:'PBV',basis:'Fixed book value per share'}
 ];
 function valuationBand(record,key){
  const metric=valuationMetrics.find(item=>item.key===key)||valuationMetrics[0];
  const value=valuationSnapshot(record,metric.key);
  const date=String(record.fundamental?.values?.['Diambil pada (WIB)']||'').slice(0,10);
  const current=`<div class="financial-band-current"><strong>${value===null?'—':format(value)+'×'}</strong>${date?`<time datetime="${esc(date)}">${esc(date)}</time>`:''}</div>`;
  const end=new Date(date+'T12:00:00');
  const start=`<h4>${uiText('Valuation Band')} · ${uiText(metric.label)}</h4>`;
  if(!(value>0)||!Number.isFinite(+end)||!MAPSHub.stockBy(record.code)){
   return start+current+empty('Valuation data is unavailable for this issuer.');
  }
  const days=MAPSHub.tradingDays(60,end),prices=MAPSHub.closes(record.code,days.length);
  const series=prices.map(price=>price/prices.at(-1)*value);
  const mean=series.reduce((sum,point)=>sum+point,0)/series.length;
  const sd=Math.sqrt(series.reduce((sum,point)=>sum+(point-mean)**2,0)/series.length);
  if(!(sd>0))return start+current+empty('Insufficient price variation to plot a band.');
  const z=(value-mean)/sd;
  const bounds=[-2,-1,0,1,2].map(offset=>mean+offset*sd);
  const domain=[Math.min(mean-2.5*sd,...series),Math.max(mean+2.5*sd,...series)];
  const limits=[domain[0],bounds[0],bounds[1],bounds[3],bounds[4],domain[1]];
  const colors=['var(--band-low)','var(--band-below)','var(--band-middle)','var(--band-above)','var(--band-high)'];
  const bands=colors.map((color,i)=>({from:limits[i],to:limits[i+1],color}));
  const marker=Math.max(0,Math.min(100,(z+2)/4*100));
  const labels=['−2σ','−1σ',uiText('Mean'),'+1σ','+2σ'].map((label,i)=>`<span>${label}<strong>${format(bounds[i])}×</strong></span>`).join('');
  const level=uiText(z>1?'Above mean range':z< -1?'Below mean range':'Within mean range');
  const chart=MAPSHub.lineChart([{values:series,color:'var(--band-line)'}],{
   labels:days.map(day=>MAPSHub.dateFmt(day,{day:'2-digit',month:'short'})),
   ariaLabel:'Illustrative '+metric.label+' over time', domain, bands, ticks:bounds,
   showGrid:false, reference:{value:mean,label:'Mean'}, format:v=>format(v)+'×', w:720,h:236
  });
  return `<section class="financial-valuation" data-valuation-band="${metric.key}"><div class="financial-band-heading"><div>${start}${current}</div><div class="financial-band-position"><strong>${level}</strong><small>${z>0?'+':''}${format(z)}σ · ${uiText('Mean')} ${format(mean)}×</small></div></div>
   <div class="financial-band-scale"><div class="financial-band-track" aria-hidden="true"><i style="left:${marker}%"></i></div><div class="financial-band-labels">${labels}</div></div>
   <div class="financial-band-chart">${chart}</div><p class="tiny muted">${uiText('Simulated close series')} · ${uiText(metric.basis)}</p></section>`;
 }

 function latestStatementVisual(record,kind,frequency){
  const reportBlock=report(record,kind,frequency);
  const date=reportBlock?.periods[0];
  const period=date?{date:shortDate(date),...(frequency==='annual'?{annualIndex:0}:{index:0})}:null;
  return `<div class="financial-widget-diagram"><h4>${uiText(names[kind])}</h4>${statementVisual(record,kind,period,frequency==='annual'?'cumulative':'quarterly')}</div>`;
 }

 function modeButton(kind,name,selected,disabled=false){
  return `<button type="button" class="chip" data-financial-mode="${kind}" aria-pressed="${kind===selected}" ${disabled?'disabled':''}>${uiText(name)}</button>`;
 }

 function keyStatsSection(record,view,overview){
  const selected=view.mode==='visual'?'visual':'ratios';
  const modes=modeButton('ratios','Ratios',selected)+modeButton('visual','Visual',selected);
  const metric=valuationMetrics.some(item=>item.key===view.valuation)?view.valuation:'pe';
  const picker=selected==='visual'?selector('valuation','Valuation metric',valuationMetrics.map(item=>option(item.key,item.label,metric)).join('')):'';
  const body=selected==='visual'?valuationBand(record,metric):overview(record)+`<div class="financial-ratio-table">${statsTable(record)}</div>`;
  return `<div class="financial-keystats"><div class="financial-keystats-controls"><div class="financial-report-modes sd-filter-chips" role="group" aria-label="${uiText('Key Stats view')}">${modes}</div>${picker}</div><div data-financial-body>${body}</div></div>`;
 }

 function panel(record,view,peer,peers,loadingPeer,loadingIndex,{comparisonOnly=false,statementsOnly=false,keyOnly=false,overview}={}){
  if(keyOnly)return keyStatsSection(record,view,overview);
  const hasComparison=!statementsOnly&&(comparisonOnly||view.compare);
  const choices=Object.entries(names).filter(([key])=>key!=='key'||!(hasComparison||statementsOnly));
  view={...view,kind:choices.some(([key])=>key===view.kind)?view.kind:'income'};
  const modes=view.kind==='balance'?['quarterly']:['cumulative','quarterly',...(hasComparison?[]:['visual'])];
  const selected=modes.includes(view.mode)?view.mode:modes[0];
  const mode=selected==='visual'?'cumulative':selected;
  const years=[...new Set(['annual','quarterly'].flatMap(freq=>(report(record,view.kind,freq)?.periods||[]).map(p=>p.slice(0,4))))].sort().reverse();
  const year=years.includes(view.year)?view.year:years[0]||'';
  const first=columns(record,view.kind,year,mode),second=columns(peer,view.kind,year,mode);
  const common=first.filter(a=>second.some(b=>a.date===b.date));
  const period=common.some(c=>c.date===view.period)?view.period:common[0]?.date;
  const selectedView=hasComparison?'compare':'statements';
  const navigation=comparisonOnly||statementsOnly?'':`<div class="tabs hub-tabs financial-report-nav" role="tablist" aria-label="${uiText('Financial view')}">${[['statements','Financial Statements'],['compare','Compare Financial Statements']].map(([key,name])=>{
   const active=(key==='compare')===hasComparison;
   return `<button type="button" id="financial-view-${key}" class="tab ${active?'active':''}" role="tab" data-financial-compare="${key}" aria-selected="${active}" aria-controls="financial-view-panel" tabindex="${active?0:-1}">${uiText(name)}</button>`;
  }).join('')}</div>`;
  const reportView=content=>comparisonOnly?content:statementsOnly?`<div class="financial-report-view">${content}</div>`:
   `<div id="financial-view-panel" class="financial-report-view" role="tabpanel" aria-labelledby="financial-view-${selectedView}">${content}</div>`;
  const kindSelector=selector('kind','Statement',choices.map(([key,name])=>option(key,name,view.kind)).join(''));
  if(view.kind==='key')return `<div class="financial-report">${navigation}${reportView(`<div class="financial-report-filters">${kindSelector}</div>${keyStatsSection(record,view,overview)}`)}</div>`;
  const fields=kindSelector+
   selector('year','Year',years.length?years.map(y=>option(y,y,year)).join(''):option('','—',''))+
   (hasComparison?selector('peer','Compare with',option('','Select an issuer',view.peer)+peers.filter(r=>r.code!==record.code&&r.hasReports).map(r=>option(r.code,r.code+' · '+r.name,view.peer)).join('')):'')+
   (hasComparison&&common.length?selector('period','Period',common.map(c=>option(c.date,c.label+' · '+c.date,period)).join('')):'');
  const views=['cumulative','quarterly','visual'].map(kind=>modeButton(kind,kind[0].toUpperCase()+kind.slice(1),selected,!modes.includes(kind))).join('');
  let body;
  if(hasComparison&&!view.peer)body=loadingIndex||empty('Select an issuer','Choose a second issuer to compare the statements.');
  else if(hasComparison&&!peer)body=loadingPeer;
  else if(hasComparison&&!period)body=empty('No common reporting period','Choose a different issuer, statement, year or reporting view.');
  else if(selected==='visual')body=statementVisual(record,view.kind,first[0],mode);
  else body=statementTable(record,hasComparison?peer:null,view,mode,first,second,period);
  const currency=report(record,view.kind,'quarterly')?.currency||report(record,view.kind,'annual')?.currency;
  const showUnits=currency&&selected!=='visual';
  const units=hasComparison?'Billions · reporting currency':currency+' Billion';
  const tools=selected!=='visual'&&(hasComparison?period:first.length)?`<div class="financial-report-tools"><label>${uiText('Find a metric')}<input type="search" data-financial-field="query" value="${esc(view.query)}" placeholder="${uiText('Search metrics')}"></label>${showUnits?selector('unit','Monetary display',option('billions',units,view.unit)+option('original','Original units',view.unit)):''}</div>`:'';
  return `<div class="financial-report">${navigation}${reportView(`<div class="financial-report-filters">${fields}</div><div class="financial-report-modes sd-filter-chips" role="group" aria-label="Reporting view">${views}</div><div class="financial-report-title"><h3>${uiText(names[view.kind])}</h3></div>${tools}<div data-financial-body>${body}</div>`)}</div>`;
 }

 window.MAPSFinancialStatements={createView,panel,latestStatementVisual};
})();
