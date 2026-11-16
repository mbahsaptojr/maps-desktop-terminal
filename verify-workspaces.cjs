const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const s=fs.readFileSync('dist/widgets.js','utf8'),defs=s.slice(s.indexOf('const catalog='),s.indexOf('const widget=')),geometry=s.slice(s.indexOf('function overlap('),s.indexOf('function withContext('));
const ctx=vm.createContext({});vm.runInContext(defs+geometry+';globalThis.catalogRef=catalog;',ctx);
for(let pass=0;pass<50;pass++){
 const layout={widgets:[]};
 for(let i=0;i<12;i++){
  const before=JSON.stringify(layout.widgets),w={id:String(i),type:ctx.catalogRef[i].id,x:(i*7+pass)%15-2,y:(i*3+pass)%11-1,w:(i+pass)%14,h:(i+pass)%13};layout.widgets.push(w);ctx.settle(layout,w.id,'add');assert.equal(JSON.stringify(layout.widgets.slice(0,-1)),before,'Adding moved an existing panel');
 }
 const target=layout.widgets[pass%12],flow=ctx.reflow(layout,target.id,{x:pass%8,y:pass%7});assert.equal(Object.keys(flow).length,12,'Reflow places every panel');assert.equal(flow[target.id].x,Math.max(0,Math.min(12-target.w,pass%8)),'Dragged panel keeps the requested column');layout.widgets.forEach(w=>{assert.equal(flow[w.id].w,w.w);assert.equal(flow[w.id].h,w.h);Object.assign(w,flow[w.id])});
 for(const w of layout.widgets){const d=ctx.catalogRef.find(x=>x.id===w.type);assert(w.x>=0&&w.y>=0&&w.x+w.w<=12&&w.w>=d.minW&&w.h>=d.minH)}
 for(let i=0;i<layout.widgets.length;i++)for(let j=i+1;j<layout.widgets.length;j++)assert(!ctx.overlap(layout.widgets[i],layout.widgets[j]));
}
{const L=w=>({widgets:w.map(x=>({...x}))}),A={id:'A',type:'chart',x:0,y:0,w:12,h:4},B={id:'B',type:'chart',x:0,y:4,w:12,h:4},C={id:'C',type:'chart',x:0,y:0,w:6,h:6},D={id:'D',type:'chart',x:6,y:0,w:6,h:6},E={id:'E',type:'chart',x:0,y:10,w:12,h:3};
 const g=(f,id)=>[f[id].x,f[id].y];
 let f=ctx.reflow(L([A,B]),'A',{x:0,y:4});assert.deepEqual([g(f,'B'),g(f,'A')],[[0,0],[0,4]],'Dragging down lets the covered panel rise');
 f=ctx.reflow(L([A,B]),'B',{x:0,y:0});assert.deepEqual([g(f,'B'),g(f,'A')],[[0,0],[0,4]],'Dragging up pushes the covered panel down');
 f=ctx.reflow(L([C,D]),'C',{x:6,y:0});assert.deepEqual([g(f,'D'),g(f,'C')],[[0,0],[6,0]],'Sideways drop swaps columns');
 f=ctx.reflow(L([C,D,E]),'E',{x:0,y:0});assert.deepEqual([g(f,'E'),g(f,'C'),g(f,'D')],[[0,0],[0,3],[6,3]],'Panels below keep their order after a drop above them');
 f=ctx.reflow(L([A,B,E]),'A',{x:0,y:20});assert.deepEqual([g(f,'B'),g(f,'E'),g(f,'A')],[[0,0],[0,4],[0,7]],'Gaps close upward in order');}
vm.runInContext(s.slice(s.indexOf('function resizeBox('),s.indexOf('function startDrag(')),ctx);
const original={id:'a',type:'chart',x:0,y:0,w:6,h:6},neighbor={id:'b',type:'chart',x:6,y:0,w:6,h:6},layout={widgets:[original,neighbor]},before=JSON.stringify(neighbor),requested={...original,w:9};
const constrained=ctx.resolveGeometry(layout,original,requested,'resize',original);assert.equal(constrained.w,6);assert.equal(JSON.stringify(neighbor),before);
const o={x:3,y:4,w:5,h:8},d={minW:3,minH:4};const west=ctx.resizeBox(o,'w',-2,0,d);assert.equal(west.x,1);assert.equal(west.x+west.w,8);const north=ctx.resizeBox(o,'n',0,-2,d);assert.equal(north.y,2);assert.equal(north.y+north.h,12);const east=ctx.resizeBox(o,'e',20,0,d);assert.equal(east.x+east.w,12);const small=ctx.resizeBox(o,'nw',20,20,d);assert.equal(small.w,3);assert.equal(small.h,4);const south=ctx.resizeBox(o,'s',0,3,d);assert.equal(south.h,11);
console.log('Passed 50 scenarios / 600 additions: fixed neighbors on add, ordered drag reflow (swap down/up/sideways, gap closing), collision-free placement, drop bounds, blocked resize, edge anchoring and independent height.');
vm.runInContext(s.slice(s.indexOf('function migrateStatementLayout('),s.indexOf('let store;try{')),ctx);
const legacy={widgets:[{id:'c',type:'chart',x:0,y:0,w:8,h:9},{id:'f',type:'financials',x:8,y:0,w:4,h:8},{id:'s',type:'statements',x:8,y:8,w:4,h:8},{id:'n',type:'notes',x:0,y:9,w:8,h:7,notes:'Keep this private research text.'}]};
const top=JSON.stringify(legacy.widgets.slice(0,2));ctx.migrateStatementLayout(legacy);
assert.equal(JSON.stringify(legacy.widgets.slice(0,2)),top,'Chart and Fundamental geometry stay unchanged');
assert.equal(legacy.archivedNotes[0].notes,'Keep this private research text.');assert.equal(legacy.widgets.length,3);
assert.equal(legacy.widgets[2].x,0);assert.equal(legacy.widgets[2].w,12);assert.equal(legacy.widgets[2].y,9);
const migrated=JSON.stringify(legacy);ctx.migrateStatementLayout(legacy);assert.equal(JSON.stringify(legacy),migrated,'Migration is idempotent');
legacy.widgets[2].w=7;legacy.widgets[2].y=14;ctx.migrateStatementLayout(legacy);assert.equal(legacy.widgets[2].w,7,'Later custom resizing survives reload');
const custom={widgets:[{id:'other',type:'orders',x:2,y:4,w:9,h:10},{id:'report',type:'statements',x:0,y:2,w:4,h:6},{id:'note',type:'notes',notes:'Unchanged'}]};
ctx.migrateStatementLayout(custom);assert.equal(custom.widgets[1].y,14);assert(!ctx.overlap(...custom.widgets));assert.equal(custom.archivedNotes[0].notes,'Unchanged');
const notesOnly={widgets:[{id:'n',type:'notes',notes:'A notes-only workspace'}]};ctx.migrateStatementLayout(notesOnly);assert.equal(notesOnly.widgets.length,0);assert.equal(notesOnly.archivedNotes[0].notes,'A notes-only workspace');
assert(!ctx.catalogRef.some(w=>w.id==='notes'));assert.equal(ctx.catalogRef.find(w=>w.id==='statements').w,12);
console.log('Passed Notes retention/removal, full-width report migration, untouched neighbors, custom resize persistence, notes-only layouts and widget registry checks.');
const templateContext=vm.createContext({uid:()=>require('node:crypto').randomUUID()});
vm.runInContext(s.slice(s.indexOf('const widget='),s.indexOf('// Retain removed note widgets'))+';globalThis.templatesRef=templates;',templateContext);
assert.equal(templateContext.templatesRef.length,11);
for(const template of templateContext.templatesRef){
 const widgets=template.make();assert(widgets.every(w=>w.code===null),'Every template starts without stocks');
 for(const w of widgets){const d=ctx.catalogRef.find(d=>d.id===w.type);assert(d,'Registered widget');assert(w.w>=d.minW&&w.h>=d.minH&&w.x>=0&&w.y>=0&&w.x+w.w<=12,template.id+' minimum size');}
 for(let i=0;i<widgets.length;i++)for(const b of widgets.slice(i+1))assert(!ctx.overlap(widgets[i],b),template.id+' overlap');
}
console.log('Passed all 11 template empty states, widget minimum sizes, bounds and collision checks.');
