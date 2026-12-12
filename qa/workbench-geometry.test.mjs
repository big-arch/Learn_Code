import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Vector3 } from 'three'
import { buildInstrument } from '../src/components/workbenchModels.ts'

// The label and dial receive a canvas texture. Geometry runs without a browser or GPU.
function instrument(which) {
  const original=globalThis.document
  globalThis.document={createElement:()=>({getContext:()=>new Proxy({}, {get:(o,k)=>o[k]||(()=>{})})})}
  try{return buildInstrument(which)}
  finally{if(original)globalThis.document=original;else delete globalThis.document}
}
const vertices=node=>{
  const v=[]
  node.updateWorldMatrix(true,true)
  node.traverse(m=>{
    if(!m.isMesh)return
    const a=m.geometry.attributes.position
    for(let i=0;i<a.count;i++)v.push(new Vector3().fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld))
  })
  return v
}
const bounds=node=>new Box3().setFromObject(node,true)
const stationary={power:0,speed:0,water:0,label:''}

test('entire swept rotor clears pedestal, braces, housing and cage at every angle',()=>{
  const {body,dispose}=instrument('speed')
  try{
    const rotor=body.getObjectByName('rotor'), guards=body.children.filter(m=>m.name==='guard')
    assert.equal(guards.length,2)
    const moving=vertices(rotor)
    const radius=Math.max(...moving.map(p=>Math.hypot(p.x,p.y-rotor.position.y)))
    const rear=Math.min(...moving.map(p=>p.z))
    const frame=body.children.filter(o=>['stand','stand-collar','motor','bearing','brace'].includes(o.name))
    assert.equal(frame.length,8)
    const nearest=Math.max(...frame.map(o=>bounds(o).max.z))
    const clearance=rear-nearest
    // Neither the depth nor the distance to the axis changes with angle.
    assert.ok(clearance>.1,'rotor to support gap '+clearance)
    for(const g of guards){
      const gap=g.geometry.parameters.radius-g.geometry.parameters.tube-radius
      assert.ok(gap>.035,'blade to rim gap '+gap)
    }
    assert.ok(rotor.position.y-radius>.5,'blade sweep reaches pedestal')
    for(let angle=0;angle<360;angle+=5){
      rotor.rotation.z=angle*Math.PI/180
      const movingBounds=bounds(rotor)
      for(const stationaryPart of frame)assert.ok(!movingBounds.intersectsBox(bounds(stationaryPart)),stationaryPart.name+' at '+angle)
    }
  }finally{dispose()}
})
test('water and bubbles remain inside the glass from empty to full, valve cannot touch it',()=>{
  const {body,dispose,update}=instrument('water')
  try{
    const wall=body.getObjectByName('glass'),liquid=body.getObjectByName('liquid')
    const shell=bounds(wall),valve=body.getObjectByName('valve')
    const drops=body.children.filter(o=>o.name==='bubble')
    const inside=wall.geometry.parameters.radiusTop
    assert.equal(drops.length,18)
    for(let i=0;i<=100;i++){
      update({...stationary,water:i/10},.1,i*.37,false)
      assert.equal(liquid.visible,i!==0)
      assert.ok(shell.containsBox(bounds(liquid)),'liquid at '+i)
      assert.ok(!bounds(valve).intersectsBox(shell),'valve at '+i)
      for(const drop of drops.filter(d=>d.visible)){
        const radius=drop.geometry.parameters.radius*drop.scale.x
        assert.ok(Math.hypot(drop.position.x-wall.position.x,drop.position.z)+radius<inside)
        assert.ok(drop.position.y+radius<=bounds(liquid).max.y)
      }
    }
  }finally{dispose()}
})
test('twelve lamp segments and panel stay inside the lantern, label stays above plaque',()=>{
  const lamp=instrument('power'),sign=instrument('label')
  try{
    const glass=lamp.body.getObjectByName('glass')
    const lights=lamp.body.children.filter(o=>o.name==='light')
    assert.equal(lights.length,12)
    for(const part of [...lights,lamp.body.getObjectByName('panel')]){
      for(const v of vertices(part))assert.ok(Math.hypot(v.x,v.z)<glass.geometry.parameters.radiusTop)
    }
    const panel=bounds(sign.body.getObjectByName('plaque')),text=bounds(sign.body.getObjectByName('dial-face'))
    assert.ok(text.min.z>panel.max.z&&text.min.x>panel.min.x&&text.max.x<panel.max.x)
  }finally{lamp.dispose();sign.dispose()}
})
