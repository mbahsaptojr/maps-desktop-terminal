const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const s=fs.readFileSync('dist/widgets.js','utf8'),defs=s.slice(s.indexOf('const catalog='),s.indexOf('const widget=')),geometry=s.slice(s.indexOf('function overlap('),s.indexOf('function withContext('));
const migrations=s.slice(s.indexOf('function migrateStatementLayout('),s.indexOf('let store;try{'));
const ctx=vm.createContext({});vm.runInContext(defs+migrations+geometry+';Object.assign(globalThis,{catalogRef:catalog,geometryLimits});',ctx);
for(let pass=0;pass<50;pass++){
 const layout={widgets:[]};
 for(let i=0;i<12;i++){
  const before=JSON.stringify(layout.widgets),w={id:String(i),type:ctx.catalogRef[i].id,x:(i*7+pass)%15-2,y:(i*3+pass)%11-1,w:(i+pass)%14,h:(i+pass)%13};layout.widgets.push(w);ctx.settle(layout,w.id,'add');assert.equal(JSON.stringify(layout.widgets.slice(0,-1)),before,'Adding moved an existing panel');
 }
 const target=layout.widgets[pass%12],before=JSON.stringify(layout.widgets),order=ctx.workspaceOrder(layout).map(w=>w.id),to=pass%12;order.splice(order.indexOf(target.id),1);order.splice(to,0,target.id);const flow=ctx.reorderWorkspace(layout,target.id,to);assert.equal(JSON.stringify(layout.widgets),before,'Preview does not mutate saved geometry');assert.deepEqual(Array.from(flow,w=>w.id),Array.from(order),'Panel inserts at target index');for(const w of flow){const old=layout.widgets.find(p=>p.id===w.id);assert.equal(w.w,old.w);assert.equal(w.h,old.h);assert.equal(w.type,old.type)}layout.widgets=flow;
 for(const w of layout.widgets){const d=ctx.catalogRef.find(x=>x.id===w.type);assert(w.x>=0&&w.y>=0&&w.x+w.w<=12&&w.w>=d.minW&&w.h>=d.minH)}
 for(let i=0;i<layout.widgets.length;i++)for(let j=i+1;j<layout.widgets.length;j++)assert(!ctx.overlap(layout.widgets[i],layout.widgets[j]));
}
{const widgets=[{id:'A',type:'chart',code:'BBCA',x:0,y:0,w:8,h:9},{id:'B',type:'chart',code:'BMRI',x:8,y:0,w:4,h:6},{id:'C',type:'chart',code:'TLKM',x:8,y:6,w:4,h:10}];for(const [id,to,expected] of [['A',2,['B','C','A']],['C',0,['C','A','B']],['B',0,['B','A','C']]]){const flow=ctx.reorderWorkspace({widgets},id,to);assert.deepEqual(Array.from(ctx.workspaceOrder({widgets:flow}),w=>w.id),expected);for(const w of flow){const old=widgets.find(p=>p.id===w.id);assert.equal(w.code,old.code);assert.equal(w.w,old.w);assert.equal(w.h,old.h)}}}
vm.runInContext(s.slice(s.indexOf('function resizeBox('),s.indexOf('function startDrag(')),ctx);
const original={id:'a',type:'chart',x:0,y:0,w:6,h:6},neighbor={id:'b',type:'chart',x:6,y:0,w:6,h:6},layout={widgets:[original,neighbor]},before=JSON.stringify(neighbor),requested={...original,w:9};
const constrained=ctx.resolveGeometry(layout,original,requested,'resize',original);assert.equal(constrained.w,6);assert.equal(JSON.stringify(neighbor),before);
const o={x:3,y:4,w:5,h:8},d={minW:3,minH:4};const west=ctx.resizeBox(o,'w',-2,0,d);assert.equal(west.x,1);assert.equal(west.x+west.w,8);const north=ctx.resizeBox(o,'n',0,-2,d);assert.equal(north.y,2);assert.equal(north.y+north.h,12);const east=ctx.resizeBox(o,'e',20,0,d);assert.equal(east.x+east.w,12);const small=ctx.resizeBox(o,'nw',20,20,d);assert.equal(small.w,3);assert.equal(small.h,4);const south=ctx.resizeBox(o,'s',0,3,d);assert.equal(south.h,11);
console.log('Passed 50 scenarios / 600 additions: fixed neighbors on add, Markets-style insertion in both directions, preserved mixed panel sizes and stocks, collision-free placement, drop bounds, blocked resize, edge anchoring and independent height.');
{
 const widgets=[{id:'chart',type:'chart',code:'BMRI',x:0,y:0,w:6,h:9},{id:'book',type:'orderbook',code:'BMRI',x:6,y:0,w:3,h:6},{id:'fund',type:'financials',code:'BMRI',x:8,y:9,w:4,h:8}],layout={widgets},before=JSON.stringify(layout);
 for(let x=0;x<=8;x++)for(let y=9;y<30;y++){
  const drop=ctx.workspaceDrop(layout,'fund',x,y);assert(drop.valid);assert.equal(drop.kind,'move');assert.equal(drop.rect.x,x);assert.equal(drop.rect.y,y);
  assert.equal(JSON.stringify(drop.widgets.filter(w=>w.id!=='fund')),JSON.stringify(widgets.filter(w=>w.id!=='fund')),'Empty-space move leaves all neighbors fixed');
 }
 const free=ctx.workspaceDrop(layout,'chart',2.5,2.5,'book');assert(free.valid);assert.equal(free.kind,'move');assert.equal(free.rect.x,2.5);assert.equal(free.rect.y,2.5);assert(free.widgets.some(w=>w.id!=='chart'&&ctx.overlap(w,free.rect)),'Free drops may overlap');assert.equal(free.widgets.at(-1).id,'chart','The moved panel paints on top');assert.equal(JSON.stringify(free.widgets.filter(w=>w.id!=='chart')),JSON.stringify(widgets.filter(w=>w.id!=='chart')),'Other panels stay stationary');
 const snapped=ctx.workspaceDrop(layout,'chart',2,6.1,null,12,{x:100,y:50});assert.equal(snapped.kind,'snap');assert.equal(snapped.rect.x,2);assert.equal(snapped.rect.y,6);
 const alignedInside=ctx.workspaceDrop(layout,'chart',5.9,2,null,12,{x:100,y:50});assert.equal(alignedInside.kind,'move');assert.equal(alignedInside.rect.x,5.9);assert.equal(alignedInside.rect.y,2);
 const outsideThreshold=ctx.workspaceDrop(layout,'chart',5.85,6.3,null,12,{x:100,y:50});assert.equal(outsideThreshold.kind,'move');assert.equal(outsideThreshold.rect.x,5.85);assert.equal(outsideThreshold.rect.y,6.3);
 const covered=ctx.workspaceDrop(layout,'chart',6,0,'book');assert.equal(covered.kind,'move');assert.equal(covered.rect.x,6);assert.equal(covered.rect.y,0);assert.equal(covered.rect.w,widgets[0].w);assert.equal(covered.rect.h,widgets[0].h);assert.equal(covered.rect.code,widgets[0].code);
 const empty=ctx.workspaceDrop(layout,'fund',0,9);assert.equal(empty.rect.x,0,'Leaving an occupied target restores the original layout before placing in the gap');assert.equal(JSON.stringify(layout),before,'Every hover is calculated without mutating the original layout');
 console.log('Passed 189 empty-grid positions, stationary neighbors, free overlapping drops, 12-pixel magnetic alignment and front stacking and immutable insertion previews.');
}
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
const templateContext=vm.createContext({uid:()=>require('node:crypto').randomUUID(),clone:structuredClone});
vm.runInContext(s.slice(s.indexOf('const widget='),s.indexOf('// Retain removed note widgets'))+migrations+geometry+';globalThis.templatesRef=templates;globalThis.featuredTemplatesRef=featuredTemplates;',templateContext);
assert.equal(templateContext.templatesRef.length,13);
assert.equal(templateContext.featuredTemplatesRef.length,9);
assert(templateContext.featuredTemplatesRef.every(template=>template.make().some(widget=>widget.type==='orderbook')));
const standardBookTemplate=templateContext.templatesRef.find(t=>t.id==='multi-book');
const priorResearch={template:'research',selectedStock:'AADI',widgets:[
 {id:'chart-a',type:'chart',x:0,y:0,w:8,h:9,code:'AADI',frame:'1W'},
 {id:'fund-a',type:'financials',x:8,y:0,w:4,h:8,code:'AADI'},
 {id:'reports-a',type:'statements',x:0,y:9,w:8,h:8,code:'AADI',reportView:{statement:'balance'}},
 {id:'book-a',type:'orderbook',x:8,y:9,w:4,h:8,code:'AADI'}
]};
const customResearch=structuredClone(priorResearch);
customResearch.widgets[0].w=7;
const originalCustom=JSON.stringify(customResearch);
templateContext.migrateResearchDesk(priorResearch);
assert.equal(priorResearch.selectedStock,'AADI');
assert.equal(priorResearch.widgets.find(w=>w.id==='chart-a').frame,'1W');
assert.equal(priorResearch.widgets.find(w=>w.id==='reports-a').reportView.statement,'balance');
for(const type of ['technical','broker-summary','trade-book','financial-comparison'])assert(priorResearch.widgets.some(w=>w.type===type));
const upgraded=JSON.stringify(priorResearch);
templateContext.migrateResearchDesk(priorResearch);
templateContext.migrateResearchDesk(customResearch);
assert.equal(JSON.stringify(priorResearch),upgraded);
assert.equal(JSON.stringify(customResearch),originalCustom);
const standardBooks=standardBookTemplate.make();
const standardPositions=Array.from({length:10},(_,i)=>[(i%5)*3,Math.floor(i/5)*7]);
assert.deepEqual(Array.from(standardBooks,w=>[w.x,w.y]),standardPositions);
const twoColumnDraft={template:'multi-book',templateDraft:true,widgets:standardBooks.map((w,i)=>({...w,x:(i%2)*6,y:Math.floor(i/2)*7,w:6}))};
templateContext.migrateMultiBookDraft(twoColumnDraft);
assert.deepEqual(Array.from(twoColumnDraft.widgets,w=>[w.x,w.y]),standardPositions);
assert.deepEqual(Array.from(twoColumnDraft.widgets,w=>w.id),Array.from(standardBooks,w=>w.id));
assert.equal(twoColumnDraft.visibleColumns,15);
const oldBooks=templateContext.templatesRef.find(t=>t.id==='multi-book-compact').make();
oldBooks[0].code='BBCA';
const oldDraft={template:'multi-book',templateDraft:true,compactBooksVersion:3,widgets:oldBooks};
const savedOrderbooks={...oldDraft,savedAt:1};
templateContext.migrateMultiBookDraft(oldDraft);
templateContext.migrateMultiBookDraft(savedOrderbooks);
assert.deepEqual(Array.from(oldDraft.widgets,w=>w.id),Array.from(oldBooks.slice(0,10),w=>w.id));
assert.deepEqual(Array.from(oldDraft.archivedBookWidgets,w=>w.id),Array.from(oldBooks.slice(10),w=>w.id));
assert.equal(oldDraft.widgets[0].code,'BBCA');
assert.equal(savedOrderbooks.widgets,oldBooks);
for(const template of templateContext.templatesRef){
 const widgets=template.make();assert(widgets.every(w=>w.code===null),'Every template starts without stocks');
 const columns=template.visibleColumns??(template.id==='classic'?15:12);
 for(const w of widgets){assert(ctx.catalogRef.some(d=>d.id===w.type),'Registered widget');const d=ctx.geometryLimits({template:template.id},w);assert(w.w>=d.minW&&w.h>=d.minH&&w.x>=0&&w.y>=0&&w.x+w.w<=columns,template.id+' minimum size');}
 for(let i=0;i<widgets.length;i++)for(const b of widgets.slice(i+1))assert(!ctx.overlap(widgets[i],b),template.id+' overlap');
}
console.log('Passed template empty states and available workspace catalogue, widget minimum sizes, bounds and collision checks.');
