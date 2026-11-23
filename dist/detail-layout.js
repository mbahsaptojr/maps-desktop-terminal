'use strict';
(() => {
 const KEY='maps-detail-layout-v1',MIN={left:180,center:320,right:250,top:250,bottom:160};
 let saved=null,view=null,drag=null,observer=null,frame=0;
 try{const value=JSON.parse(localStorage.getItem(KEY)||'null');if(value&&['left','top'].every(k=>Number.isFinite(value[k])&&value[k]>0&&value[k]<1))saved={left:value.left,top:value.top,right:Number.isFinite(value.right)&&value.right>0&&value.right<1?value.right:null}}catch{}
 const clamp=(value,min,max)=>Math.min(Math.max(value,min),Math.max(min,max));
 const handles=[['left','vertical','Resize watchlist column'],['right','vertical','Resize market column'],['row','horizontal','Resize chart and account panels']];
 function save(){try{localStorage.setItem(KEY,JSON.stringify(view.layout))}catch{toast('Panel sizes last for this session.')}}
 function defaults(root){const width=root.clientWidth-20;return {left:Math.min(285,width*.22)/width,right:Math.min(390,width*.29)/width,top:.62}}
 function mount(){const root=document.querySelector('.sd-grid');if(!root){if(drag)finish(true);observer?.disconnect();view=null;return}
  if(view?.root!==root){if(drag)finish(true);observer?.disconnect();const layout={...(saved||defaults(root))};view={root,layout,buttons:{}};
   for(const [id,orientation,label]of handles){const button=document.createElement('button');button.type='button';button.className='sd-divider sd-divider-'+id;button.dataset.sdResize=id;button.setAttribute('role','separator');button.setAttribute('aria-orientation',orientation);button.setAttribute('aria-label',label);button.title=(orientation==='horizontal'?'Drag up/down':'Drag left/right')+' · Double-click to reset';root.append(button);view.buttons[id]=button}
   icons();observer=new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(apply)});observer.observe(root);
  }apply();
 }
 function geometry(){
  const {root,layout}=view,hidden=root.classList.contains('sd-list-hidden'),space=root.clientWidth-(hidden?10:20);
  const rightRatio=layout.right??defaults(root).right;
  const left=hidden?0:clamp(space*layout.left,MIN.left,space-MIN.right-MIN.center);
  const right=clamp(space*(hidden?rightRatio/(1-layout.left):rightRatio),MIN.right,space-left-MIN.center);
  const height=Math.max(1,root.clientHeight-10),rowMin=Math.min(MIN.top,height*.6),rowMax=height-Math.min(MIN.bottom,height*.4);
  return {hidden,space,left,right,center:space-left-right,height,rowMin,rowMax,top:clamp(height*layout.top,rowMin,rowMax)};
 }
 function apply(){if(!view?.root.isConnected)return;const {root,buttons}=view,desktop=innerWidth>980;root.classList.toggle('sd-resizable',desktop);for(const b of Object.values(buttons))b.hidden=!desktop;
  const center=root.querySelector('.sd-center');if(!desktop){root.style.removeProperty('grid-template-columns');center.style.removeProperty('grid-template-rows');return}
  const g=geometry(),top=g.top;root.style.gridTemplateColumns=g.hidden?`${g.center}px ${g.right}px`:`${g.left}px ${g.center}px ${g.right}px`;center.style.gridTemplateRows=root.classList.contains('sd-account-hidden')?'minmax(0,1fr) 12px':`${top}px 0 minmax(0,1fr)`;buttons.row.hidden=root.classList.contains('sd-account-hidden');
  buttons.left.hidden=g.hidden;buttons.left.style.left=(g.left+5)+'px';buttons.right.style.left=(g.hidden?g.center+5:g.left+g.center+15)+'px';buttons.row.style.left=(g.hidden?0:g.left+10)+'px';buttons.row.style.width=g.center+'px';buttons.row.style.top=(top+5)+'px';
  for(const [id,value,min,max,basis]of [['left',g.left,MIN.left,g.space-g.right-MIN.center,g.space],['right',g.right,MIN.right,g.space-g.left-MIN.center,g.space],['row',top,g.rowMin,g.rowMax,g.height]]){const b=buttons[id];b.setAttribute('aria-valuemin',String(Math.round(min/basis*100)));b.setAttribute('aria-valuemax',String(Math.round(max/basis*100)));b.setAttribute('aria-valuenow',String(Math.round(value/basis*100)));b.setAttribute('aria-valuetext',Math.round(value)+' pixels')}
  window.MAPSStockDetail?.afterRenderTabs?.();
 }
 function move(id,delta,start){
  const g=start.geometry,layout=view.layout;
  if(id==='row')layout.top=clamp(g.top+delta,g.rowMin,g.rowMax)/g.height;
  else if(id==='right')layout.right=clamp(g.right-delta,MIN.right,g.space-g.left-MIN.center)/g.space*(g.hidden?1-layout.left:1);
  else layout.left=clamp(g.left+delta,MIN.left,g.space-g.right-MIN.center)/g.space;
  apply();
 }
 function finish(cancel=false){if(!drag)return;const active=drag;drag=null;if(cancel&&view)view.layout={...active.layout};if(view?.root.isConnected){view.root.classList.remove('sd-resizing');if(!cancel){saved={...view.layout};save()}apply()}document.body.classList.remove('sd-resizing-row','sd-resizing-column');try{active.button.releasePointerCapture(active.pointer)}catch{}}
 document.addEventListener('pointerdown',event=>{const button=event.target.closest('[data-sd-resize]');if(!button||event.button!==0||!view||button.hidden)return;event.preventDefault();window.MAPSStockPicker?.close();drag={id:button.dataset.sdResize,button,pointer:event.pointerId,x:event.clientX,y:event.clientY,layout:{...view.layout},geometry:geometry()};button.setPointerCapture(event.pointerId);view.root.classList.add('sd-resizing');document.body.classList.add(drag.id.endsWith('row')?'sd-resizing-row':'sd-resizing-column')});
 document.addEventListener('pointermove',event=>{if(!drag||event.pointerId!==drag.pointer)return;if(!view?.root.isConnected){finish(true);return}move(drag.id,drag.id.endsWith('row')?event.clientY-drag.y:event.clientX-drag.x,drag)});
 document.addEventListener('pointerup',event=>{if(drag?.pointer===event.pointerId)finish()});document.addEventListener('pointercancel',()=>finish(true));window.addEventListener('blur',()=>finish(true));
 document.addEventListener('keydown',event=>{if(drag&&event.key==='Escape'){event.preventDefault();finish(true);return}const button=event.target.closest?.('[data-sd-resize]');if(!button||!view)return;const id=button.dataset.sdResize,keys=id.endsWith('row')?['ArrowUp','ArrowDown']:['ArrowLeft','ArrowRight'];if(!keys.includes(event.key))return;event.preventDefault();const start={geometry:geometry(),layout:{...view.layout}};move(id,(event.key===keys[0]?-1:1)*(event.shiftKey?50:20),start);saved={...view.layout};save()});
 document.addEventListener('dblclick',event=>{if(!event.target.closest('[data-sd-resize]')||!view)return;event.preventDefault();finish(true);view.layout=defaults(view.root);saved={...view.layout};save();apply();toast('Watchlist panel sizes reset.')});
 window.addEventListener('resize',()=>{if(drag)finish(true);apply()});
 window.MAPSDetailLayout={mount};mount();
})();
