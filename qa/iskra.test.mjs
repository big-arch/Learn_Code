import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {loadPyodide} from '../public/python/314.0.7/pyodide.mjs'
import {challenges, feedback, following, solved} from '../src/views/iskra/challenges.ts'
import {countIskra, suggestIskra, iskraItems} from '../src/data/iskraRoute.ts'
import {solutions} from './iskra-fixtures.mjs'
import course from '../src/data/python-course.json' with {type:'json'}

const harness=await readFile(new URL('../src/workers/python-harness.py',import.meta.url),'utf8')
const py=await loadPyodide({indexURL:fileURLToPath(new URL('../public/python/314.0.7/',import.meta.url))})
function run(task,code){
  py.globals.set('__arena_request',JSON.stringify({code,checks:task.rules,stdin:task.stdin??''}))
  return JSON.parse(py.runPython(harness))
}
test('Iskra has two distinct exercises for every Python lesson with separate records',()=>{
  assert.equal(challenges.length,course.lessons.length*2)
  assert.equal(new Set(challenges.map(c=>c.id)).size,48)
  assert.equal(new Set(challenges.map(c=>c.title)).size,48)
  assert.equal(new Set(challenges.map(c=>c.goal)).size,48)
  assert.equal(new Set(solutions).size,48)
  assert.equal(challenges[0].starter,'')
  assert.deepEqual(challenges.map(c=>c.id),iskraItems.map(c=>c.id))
  for(const [i,c] of challenges.entries()){
    assert.equal(c.lesson,1+Math.floor(i/2))
    assert.equal(c.extra,i%2===1)
    assert.ok(c.hints.length===3&&c.hints.every(h=>h.length>=20))
    assert.ok(c.rules.length>=2)
    assert.ok(!course.lessons.some(l=>l.id===c.id||l.solution===solutions[i]))
    assert.ok((c.kind==='С нуля')===(c.starter===''))
  }
})
test('Open the next unfinished exercise, never grant credit for the course or earlier demos',()=>{
  const ids=challenges.map(c=>c.id)
  const courseIds=course.lessons.map(l=>l.id)
  assert.equal(countIskra(courseIds),0)
  assert.equal(suggestIskra(courseIds,{}),0)
  assert.equal(suggestIskra([ids[0]],{}),2)
  assert.equal(suggestIskra([],{[ids[24]]:'n=1'}),24)
  assert.equal(suggestIskra([],{[ids[24]]:'n=1'},9),16)
  assert.equal(suggestIskra([ids[16]],{},9),17)
  assert.deepEqual(following(0,[ids[0]]),{another:2,alternate:1})
  assert.equal(following(1,ids).another,null)
  const completed=[]
  let i=0
  while(i!==null){
    assert.ok(!completed.includes(ids[i]))
    completed.push(ids[i])
    i=following(i,completed).another
  }
  assert.equal(countIskra(completed),48)
  assert.deepEqual(completed,[...ids.filter((_,i)=>i%2===0),...ids.filter((_,i)=>i%2===1)])
})
for(const [i,c] of challenges.entries()){
  test(c.title+' · requires student work',()=>{
    for(const code of ['',c.starter,'# пока пусто',...(i?['print('+JSON.stringify(c.target)+')']:[])]){
      const r=run(c,code)
      assert.ok(!solved(c,r),c.title+' accepted '+code)
      assert.ok(r.error||feedback(c,r))
    }
    if(c.kind==='Исправь'){
      const r=run(c,c.starter)
      assert.ok(r.error||r.output.trim()!==c.target,c.title+' looks correct initially')
    }
  })
  test(c.title+' · real Python, separate checks and trace',()=>{
    const r=run(c,solutions[i])
    assert.ok(solved(c,r),JSON.stringify({error:r.error,output:r.output,tests:r.tests}))
    assert.equal(r.output.trimEnd(),c.target)
    assert.equal(r.trace.at(-1).output,r.output)
    assert.equal(feedback(c,r),c.reward)
  })
}
test('valid variations work and matching text alone cannot replace the requested operation',()=>{
  for(const program of [`print('Искра, проснись!')`, 'print("Искра,", "проснись!", end="")']){
    assert.ok(solved(challenges[0],run(challenges[0],program)))
  }
  const cases=[
    [0,'print("Искра, ",end="")\nprint("проснись!")'],
    [0,'print("Искра, проснись!\\n")'],
    [1,'print("Маяк\\nПриём")'],
    [30,'def rope(a,b): return 2*(a+b)\nprint(16)'],
    [44,'def ready(n): return n>=5\nassert not ready(4) and ready(5)\nassert True\nprint(ready(5))'],
  ]
  for(const [index,source] of cases)assert.ok(!solved(challenges[index],run(challenges[index],source)),source)
})
test('Probe changes input without adding hidden output or steps',()=>{
  const task=challenges[6]
  const wrong=run(task,'depth = int(input())\nprint(9)')
  assert.deepEqual(wrong.tests.map(t=>t.passed),[true,false,false])
  assert.equal(wrong.trace.length,2)
  assert.equal(wrong.output,'9\n')
  assert.equal(feedback(task,wrong),task.rules[1].help)
  assert.ok(!solved(task,{...wrong,tests:[]}))
  assert.ok(!solved(task,{...wrong,tests:wrong.tests.slice(0,1)}))
  assert.ok(!solved(task,{...wrong,tests:wrong.tests.map(t=>({...t,passed:true})),error:'stopped'}))
})
