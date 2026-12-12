import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Point } from '../types'
import { useProgress } from '../state/useProgress'
import './robot-world.css'

interface Props { position: Point; goal: Point; path: Point[]; color: string }
type Frame = Props & { motion: boolean }
const side = 1.38
const coord = (n: number) => (Math.max(0, Math.min(2,n))-1)*side

// The miniature and its 2D equivalent read the same coordinates. Never move a
// mesh outside the docking station if a learner issued an invalid command.
export function RobotWorld({ position, goal, path, color }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const update = useRef<((props: Frame) => void) | null>(null)
  const [fallback, setFallback] = useState(false)
  const { progress } = useProgress()
  const goalX = goal.x, goalY = goal.y
  useEffect(() => {
    if (!host.current || fallback) return
    const container = host.current
    let renderer: THREE.WebGLRenderer
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }) }
    catch { queueMicrotask(() => setFallback(true)); return }
    renderer.setPixelRatio(Math.min(2, Math.max(1.4, devicePixelRatio)))
    renderer.domElement.setAttribute('aria-hidden', 'true')
    container.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(-3, 3, 3, -3, .1, 70)
    camera.position.set(2.05, 7.2, 9.4)
    camera.lookAt(0, .18, 0)
    scene.add(new THREE.HemisphereLight('#ecf4ff', '#6c78d7', 1.85))
    const key = new THREE.DirectionalLight('#fff4df', 2.4)
    key.position.set(-4,7,4)
    const rim = new THREE.DirectionalLight('#69cbff', 3.25)
    rim.position.set(3,2,-6)
    scene.add(key,rim)
    const cache = new Map<string, THREE.BufferGeometry>()
    const materials = new Map<string,THREE.Material>()
    function geometry(id:string, create:()=>THREE.BufferGeometry){
      if(!cache.has(id))cache.set(id,create())
      return cache.get(id)!
    }
    function material(shade:string){
      if(!materials.has(shade)){
        materials.set(shade, shade.startsWith('!')
          ? new THREE.MeshBasicMaterial({color:shade.slice(1)})
          : new THREE.MeshStandardMaterial({color:shade,roughness:.48,metalness:.15}))
      }
      return materials.get(shade)!
    }
    function mesh(parent:THREE.Object3D,g:THREE.BufferGeometry,c:string,x:number,y:number,z:number) {
      const m=new THREE.Mesh(g,material(c))
      m.position.set(x,y,z);parent.add(m)
      return m
    }
    function block(parent:THREE.Object3D,c:string,x:number,y:number,z:number,w:number,h:number,d:number,r=.05) {
      return mesh(parent,geometry([w,h,d,r].join('/'),()=>new RoundedBoxGeometry(w,h,d,2,r)),c,x,y,z)
    }
    function ball(parent:THREE.Object3D,c:string,x:number,y:number,z:number,s:number) {
      const b=mesh(parent,geometry('ball',()=>new THREE.SphereGeometry(1,20,12)),c,x,y,z)
      b.scale.setScalar(s);return b
    }
    function hoop(parent:THREE.Object3D,c:string,x:number,y:number,z:number,r:number,thickness=.016) {
      const ring=mesh(parent,geometry('ring'+r+'/'+thickness,()=>new THREE.TorusGeometry(r,thickness,6,48)),c,x,y,z)
      ring.rotation.x=Math.PI/2;return ring
    }
    function group(parent:THREE.Object3D,x=0,y=0,z=0){
      const g=new THREE.Group();parent.add(g);g.position.set(x,y,z)
      return g
    }
    const dark='#111935',steel='#354672',ice='#cce7fe',gold='#ffa816',blue='!#76eeff'
    const base=group(scene)
    block(base,dark,0,-.62,0,3.55,.65,3.55,.33)
    block(base,'#365690',0,-.49,0,4.28,.34,4.28,.15)
    block(base,blue,0,-.34,0,4.34,.065,4.34,.03)
    block(base,'#182a53',0,-.19,0,4.45,.3,4.45,.14)
    // Landing gear, signal beacons, side conduits and inset running lights.
    for (let k=0;k<4;k++) {
      const edge=group(base)
      edge.rotation.y=k*Math.PI*.5
      block(edge,steel,0,-.28,2.22,1.54,.34,.17)
      block(edge,dark,0,-.26,2.31,1.27,.2,.047)
      for(let i=-3;i<=3;i++)block(edge,i===0?blue:ice,i*.162,-.26,2.34,.08,.105,.028,.012).rotation.z=-.22
      for(const sign of [-1,1]){
        block(edge,ice,sign*1.35,-.15,2.18,.94,.19,.19)
        block(edge,blue,sign*1.35,-.14,2.28,.67,.047,.03)
      }
      const pad=group(edge,2.05,0,2.05)
      block(pad,steel,0,-.36,0,.54,.62,.54,.12)
      block(pad,dark,0,-.025,0,.36,.13,.36)
      block(pad,'!#ffd172',0,.09,0,.18,.17,.18)
      block(pad,'!#fff7cd',0,.19,0,.135,.05,.135)
    }
    const pads=Array.from({length:9},(_,i)=>{
      const x=coord(i%3),z=coord(Math.floor(i/3))
      block(base,'#647cb3',x,.01,z,1.29,.12,1.29,.057)
      const top=block(scene,'#294576',x,.075,z,1.235,.08,1.235,.04)
      for(const a of [-1,1]) for(const b of [-1,1]){
        block(base,'#8cb4df',x+.49*a,.12,z+.49*b,.095,.012,.047,.006)
      }
      return top
    })
    const gx=coord(goalX),gz=coord(goalY)
    hoop(base,'!'+color,gx,.148,gz,.43,.023)
    hoop(base,ice,gx,.14,gz,.364,.01)
    // Batch repeated details once. The moving robot and tile colours stay independent.
    const repeated = new Map<string,Array<THREE.Mesh<THREE.BufferGeometry,THREE.Material>>>()
    base.updateMatrixWorld()
    base.traverse(o=>{
      if(!(o instanceof THREE.Mesh))return
      const id=o.geometry.uuid+o.material.uuid
      if(!repeated.has(id))repeated.set(id,[])
      repeated.get(id)!.push(o)
    })
    for(const parts of repeated.values()){
      if(parts.length<2)continue
      const merged=new THREE.InstancedMesh(parts[0].geometry,parts[0].material,parts.length)
      parts.forEach((m,i)=>{merged.setMatrixAt(i,m.matrixWorld);m.removeFromParent()})
      scene.add(merged)
    }
    const crystal=group(scene,gx,.78,gz)
    const gem=mesh(crystal,geometry('crystal',()=>new THREE.OctahedronGeometry(.35)),color,0,0,0)
    gem.scale.y=1.45
    gem.material=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.42,roughness:.12,flatShading:true})
    materials.set('gem',gem.material)
    const aura=hoop(crystal,'!'+color,0,0,0,.46,.012)
    aura.rotation.x=1.15;aura.rotation.y=.3
    const sparkles=Array.from({length:7},(_,i)=>ball(crystal,i%2?'!'+color:'!#fffdea',0,0,0,.018+(i%3)*.006))
    const pulse=hoop(scene,'!'+color,gx,.146,gz,.49,.012)
    const robot=group(scene)
    const shadow=mesh(scene,geometry('contact',()=>new THREE.CircleGeometry(.33,36)),dark,0,.119,0)
    shadow.rotation.x=-Math.PI/2
    const torso=group(robot,0,.48,0)
    // Rounded pressure suit, gloves, hydraulic joints and rear power pack.
    block(torso,steel,0,.02,-.19,.48,.4,.31,.13)
    block(torso,gold,0,0,0,.5,.42,.43,.15)
    block(torso,'#fff8dd',0,0,.16,.38,.31,.16,.07)
    block(torso,dark,0,.025,.252,.225,.135,.036,.018)
    block(torso,blue,0,.025,.275,.136,.044,.023,.012)
    const boots:THREE.Group[]=[],arms:THREE.Group[]=[]
    for(const sign of [-1,1]){
      const arm=group(torso,.32*sign,.1)
      arm.rotation.z=sign*.25
      ball(arm,steel,0,0,0,.096)
      block(arm,gold,0,-.12,0,.161,.213,.194,.067)
      ball(arm,dark,0,-.253,.032,.099)
      arms.push(arm)
      const foot=group(robot,sign*.15,.12,0)
      block(foot,steel,0,.09,0,.155,.19,.159)
      block(foot,dark,0,-.05,.035,.233,.103,.34)
      block(foot,'#f7f5ed',0,.015,.045,.24,.142,.335,.069)
      boots.push(foot)
    }
    const head=group(torso,0,.55,0)
    block(head,gold,0,0,0,.96,.73,.77,.224)
    block(head,'#ffe173',0,.02,.065,.943,.675,.72,.202)
    block(head,dark,0,0,.206,.924,.63,.58,.212)
    block(head,'#102b47',0,.013,.239,.86,.554,.552,.207)
    const eyes:THREE.Mesh[]=[]
    for(const sign of [-1,1]){
      const eye=block(head,blue,.169*sign,.04,.509,.085,.185,.028,.021)
      eyes.push(eye)
      block(head,'!#ff8664',.238*sign,-.08,.496,.092,.028,.024)
      ball(head,steel,.466*sign,0,-.012,.14)
      ball(head,gold,.51*sign,0,-.012,.127)
    }
    block(head,ice,0,.218,.448,.157,.025,.024,.01)
    block(head,steel,.244,.4,-.088,.038,.19,.038,.017)
    ball(head,blue,.244,.511,-.088,.072)
    head.rotation.x=-.38
    robot.rotation.y=.22
    const visited=material('#168b9b'),finish=material('#239780')
    const start=material('#294576')
    let frame=0,active=true,paused=true,last=0,clock=0,age=0
    const origin=new THREE.Vector3(),target=new THREE.Vector3()
    let ready=false,reached=false
    function draw(now:number) {
      frame=0
      if(!active||document.hidden||!ready)return
      const dt=last?Math.min((now-last)/1000,.06):0
      last=now
      if(!paused){clock+=dt;age+=dt}
      const t=paused?1:Math.min(1,age/.285)
      const hop=Math.sin(t*Math.PI)
      robot.position.lerpVectors(origin,target,t*t*(3-2*t))
      robot.position.y+=hop*.255
      shadow.position.set(robot.position.x,.119,robot.position.z)
      shadow.scale.setScalar(1-hop*.3)
      const sway=paused?0:Math.sin(clock*2.4)
      torso.position.y=.48+sway*.021
      head.rotation.y=sway*.105
      head.rotation.z=-hop*.085
      robot.rotation.y=.22+hop*.53*Math.sign(target.x-origin.x)
      for(const [i,eye] of eyes.entries()){
        eye.scale.y=paused?1:Math.max(.07,Math.min(1,Math.abs(clock%4-3)*13))
        boots[i].rotation.x=(i?1:-1)*hop*.66
        arms[i].rotation.z=(i?1:-1)*(.29+hop*.53+sway*.064+(reached ? .48 : 0))
      }
      crystal.rotation.y=clock*1.3
      // Shrink and lift the crystal before the helmet can cross its outer orbit,
      // also when scrubbing backwards. The clearance includes both headphones.
      const distance=Math.hypot(robot.position.x-gx,robot.position.z-gz)
      const clearance=THREE.MathUtils.clamp((distance-.8)/.56,0,1)
      crystal.position.y=.8+sway*.067+(1-clearance)*.4
      crystal.scale.setScalar(clearance)
      crystal.visible=clearance>.01
      pulse.scale.setScalar(1+(paused?0:(clock*.69%1))*.138)
      sparkles.forEach((s,i)=>{const a=i*2.4; s.position.set(Math.sin(a)*.44,((clock*.38+i/7)%1)-.47,Math.cos(a)*.44)})
      renderer.render(scene,camera)
      if(!paused)request()
    }
    function request(){
      if(!frame&&active&&!document.hidden&&ready)frame=requestAnimationFrame(draw)
    }
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
    let motion=true
    const refresh=()=>{paused=!motion||reduced.matches;last=0;request()}
    update.current=state=>{
      const { position:p }=state
      motion=state.motion
      const x=coord(p.x),z=coord(p.y)
      if(!ready||target.x!==x||target.z!==z){
        origin.copy(robot.position);target.set(x,.132,z)
        age=0
        if(!ready||Math.abs(x-origin.x)+Math.abs(z-origin.z)>side+.01){
          origin.copy(target);age=1
        }
      }
      ready=true
      reached=p.x===goalX&&p.y===goalY
      pads.forEach((m,i)=>{
        const seen=state.path.some(point=>point.x===i%3&&point.y===Math.floor(i/3))
        m.material=reached&&p.x===i%3&&p.y===Math.floor(i/3)?finish:seen?visited:start
      })
      refresh()
    }
    const resize=()=>{
      const w=container.clientWidth,h=container.clientHeight
      if(!w||!h)return
      const ratio=w/h,extent=Math.max(5.02,5.99/ratio)
      camera.left=-extent*ratio/2;camera.right=-camera.left
      camera.top=extent/2;camera.bottom=-camera.top
      camera.updateProjectionMatrix()
      renderer.setSize(w,h,false)
      request()
    }
    const observer = new ResizeObserver(resize)
    const visibility=new IntersectionObserver(([entry])=>{active=entry.isIntersecting;refresh()})
    observer.observe(container);visibility.observe(container);resize()
    const lost=(event:Event)=>{event.preventDefault();setFallback(true)}
    renderer.domElement.addEventListener('webglcontextlost',lost)
    document.addEventListener('visibilitychange',refresh)
    reduced.addEventListener('change',refresh)
    return ()=>{
      active=false
      update.current=null
      observer.disconnect();visibility.disconnect();cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange',refresh)
      reduced.removeEventListener('change',refresh)
      renderer.domElement.removeEventListener('webglcontextlost',lost)
      scene.traverse(o=>{if(o instanceof THREE.InstancedMesh)o.dispose()})
      cache.forEach(g=>g.dispose());materials.forEach(m=>m.dispose())
      renderer.dispose();renderer.domElement.remove()
    }
  },[color,goalX,goalY,fallback])
  useEffect(()=>{update.current?.({position,goal,path,color,motion:progress.motion})},[position,goal,path,color,progress.motion])
  return <div className="robot-world spark-world" role="img" aria-label={'Искра, столбец ' + (position.x + 1) + ', строка ' + (position.y + 1) + '. Кристалл, столбец ' + (goal.x + 1) + ', строка ' + (goal.y + 1)}>
    <div className="spark-planet" aria-hidden="true"/><div className="spark-moon" aria-hidden="true"/>
    <div ref={host} className="robot-canvas" hidden={fallback} />
    {fallback && <div className="spark-flat">{Array.from({ length:9 },(_,i)=><div key={i} className={path.some(p=>p.x===i%3&&p.y===Math.floor(i/3))?'spark-lit':''}>{position.x===i%3&&position.y===Math.floor(i/3)?'🤖':goal.x===i%3&&goal.y===Math.floor(i/3)?'💎':''}</div>)}</div>}
  </div>
}
