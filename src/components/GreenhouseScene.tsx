import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { createNursery } from './greenhouseModel'
import type { GreenhouseProps } from './greenhouseModel'

export function GreenhouseScene(props:GreenhouseProps) {
  const host=useRef<HTMLDivElement>(null), latest=useRef(props), wake=useRef(()=>{})
  const [fallback,setFallback]=useState(false)
  useEffect(()=>{latest.current=props; wake.current()},[props])
  useEffect(()=>{
    const target=host.current
    if(!target)return
    let renderer:THREE.WebGLRenderer
    try { renderer=new THREE.WebGLRenderer({alpha:true,antialias:true}) }
    catch {queueMicrotask(()=>setFallback(true));return}
    renderer.setPixelRatio(Math.min(2,Math.max(1.5,devicePixelRatio)))
    renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFShadowMap
    renderer.shadowMap.autoUpdate=false; renderer.shadowMap.needsUpdate=true
    renderer.domElement.setAttribute('aria-hidden','true')
    target.appendChild(renderer.domElement)
    const scene=new THREE.Scene()
    const camera=new THREE.OrthographicCamera(-5,5,3,-3,.1,80)
    camera.position.set(.85,5.32,21); camera.lookAt(0,2.38,0)
    scene.add(new THREE.HemisphereLight('#fffaed','#bed3dc',1.65))
    const rim=new THREE.DirectionalLight('#ffba69',3.3)
    rim.position.set(-4,5,-6); scene.add(rim)
    const sun=new THREE.DirectionalLight('#ffecd1',2.02)
    sun.position.set(-3,6,7);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
    Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-5,far:28})
    sun.shadow.normalBias=.024; scene.add(sun)
    const {update}=createNursery(scene)
    let frame=0,visible=true,disposed=false,last=0,forced=true
    const reduced=matchMedia('(prefers-reduced-motion: reduce)')
    const request=()=>{if(!disposed&&!frame&&visible&&!document.hidden) frame=requestAnimationFrame(draw)}
    const refresh=()=>{forced=true;request()}
    wake.current=refresh
    function draw(now:number){
      frame=0
      if(disposed||!visible||document.hidden)return
      const p=latest.current, moving=p.motion&&!reduced.matches&&(p.water||p.fan)
      if(forced||now-last>33){
        update(p,moving?now*.001:0)
        renderer.render(scene,camera)
        forced=false;last=now
      }
      if(moving)request()
    }
    function resize(){
      const w=target!.clientWidth,h=target!.clientHeight
      if(!w||!h)return
      const half=Math.max(3.28,5.09*h/w)
      camera.left=-half*w/h;camera.right=half*w/h;camera.top=half;camera.bottom=-half
      camera.updateProjectionMatrix()
      renderer.setSize(w,h,false);refresh()
    }
    const ro=new ResizeObserver(resize), io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()})
    ro.observe(target);io.observe(target);resize()
    const lost=(e:Event)=>{e.preventDefault();setFallback(true);disposed=true}
    reduced.addEventListener('change',refresh);document.addEventListener('visibilitychange',refresh)
    renderer.domElement.addEventListener('webglcontextlost',lost)
    return ()=>{
      disposed=true;cancelAnimationFrame(frame);ro.disconnect();io.disconnect()
      reduced.removeEventListener('change',refresh);document.removeEventListener('visibilitychange',refresh)
      renderer.domElement.removeEventListener('webglcontextlost',lost)
      const materials=new Set<THREE.Material>(), geometries=new Set<THREE.BufferGeometry>()
      scene.traverse(o=>{
        if(o instanceof THREE.InstancedMesh)o.dispose()
        if(o instanceof THREE.Mesh){
          geometries.add(o.geometry)
          ;(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m))
        }
      })
      materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose())
      sun.shadow.dispose();renderer.dispose();renderer.domElement.remove()
    }
  },[])
  return <div className="green-scene" ref={host} role="img" aria-label={`Теплица. Полив: ${props.water===null?'ещё не задан':props.water?'включён':'выключен'}. Вентилятор: ${props.fan===null?'ещё не задан':props.fan?'включён':'выключен'}. ${props.mode}`}>
    <svg className="green-valley" viewBox="0 0 600 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <circle cx="102" cy="90" r="42" fill="#fff6b3"/>
      <path fill="#ffedc4" d="M-10 90Q0 69 27 72C30 49 84 49 82 79Q106 74 118 90ZM405 86Q430 54 465 65Q481 34 516 63Q553 61 561 86Z"/>
      <path fill="#798b9b" d="M0 111L50 135 107 103 190 151 326 90 433 150 537 102 600 127V360H0Z"/>
      <path fill="#336d77" d="M0 152Q68 90 122 142T221 171L387 137Q449 175 500 153Q571 98 600 121V360H0Z"/>
      <path fill="#224b52" d="M0 143Q77 156 167 206H415Q566 184 600 152V360H0Z"/>
      {Array.from({length:28},(_,i)=><path key={i} fill={i%3?'#154a45':'#20705a'} d="M0 -60L-12 -31H-7L-17 -12H-12L-25 18H25L12 -12H17L7 -31H12Z" transform={`translate(${i*23},${194+Math.sin(i)*23}) scale(${1.1+Math.cos(i)*.5})`}/>)}
      <path fill="#102f35" d="M0 211Q123 243 260 218T600 211V360H0Z"/>
    </svg>
    {fallback&&<div className="green-fallback"><img alt="" src={import.meta.env.BASE_URL+'atlas/greenhouse.webp'}/><p>Облегчённый режим · Показания приборов под иллюстрацией</p></div>}
  </div>
}
