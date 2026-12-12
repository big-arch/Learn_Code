import * as THREE from 'three'
import type { Sensors } from '../lib/greenhouse'

export interface GreenhouseProps { water:boolean|null; fan:boolean|null; mode:string; sensors:Sensors; motion:boolean }
type Pt=[number,number,number]
const tau=Math.PI*2

// Each repeated shape is drawn once, including the hundreds of leaves, stems and frame joints.
export function createNursery(scene:THREE.Scene) {
  const cube=new THREE.BoxGeometry(), ball=new THREE.SphereGeometry(1,18,12)
  const tube=new THREE.CylinderGeometry(1,1,1,24)
  const pot=new THREE.CylinderGeometry(1,.78,1,24)
  const brass='#f3b65a', trim='#126064', dark='#103143'
  const parts=new Map<THREE.BufferGeometry,{matrix:THREE.Matrix4;color:string}[]>()
  const dummy=new THREE.Object3D(), up=new THREE.Vector3(0,1,0)
  const store=(shape:THREE.BufferGeometry,color:string)=>{
    dummy.updateMatrix()
    if(!parts.has(shape)) parts.set(shape,[])
    parts.get(shape)!.push({matrix:dummy.matrix.clone(),color})
  }
  function shape(geo:THREE.BufferGeometry,color:string,p:Pt,size:Pt,rot:Pt=[0,0,0]) {
    dummy.position.set(...p); dummy.scale.set(...size); dummy.rotation.set(...rot,'YXZ')
    store(geo,color)
  }
  function beam(a:Pt,b:Pt,r:number,color:string){
    const pt=new THREE.Vector3(...a), dir=new THREE.Vector3(...b).sub(pt)
    dummy.position.copy(pt).addScaledVector(dir,.5)
    dummy.scale.set(r,dir.length(),r)
    dummy.quaternion.setFromUnitVectors(up,dir.normalize())
    store(tube,color)
  }
  const box=(color:string,p:Pt,size:Pt,rot?:Pt)=>shape(cube,color,p,size,rot)
  const oval=(color:string,p:Pt,size:Pt,rot?:Pt)=>shape(ball,color,p,size,rot)
  const drum=(color:string,p:Pt,r:number,h:number)=>shape(tube,color,p,[r,h,r])
  const mobile=(geo:THREE.BufferGeometry,color:string,p:Pt,parent:THREE.Object3D=scene)=>{
    const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.42}))
    m.position.set(...p); parent.add(m)
    return m
  }
  // Shade and timber flooring, with the long edge facing the student.
  box('#284952',[0,-.36,0],[9.35,.68,3.65])
  for(let x=-4.5;x<=4.5;x+=.5)box(x%1?'#ae6336':'#c17c40',[x,-.02,0],[.48,.18,3.72])
  box('#5e3727',[0,-.2,1.83],[9.52,.4,.18])
  box('#d1904f',[0,-.06,1.94],[9.6,.095,.08])
  for(const x of [-4.2,-3.4,-1.8,-.9,0,.9,1.8,3.4,4.2]) oval(brass,[x,-.23,1.925],[.043,.043,.02])

  // Open-front glasshouse. Copper ridge and coloured back panes.
  const glass=new THREE.MeshStandardMaterial({color:'#63d6de',roughness:.3,transparent:true,opacity:.21,side:THREE.DoubleSide,depthWrite:false})
  for(const side of [-1,1]){
    const roof=new THREE.Mesh(new THREE.PlaneGeometry(Math.hypot(4.42,1.54),3.38),glass)
    roof.rotation.set(-Math.PI/2,0,-side*Math.atan2(1.54,4.42),'ZXY'); roof.position.set(side*2.21,4.24,0); scene.add(roof)
    for(const z of [-1.65,1.52]){
      box(trim,[side*4.04,1.78,z],[.17,3.56,.16])
      box(brass,[side*4.04,1.78,z+.085],[.042,3.56,.018])
      for(const y of [.17,3.28]) box(brass,[side*4.04,y,z],[.24,.19,.24])
      beam([0,5.01,z],[side*4.43,3.47,z],.093,trim)
      beam([0,5.1,z],[side*4.47,3.55,z],.035,brass)
      beam([side*4.04,2.58,z],[side*3.03,3.62,z],.05,trim)
    }
    box(trim,[side*4.33,3.45,0],[.18,.18,3.47])
    for(let i=1;i<6;i++) box(i%2?trim:'#3f9082',[side*.74*i,5.02-1.54*.74*i/4.42,0],[.055,.067,3.44])
  }
  for(let x=-4;x<=4;x++){
    if(x!==0) box(trim,[x,1.83,-1.65],[.065,3.66,.08])
    if(x===4)continue
    const back=new THREE.Mesh(new THREE.PlaneGeometry(.98,3.5),glass)
    back.position.set(x+.5,1.82,-1.68); scene.add(back)
    beam([x+.16,2.96,-1.66],[x+.81,3.37,-1.66],.012,'#b7ede7')
  }
  box(trim,[0,3.56,-1.63],[8.35,.15,.19])
  box(trim,[0,1.42,-1.63],[8.2,.09,.1])
  box(trim,[0,5.05,0],[.23,.16,3.6])
  for(const z of [-1.6,1.6])oval(brass,[0,5.2,z],[.105,.17,.105])

  // A drooping cable and warm work lights under the canopy.
  for (const side of [-1,1]){
    let prev:Pt=[0,4.93,1.32]
    for(let i=1;i<=16;i++){
      const t=i/16
      const pos:Pt=[3.6*side*t,4.93-t*1.32-Math.sin(Math.PI*t)*.42,1.32]
      beam(prev,pos,.013,dark)
      if(i%3===1&&i>1){
        drum(trim,[pos[0],pos[1]-.036,pos[2]],.044,.095)
        const light=mobile(ball,'#ffdc7c',[pos[0],pos[1]-.13,pos[2]])
        light.scale.set(.07,.081,.07);light.material.emissive.set('#ff8512');light.material.emissiveIntensity=1.5
      }
      prev=pos
    }
  }
  // The cage starts in front of the glass frame. The complete sweep fits inside
  // the inner ring (0.395 + 0.292 < 0.740 - 0.037), clear of the rear plate.
  for(const x of [-.49,.49]) beam([x,3.56,-1.6],[x,3.56,-1.47],.084,dark)
  const fanHeight=3.45
  const fanHub=new THREE.Group()
  fanHub.position.set(0,fanHeight,-1.2); scene.add(fanHub)
  shape(tube,dark,[0,fanHeight,-1.33],[.887,.31,.887],[Math.PI/2,0,0])
  for(const [radius,thickness,color] of [[.85,.076,brass],[.74,.037,'#82afb2']] as const){
    const rim=new THREE.TorusGeometry(radius,thickness,10,60)
    shape(rim,color,[0,fanHeight,-1.14],[1,1,1])
  }
  for(let i=0;i<5;i++){
    const a=i*tau/5
    const blade=mobile(ball,i%2?'#90ece2':'#e9fff1',[.395*Math.sin(a),.395*Math.cos(a),.12],fanHub)
    blade.scale.set(.123,.292,.055); blade.rotation.z=-a+.28
  }
  oval(brass,[0,fanHeight,-.98],[.202,.202,.11])
  oval(trim,[0,fanHeight,-.86],[.068,.068,.04])
  for(const x of [-2.04,2.04]){
    const y=3.32
    drum(dark,[x,3.78,.17],.021,.9)
    drum(brass,[x,y+.12,.17],.14,.23)
    shape(pot,trim,[x,y,.17],[.39,.22,.39],[Math.PI,0,0])
    drum(brass,[x,y-.12,.17],.39,.045)
    const bulb=mobile(ball,'#ffebb5',[x,y-.18,.17]);bulb.scale.set(.18,.16,.18)
    bulb.material.emissive.set('#ffbb4b'); bulb.material.emissiveIntensity=2.3
    const light=new THREE.PointLight('#ffb444',3.4,3.35);light.position.set(x,y-.42,.26);scene.add(light)
  }

  // Water barrel, tube to the sprinkler, level scale and valve.
  const tx=3.04, pipeY=2.58
  const lamp=mobile(ball,'#b8e4be',[tx-.31,1.75,.2]);lamp.scale.set(.082,.082,.07)
  drum(dark,[tx,.22,-.37],.66,.34)
  drum('#225466',[tx,1.2,-.37],.63,1.86)
  for(const y of [.39,1.08,1.99])drum('#709b8b',[tx,y,-.37],.664,.073)
  for(const y of [.31,2.1]) drum(brass,[tx,y,-.37],.68,.094)
  drum(trim,[tx,2.21,-.37],.48,.13)
  box(dark,[tx,1.24,.29],[.42,1.63,.12])
  const gauge=mobile(cube,'#29ccfa',[tx,.5,.376]);gauge.scale.set(.28,.02,.06);gauge.material.emissive.set('#075abc')
  for(let i=0;i<=10;i++)box('#fcf3c8',[tx+.094, .51+i*.144,.421],[i%5===0?.18:.09,.018,.03])
  beam([tx,2.12,-.37],[tx,pipeY,-.37],.068,brass)
  beam([tx,pipeY,-.37],[tx,pipeY,.77],.068,brass)
  beam([tx,pipeY,.77],[-3.55,pipeY,.77],.068,brass)
  for(const x of [-3.55,-.44,1.1,tx])oval('#db7c39',[x,pipeY,.77],[.11,.11,.11])
  for(const x of [-3.35,1.55])beam([x,pipeY,.77],[x,5-Math.abs(x)*.345,.77],.018,trim)
  const nozzles=[-3.08,-1.66,-.24,1.18]
  for(const x of nozzles){
    drum(trim,[x,2.485,.77],.065,.21)
    drum(brass,[x,2.4,.77],.117,.07)
    shape(pot,dark,[x,2.33,.77],[.185,.11,.185],[Math.PI,0,0])
    drum('#8fefef',[x,2.262,.77],.157,.022)
  }
  const dropMat=new THREE.MeshBasicMaterial({color:'#abffff'})
  const shower=new THREE.InstancedMesh(ball,dropMat,nozzles.length*18)
  shower.frustumCulled=false; scene.add(shower)

  function planter(x:number,z:number,w:number,depth:number){
    box('#85462c',[x,.36,z],[w,.56,depth])
    for(const y of [.18,.4,.6]) box(y===.4?'#a54c21':'#ce662e',[x,y,z+depth*.5],[w,.185,.068])
    box('#f5974d',[x,.68,z],[w+.06,.12,depth+.08])
    for(const side of [-1,1]){
      box('#86442c',[x+side*(w*.5-.12),.36,z+depth*.5+.06],[.185,.65,.075])
      for(const y of [.19,.57])oval(brass,[x+side*(w*.5-.12),y,z+depth*.5+.112],[.034,.034,.02])
    }
  }
  const soil=mobile(cube,'#623c2c',[-.94,.755,.62]);soil.scale.set(5.83,.08,1.24)
  planter(-.94,.62,6,1.4)
  // The secondary bed leaves the tank alcove free and keeps the canopy below the rotor.
  box('#843c29',[-.88,.25,-.94],[5.9,.36,1.04])
  box('#55312c',[-.88,.44,-.94],[5.7,.04,.96])
  const green=['#1c8349','#65bd30','#a8ce2b','#2d9b4c','#57c95c']
  const stems:THREE.Box3[]=[]
  function plant(x:number,y:number,z:number,h:number,fruit:boolean,seed:number){
    beam([x,y,z],[x,y+h,z],.026,'#387238')
    stems.push(new THREE.Box3(new THREE.Vector3(x-.049,y,z-.049),new THREE.Vector3(x+.049,y+h,z+.049)))
    for(let j=0;j<11;j++){
      const a=j*2.4+seed, size=(.32-.016*j)*Math.min(1,h+.23), v=y+h*(.17+j*.074)
      const dx=Math.cos(a)*size,dz=-Math.sin(a)*size
      oval(green[(j+seed)%5],[x+dx,v,z+dz],[size*1.22,.041,size*.48],[.28,a,.35])
    }
    if(fruit)for(let i=0;i<4;i++){
      const px=x+Math.sin(i*2+seed)*.24, py=y+.25+i*.15, pz=z+.21
      oval(i===3?'#ffa312':'#fc3525',[px,py,pz],[.167,.157,.167])
      oval('#fff5cd',[px-.078,py+.06,pz+.133],[.031,.034,.015])
      oval('#37762d',[px,py+.143,pz],[.126,.032,.115])
    }
  }
  const foliageStart=parts.get(ball)!.length
  for(let i=0;i<8;i++){
    plant(-3.45+i*.73,.8,.26,1.02+.235*Math.sin(i*2.4),i%3!==1,i)
    plant(-3.55+i*.73,.8,.98,.30+(i%3)*.086,false,i+2)
  }
  for(let i=0;i<8;i++)plant(-3.42+i*.72,.46,-.91,1.31+Math.sin(i)*.18,false,i)
  for(const x of [2.55,3.53]){
    shape(pot,'#cc6035',[x,.405,.94],[.336,.67,.336])
    drum('#ffae6b',[x,.685,.94],.372,.14);drum('#4a2a23',[x,.76,.94],.316,.038)
    plant(x,.77,.94,.43,false,4)
    for(let i=0;i<3;i++){
      const ax=x+i*.17-.17, ay=1.18+.22*(i%2), az=1.04+.11*(i%2)
      beam([x,.78,.94],[ax,ay,az],.017,'#638135')
      for(let j=0;j<7;j++)oval(x<3?'#ffbd2e':'#ff77ae',[ax+.091*Math.sin(j*tau/7),ay+.091*Math.cos(j*tau/7),az],[.062,.081,.057],[0,0,-j*tau/7])
      oval('#8c4e1b',[ax,ay,az+.047],[.071,.071,.052])
    }
  }
  // Conservative world bounds for every leaf and fruit. A fixed jet ends at its
  // first contact. The same path is used for live animation and a still frame.
  const stops=parts.get(ball)!.slice(foliageStart).map(({matrix})=>{
    const e=matrix.elements
    const extent=(axis:number)=>Math.hypot(e[axis],e[axis+4],e[axis+8])+.023
    const centre=new THREE.Vector3().setFromMatrixPosition(matrix)
    const radius=new THREE.Vector3(extent(0),extent(1),extent(2))
    return new THREE.Box3(centre.clone().sub(radius),centre.add(radius))
  })
  stops.push(...stems)
  const jets=Array.from({length:shower.count},(_,i)=>{
    const a=i*2.4, r=.27+(i%4)*.125
    const origin=new THREE.Vector3(nozzles[Math.floor(i/18)],2.245,.77)
    const end=new THREE.Vector3(origin.x+Math.sin(a)*r,.795,.69+Math.cos(a)*.495)
    const ray=new THREE.Ray(origin,end.clone().sub(origin).normalize())
    const hit=new THREE.Vector3()
    let distance=origin.distanceTo(end)
    for(const box of stops)if(ray.intersectBox(box,hit)) distance=Math.min(distance,origin.distanceTo(hit))
    return {ray,distance}
  })

  // Trailing vines follow the roof; foreground greenery hides the ends of the sill.
  for(const side of [-1,1]){
    for(let i=0;i<20;i++){
      const x=(4.04-.082*i)*side, y=3.61+i*.029
      oval(green[i%4],[x,y+.09*Math.sin(i),1.64],[.14,.17,.083],[0,0,i])
      if(i%6===0)for(let j=1;j<5;j++)oval(green[(i+j)%4],[x+.084*Math.sin(j*2),y-.112*j,1.64],[.11,.14,.081],[0,0,j])
    }
    for(let j=0;j<4;j++)plant(side*(4.06+j*.27),-.45,2.06+j*.28,.8+j*.41,false,j)
  }
  const finish=new THREE.MeshStandardMaterial({roughness:.48})
  for(const [geo,items] of parts) {
    const group=new THREE.InstancedMesh(geo,finish,items.length)
    items.forEach((item,i)=>{group.setMatrixAt(i,item.matrix);group.setColorAt(i,new THREE.Color(item.color))})
    group.castShadow=true; group.receiveShadow=true; scene.add(group)
  }
  function update(p:GreenhouseProps,t:number){
    fanHub.rotation.z=p.fan?t*5:0
    gauge.scale.y=Math.max(.01,Math.min(1,p.sensors.tank/10))*1.44
    gauge.position.y=.51+.5*gauge.scale.y
    gauge.visible=p.sensors.tank>0
    shower.visible=p.water===true
    if(p.water) {
      for(let i=0;i<shower.count;i++){
        const {ray,distance}=jets[i]
        const k=(t*1.26+i*.319)%1
        ray.at(.064+k*(distance-.128),dummy.position)
        dummy.scale.set(.022,.061,.022)
        dummy.quaternion.setFromUnitVectors(up,ray.direction)
        dummy.updateMatrix();shower.setMatrixAt(i,dummy.matrix)
      }
      shower.instanceMatrix.needsUpdate=true
    }
    soil.material.color.set(p.water?'#29221c':'#623c2c')
    lamp.material.emissive.set(p.mode==='ошибка'?'#f2360d':p.water||p.fan?'#40ff69':'#efbc72')
  }
  // Expose physical components to the renderer and the headless clearance checks.
  return { update, rotor:fanHub, shower, gauge, cropBounds:stops, soil }
}
