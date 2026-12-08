'use strict';
(function model(){
 const {categories}=MAPSDiscoveryData;
 const volume=s=>Math.max(0,(s.volumeRaw??magnitude(s.volume))/100);
 const change=(now,before)=>before>0?(now/before-1)*100:0;
 const avg=values=>values.reduce((sum,value)=>sum+value,0)/values.length;
 const sign=value=>value>0?1:value<0?-1:0;
 const controls=[
  ['Golden Cross (20 MA)','Moving Average Analysis'],['Dead Cross (20 MA)','Moving Average Analysis'],
  ['Bullish Candle','Trend Analysis'],['Sideway (5 Days)','Trend Analysis'],
  ['Best Bid Ratio (Up)','Bid/Offer Volume'],['Gainer % (Today)','Volatility of Price'],
  ['Loser % (Today)','Volatility of Price'],['Gainer by Date % (20 Days)','Volatility of Price'],
  ['Volume Surge Increase','Volatility of Volume'],['Volume Surge Decrease','Volatility of Volume'],
  ['Gap Up','Time Period'],['Gap Down','Time Period'],
  ['Net Buy Foreign Broker','Foreigner/Dealer'],['Net Sell Foreign Broker','Foreigner/Dealer'],
  ['Moving Average Support','Technical Indicators'],['MA Momentum Rising','Technical Indicators'],
  ['RSI Crosses Above 30','Technical Indicators'],['RSI Crosses Below 70','Technical Indicators'],
  ['MACD Bullish Crossover','Technical Indicators'],['MACD Bearish Crossover','Technical Indicators'],
  ['New 20-Bar High','Price Analysis'],['New 20-Bar Low','Price Analysis'],
  ['Volume Change Above Threshold','Volume Analysis'],['High Volume Breakout','Volume Analysis'],
  ['Consecutive Up Bars','Price Analysis'],['Consecutive Down Bars','Price Analysis'],
  ['Price Crosses Above MA','Technical Indicators'],['Price Crosses Below MA','Technical Indicators'],
  ['Bullish Rebound Near MA','Technical Indicators'],['Upper Price Limit','Price Analysis'],
  ['Lower Price Limit','Price Analysis']
 ];
 const signals=controls.filter(([,group])=>['Moving Average Analysis','Technical Indicators','Price Analysis','Volume Analysis','Time Period'].includes(group));

 function snapshots(){
  const H=window.MAPSHub;
  return H.tradingDays(260).map(H.isoDay);
 }
 function create(config,calendar=snapshots()){
  const H=window.MAPSHub;
  const end=config.baseDate?calendar.findLastIndex(day=>day<=config.baseDate):calendar.length-1;
  const step={Daily:1,Weekly:5,Monthly:21}[config.frame]||1;
  const broker=H.broker(config.broker);
  const foreign=H.brokers.filter(b=>b.type==='Foreign');
  const average=(values,length)=>values.length<length?null:config.maType==='Exponential'
   ?values.reduce((prior,value)=>prior+(value-prior)*2/(length+1),values[0])
   :avg(values.slice(-length));
  const options={...config,shortPeriod:config.shortPeriod||5,longPeriod:config.longPeriod||20,volumePeriod:config.volumePeriod||20,
   breakoutPeriod:config.breakoutPeriod||20,disparityMin:config.disparityMin??50,disparityMax:config.disparityMax??200,
   supportMin:config.supportMin??100,supportMax:config.supportMax??105,threshold:config.threshold??20};
  function facts(stock){
   if(end<1)return null;
   const closes=H.closes(stock.code).slice(0,end+1),latest=end===calendar.length-1;
   if(latest)closes[closes.length-1]=stock.price;
   const today=volume(stock);
   const daily=closes.map((close,index)=>{
    const current=latest&&index===end, previous=closes[index-1]??close;
    const open=current?stock.open??previous:Math.max(1,Math.round(previous*(1+H.rand(stock.code+'open'+index,-.012,.012))));
    const top=Math.max(open,close), bottom=Math.min(open,close);
    return {open,close,high:current?Math.max(top,stock.high??top):top*(1+H.rand(stock.code+'high'+index,0,.012)),
     low:current?Math.min(bottom,stock.low??bottom):bottom*(1-H.rand(stock.code+'low'+index,0,.012)),
     volume:current?today:Math.round(today*H.rand(stock.code+'volume'+index,.25,1.45))};
   });
   const bars=[];
   for(let start=daily.length%step;start<daily.length;start+=step){
    const group=daily.slice(start,start+step);
    bars.push({open:group[0].open,close:group.at(-1).close,high:Math.max(...group.map(b=>b.high)),
     low:Math.min(...group.map(b=>b.low)),volume:group.reduce((sum,b)=>sum+b.volume,0)});
   }
   if(bars.length<2)return null;
   const history=bars.map(b=>b.close),bar=bars.at(-1),prior=bars.at(-2);
   const atMA=(length,offset=0)=>average(history.slice(0,history.length-offset),length);
   const recent=bars.slice(-options.breakoutPeriod-1,-1);
   const baseBars=options.includeCurrentVolume==='Include current bar'?bars.slice(-options.volumePeriod):bars.slice(-options.volumePeriod-1,-1);
   const baseVolume=baseBars.length?avg(baseBars.map(b=>b.volume)):0;
   let marketBook,net,selectedNet;
   const orderbook=()=>marketBook??={
    bid:orderBookLevels(stock,'bid',1,true)[0],offer:orderBookLevels(stock,'ask',1,true)[0]
   };
   const brokerNet=code=>H.matchedBrokerTotals(code,stock.code,[new Date(calendar[end]+'T12:00:00+07:00')],{}).nVal;
   const foreignNet=(selected=false)=>selected?(selectedNet??=broker?brokerNet(broker.code):0)
    :(net??=foreign.reduce((total,b)=>total+brokerNet(b.code),0));
   return {stock,bar,prior,bars,history,atMA,recent,baseVolume,
    changed:change(bar.close,prior.close),volumeChange:change(bar.volume,baseVolume),
    rankValue:bar.volume*bar.close*100,date:calendar[end],orderbook,foreignNet};
  }
  return {facts,options,date:calendar[end]};
 }
 function relative(f,n){return change(f.bar.close,f.history.at(-1-n));}
 function cross(a,b,direction){return a[0]!=null&&a[1]!=null&&b[0]!=null&&b[1]!=null&&direction*(a[0]-b[0])>0&&direction*(a[1]-b[1])<=0;}
 function oscillator(history,offset=0){
  const values=history.slice(0,history.length-offset).slice(-15);
  if(values.length<15)return null;
  let gains=0,losses=0;
  for(let i=1;i<values.length;i++){
   const delta=values[i]-values[i-1];
   gains+=Math.max(0,delta);
   losses+=Math.max(0,-delta);
  }
  return gains+losses?100*gains/(gains+losses):50;
 }
 function macd(values){
  if(values.length<35)return [];
  const smoothed=(n,series)=>{let last=series[0];return series.map(value=>last+=(value-last)*2/(n+1))};
  const short=smoothed(12,values),long=smoothed(26,values);
  const line=short.map((value,i)=>value-long[i]),signal=smoothed(9,line);
  return [line.slice(-2).reverse(),signal.slice(-2).reverse()];
 }
 function metric(name,f,c){
  const {bar,prior,recent,atMA}=f;
  const up=!/Dead|Down|Below|Decrease|Underweight|Low|Weakness|Loser|Bearish|Sell|Offer/.test(name),direction=up?1:-1;
  const closes=[bar.close,prior.close];
  const periodFor=Number(name.match(/\((\d+) (?:Days|MA)/)?.[1]);
  const period=/MA\)$/.test(name)&&c.longPeriod===20?periodFor||c.longPeriod:c.longPeriod;
  if(/Golden Cross|Dead Cross/.test(name))return cross([atMA(Math.min(c.shortPeriod,period-1)),atMA(Math.min(c.shortPeriod,period-1),1)],[atMA(period),atMA(period,1)],direction)?Math.abs(f.changed):null;
  if(name.startsWith('Divergence')){const ma=atMA(c.period||20);if(!ma)return null;const disparity=100*bar.close/ma;return disparity>=c.disparityMin&&disparity<=c.disparityMax&&(up?disparity>100:disparity<100)?Math.abs(disparity-100):null;}
  if(/Limit High|Limit Low|Price Limit/.test(name)){
   const key=/High|Upper/.test(name)?'ARA':'ARB', qualifies=(value,previous)=>previous>0&&Math.abs(change(value,bookLimits(previous)[key]))<=1;
   const near=qualifies(bar.close,prior.close);
   if(name.includes('Consecutive'))return near&&qualifies(prior.close,f.bars.at(-3)?.close)?Math.abs(f.changed):null;
   if(name.startsWith('Maintain'))return qualifies(prior.close,f.bars.at(-3)?.close)&&direction*f.changed>=0?Math.abs(f.changed):null;
   return near?Math.abs(f.changed):null;
  }
  if(name==='Moving Average Support'){
   const ma=atMA(c.longPeriod),position=ma?100*bar.close/ma:null;
   return position!=null&&position>=c.supportMin&&position<=c.supportMax?position:null;
  }
  if(name==='MA Momentum Rising')return atMA(c.longPeriod)>atMA(c.longPeriod,1)&&atMA(c.longPeriod,1)>0?f.changed:null;
  if(name.startsWith('RSI')){const bound=up?30:70, thisRsi=oscillator(f.history),old=oscillator(f.history,1);return cross([thisRsi,old],[bound,bound],up?1:-1)?thisRsi:null;}
  if(name.startsWith('MACD')){const [line,signal]=macd(f.history);return line&&cross(line,signal,direction)?line[0]:null;}
  if(name.startsWith('Price Crosses'))return cross(closes,[atMA(c.longPeriod),atMA(c.longPeriod,1)],direction)?Math.abs(f.changed):null;
  if(name==='Bullish Rebound Near MA'){const ma=atMA(c.longPeriod);return ma&&bar.low<=ma*1.01&&bar.close>ma&&bar.close>bar.open?f.changed:null;}
  if(/New .* High|New .* Low|Breakout Period|High Volume Breakout|Yearly High|Yearly Low/.test(name)){
   const range=name.startsWith('Yearly')?f.bars.slice(0,-1):recent;
   const boundary=up?Math.max(...range.map(b=>b.high)):Math.min(...range.map(b=>b.low));
   const match=up?bar.high>boundary:bar.low<boundary;
   return range.length&&match&&(name!=='High Volume Breakout'||f.volumeChange>=c.threshold)?Math.abs(change(bar.close,boundary)):null;
  }
  if(name.includes('Consecutive')){const selected=f.bars.slice(-c.shortPeriod);return selected.length===c.shortPeriod&&selected.every(b=>direction*(b.close-b.open)>0)?Math.abs(change(bar.close,selected[0].open)):null;}
  if(name.startsWith('Sideway')||name.startsWith('Consolidation')){
   const width=change(Math.max(...f.history.slice(-5)),Math.min(...f.history.slice(-5)));
   const trending=name.startsWith('Sideway (5')||relative(f,5)>0;
   return width<=6&&trending?6-width:null;
  }
  if(name.startsWith('Bullish Candle'))return bar.close>bar.open&&(!periodFor||relative(f,periodFor)>0)?change(bar.close,bar.open):null;
  if(/Bid|Offer/.test(name)){
   const {bid,offer}=f.orderbook();
   if(!bid||!offer)return null;
   if(name==='Bid/Offer Gap')return offer.price-bid.price;
   const ratio=(name.includes('Bid')?bid.lot/offer.lot:offer.lot/bid.lot);
   return (name.endsWith('(Up)')?ratio>1:ratio<1)?Math.abs(ratio-1):null;
  }
  if(name.startsWith('Top')&&/Value|Volume/.test(name))return bar.volume>0?(name.includes('Value')?f.rankValue:bar.volume):null;
  if(/Volume Surge|Volume Change|Volume .* vs Previous Day/.test(name)){
   const base=name.includes("Previous Day")?prior.volume:f.baseVolume;
   const delta=change(bar.volume,base);
   return base>0&&direction*delta>=c.threshold?Math.abs(delta):null;
  }
  if(/Foreign|Selected Broker/.test(name)){const net=f.foreignNet(name.includes('Selected Broker'));return direction*net>0?Math.abs(net):null;}
  if(name.startsWith('Gap')){const gap=change(bar.open,prior.close);return direction*gap>0?Math.abs(gap):null;}
  if(/^Top Volatility/.test(name))return direction*f.changed>0?change(bar.high,bar.low):null;
  if(/^Top Opening Range/.test(name))return bar.close>bar.open?change(bar.close,bar.open):null;
  if(/^Top (Buy|Sell) Strength/.test(name)){const direction=name.includes('Buy')?1:-1;return direction*f.changed>0?direction*f.changed*bar.volume:null;}
  const difference=periodFor?relative(f,periodFor):f.changed;
  return direction*difference>0?Math.abs(difference):null;
 }

 function shapePoints(points,resolution=12){
  const start=points[0][0],end=points.at(-1)[0],positions=points.map(p=>p[1]);
  const low=Math.min(...positions),high=Math.max(...positions);
  return Array.from({length:resolution},(_,i)=>{
   const x=start+(end-start)*i/(resolution-1),next=points.findIndex(p=>p[0]>=x);
   if(next<=0)return high===low?.5:(points[0][1]-low)/(high-low);
   const [a,b]=[points[next-1],points[next]],y=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
   return high===low?.5:(y-low)/(high-low);
  });
 }
 function patternScore(f,pattern,length){
  if(f.history.length<length||!pattern?.points)return null;
  const target=shapePoints(pattern.points.split(' ').map(pair=>pair.split(',').map(Number).map((n,i)=>i?-n:n)));
  const scanned=shapePoints(f.history.slice(-length).map((y,x)=>[x,y]));
  return Math.max(0,Math.round(100*(1-avg(target.map((value,i)=>Math.abs(value-scanned[i]))))));
 }
 function candleMatch(bars,pattern,tailRule,ignoreDirection){
  if(!pattern?.length||bars.length<pattern.length)return false;
  return bars.slice(-pattern.length).every((actual,i)=>{
   const expected=pattern[i],width=actual.high-actual.low;
   if(width<=0)return false;
   const realBody=(actual.close-actual.open)/width,modelBody=(expected.close-expected.open)/Math.max(1,expected.high-expected.low);
   if(Math.abs(modelBody)<=.12)return Math.abs(realBody)<=.20;
   if(!ignoreDirection&&sign(realBody)!==sign(modelBody))return false;
   if(tailRule!=='Apply tail')return Math.abs(Math.abs(realBody)-Math.abs(modelBody))<=.48;
   const upper=(actual.high-Math.max(actual.open,actual.close))/width;
   const expectedUpper=(expected.high-Math.max(expected.open,expected.close))/(expected.high-expected.low);
   return Math.abs(upper-expectedUpper)<=.35&&Math.abs(Math.abs(realBody)-Math.abs(modelBody))<=.32;
  });
 }

 function within(f,c){
  return f&&f.bar.close>=(c.priceMin??0)&&f.bar.close<=(c.priceMax??Infinity)&&
   f.bar.volume>=(c.volumeMin??0)&&f.bar.volume<=(c.volumeMax??Infinity)&&f.prior.volume>=(c.priorVolume??0);
 }
 function scan(config,list){
  const {facts,options}=create(config),result=[];
  for(const stock of list){
   const f=facts(stock);
   if(!within(f,options))continue;
   let score;
   if(config.tab==='EZ Finder'){
    if(config.category===8){
     const selected=(config.conditions||[]).map(i=>controls[i]).filter(Boolean);
     const matches=selected.filter(([name])=>metric(name,f,options)!==null).length;
     if(!matches||config.logic==='AND'&&matches!==selected.length)continue;
     score=matches;
    }else{
     const name=categories[config.category]?.[3][config.preset]?.[0];
     if(!name)continue;
     score=metric(name,f,options);
    }
   }else if(config.tab==='Graphic'){
    score=patternScore(f,config.shape,config.lookback);
    if(score!==null&&score<config.similarity)continue;
   }else if(config.tab==='Candle'){
    score=candleMatch(f.bars,config.sequence,config.tailRule,config.ignoreDirection)?1:null;
   }
   if(score!=null&&Number.isFinite(score))result.push({f,score});
  }
  return result.sort((a,b)=>b.score-a.score||a.f.stock.code.localeCompare(b.f.stock.code));
 }

 window.MAPSDiscoveryScan={controls,signals,snapshots,create,metric,within,scan};
})();
