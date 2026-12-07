'use strict';
(() => {
 const KEY='maps-detail-layout-v1',MIN={left:180,center:320,right:250};
 const FAVORITE_HEIGHTS='maps-watchlist-favorite-heights',MIN_HEIGHT=260,MAX_HEIGHT=920;
 let saved=null,view=null,drag=null,observer=null,frame=0;
 let favoriteHeights=new Map();
 try{const value=JSON.parse(localStorage.getItem(KEY)||'null');if(value&&Number.isFinite(value.left)&&value.left>0&&value.left<1)saved={left:value.left,right:Number.isFinite(value.right)&&value.right>0&&value.right<1?value.right:null}}catch{}
 try{favoriteHeights=new Map(Object.entries(JSON.parse(localStorage.getItem(FAVORITE_HEIGHTS)||'{}')))}catch{}
 const clamp=(value,min,max)=>Math.min(Math.max(value,min),Math.max(min,max));
 const handles=[['left','vertical','Resize watchlist column'],['right','vertical','Resize market column']];
 function save(){try{localStorage.setItem(KEY,JSON.stringify(view.layout))}catch{toast('Panel sizes last for this session.')}}
 function defaults(root){const width=root.clientWidth-2*parseFloat(getComputedStyle(root).columnGap);return {left:Math.min(285,width*.22)/width,right:Math.min(390,width*.29)/width}}
 function mount(){const root=document.querySelector('.sd-grid');if(!root){if(drag)finish(true);observer?.disconnect();view=null;return}
  if(view?.root!==root){if(drag)finish(true);observer?.disconnect();const layout={...(saved||defaults(root))};view={root,layout,buttons:{}};
   for(const [id,orientation,label]of handles){const button=document.createElement('button');button.type='button';button.className='sd-divider sd-divider-'+id;button.dataset.sdResize=id;button.setAttribute('role','separator');button.setAttribute('aria-orientation',orientation);button.setAttribute('aria-label',label);button.title=(orientation==='horizontal'?'Drag up/down':'Drag left/right')+' · Double-click to reset';root.append(button);view.buttons[id]=button}
   const heightHandle=document.createElement('div');
   heightHandle.className='sd-main-resize';
   heightHandle.tabIndex=0;
   heightHandle.setAttribute('role','separator');
   heightHandle.setAttribute('aria-orientation','horizontal');
   heightHandle.setAttribute('aria-label','Resize main Watchlist panels');
   root.append(heightHandle);
   mountHeightResize(heightHandle,root,root,'@main');
   root.parentElement.querySelectorAll('[data-sd-favorite-resize]').forEach(handle=>{
    const section=handle.closest('[data-sd-favorite]');
    mountHeightResize(handle,section,section.querySelector('.sd-favorite-chart'),section.dataset.sdFavoriteSlot);
   });
   icons();observer=new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(apply)});observer.observe(root);
  }apply();
 }
 function geometry(hidden=view.root.classList.contains('sd-list-hidden')){
  const {root,layout}=view,gap=parseFloat(getComputedStyle(root).columnGap);
  const marketHidden=root.classList.contains('sk-market-hidden');
  const space=root.clientWidth-(2-Number(hidden)-Number(marketHidden))*gap;
  const rightRatio=layout.right??defaults(root).right;
  const left=hidden?0:clamp(space*layout.left,MIN.left,space-(marketHidden?0:MIN.right)-MIN.center);
  const right=marketHidden?0:clamp(space*(hidden?rightRatio/(1-layout.left):rightRatio),MIN.right,space-left-MIN.center);
  return {hidden,marketHidden,gap,space,left,right,center:space-left-right};
 }
 function apply(){if(!view?.root.isConnected)return;const {root,buttons}=view,desktop=innerWidth>980;root.classList.toggle('sd-resizable',desktop);for(const b of Object.values(buttons))b.hidden=!desktop;
  if(!desktop){root.style.removeProperty('grid-template-columns');return}
  const g=geometry();root.style.gridTemplateColumns=[...(g.hidden?[]:[g.left]),g.center,...(g.marketHidden?[]:[g.right])].map(width=>width+'px').join(' ');
  const columns=g.hidden?geometry(false):g;
  root.parentElement.style.setProperty('--sd-list-width',columns.left+'px');
  if(!g.marketHidden)root.parentElement.style.setProperty('--sd-market-width',columns.right+'px');
  buttons.left.hidden=g.hidden;buttons.left.style.left=(g.left+g.gap/2)+'px';buttons.right.hidden=g.marketHidden;buttons.right.style.left=(g.hidden?g.center+g.gap/2:g.left+g.center+1.5*g.gap)+'px';
  for(const [id,value,min,max,basis]of [['left',g.left,MIN.left,g.space-g.right-MIN.center,g.space],['right',g.right,MIN.right,g.space-g.left-MIN.center,g.space]]){const b=buttons[id];b.setAttribute('aria-valuemin',String(Math.round(min/basis*100)));b.setAttribute('aria-valuemax',String(Math.round(max/basis*100)));b.setAttribute('aria-valuenow',String(Math.round(value/basis*100)));b.setAttribute('aria-valuetext',Math.round(value)+' pixels')}
  window.MAPSStockDetail?.afterRenderTabs?.();
 }
 function move(id,delta,start){
  const g=start.geometry,layout=view.layout;
  if(id==='right')layout.right=clamp(g.right-delta,MIN.right,g.space-g.left-MIN.center)/g.space*(g.hidden?1-layout.left:1);
  else layout.left=clamp(g.left+delta,MIN.left,g.space-g.right-MIN.center)/g.space;
  apply();
 }
 function finish(cancel=false){if(!drag)return;const active=drag;drag=null;if(cancel&&view)view.layout={...active.layout};if(view?.root.isConnected){view.root.classList.remove('sd-resizing');if(!cancel){saved={...view.layout};save()}apply()}document.body.classList.remove('sd-resizing-column');try{active.button.releasePointerCapture(active.pointer)}catch{}}
 document.addEventListener('pointerdown',event=>{const button=event.target.closest('[data-sd-resize]');if(!button||event.button!==0||!view||button.hidden)return;event.preventDefault();window.MAPSStockPicker?.close();drag={id:button.dataset.sdResize,button,pointer:event.pointerId,x:event.clientX,layout:{...view.layout},geometry:geometry()};button.setPointerCapture(event.pointerId);view.root.classList.add('sd-resizing');document.body.classList.add('sd-resizing-column')});
 document.addEventListener('pointermove',event=>{if(!drag||event.pointerId!==drag.pointer)return;if(!view?.root.isConnected){finish(true);return}move(drag.id,event.clientX-drag.x,drag)});
 document.addEventListener('pointerup',event=>{if(drag?.pointer===event.pointerId)finish()});document.addEventListener('pointercancel',()=>finish(true));window.addEventListener('blur',()=>finish(true));
 document.addEventListener('keydown',event=>{if(drag&&event.key==='Escape'){event.preventDefault();finish(true);return}const button=event.target.closest?.('[data-sd-resize]');if(!button||!view)return;const id=button.dataset.sdResize,keys=['ArrowLeft','ArrowRight'];if(!keys.includes(event.key))return;event.preventDefault();const start={geometry:geometry(),layout:{...view.layout}};move(id,(event.key===keys[0]?-1:1)*(event.shiftKey?50:20),start);saved={...view.layout};save()});
 document.addEventListener('dblclick',event=>{if(!event.target.closest('[data-sd-resize]')||!view)return;event.preventDefault();finish(true);view.layout=defaults(view.root);saved={...view.layout};save();apply();toast('Watchlist panel sizes reset.')});
 window.addEventListener('resize',()=>{if(drag)finish(true);apply()});
 function mountHeightResize(handle,section,panel,id){
  const main=section===panel,height=()=>panel.offsetHeight;
  const min=main?320:MIN_HEIGHT,max=Math.max(MAX_HEIGHT,Math.round(innerHeight*1.3));
  const key='--sd-panel-height';
  const update=value=>{
   const size=clamp(Math.round(value),min,max);
   section.style.setProperty(key,size+'px');
   handle.setAttribute('aria-valuenow',size);
   return size;
  };
  const saveHeight=value=>{
   if(value===undefined)favoriteHeights.delete(id);else favoriteHeights.set(id,value);
   try{localStorage.setItem(FAVORITE_HEIGHTS,JSON.stringify(Object.fromEntries(favoriteHeights)))}catch{}
  };
  handle.setAttribute('aria-valuemin',min);
  handle.setAttribute('aria-valuemax',max);
  if(Number.isFinite(favoriteHeights.get(id)))update(favoriteHeights.get(id));
  else handle.setAttribute('aria-valuenow',height());
  let pointer;
  handle.addEventListener('pointerdown',e=>{
   if(e.button!==0||pointer)return;
   e.preventDefault();
   handle.focus({preventScroll:true});
   pointer={id:e.pointerId,y:e.clientY,height:height(),original:section.style.getPropertyValue(key)};
   handle.setPointerCapture(e.pointerId);
   section.classList.add('sd-resizing');
  });
  handle.addEventListener('pointermove',e=>{
   if(pointer?.id!==e.pointerId)return;
   const rows=main?1:innerWidth<=600?3:innerWidth<=980?2:1;
   update(pointer.height+(e.clientY-pointer.y)/rows);
  });
  handle.addEventListener('pointerup',e=>{
   if(pointer?.id===e.pointerId&&height()!==pointer.height)saveHeight(height());
  });
  handle.addEventListener('pointercancel',()=>{
   if(!pointer)return;
   section.style.setProperty(key,pointer.original);
   handle.setAttribute('aria-valuenow',height());
  });
  handle.addEventListener('lostpointercapture',()=>{pointer=null;section.classList.remove('sd-resizing')});
  handle.addEventListener('keydown',e=>{
   if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
   e.preventDefault();
   const next={ArrowUp:height()-20,ArrowDown:height()+20,Home:min,End:max}[e.key];
   saveHeight(update(next));
  });
  handle.addEventListener('dblclick',()=>{
   section.style.removeProperty(key);
   saveHeight();
   handle.setAttribute('aria-valuenow',height());
  });
 }
 window.MAPSDetailLayout={mount};mount();
})();
