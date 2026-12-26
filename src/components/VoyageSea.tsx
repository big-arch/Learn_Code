import { useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import * as T from 'three'
import { buildSea } from './voyageSeaModel'
import { ports } from '../data/voyage'
import './voyageSea.css'


interface VoyageProps {
  selected:number
  cleared:number[]
  onSelect:(index:number)=>void
  motion?:boolean
}

export function VoyageSea({selected,cleared,onSelect,motion=true}:VoyageProps){
  const host=useRef<HTMLDivElement>(null), live=useRef({selected,cleared,motion}), refresh=useRef(()=>{})
  const [fallback,setFallback]=useState(false)
  useEffect(()=>{live.current={selected,cleared,motion};refresh.current()},[selected,cleared,motion])
  useEffect(()=>{
    const box=host.current
    if(!box||fallback)return
    const canvas=document.createElement('canvas')
    const context=canvas.getContext('webgl2',{antialias:true,alpha:false})
    if(!context){queueMicrotask(()=>setFallback(true));return}
    let renderer:T.WebGLRenderer
    try{renderer=new T.WebGLRenderer({canvas,context,antialias:true})}
    catch{queueMicrotask(()=>setFallback(true));return}
    canvas.setAttribute('aria-hidden','true')
    box.appendChild(canvas)
    const camera=new T.OrthographicCamera(-9,9,6,-6,.1,75)
    camera.position.set(0,18,24)
    camera.lookAt(0,0,0)
    const scene=new T.Scene()
    scene.add(new T.HemisphereLight('#ffede4','#92bdfa',1.845))
    const sun=new T.DirectionalLight('#fff1d5',2.38)
    sun.position.set(-14,19,8);sun.castShadow=true
    sun.shadow.mapSize.set(2048,2048)
    Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:1,far:51})
    sun.shadow.bias=-.0002;sun.shadow.normalBias=.015
    scene.add(sun)
    renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFShadowMap
    renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
    const sea=buildSea(scene,live.current.selected)
    let frame=0,last=0,time=0,visible=true,disposed=false,dirty=true
    const reduced=matchMedia('(prefers-reduced-motion: reduce)')
    const request=()=>{if(!frame&&!disposed&&visible&&!document.hidden)frame=requestAnimationFrame(render)}
    const wake=()=>{dirty=true;request()}
    refresh.current=wake
    function render(now:number){
      frame=0
      if(disposed||document.hidden||!visible)return
      const next=live.current, animate=next.motion&&!reduced.matches
      if(dirty||now-last>32){
        const dt=Math.min(.08,(now-last)*.001)
        if(animate)time+=dt
        sea.update(next.selected,next.cleared,time,dt,animate)
        if(dirty)renderer.shadowMap.needsUpdate=true
        renderer.render(scene,camera)
        last=now;dirty=false
      }
      if(animate)request()
    }
    const resize=()=>{
      const w=box.clientWidth,h=box.clientHeight
      if(!w||!h)return
      renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio,1.5),2,Math.sqrt(2700000/(w*h))))
      renderer.setSize(w,h,false);wake()
    }
    const ro=new ResizeObserver(resize),io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()})
    const lost=(e:Event)=>{e.preventDefault();setFallback(true)}
    canvas.addEventListener('webglcontextlost',lost)
    reduced.addEventListener('change',wake)
    document.addEventListener('visibilitychange',wake)
    io.observe(box);ro.observe(box);resize()
    return ()=>{
      disposed=true;cancelAnimationFrame(frame)
      ro.disconnect();io.disconnect()
      reduced.removeEventListener('change',wake)
      document.removeEventListener('visibilitychange',wake)
      canvas.removeEventListener('webglcontextlost',lost)
      const materials=new Set<T.Material>(),geometries=new Set<T.BufferGeometry>()
      scene.traverse(o=>{
        if(o instanceof T.InstancedMesh)o.dispose()
        if(o instanceof T.Mesh){
          geometries.add(o.geometry)
          materials.add(o.material)
        }
      })
      materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose())
      sea.dispose();sun.shadow.dispose();renderer.dispose();canvas.remove()
    }
  },[fallback])

  return <div role="group" className="voyage-sea" aria-label="Карта архипелага">
    <div className="voyage-water" ref={host} aria-hidden="true">
      {fallback&&<img src={import.meta.env.BASE_URL+'workshop/chart.webp'} alt="" />}
    </div>
    {ports.map(({name},i)=><button key={name} type="button" aria-pressed={i===selected}
      aria-label={`Глава ${i+1}. ${name}. Пройдено ${cleared[i]} из 4`}
      onClick={()=>onSelect(i)} className={cleared[i]===4?'voyage-cleared':''}>
      <span>0{i+1}{cleared[i]===4&&<Check size={16} strokeWidth={3} aria-hidden="true"/>}</span>
    </button>)}
  </div>
}
