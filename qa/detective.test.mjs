import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { loadPyodide } from '../public/python/314.0.7/pyodide.mjs'
import { detectiveChecks, investigations } from '../src/data/detectiveCases.ts'
import { saveSolvedCase, solvedCases } from '../src/lib/detectiveStorage.ts'

const harness = await readFile(new URL('../src/workers/python-harness.py', import.meta.url), 'utf8')
const runtime = await loadPyodide({ indexURL: fileURLToPath(new URL('../public/python/314.0.7/', import.meta.url)) })
const fixes = [
  ['boats + 2','boats * 2'], ['stars > 5','stars >= 5'], ['range(1, turns)','range(1, turns + 1)'],
  ['len(seen)','len(set(seen))'], ['level + 15','level + step'], ['Rocket.fuel','self.fuel'],
]
function run(task, code, n) {
  const checks = detectiveChecks(task,n)
  runtime.globals.set('__arena_request',JSON.stringify({code,checks,stdin:String(n)}))
  const {tests,error,output} = JSON.parse(runtime.runPython(harness))
  assert.equal(error,'')
  assert.equal(tests.length,checks.length)
  return {passed:tests.every(t=>t.passed), output:output.trim()}
}

for (const [index,task] of investigations.entries()) {
  test(task.title + ' · discover, repair and test every input',()=>{
    assert.equal(run(task,task.source,task.start).output,task.expected(task.start))
    let counterexamples=0
    for (const n of task.samples) {
      const original=run(task,task.source,n)
      if(original.output!==task.expected(n)) counterexamples++
      assert.equal(original.passed,false)
      assert.equal(run(task,`print("${task.expected(n)}")`,n).passed,false,'a hardcoded output is insufficient')
      assert.deepEqual(run(task,task.source.replace(...fixes[index]),n),{passed:true,output:task.expected(n)})
    }
    assert.ok(counterexamples>0)
  })
}

test('the battery and rocket cases require working defaults and independent objects',()=>{
  assert.equal(run(investigations[4],investigations[4].source.replace('level + 15','level + 25'),50).passed,false)
  assert.equal(run(investigations[5],'print(10 - int(input()), 10)',10).passed,false)
})

test('device-only marks handle bad data, duplicates and blocked storage',()=>{
  const descriptor = Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  let raw='bad json'
  try {
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>raw,setItem:(_,value)=>{raw=value}}})
    assert.deepEqual(solvedCases(),[])
    raw='[1,1,2,9,-2,"4",false,1.1]'
    assert.deepEqual(solvedCases(),[1,2])
    assert.equal(saveSolvedCase(5),true)
    assert.equal(saveSolvedCase(6),false)
    assert.equal(saveSolvedCase(5),true)
    assert.deepEqual(solvedCases(),[1,2,5])
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('blocked')}})
    assert.deepEqual(solvedCases(),[])
    assert.equal(saveSolvedCase(0),false)
  } finally {
    if(descriptor) Object.defineProperty(globalThis,'localStorage',descriptor)
    else delete globalThis.localStorage
  }
})
