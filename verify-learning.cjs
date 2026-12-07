const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context={window:{}};vm.runInNewContext(fs.readFileSync('dist/learning-data.js','utf8'),context);
const {categories,tutorials,references}=context.window.MAPSLearningData;
assert.equal(categories.length,6);assert.equal(new Set(tutorials.map(t=>t.id)).size,tutorials.length);
for(const t of tutorials){
  assert(categories.some(c=>c.id===t.category));assert(t.steps.length>=5,`${t.id} has adaptive, substantive steps`);
  assert(Object.values(references).includes(t.reference));
  for(const s of t.steps){assert(s.title&&s.text&&s.target);if(s.expected)assert(['click','input','change','maps-global-stock-opened','maps-global-stock-selected'].includes(s.expected.event));}
}
const index=fs.readFileSync('dist/index.html','utf8');
for(const file of ['learning.css','learning-data.js','learning-tour.js'])assert(index.includes(file));
assert(index.indexOf('learning-data.js')<index.indexOf('guide.js'));
assert(index.indexOf('learning-tour.js')<index.indexOf('demo-login.js'));
const engine=fs.readFileSync('dist/learning-tour.js','utf8');assert(!engine.includes('localStorage.clear('));assert(!engine.includes('sessionStorage.setItem('));
console.log(`Passed ${tutorials.length} tutorial configurations, six categories, reference links, isolated persistence and asset wiring.`);
