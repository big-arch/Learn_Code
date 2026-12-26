import assert from 'node:assert/strict'
import { test } from 'node:test'
import course from '../src/data/python-course.json' with {type:'json'}
import { dispatches, ports, voyageState, suggestedCase } from '../src/data/voyage.ts'

const lessons=course.lessons
const ids=lessons.map(l=>l.id)
test('all original Python missions have a distinct brief, result and port',()=>{
  assert.equal(lessons.length,24)
  assert.equal(ports.length,course.chapters.length)
  for(const field of ['title','brief','result']){
    assert.ok(dispatches.every(d=>d[field].length>4))
    assert.equal(new Set(dispatches.map(d=>d[field])).size,lessons.length)
  }
  const {chapters}=voyageState(lessons,[])
  assert.deepEqual(chapters.flat().map(step=>lessons[step.index].id),ids)
  assert.deepEqual(chapters.map(group=>group.length),[4,4,4,4,4,4])
})
test('a quiz or another game does not complete a voyage lesson',()=>{
  const state=voyageState(lessons,[ids[0]+'-quiz','mechanism-v1-light','island-1'])
  assert.equal(state.total,0)
  assert.equal(state.next.index,0)
})
test('replays, delayed sync and finishing the last lesson early',()=>{
  const sync=[ids[23],ids[0],ids[0],ids[2],ids[3]]
  const state=voyageState(lessons,Object.freeze(sync))
  assert.equal(state.finished,false)
  assert.equal(state.next.index,1)
  assert.deepEqual(state.cleared,[3,0,0,0,0,1])
  assert.equal(voyageState(lessons,[...sync,ids[1]]).next.chapter,1)
})
test('each checkpoint and the final log are derived from existing progress',()=>{
  for(let i=0;i<=ids.length;i++){
    const state=voyageState(lessons,ids.slice(0,i))
    assert.equal(state.total,i)
    assert.equal(state.finished,i===ids.length)
    assert.equal(state.next?.index,i===ids.length?undefined:i)
    assert.equal(state.cleared.filter(n=>n===4).length,Math.floor(i/4))
  }
  assert.equal(voyageState(lessons,[]).total,0)
})

test('only matching unsolved cases after an unsuccessful or assisted attempt',()=>{
  const attempt={kind:'attempt',variant:'lesson',version:1,lesson:ids[9],passed:false,helped:false,at:'2026-12-25'}
  const newer={...attempt,at:'2026-12-26',passed:true}
  assert.deepEqual(suggestedCase([attempt],[],1),{index:2,lesson:ids[9],helped:false})
  assert.equal(suggestedCase([attempt,newer],[],1),undefined)
  assert.equal(suggestedCase([newer,attempt],[],1),undefined)
  assert.equal(suggestedCase([attempt],[],2),undefined)
  assert.equal(suggestedCase([attempt],[2],1),undefined)
  assert.equal(suggestedCase([{...attempt,lesson:ids[0]}],[],1),undefined)
  assert.equal(suggestedCase([{...newer,helped:true}],[],1).helped,true)
  assert.equal(suggestedCase([{...attempt,variant:'review'}],[],1),undefined)
})
