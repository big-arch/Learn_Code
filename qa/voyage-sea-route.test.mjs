import test from 'node:test'
import assert from 'node:assert/strict'
import { home, mooring, passage } from '../src/components/voyageSeaRoute.ts'

const islands=[0,1,2,3,4,5]
const lateral=.49 // hull radius .445 plus pitch and a safety margin
function checkLane(from,index){
  const legs=passage(from,index)
  assert.deepEqual(legs.at(-1),mooring(index))
  for(const to of legs){
    assert.ok(to.x===from.x||to.z===from.z,'horizontal lane or vertical strait')
    const x0=Math.min(from.x,to.x)-lateral,x1=Math.max(from.x,to.x)+lateral
    const z0=Math.min(from.z,to.z)-lateral,z1=Math.max(from.z,to.z)+lateral
    for(const i of islands){
      const {x,z}=home(i)
      // Conservative axis-aligned envelope includes outermost rocks and dock posts.
      assert.ok(x0>x+2.5||x1<x-2.5||z0>z+2.7||z1<z-2.3,'ship crosses island '+i)
    }
    from=to
  }
}
test('ship clears all six shores and piers on every passage including mid-route changes',()=>{
  for(const from of islands)for(const to of islands){
    let start=mooring(from)
    checkLane(start,to)
    for(const end of passage(start,to)){
      for(const fraction of [.125,.5,.875]){
        const mid={x:start.x+(end.x-start.x)*fraction,z:start.z+(end.z-start.z)*fraction}
        for(const change of islands)checkLane(mid,change)
      }
      start=end
    }
  }
})
