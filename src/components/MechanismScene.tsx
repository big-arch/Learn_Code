import { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { Expand, Minimize, RotateCcw } from 'lucide-react'
import type { Device, MechanismState } from '../lib/mechanisms'
import { devices } from '../lib/mechanisms'
import { buildInstrument } from './workbenchModels'

interface Props {
  state:MechanismState
  selected:Device
  motion:boolean
  finished:boolean
  target?:string
  preview:boolean
}

export function MechanismScene(props:Props) {
  const host=useRef<HTMLDivElement>(null),latest=useRef(props)
  const [fallback,setFallback]=useState(false),[expanded,setExpanded]=useState(false)
  const refresh=useRef<((reset?:boolean,turn?:number)=>void)|null>(null)
  const expand=useRef<HTMLButtonElement>(null)
  const {state,selected,preview,target}=props
  const device=devices.find(d=>d.id===selected)!
  const reading=state[selected]
  const units=selected==='water'?' л':''
  useEffect(()=>{latest.current=props;refresh.current?.()},[props])
  useEffect(()=>{
    if(!expanded)return
    const scene=host.current?.parentElement
    if(!scene)return
    const blocked:HTMLElement[]=[]
    for(let node:HTMLElement|null=scene;node&&node!==document.body;node=node.parentElement){
      for(const sibling of Array.from(node.parentElement?.children??[])){
        if(sibling!==node&&sibling instanceof HTMLElement&&!sibling.inert){
          sibling.inert=true;blocked.push(sibling)
        }
      }
    }
    expand.current?.focus({preventScroll:true})
    const key=(e:KeyboardEvent)=>{
      if(e.key==='Escape')setExpanded(false)
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();refresh.current?.(false,e.key==='ArrowLeft'?-.35:.35)
      }
    }
    document.addEventListener('keydown',key)
    return()=>{document.removeEventListener('keydown',key);blocked.forEach(s=>{s.inert=false})}
  },[expanded])
  useEffect(()=>{
    const container=host.current
    if(!container||fallback)return
    let renderer:T.WebGLRenderer
    try {renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})}
    catch{queueMicrotask(()=>setFallback(true));return}
    renderer.toneMapping=T.NeutralToneMapping
    renderer.toneMappingExposure=1.04
    const canvas=renderer.domElement
    container.appendChild(canvas)
    const scene=new T.Scene()
    const camera=new T.OrthographicCamera(-3,3,2.12,-2.12,.1,60)
    camera.position.set(0,3.97,12);camera.lookAt(0,1.63,0)
    const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
    const studio=pmrem.fromScene(room,.035)
    scene.environment=studio.texture;scene.environmentIntensity=.63
    room.dispose();pmrem.dispose()
    const key=new T.DirectionalLight('#ffe3b4',2.24);key.position.set(-4,6,3)
    const rim=new T.DirectionalLight('#fff5da',2.3);rim.position.set(1,3,-4)
    scene.add(rim,key,new T.HemisphereLight('#ffeeda','#79472f',.53))
    const shadowCanvas=document.createElement('canvas')
    shadowCanvas.width=shadowCanvas.height=192
    const ctx=shadowCanvas.getContext('2d')!
    const gradient=ctx.createRadialGradient(96,96,0,96,96,96)
    gradient.addColorStop(0,'#1e0c02e6');gradient.addColorStop(.42,'#251205a3');gradient.addColorStop(1,'#21110500')
    ctx.fillStyle=gradient;ctx.fillRect(0,0,192,192)
    const map=new T.CanvasTexture(shadowCanvas)
    const shadow=new T.Mesh(new T.PlaneGeometry(4.7,3.84),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
    shadow.rotation.x=-Math.PI/2;shadow.position.set(.25,0,-.2);scene.add(shadow)
    let active:Device|undefined,model:ReturnType<typeof buildInstrument>|undefined
    const mq=matchMedia('(prefers-reduced-motion: reduce)')
    let frame=0,last=0,visible=false,idle=0,time=0,drag:number|null=null,point=0
    let yaw=0,goal=0,disposed=false
    const front=()=>active==='label'?-.04:active==='water'?-.16:active==='speed'?.44:.16
    function schedule(){
      if(!frame&&!disposed&&visible&&!document.hidden)frame=requestAnimationFrame(draw)
    }
    function draw(now:number){
      frame=0
      if(!visible||disposed||document.hidden)return
      const dt=Math.min(.05,(now-last)/1000);last=now
      const data=latest.current,animate=data.motion&&!mq.matches
      if(active!==data.selected||!model){
        if(model){scene.remove(model.body);model.dispose()}
        active=data.selected;model=buildInstrument(active);scene.add(model.body)
        goal=front()
        yaw=goal+(animate?.6:0)
        shadow.scale.x=active==='label'?1.24:1
        idle=0
      }
      if(animate)time+=dt
      yaw=animate?T.MathUtils.damp(yaw,goal,9,dt):goal
      model.body.rotation.y=yaw
      model.update(data.state,dt,time,animate)
      renderer.render(scene,camera)
      idle+=dt
      if(animate&&(idle<1.4||Math.abs(yaw-goal)>.001||data.state[active]&&active!=='label'))schedule()
    }
    function request(reset=false,turn=0){
      goal+=turn
      if(reset)goal=front()
      idle=0;schedule()
    }
    refresh.current=request
    const resize=()=>{
      const w=container!.clientWidth,h=container!.clientHeight
      if(!w||!h)return
      renderer.setPixelRatio(Math.min(Math.max(1.45,devicePixelRatio),2,2100/Math.max(w,h)))
      renderer.setSize(w,h,false)
      const half=Math.max(2.125,2.24*h/w)
      camera.left=-half*w/h;camera.right=-camera.left;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix()
      schedule()
    }
    const down=(e:PointerEvent)=>{if(e.isPrimary&&e.button===0){drag=e.pointerId;point=e.clientX;canvas.setPointerCapture(e.pointerId)}}
    const move=(e:PointerEvent)=>{if(drag===e.pointerId){goal+=(e.clientX-point)*.009;point=e.clientX;request()}}
    const release=()=>{drag=null}
    const lost=(e:Event)=>{e.preventDefault();setFallback(true)}
    const resume=()=>{request()}
    const ro=new ResizeObserver(resize),io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule()})
    ro.observe(container);io.observe(container);resize()
    canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move)
    canvas.addEventListener('lostpointercapture',release);canvas.addEventListener('webglcontextlost',lost)
    mq.addEventListener('change',resume);document.addEventListener('visibilitychange',resume)
    return()=>{
      disposed=true;refresh.current=null;cancelAnimationFrame(frame);io.disconnect();ro.disconnect()
      canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move)
      canvas.removeEventListener('lostpointercapture',release);canvas.removeEventListener('webglcontextlost',lost)
      mq.removeEventListener('change',resume);document.removeEventListener('visibilitychange',resume)
      model?.dispose();studio.dispose();map.dispose();shadow.geometry.dispose();shadow.material.dispose()
      renderer.dispose();canvas.remove()
    }
  },[fallback])
  return <div className={'mechanism-scene'+(expanded?' bench-expanded':'')} data-device={selected} style={{backgroundImage:'url('+import.meta.env.BASE_URL+'workshop/'+selected+'.webp)'}}>
    <div className="bench-viewport" ref={host} role="img" aria-label={device.title+' · '+(reading||'0')+units}/>
    <div className="bench-reading"><small>{preview?'До запуска':device.id}</small><b>{device.max?reading+units+' / '+device.max+units:reading||'Без надписи'}</b>
      {target!==undefined&&<span>Цель · {target}{units}</span>}</div>
    <div className="bench-buttons">
      {!fallback&&<button type="button" aria-label="Вернуть ракурс" title="Вернуть ракурс" onClick={()=>refresh.current?.(true)}><RotateCcw size={17}/></button>}
      <button type="button" ref={expand} aria-label={expanded?'Свернуть устройство':'Увеличить устройство'} onClick={()=>setExpanded(!expanded)}>{expanded?<Minimize size={18}/>:<Expand size={18}/>}</button>
    </div>
    {fallback&&<div className="mechanism-fallback"><strong>{device.title}</strong>{device.max>0?<meter value={Number(reading)} min={0} max={device.max}/>:null}<b>{device.max?reading+units:reading||'Без надписи'}</b><small>Режим без 3D</small></div>}
    {!fallback&&<span className="bench-caption">{props.finished?'Заказ выполнен':'Потяни, чтобы повернуть'}</span>}
  </div>
}
