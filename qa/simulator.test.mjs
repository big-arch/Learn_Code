import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { loadPyodide } from '../public/python/314.0.7/pyodide.mjs'
import { simulate } from '../src/lib/simulator.ts'
import { investigations } from '../src/data/detectiveCases.ts'

const harness=await readFile(new URL('../src/workers/python-harness.py',import.meta.url),'utf8')
const {lessons}=JSON.parse(await readFile(new URL('../src/data/python-course.json',import.meta.url),'utf8'))
const runtime=await loadPyodide({indexURL:fileURLToPath(new URL('../public/python/314.0.7/',import.meta.url))})
function recording(code,stdin='',checks=[]){
  runtime.globals.set('__arena_request',JSON.stringify({code,stdin,checks}))
  const result=JSON.parse(runtime.runPython(harness))
  const at=index=>simulate(result,code,index)
  return {result,at,frames:result.trace.map((_,i)=>at(i)),final:at(Infinity)}
}

test('Iskra: all three expression choices match real Python at every step and input',async()=>{
  const cards=JSON.parse(await readFile(new URL('../src/views/iskra/traces.json',import.meta.url),'utf8'))
  assert.equal(cards.length,3)
  for(const [i,variants] of cards.entries()){
    const task=investigations[i]
    const target=variants[0].part
    assert.ok(task.source.includes(target))
    assert.equal(variants.length,3)
    let solutions=0
    for(const {part,traces} of variants){
      const code=task.source.replace(target,part)
      assert.equal(traces.length,task.samples.length)
      let correct=true
      for(const [j,value] of task.samples.entries()){
        const {result,frames}=recording(code,String(value))
        assert.equal(result.error,'')
        assert.deepEqual(traces[j],frames.map(step=>[
          step.line,step.rows.filter(r=>r.change!=='removed').map(r=>[r.value.name,r.value.value]),step.output.trim()
        ]),task.title+' · '+part+' · '+value)
        if(result.output.trim()!==task.expected(value))correct=false
      }
      if(correct)solutions++
    }
    assert.equal(solutions,1)
  }
})

test('every course solution and demo shows its real terminal output and variables',()=>{
  assert.equal(lessons.length,24)
  for(const lesson of lessons)for(const demo of [true,false]){
    const {result,final}=recording(demo?lesson.example:lesson.solution,lesson.stdin,demo?[]:lesson.checks)
    assert.equal(result.error,'',lesson.id)
    assert.equal(final.signal,demo?'active':'complete',lesson.id)
    assert.equal(final.output,result.output,lesson.id)
    assert.deepEqual(final.rows.filter(r=>r.change!=='removed').map(r=>r.value),result.variables,lesson.id)
  }
})
test('rewinding a loop shows the selected iteration, never the values from the last visited step',()=>{
  const {frames,at}=recording('coins = 5\nfor i in range(3):\n    coins += 2\nprint(coins)')
  const loops=frames.filter(frame=>frame.line===3)
  assert.deepEqual(frames.map(frame=>frame.coins),[5,5,7,7,9,9,11,11,11])
  assert.deepEqual(loops.map(f=>f.coins-f.restingCoins),[2,2,2])
  assert.deepEqual(loops.map(f=>[f.marker.old,f.marker.text]),[['5','7'],['7','9'],['9','11']])
  assert.deepEqual(at(loops[0].index),loops[0])
  assert.equal(at(0).rows[0].change,'new')
  assert.equal(at(0).output,'')
})
test('a function invocation sees only its own arguments, even during recursion',()=>{
  const {frames}=recording('n=55\ndef lift(n):\n    n+=1\n    if n<4: lift(n)\nlift(1)\nlift(4)')
  assert.deepEqual(frames.filter(f=>f.line===3).map(f=>[f.marker.old,f.marker.text]),
    [['1','2'],['2','3'],['3','4'],['4','5']])
  assert.equal(frames.at(-1).rows[0].change,'stable')
})
test('loop advice reads the iteration variable and distinguishes for from while',()=>{
  const {frames}=recording("for name in ['Риф', 'Бриз']:\n    print(name)\nwhile False:\n    pass")
  const loop=frames.filter(f=>f.line===1)
  assert.match(loop[0].note,/name = 'Риф'/)
  assert.match(loop[1].note,/name = 'Бриз'/)
  assert.match(loop.at(-1).note,/элементы закончились/)
  assert.ok(frames.some(f=>f.note.includes('while')))
})
test('input, conversion and deletion have distinct station and memory changes',()=>{
  const {frames}=recording('x=input("Число? ")\nx=int(x)\nprint("input()")\ndel x','3')
  assert.equal(frames[0].station,'input')
  assert.equal(frames[0].output,'Число? ')
  assert.equal(frames[0].coins,undefined)
  assert.equal(frames[1].coins,3)
  assert.equal(frames[1].rows[0].before.type,'str')
  assert.equal(frames[1].rows[0].value.type,'int')
  assert.equal(frames[2].station,'output')
  assert.equal(frames[3].rows[0].change,'removed')
})
test('coin geometry only represents small exact nonnegative integers',()=>{
  const {frames}=recording("coins='4'\ncoins=2.5\ncoins=True\ncoins=-1\ncoins=13\ncoins=0\ncoins=12")
  assert.deepEqual(frames.map(f=>f.coins),[undefined,undefined,undefined,undefined,undefined,0,12])
})
test('a repeated Unicode output tail does not hide a print or invent one at the end',()=>{
  const {frames}=recording("print('🪙'*2100, end='')\nprint('🪙',end='')\npass")
  assert.equal(frames[0].clipped,true)
  assert.equal(frames[1].station,'output')
  assert.equal(frames[1].marker.text,'🪙')
  assert.equal(frames[2].station,'memory')
  assert.equal(frames[2].clipped,false)
  assert.equal(frames[2].output,'🪙'.repeat(2101))
})
test('a truncated trace has a terminal state with no speculative line or before value',()=>{
  const {final}=recording('n=0\nfor i in range(500):\n    n+=2\nprint(n)')
  assert.equal(final.count,121)
  assert.equal(final.output,'1000\n')
  assert.equal(final.line,undefined)
  assert.equal(final.rows[0].value.value,'1000')
  assert.ok(final.rows.every(row=>row.change==='stable'&&!row.before))
})
test('syntax error, handled exception and empty submissions have independent states',()=>{
  const bad=recording('x=1\nprint(').final
  assert.equal(bad.line,2)
  assert.equal(bad.signal,'error')
  const rescued=recording('try:\n    x=int("a")\nexcept ValueError:\n    x=0\nprint(x)')
  assert.ok(rescued.frames.some(f=>f.signal==='error'))
  assert.equal(rescued.final.output,'0\n')
  assert.equal(rescued.final.signal,'active')
  assert.equal(simulate(null,'',0).signal,'waiting')
})
test('a checker which mutates a list must not change the recorded final frame',()=>{
  const {final}=recording('items=[1]','',[{label:'Check',expression:'items.pop()==1'}])
  assert.equal(final.rows[0].value.value,'[1]')
  assert.equal(final.signal,'complete')
})
