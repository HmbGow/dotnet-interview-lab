const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const scripts = ['content.js','ef-core.js','production-core.js','production-systems.js','app.js'];
const KEY = 'dotnet-interview-lab-v1';

function harness(seed) {
  const elements = new Map(), listeners = {}, storage = new Map();
  if(seed) storage.set(KEY, JSON.stringify(seed));
  const element = id => {
    if(!elements.has(id)) elements.set(id, {
      innerHTML:'', textContent:'', value:'', classList:{add(){},remove(){},toggle(){}},
      addEventListener(){}, click(){}, scrollIntoView(){}
    });
    return elements.get(id);
  };
  const context = vm.createContext({
    URLSearchParams, URL, Blob, Date, Math, Number, JSON, Set,
    clearInterval, setInterval, setTimeout:()=>0, confirm:()=>true,
    localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
    document:{querySelector:element,getElementById:id=>element('#'+id),
      querySelectorAll:()=>[],addEventListener:(name,fn)=>{listeners[name]=fn;},
      createElement:()=>element('download')},
    window:{scrollTo(){},addEventListener(){}},location:{hash:''},
    navigator:{clipboard:{writeText:async()=>{}}}
  });
  vm.runInContext(scripts.map(s=>fs.readFileSync(path.join(root,s),'utf8')).join('\n'),context);
  return {element, storage, run:s=>vm.runInContext(s,context), click(dataset){
    listeners.click({target:{closest:()=>({dataset})}});
  }};
}

test('all original and 55 submitted questions remain complete and addressable',()=>{
  const h=harness();
  assert.equal(h.run('topics.length'),99);
  assert.equal(h.run('new Set(topics.map(t=>t.id)).size'),99);
  assert.equal(h.run('productionTopics.length'),55);
  assert.equal(h.run('sessions.length'),19);
  for(let i=1;i<=55;i++){
    assert.equal(h.run(`productionTopics[${i-1}].id`),44+i);
    assert.equal(h.run(`productionTopics[${i-1}].questionNumber`),i);
    for(const field of ['prompt','body','code','answer','nuance','question','solution','source'])
      assert.ok(h.run(`productionTopics[${i-1}][${JSON.stringify(field)}].length`)>15);
  }
  for(let id=1;id<=99;id++){
    h.run(`location.hash='#topic/${id}';route()`);
    assert.ok(h.element('#main').innerHTML.includes('Check your understanding'));
    assert.ok(!h.element('#main').innerHTML.includes('undefined'));
  }
  h.run("location.hash='#topic/99';route()");
  assert.ok(h.element('#main').innerHTML.includes('QUESTION 55 OF 55'));
  assert.ok(!h.element('#main').innerHTML.includes('#topic/100'));
});

test('old progress and session keys survive adding the new curriculum',()=>{
  const seed={topics:{16:{status:'mastered',bookmark:true,reviews:2,due:1},40:{status:'learning',reviews:1}},tasks:{'0-0':true,'7-0':true},history:[{id:16,rating:'easy',at:1}]};
  const h=harness(seed);
  assert.equal(h.run('get(16).status'),'mastered');
  assert.equal(h.run('get(40).status'),'learning');
  assert.equal(h.run("state.tasks['7-0']"),true);
  assert.equal(h.run('get(99).status'),'new');
  h.run('startPractice([99]);practicePage()');
  assert.ok(!h.element('#practice-body').innerHTML.includes('What to listen for'));
  h.click({action:'reveal'});
  assert.ok(h.element('#reveal').innerHTML.includes('atomic inventory'));
  h.click({action:'rate',rating:'good'});
  assert.equal(h.run('get(99).reviews'),1);
  assert.equal(h.run('get(99).status'),'learning');
  assert.ok(h.run('get(99).due > Date.now()+2*86400000'));
  h.click({action:'rate',rating:'good'});
  assert.equal(h.run('get(99).reviews'),1);
  const saved=JSON.parse(h.storage.get(KEY));
  assert.equal(saved.topics[16].status,'mastered');
  assert.equal(saved.tasks['0-0'],true);
  assert.equal(saved.topics[99].reviews,1);
  assert.equal(harness(saved).run('get(99).reviews'),1);
});

test('production module, practice ranges, categories, and session filters are bounded',()=>{
  const h=harness();
  h.run("location.hash='#production';route()");
  assert.equal((h.element('#main').innerHTML.match(/class="topic-row"/g)||[]).length,55);
  h.run("location.hash='#production/part-7';route()");
  assert.ok(h.element('#main').innerHTML.includes('flash-sale'));
  h.click({action:'practice-range',from:'45',to:'50'});
  assert.equal(h.run('practice.queue.length'),6);
  assert.ok(h.run('practice.queue.every(id=>id>=89&&id<=94)'));
  h.click({action:'practice-production'});
  assert.equal(h.run('practice.queue.length'),55);
  h.run("location.hash='#sessions?track=production';route()");
  assert.equal((h.element('#main').innerHTML.match(/class="card session-card"/g)||[]).length,11);
  h.run("location.hash='#sessions?track=ef-core';route()");
  assert.equal((h.element('#main').innerHTML.match(/class="card session-card"/g)||[]).length,4);
  h.run("location.hash='#lessons';route()");
  h.element('#search').value='HybridCache';h.element('#group').value='';h.element('#filter').value='all';
  h.run('filterLibrary()');
  assert.ok(h.element('#topic-results').innerHTML.includes('HybridCache'));
  h.run('dashboard()');
  assert.ok(h.element('#main').innerHTML.includes('99 essential topics'));
  assert.ok(!h.element('#main').innerHTML.includes('undefined'));
});

test('earlier progress backups import with new topics left untouched as not started',async()=>{
  const h=harness();
  const backup={format:KEY,version:1,state:{topics:{1:{status:'mastered',reviews:1},44:{status:'learning',reviews:0}},tasks:{'4-0':true},history:[]}};
  h.contextBackup=backup;
  // Pass only JSON data into the sandbox, then invoke the real import handler.
  h.run(`var importText=${JSON.stringify(JSON.stringify(backup))}`);
  await h.run('importProgress({target:{files:[{size:200,text:async()=>importText}],value:""}})');
  assert.equal(h.run('get(1).status'),'mastered');
  assert.equal(h.run('get(44).status'),'learning');
  assert.equal(h.run('get(45).status'),'new');
  assert.equal(h.run("state.tasks['4-0']"),true);
});

test('HTML loads the complete curriculum before app initialization',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  let previous=-1;
  for(const script of scripts){
    const index=html.indexOf(`src="${script}"`);
    assert.ok(index>previous,`script order: ${script}`);previous=index;
  }
  assert.ok(html.includes('href="#production"'));
});
