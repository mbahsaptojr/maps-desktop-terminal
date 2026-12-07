'use strict';
(()=>{
 const hash=text=>Array.from(text).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7);
 function metrics(code,frame='Daily'){
  const seed=hash(code+'|'+frame),s=stock(code),rsi=20+seed%61,stoch=(seed>>>5)%101,macd=((seed>>>8)%401-200)/100;
  const signal=value=>s.price>value?'Buy':s.price<value?'Sell':'';
  const averages=[5,10,20,50,100,200].map((period,i)=>{const n=(seed>>>(i*3))%21-10,sma=s.price*(1+n/100),ema=s.price*(1+(n-1)/100);return {period,sma,ema,simple:signal(sma),exponential:signal(ema)}});
  const buys=averages.reduce((n,a)=>n+Number(a.simple==='Buy')+Number(a.exponential==='Buy'),0),sells=averages.reduce((n,a)=>n+Number(a.simple==='Sell')+Number(a.exponential==='Sell'),0);
  return {rsi,stoch,macd,averages,buys,sells,signal:buys>=sells?'Buy':'Sell',adx:15+seed%40,atr:s.price*(1+seed%4)/100,will:-10-seed%81,ultimate:25+seed%51,stochRsi:(seed>>>12)%101};
 }
 const information={RSI:'Momentum on a 0–100 scale. Below 30 is oversold; above 70 is overbought.',STOCH:'Stochastic compares the close with its recent high/low range. Below 20 is oversold; above 80 is overbought.',STOCHRSI:'RSI relative to its recent range, shown on a 0–100 demo scale.',MACD:'Difference between short and long moving averages. Positive and negative describe momentum.',ADX:'Trend strength only. A high ADX does not imply Buy or Sell.',Williams:'Williams %R momentum range from −100 to 0.',ATR:'Average True Range measures volatility in IDR; it has no Buy or Sell direction.',Ultimate:'Momentum across multiple horizons on a 0–100 scale.'};
 function indicators(m){
  return [
   ['RSI','RSI (14)',m.rsi,m.rsi<30?'Oversold':m.rsi>70?'Overbought':'Mid-range'],
   ['STOCH','STOCH (14,3)',m.stoch,m.stoch<20?'Oversold':m.stoch>80?'Overbought':'Mid-range'],
   ['STOCHRSI','STOCHRSI (14)',m.stochRsi,'Momentum'],
   ['MACD','MACD (12,26)',m.macd,m.macd>=0?'Positive':'Negative'],
   ['ADX','ADX (14)',m.adx,m.adx>=25?'Strong trend':'Weak trend'],
   ['Williams','Williams %R (14)',m.will,m.will<-80?'Oversold':m.will>-20?'Overbought':'Mid-range'],
   ['ATR','ATR (14)',m.atr,'Volatility · IDR'],
   ['Ultimate','Ultimate Oscillator (14)',m.ultimate,'Momentum']
  ];
 }
 function technical(code,frame='Daily',id='detail'){
  if(!stocks.some(s=>s.code===code))return '<div class="empty"><strong>Select a Stock</strong><p>Choose a stock to view Technical.</p></div>';
  const m=metrics(code,frame),s=stock(code),context=`data-tech-code="${code}" data-tech-frame="${frame}"`;
  const stockDetail=id==='stock-detail-analysis';
  const periods=['Daily','Weekly','Monthly'].map(f=>`<button class="${frame===f?'active':''}" aria-pressed="${frame===f}" data-analysis-frame="${f}" data-analysis-widget="${id}">${uiText(f)}</button>`).join('');
  const maCell=(value,signal)=>`<td><span class="ma-number">${fmt(value,2)}</span>${signal?`<span class="technical-signal is-${signal.toLowerCase()}">${uiText(signal)}</span>`:''}</td>`;
  const averageRows=m.averages.map(a=>`<tr><th scope="row"><button class="row-action" data-tech-ma="${a.period}" ${context}>MA ${a.period}</button></th>${maCell(a.sma,a.simple)}${maCell(a.ema,a.exponential)}</tr>`).join('');
  const indicatorRows=indicators(m).map(([key,name,value,action])=>`<tr><th scope="row"><button class="row-action" data-tech-indicator="${key}" ${context}>${name}</button></th><td>${fmt(value,2)}</td><td><span class="technical-indicator-action">${uiText(action)}</span></td></tr>`).join('');
  return `<div class="technical-content final-technical" data-technical-code="${code}">
   <header class="technical-quote">
    ${stockDetail?'':`<strong class="technical-quote-title">Technical · ${code}</strong>`}
    <div class="tabs technical-periods" role="group" aria-label="Technical timeframe">${periods}</div>
    <div class="technical-price"><strong>${fmt(s.price)}</strong><small class="${cls(pct(s))}">${signed(pct(s))}</small></div>
   </header>
   <section class="technical-section final-signal-card">
    <header class="technical-section-heading"><h3>${uiText('Moving Average Summary')}</h3><button class="icon-btn small" data-tech-help ${context} aria-label="About Moving Average Summary">${icon('circle-help')}</button></header>
    <div class="signal-summary">
     <div class="up"><strong>${m.buys}</strong><span>${uiText('Buy')}</span></div>
     <div class="down"><span>${uiText('Sell')}</span><strong>${m.sells}</strong></div>
    </div>
    <div class="balance-bar" aria-hidden="true">${m.buys?`<span class="buy" style="flex:${m.buys}"></span>`:''}${m.sells?`<span class="sell" style="flex:${m.sells}"></span>`:''}</div>
   </section>
   <div class="technical-tables">
    <section class="technical-section"><header class="technical-section-heading"><h3>${uiText('Moving Average')}</h3></header>
     <table class="data technical-table"><thead><tr><th scope="col">${uiText('Period')}</th><th scope="col">${uiText('Simple')}</th><th scope="col">${uiText('Exponential')}</th></tr></thead><tbody>${averageRows}</tbody></table>
    </section>
    <section class="technical-section"><header class="technical-section-heading"><h3>${uiText('Technical Indicators')}</h3></header>
     <table class="data technical-table"><thead><tr><th scope="col">${uiText('Indicator')}</th><th scope="col">${uiText('Value')}</th><th scope="col">${uiText('Action')}</th></tr></thead><tbody>${indicatorRows}</tbody></table>
    </section>
   </div>
  </div>`;
 }
 const tradeButtons=code=>btn('BUY '+code,'technical-buy','buy',`data-code="${code}"`)+btn('SELL '+code,'technical-sell','sell',`data-code="${code}"`);
 actions['technical-buy']=b=>MAPSPortfolio.open(b.dataset.code,'Buy');actions['technical-sell']=b=>MAPSPortfolio.open(b.dataset.code,'Sell');
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.analysisFrame){window.MAPSWidgets?.setAnalysisFrame(d.analysisWidget,d.analysisFrame);return}if(!d.techCode)return;const m=metrics(d.techCode,d.techFrame);
  if(d.techHelp!==undefined){modal('Moving Average Summary',`<p>Buy: price is above the MA. Sell: price is below the MA.</p><p>When price equals the MA, or a value is unavailable, no label is shown. Only Buy and Sell are counted.</p><p class="tiny muted">${d.techCode} · ${d.techFrame}</p>`,btn('Close','close',''));return}
  if(d.techMa){const a=m.averages.find(a=>a.period===Number(d.techMa));modal('Moving Average '+a.period,`<p>${d.techCode} · ${d.techFrame} · ${a.period} candles</p><div class="modal-details">${detailLine('Simple (SMA)',fmt(a.sma,2)+(a.simple?' · '+a.simple:''))}${detailLine('Exponential (EMA)',fmt(a.ema,2)+(a.exponential?' · '+a.exponential:''))}</div><p>SMA weights closing prices equally. EMA gives more weight to recent prices.</p>`,tradeButtons(d.techCode));return}
  if(d.techIndicator){const row=indicators(m).find(r=>r[0]===d.techIndicator);modal(row[1],`<p class="tiny muted">${d.techCode} · ${d.techFrame}</p><div class="modal-details">${detailLine('Value',fmt(row[2],2))}${detailLine('Action',row[3])}</div><p>${information[row[0]]}</p>`,tradeButtons(d.techCode))}
 });
 window.MAPSTechnical={technical,metrics};
})();
