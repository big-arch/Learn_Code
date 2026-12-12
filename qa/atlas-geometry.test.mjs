import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Object3D } from 'three'
import { makeSlots, placeCard } from '../src/lib/atlasLayout.ts'

// Enclose every focus state by its two extremes. During shuffle the cards shrink
// towards their own centres, so the same separating planes cover that animation.
function sweep(slot){
  const corners=[],transform=new Object3D()
  for(const focus of [0,1]){
    placeCard(transform,{...slot,focus},0)
    for(const x of [-.5,.5])for(const y of [-.5,.5])corners.push(new Vector3(x,y,0).applyMatrix4(transform.matrix))
  }
  const axes=[new Vector3(1,0,0),new Vector3(0,1,0)].map(v=>v.applyQuaternion(transform.quaternion))
  return {corners,axes,center:slot.center}
}
function gap(a,b){
  const axis=b.center.clone().sub(a.center).normalize()
  const candidates=[axis,...a.axes,...b.axes]
  let best=0
  for(const n of candidates){
    const x=a.corners.map(v=>v.dot(n)),y=b.corners.map(v=>v.dot(n))
    best=Math.max(best,Math.min(...x)-Math.max(...y),Math.min(...y)-Math.max(...x))
  }
  return best
}
test('hovered cards remain separate around both poles and the back seam of the sphere',()=>{
  const slots=makeSlots().map(sweep),near=[]
  for(let i=0;i<slots.length;i++)for(let j=i+1;j<slots.length;j++){
    if(slots[i].center.distanceTo(slots[j].center)>.36)continue
    if(gap(slots[i],slots[j])<.0003)near.push([i,j])
  }
  assert.equal(near.length,0,'could not verify separation at '+JSON.stringify(near.slice(0,5)))
})
