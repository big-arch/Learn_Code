import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { islandQuests } from '../data/adventure'
import { SPAWN, findPath, movePlayer } from './world'
import { makeHarbor, modelKit } from './harbor'
import { companion, islander } from './islanders'
import type { Position, WorldState } from './world'

interface Props {
  completed: string[]; event: number | null; paused: boolean; motion: boolean; zoom: number
  direction: { x: number; y: number }; destination: { index: number; serial: number } | null
  onPosition: (position: Position, nearby: number | null) => void
  onInteract: (index: number) => void
  onVisit: (index: number) => void
  onUnavailable: () => void
}
export function IslandWorld(props: Props) {
  const hostRef = useRef<HTMLDivElement>(null)
  const live = useRef(props)
  const [failed, setFailed] = useState(false)
  useEffect(() => { live.current = props }, [props])
  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let renderer: THREE.WebGLRenderer
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }) }
    catch { queueMicrotask(()=>{setFailed(true);live.current.onUnavailable()});return }
    renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio,1.5),2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.setClearColor('#158fbb')
    renderer.domElement.setAttribute('aria-hidden','true')
    host.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(-12,12,8,-8,0.1,100)
    scene.add(new THREE.HemisphereLight('#fff5f3','#b4d3ff',1.83))
    const sunlight = new THREE.DirectionalLight('#fff3d6',2.06)
    sunlight.position.set(-9,17,8);sunlight.castShadow=true
    sunlight.shadow.mapSize.set(2048,2048)
    Object.assign(sunlight.shadow.camera,{left:-14,right:14,top:13,bottom:-13,near:1,far:50})
    sunlight.shadow.bias=-.0003;sunlight.shadow.normalBias=.013
    scene.add(sunlight)
    const kit=modelKit()
    const {tide,gate,bridge,lamp,beacon,windows,smoke,field,polaris}=makeHarbor(scene,kit)
    const ring=(r:number,color:string)=>{
      const band=new THREE.Mesh(new THREE.RingGeometry(r-.061,r,50),new THREE.MeshBasicMaterial({color}))
      band.rotation.x=-Math.PI/2;scene.add(band)
      return band
    }
    // DOM labels retain native text resolution at every camera zoom and display density.
    const labels:HTMLDivElement[]=[]
    const label=(text:string)=>{const el=document.createElement('div');el.className='npc-world-label';el.textContent=text;el.setAttribute('aria-hidden','true');host.appendChild(el);labels.push(el);return el}
    const hero=islander(scene,kit,4)
    hero.group.rotation.y=.54
    const heroRing=ring(.521,'#fff9ce')
    const npcs=islandQuests.map((q,i)=>{
      const npc=islander(scene,kit,i)
      npc.group.position.set(q.x,.19,q.z);npc.group.rotation.y=.48
      const tag=label(q.npc)
      tag.dataset.quest=String(i)
      const marker=ring(.641,'#ffdb62')
      marker.position.set(q.x,.201,q.z)
      return { ...npc,tag,marker }
    })
    const spark=companion(scene,kit)
    const sparkLabel=label('Искра')
    spark.position.set(SPAWN.x+.8,.2,SPAWN.z+.7)
    let viewportWidth=1,viewportHeight=1
    const projected=new THREE.Vector3()
    const projectLabel=(el:HTMLDivElement,x:number,y:number,z:number,visible=true)=>{
      const point=projected.set(x,y,z).project(camera)
      el.hidden=!visible||Math.abs(point.x)>.96||Math.abs(point.y)>.94||point.z>1
      el.style.transform=`translate3d(${Math.round((point.x*.5+.5)*viewportWidth)}px,${Math.round((-point.y*.5+.5)*viewportHeight)}px,0) translate(-50%,-100%)`
    }
    const destinationRing=ring(.33,'#fff7c4')
    destinationRing.visible=false
    // The companion retraces the visitor's actual route instead of interpolating through scenery.
    const trail:Position[]=[{...SPAWN}]
    let position:Position={...SPAWN},path:Position[]=[],nearby:number|null=null,lastCommand=-1,travelTo:number|null=null
    let frame=0,last=performance.now(),elapsed=0,lastReport=0,disposed=false,contextLost=false,bridgeAge=live.current.completed.includes(islandQuests[2].id)?3:0
    const keys=new Set<string>(),ray=new THREE.Raycaster(),pointer=new THREE.Vector2()
    const ground=new THREE.Plane(new THREE.Vector3(0,1,0),-.2),hit=new THREE.Vector3()
    const state=():WorldState=>({residents:islandQuests,gate:live.current.completed.includes(islandQuests[1].id),bridge:live.current.completed.includes(islandQuests[2].id)})
    const reduced=matchMedia('(prefers-reduced-motion: reduce)')
    const go=(target:Position)=>{travelTo=null;path=findPath(position,target,state());destinationRing.visible=path.length>0;if(path.length)destinationRing.position.set(path.at(-1)!.x,.23,path.at(-1)!.z)}
    const keydown=(event:KeyboardEvent)=>{
      if(live.current.paused||!host.contains(document.activeElement))return
      if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyE'].includes(event.code))event.preventDefault()
      if(event.code==='KeyE'&&!event.repeat&&nearby!==null)live.current.onInteract(nearby)
      else keys.add(event.code)
    }
    const keyup=(e:KeyboardEvent)=>keys.delete(e.code)
    const blur=()=>{keys.clear()}
    const click=(event:PointerEvent)=>{
      if(live.current.paused||event.button!==0)return
      host.focus({preventScroll:true})
      const id=(event.target as HTMLElement).dataset.quest
      if(id!==undefined){live.current.onVisit(Number(id));return}
      const r=host.getBoundingClientRect();pointer.set((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1)
      ray.setFromCamera(pointer,camera)
      const index=npcs.findIndex(n=>ray.intersectObject(n.body).length>0)
      if(index!==-1){live.current.onVisit(index);return}
      if(ray.ray.intersectPlane(ground,hit))go({x:hit.x,z:hit.z})
    }
    const resize=()=>{
      const w=host.clientWidth,h=host.clientHeight
      if(!w||!h)return
      viewportWidth=w;viewportHeight=h
      renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio,1.5),2,Math.sqrt(3600000/(w*h))))
      renderer.setSize(w,h,false)
      const aspect=w/h, halfHeight=Math.max(6.06,Math.min(8.7,4/aspect))
      camera.left=-halfHeight*aspect;camera.right=halfHeight*aspect;camera.top=halfHeight;camera.bottom=-halfHeight
      camera.updateProjectionMatrix()
    }
    const observer=new ResizeObserver(resize);observer.observe(host)
    const offset=new THREE.Vector3(9.3,14,17), target=new THREE.Vector3(-7.47,.67,1.81)
    const right=17/Math.hypot(9.3,17),forward=9.3/Math.hypot(9.3,17)
    const aim=new THREE.Vector3()
    let reportedPosition={x:NaN,z:NaN},reportedNPC:number|null=null,stopped=false
    const observerVisibility = new IntersectionObserver(entries=>{stopped=!entries[0].isIntersecting;visibility()})
    observerVisibility.observe(host)
    camera.position.copy(target).add(offset);camera.lookAt(target)
    const render=(now:number)=>{
      frame=0;if(disposed||contextLost||document.hidden||stopped)return
      const dt=Math.min((now-last)/1000,.095);last=now;elapsed+=dt
      const p=live.current,worldState=state(),ambient=p.motion&&!reduced.matches
      if(p.destination&&p.destination.serial!==lastCommand){lastCommand=p.destination.serial;const q=islandQuests[p.destination.index];go({x:q.x-.5,z:q.z+1.5});travelTo=p.destination.index}
      let dx=0,dz=0
      if(!p.paused) {
        const h=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+p.direction.x
        const v=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)+p.direction.y
        if(h||v){path=[];travelTo=null;dx=h*right-v*forward;dz=-h*forward-v*right}
        else if(path.length){const point=path[0];dx=point.x-position.x;dz=point.z-position.z;if(Math.hypot(dx,dz)<.0001){path.shift();dx=0;dz=0}}
        const length=Math.hypot(dx,dz)
        if(length){const distance=Math.min(4*dt,length);const before=position;position=movePlayer(position,dx/length*distance,dz/length*distance,worldState);if(before.x===position.x&&before.z===position.z)path=[];hero.group.rotation.y=Math.atan2(dx,dz)}
      } else {keys.clear();path=[];travelTo=null}
      destinationRing.visible=path.length>0
      const height=worldState.bridge&&position.x>=1.73&&position.x<=5.3&&Math.abs(position.z)<1.03 ? .388 : .19
      hero.group.position.set(position.x,height,position.z);heroRing.position.set(position.x,height+.026,position.z)
      const walking=Math.hypot(dx,dz)>.01&&!p.paused
      const stride=walking&&ambient?Math.sin(elapsed*13):0
      hero.legs[0].rotation.x=stride*.64;hero.legs[1].rotation.x=-stride*.64
      hero.body.position.y=Math.abs(stride)*.067
      tide(ambient?elapsed:0)
      const gateTarget=worldState.gate ? Math.PI/2 : 0
      gate.forEach((leaf,i)=>{
        const angle=(i?1:-1)*gateTarget
        leaf.rotation.x=ambient?THREE.MathUtils.damp(leaf.rotation.x,angle,5,dt):angle
      })
      bridge.visible=worldState.bridge
      bridgeAge=worldState.bridge?bridgeAge+dt:0
      bridge.children.forEach((part,i)=>{if(i<6){const t=ambient?Math.min(1,Math.max(0,(bridgeAge-i*.16)*3)):1;part.visible=t>0;part.position.y=.31+(1-t)*1.8;part.scale.y=Math.max(.01,t)}else part.visible=!ambient||bridgeAge>1.1})
      const lit=p.completed.includes(islandQuests[3].id)
      polaris.visible=beacon.visible=lamp.visible=lit
      if(ambient)beacon.rotation.y=elapsed*.3
      const awakened=p.completed.includes(islandQuests[0].id)
      windows.visible=awakened
      smoke.forEach(puff=>puff.visible=awakened)
      spark.visible=awakened
      const old=trail[0]
      if(Math.hypot(position.x-old.x,position.z-old.z)>.047)trail.unshift(position)
      let gap=0
      for(let i=1;i<trail.length;i++){
        const a=trail[i-1],b=trail[i]
        gap+=Math.hypot(a.x-b.x,a.z-b.z)
        if(gap>=1.43){trail.length=i+1;break}
      }
      if(awakened){
        const tail=trail[trail.length-1]
        const distance=Math.hypot(position.x-tail.x,position.z-tail.z)
        // On a sudden U-turn, fly above the explorer instead of passing through their backpack.
        const lift=THREE.MathUtils.smoothstep(distance,.98,1.39)
        const followerHeight=worldState.bridge&&tail.x>=1.73&&tail.x<=5.3 ? .4 : .19
        const y=followerHeight+(1-lift)*2.17+(ambient?Math.sin(elapsed*4)*.066:0)
        spark.position.set(tail.x,y,tail.z)
        spark.rotation.y=.58
      }
      const next=islandQuests.findIndex(q=>!p.completed.includes(q.id))
      nearby=null;let best=2.15
      npcs.forEach((n,i)=>{
        const q=islandQuests[i],d=Math.hypot(position.x-q.x,position.z-q.z)
        if(d<best){nearby=i;best=d}
        n.marker.visible=i===next
        n.marker.scale.setScalar(ambient?1+Math.sin(elapsed*2.6)*.084:1)
        n.body.position.y=ambient ? .018*Math.sin(elapsed*2+i):0
        n.group.rotation.y=.45+(ambient ? .13*Math.sin(elapsed*.96+i):0)
      })
      if((now-lastReport>110||!walking)&&(position.x!==reportedPosition.x||position.z!==reportedPosition.z||nearby!==reportedNPC)){
        reportedPosition={...position};reportedNPC=nearby;p.onPosition(reportedPosition,nearby);lastReport=now
      }
      if(travelTo!==null&&!p.paused&&!path.length){const q=islandQuests[travelTo];if(Math.hypot(position.x-q.x,position.z-q.z)<2.15){const index=travelTo;travelTo=null;p.onInteract(index)}else travelTo=null}
      const eventTargets=[[-7,1,-1.7],[-3,1.1,0],[3.5,.3,0],[10.92,2.7,-5.15]]
      const focus=p.event===null?null:eventTargets[p.event]
      const narrow=viewportWidth<650
      const framing=p.event===3?Math.min(1,p.zoom):p.zoom
      if(focus){
        // Shift the point of interest above the story card, perpendicular to the shore.
        const shift=(narrow?3.8:2.52)/framing
        aim.set(focus[0]+forward*shift,focus[1],focus[2]+right*shift)
      }else{
        const advance=narrow?1.37:3.26
        const x=position.x+Math.min(1.36,Math.max(-.65,-position.x*.19))/p.zoom
        const z=position.z-Math.min(advance,Math.max(-1.3,(position.z+2)*.48))/p.zoom
        aim.set(x,.72,z)
      }
      if(!ambient)target.copy(aim);else target.lerp(aim,1-Math.exp(-dt*5))
      camera.position.copy(target).add(offset);camera.lookAt(target)
      if(camera.zoom!==framing){camera.zoom=framing;camera.updateProjectionMatrix()}
      camera.updateMatrixWorld()
      npcs.forEach((n,i)=>{
        const q=islandQuests[i],done=p.completed.includes(q.id)
        const text=`${done?'✓ ':i===next?'! ':''}${q.npc}`
        if(n.tag.textContent!==text)n.tag.textContent=text
        if(n.tag.dataset.current!==String(i===next))n.tag.dataset.current=String(i===next)
        projectLabel(n.tag,q.x,2.48,q.z,p.event===null)
      })
      projectLabel(sparkLabel,spark.position.x,spark.position.y+1.52,spark.position.z,awakened&&p.event===null)
      // No draw calls while the code dialog covers the stage.
      if(!p.paused||p.event!==null||!renderer.info.render.frame)renderer.render(scene,camera)
      frame=requestAnimationFrame(render)
    }
    const visibility=()=>{keys.clear();if(frame)cancelAnimationFrame(frame);frame=0;last=performance.now();if(!document.hidden&&!contextLost&&!stopped)frame=requestAnimationFrame(render)}
    const lost=(e:Event)=>{e.preventDefault();contextLost=true;if(frame)cancelAnimationFrame(frame);setFailed(true);live.current.onUnavailable()}
    host.addEventListener('pointerdown',click);window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur)
    document.addEventListener('visibilitychange',visibility);renderer.domElement.addEventListener('webglcontextlost',lost)
    resize();host.focus({preventScroll:true});frame=requestAnimationFrame(render)
    return ()=>{
      disposed=true;if(frame)cancelAnimationFrame(frame);observer.disconnect();observerVisibility.disconnect()
      host.removeEventListener('pointerdown',click);window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur)
      document.removeEventListener('visibilitychange',visibility);renderer.domElement.removeEventListener('webglcontextlost',lost)
      const geometries=new Set<THREE.BufferGeometry>(),allMaterials=new Set<THREE.Material>()
      scene.traverse(o=>{if(o instanceof THREE.Mesh){if(o instanceof THREE.InstancedMesh)o.dispose();geometries.add(o.geometry);(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>allMaterials.add(m))}else if(o instanceof THREE.Sprite)allMaterials.add(o.material)})
      field.dispose();geometries.forEach(g=>g.dispose());allMaterials.forEach(m=>m.dispose());labels.forEach(el=>el.remove());renderer.dispose();renderer.domElement.remove()
    }
  },[])
  return <div ref={hostRef} tabIndex={0} className="island-canvas" role="application" aria-label="Остров. WASD или стрелки — идти, E — поговорить. Можно нажать на землю.">{failed&&<div className="island-no-webgl"><strong>3D сейчас недоступно</strong><p>Продолжай приключение через журнал заданий. Все упражнения Python работают.</p></div>}</div>
}
