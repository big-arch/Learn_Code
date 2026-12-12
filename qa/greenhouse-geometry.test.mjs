import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { createNursery } from '../src/components/greenhouseModel.ts'

function nursery(){
  const scene=new THREE.Scene()
  const model=createNursery(scene)
  scene.updateMatrixWorld()
  return {scene,...model}
}

const state=(tank,active=true)=>({
  sensors:{tank,moisture:22,temperature:33},
  fan:active,water:active,mode:'',motion:true,
})

test('rotor sweep clears both rings, rear plate, glass, structure, crops and supply pipe',()=>{
  const {scene,rotor,update}=nursery()
  const centre=rotor.position
  const vertex=new THREE.Vector3()
  let sweep=0, z0=Infinity,z1=-Infinity
  for(let frame=0;frame<120;frame++){
    update(state(5),frame*.029)
    scene.updateMatrixWorld()
    for(const blade of rotor.children){
      const points=blade.geometry.attributes.position
      for(let i=0;i<points.count;i++){
        vertex.fromBufferAttribute(points,i).applyMatrix4(blade.matrixWorld)
        sweep=Math.max(sweep,Math.hypot(vertex.x-centre.x,vertex.y-centre.y))
        z0=Math.min(z0,vertex.z);z1=Math.max(z1,vertex.z)
      }
    }
  }
  assert.ok(sweep>.5&&z1>z0,'blades have measurable length and depth')
  const m=new THREE.Matrix4()
  let rings=0
  for(const group of scene.children){
    if(!group.isInstancedMesh)continue
    const geo=group.geometry
    if(geo instanceof THREE.TorusGeometry){
      rings++
      assert.ok(geo.parameters.radius-geo.parameters.tube-sweep>.01,'inner rim clearance')
      continue
    }
    geo.computeBoundingBox()
    for(let i=0;i<group.count;i++){
      group.getMatrixAt(i,m)
      const bounds=geo.boundingBox.clone().applyMatrix4(m)
      if(bounds.max.z<z0 || bounds.min.z>z1)continue
      const closest=bounds.clampPoint(centre,new THREE.Vector3())
      if(Math.hypot(closest.x-centre.x,closest.y-centre.y)>sweep)continue
      // Only the centre cap joining the blades may occupy this volume.
      const pivot=bounds.getCenter(new THREE.Vector3())
      assert.ok(geo instanceof THREE.SphereGeometry&&Math.abs(pivot.x-centre.x)<.001&&
        Math.abs(pivot.y-centre.y)<.001&&bounds.max.x-centre.x<.21,
        'fixed geometry crosses rotor at '+pivot.toArray().join(', '))
    }
  }
  assert.equal(rings,2)
})

test('spray stops at foliage or soil and respects tank gauge over 120 frames',()=>{
  const {shower,gauge,soil,cropBounds,update}=nursery()
  const m=new THREE.Matrix4(), p=new THREE.Vector3()
  const soilTop=soil.position.y+soil.scale.y/2
  assert.ok(cropBounds.length>100&&shower.count>0)
  for(let frame=0;frame<120;frame++){
    const level=frame%11
    update(state(level),frame*.029)
    assert.equal(gauge.visible,level>0)
    if(level>0){
      assert.ok(Math.abs(gauge.position.y-gauge.scale.y/2-.51)<1e-6)
      assert.ok(Math.abs(gauge.position.y+gauge.scale.y/2-(.51+level*.144))<1e-6)
    }
    assert.ok(shower.visible)
    for(let i=0;i<shower.count;i++){
      shower.getMatrixAt(i,m)
      // The bounds already include the width of each drop. Test its centre and both ends.
      for(const y of [-1,0,1]){
        p.set(0,y,0).applyMatrix4(m)
        assert.ok(p.y>=soilTop&&p.y<=2.25,'drop stays below its nozzle and above soil')
        assert.ok(!cropBounds.some(box=>box.containsPoint(p)),'drop penetrates a leaf, stem or fruit')
      }
    }
  }
  update(state(0,false),8)
  assert.equal(shower.visible,false)
  assert.equal(gauge.visible,false)
})
