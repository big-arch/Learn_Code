import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

type Station = 'input' | 'memory' | 'output'
export interface SparkState {
  sleeping?:boolean
  station:Station | null
  signal:'waiting'|'active'|'complete'|'error'
  playing:boolean
  motion:boolean
  stepIndex:number
  marker?:{label:string;text:string;old?:string}|null
  coins?:number
  restingCoins?:number
}
const stations = ['input','memory','output'] as const
const names = ['Ввод','Память','Вывод']
const hues = ['#45cfff','#c6a0ff','#ffd264']

function makeWorkshop(scene: THREE.Scene,portrait:boolean) {
  const group=(parent:THREE.Object3D,x=0,y=0,z=0)=>{
    const g=new THREE.Group()
    g.position.set(x,y,z)
    parent.add(g)
    return g
  }
  const steel=new THREE.MeshStandardMaterial({color:'#394764',metalness:.46,roughness:.35})
  const black=new THREE.MeshStandardMaterial({color:'#131936',metalness:.29,roughness:.34})
  const gold=new THREE.MeshStandardMaterial({color:'#ffa317',metalness:.22,roughness:.29})
  const sunshine=new THREE.MeshStandardMaterial({color:'#ffcf39',metalness:.17,roughness:.3})
  const visor=new THREE.MeshStandardMaterial({color:'#0a233d',roughness:.25,metalness:.19})
  const ice=new THREE.MeshBasicMaterial({color:'#a2eaff'})
  const neon=new THREE.MeshBasicMaterial({color:'#6cffff'})
  const blush=new THREE.MeshBasicMaterial({color:'#ff9178'})
  const porcelain=new THREE.MeshStandardMaterial({color:'#fff9df',roughness:.32})
  const sphere=new THREE.SphereGeometry(1,32,18)
  const cylinder=new THREE.CylinderGeometry(1,1,1,48)
  const mesh=(parent:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number)=>{
    const obj=new THREE.Mesh(g,m)
    obj.position.set(x,y,z);parent.add(obj)
    return obj
  }
  const shell=(p:THREE.Object3D,m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number,r:number)=>
    mesh(p,new RoundedBoxGeometry(w,h,d,portrait&&w>.7?8:3,r),m,x,y,z)
  const disk=(p:THREE.Object3D,m:THREE.Material,x:number,y:number,z:number,r:number,h:number)=>{
    const part=mesh(p,cylinder,m,x,y,z);part.scale.set(r,h,r);return part
  }
  const ball=(p:THREE.Object3D,m:THREE.Material,x:number,y:number,z:number,r:number)=>{
    const part=mesh(p,sphere,m,x,y,z);part.scale.setScalar(r);return part
  }
  const ring=(p:THREE.Object3D,m:THREE.Material,x:number,y:number,z:number,r:number,w:number)=>{
    const part=mesh(p,new THREE.TorusGeometry(r,w,10,64),m,x,y,z)
    part.rotation.x=Math.PI/2
    return part
  }
  // Matching pools of reflected light anchor the three stations to the desk.
  const sprite=document.createElement('canvas')
  sprite.width=sprite.height=96
  const ctx=sprite.getContext('2d')!
  const fill=ctx.createRadialGradient(48,48,0,48,48,48)
  fill.addColorStop(0,'rgba(255,255,255,.95)')
  fill.addColorStop(.4,'rgba(255,255,255,.42)')
  fill.addColorStop(1,'rgba(255,255,255,0)')
  ctx.fillStyle=fill;ctx.fillRect(0,0,96,96)
  const haloTexture=new THREE.CanvasTexture(sprite)
  const flare=(p:THREE.Object3D,color:string,x:number,y:number,z:number,w:number,h:number)=>{
    const mat=new THREE.SpriteMaterial({map:haloTexture,color,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})
    const glow=new THREE.Sprite(mat)
    glow.scale.set(w,h,1);glow.position.set(x,y,z);p.add(glow)
    return glow
  }
  const pads=(portrait?[]:hues).map(tint=>{
    const p=group(scene,0,-1.33,0)
    const light=new THREE.MeshBasicMaterial({color:tint})
    disk(p,black,0,0,0,.79,.115)
    disk(p,steel,0,.046,0,.754,.1)
    disk(p,visor,0,.095,0,.661,.023)
    ring(p,light,0,.054,0,.758,.023)
    ring(p,light,0,.115,0,.53,.018)
    ring(p,steel,0,.112,0,.424,.032)
    const pulse=ring(p,light,0,.125,0,.286,.025)
    const reflection=flare(p,tint,0,-.175,.48,2.57,.63)
    return {p,light,pulse,reflection,tint}
  })
  // The left pedestal is free when Spark is in the centre. Keep the small
  // stacks physically separate from the robot and below the readout.
  const pile=group(pads[0]?.p??scene,0,.188)
  const coins=Array.from({length:portrait?0:12},(_,i)=>{
    const coin=group(pile,(i%3-1)*.011)
    disk(coin,gold,0,0,0,.28,.061)
    disk(coin,sunshine,0,.013,0,.283,.031)
    disk(coin,sunshine,0,.030,0,.232,.005)
    return coin
  })
  let lastStep=-1,landing=0
  const bot=group(scene),torso=group(bot,0,-.421)
  disk(torso,black,0,-.392,0,.32,.11)
  disk(torso,steel,0,-.488,0,.266,.097)
  ring(torso,neon,0,-.534,0,.21,.032)
  const jet=flare(torso,'#4dd7ff',0,-.589,.09,.94,.524)
  shell(torso,gold,0,0,0,.922,.883,.716,.239)
  shell(torso,porcelain,0,.06,.17,.736,.621,.466,.161)
  shell(torso,steel,0,.06,.301,.582,.445,.278,.106)
  shell(torso,visor,0,.06,.375,.511,.375,.151,.071)
  for(const side of [-1,1]){
    for(const dy of [-1,1])shell(torso,neon,side*.136,.078+dy*.049,.472,.129,.036,.026,.012).rotation.z=-side*dy*.708
  }
  shell(torso,neon,0,.077,.472,.027,.19,.028,.01).rotation.z=-.316
  disk(torso,black,0,.494,0,.281,.167)

  const head=group(bot,0,.608)
  shell(head,gold,0,0,0,1.834,1.258,1.288,.443)
  shell(head,sunshine,0,.032,.107,1.814,1.202,1.176,.415)
  shell(head,steel,0,.012,.287,1.73,1.103,1.038,.405)
  shell(head,black,0,.018,.348,1.694,1.063,.997,.397)
  shell(head,visor,0,.024,.438,1.595,.965,.849,.371)
  const eyes:THREE.Mesh[]=[]
  const arms:THREE.Group[]=[]
  let wrist:THREE.Group|undefined
  const eyeGlows:THREE.Sprite[]=[]
  for(const side of [-1,1]){
    const eye=ball(head,neon,side*.293,.087,.861,.097)
    eye.scale.set(.088,.151,.034)
    eyes.push(eye)
    eyeGlows.push(flare(head,'#25f8ff',side*.293,.087,.91,.52,.628))
    shell(head,blush,.395*side,-.088,.873,.134,.039,.041,.017)
    const ear=group(head,side*.889,.027,-.014)
    ear.rotation.z=-side*Math.PI/2
    disk(ear,steel,0,.001,0,.309,.141)
    disk(ear,gold,0,.119,0,.269,.138)
    disk(ear,black,0,.19,0,.174,.042)
    ring(ear,neon,0,.219,0,.127,.021)
    const arm=group(torso,side*.469,.192,0)
    arms.push(arm)
    ball(arm,black,0,0,0,.154)
    shell(arm,gold,0,-.199,0,.273,.43,.322,.132)
    disk(arm,steel,0,-.411,0,.122,.129)
    // Pivot the waving hand outside the helmet. Raising the entire arm
    // would push the glove into the visor at the top of the wave.
    const waving=portrait&&side===1
    const hand=waving?group(arm,0,-.411):arm
    if(waving)wrist=hand
    const offset=waving?.411:0
    shell(hand,porcelain,0,-.582+offset,.027,.312,.312,.344,.126)
    for(const dx of [-1,1])shell(hand,steel,dx*.09,-.726+offset,.05,.125,.163,.171,.052)
  }
  const mouth=mesh(head,new THREE.TorusGeometry(.133,.021,8,24,1.96),neon,0,-.069,.877)
  mouth.rotation.z=-Math.PI/2-.98
  shell(head,ice,-.36,.394,.831,.215,.028,.026,.012).rotation.z=.051
  disk(head,steel,0,.638,0,.113,.081)
  disk(head,steel,0,.79,0,.031,.296)
  ball(head,neon,0,.969,0,.096)
  const signal=flare(head,'#75eaff',0,.972,.04,.526,.53)
  const burst=Array.from({length:portrait?0:12},(_,i)=>mesh(bot,new THREE.OctahedronGeometry(.06),i%2?neon:porcelain,0,0,0))
  // Keep the camera-facing light sprites above the curved visor as the head turns.
  for(const glow of eyeGlows)glow.material.depthTest=false
  // A close portrait shares the workshop rig. No bench or lesson props.
  const look=new THREE.Vector2()
  if(portrait){
    gold.roughness=.34
    visor.roughness=.43
    const reflection=flare(scene,'#44dffd',0,-1.32,.05,2.22,.19)
    reflection.material.opacity=.54
    for(const eye of eyes){
      const indicator=ball(eye,ice,-.26,.34,.93,1)
      indicator.scale.set(.195,.114,.085)
    }
  }

  let awake:number|undefined
  function pose(s:SparkState, elapsed:number, dt:number, halfWidth:number, animate:boolean){
    const targetWake=s.sleeping?0:1
    awake=animate&&awake!==undefined?THREE.MathUtils.damp(awake,targetWake,9,dt):targetWake
    const sleep=1-awake
    const where=s.station===null?1:stations.indexOf(s.station)
    const dx=halfWidth*.597
    const target=(where-1)*dx
    const moving=animate&&Math.abs(bot.position.x-target)>.055
    const won=s.signal==='complete',error=s.signal==='error'
    const light=s.sleeping?'#839bc4':won?'#85ffc4':error?'#ff9284':'#70faff'
    neon.color.set(light)
    eyeGlows.forEach(g=>{g.material.color.set(light);g.visible=sleep<.4})
    signal.visible=!s.sleeping
    signal.material.color.set(light)
    jet.material.color.set(light)
    bot.position.x=animate?THREE.MathUtils.damp(bot.position.x,target,9,dt):target
    bot.position.y=(animate?.051*Math.sin(elapsed*2.45):0)-sleep*.21
    const showPile=Boolean(s.coins)&&s.station!=='input'&&bot.position.x+dx>1.49
    if(lastStep!==s.stepIndex||!pile.visible)landing=elapsed
    lastStep=s.stepIndex
    pile.visible=showPile
    if(showPile){
      const drop=animate?Math.max(0,1-(elapsed-landing)/.24):0
      coins.forEach((coin,i)=>{
        coin.visible=i<(s.coins??0)
        coin.position.y=i*.065+(i<(s.restingCoins??0)?0:(.08+i*.006)*drop*drop)
      })
    }
    bot.rotation.y=-(bot.position.x/dx)*.36+(animate?.092*Math.sin(elapsed*1.5):0)
    bot.rotation.z=THREE.MathUtils.clamp((bot.position.x-target)*.104,-.19,.19)
    head.rotation.z=error?-.175:won?.092:animate?Math.sin(elapsed*2.16)*.043:0
    head.rotation.x=.134+(animate?.059*Math.cos(elapsed*2.25):0)+sleep*.19
    eyes.forEach(x=>x.scale.y=animate&&elapsed%4.15<.1?.022:.15-sleep*.131)
    mouth.scale.set(1-.34*sleep,1-.34*sleep,1)
    mouth.rotation.z=(error?Math.PI/2:-Math.PI/2)-.98
    mouth.position.y=error?-.226:-.069
    arms.forEach((arm,i)=>{
      const reach=won||moving?1.42:s.playing||i===1?.79:.42
      arm.rotation.z=(i?1:-1)*THREE.MathUtils.lerp(reach+(animate?.139*Math.sin(elapsed*3+i):0),.27,sleep)
      arm.rotation.x=-.14
    })
    if(portrait){
      const idle=animate?Math.sin(elapsed*1.65):0
      const wave=animate?Math.max(0,Math.cos((elapsed-2.65)*.85))**4:0
      bot.rotation.y=-.20+idle*.045
      bot.rotation.z=-.048+idle*.03
      head.rotation.z=.075+idle*.035
      head.rotation.y=animate?THREE.MathUtils.damp(head.rotation.y,.08+look.x*.28,6,dt):.08
      head.rotation.x=animate?THREE.MathUtils.damp(head.rotation.x,.015+look.y*.18+(s.playing?.21:0),6,dt):.015
      arms[0].rotation.z=-.59+idle*.1
      arms[1].rotation.x=s.playing?-.82:-.49
      arms[1].rotation.z=s.playing?.81:1.39+wave*.08
      if(wrist)wrist.rotation.z=s.playing?.18:.61+wave*(.2+.25*Math.sin(elapsed*10))
    }
    pads.forEach((pad,i)=>{
      pad.p.position.x=(i-1)*dx
      const active=s.station!==null&&i===where
      pad.light.color.set(pad.tint).multiplyScalar(active?1:.59)
      pad.pulse.scale.setScalar(active&&animate?.91+.23*Math.sin(elapsed*4):.81)
      pad.reflection.material.opacity=active?.92:.52
    })
    burst.forEach((part,i)=>{
      part.visible=won
      const a=(i/12)*Math.PI*2+(animate?elapsed*.26:0)
      part.position.set(1.49*Math.cos(a),.28+Math.sin(a)*1.29,-.47)
      part.rotation.z=a
      part.scale.set(.65,1.77,.65)
    })
  }
  return {pose,haloTexture,look}
}

export function SparkWorkshop({state,portrait=false,staticPose=false}:{state:SparkState;portrait?:boolean;staticPose?:boolean}) {
  const host=useRef<HTMLDivElement>(null)
  const live=useRef(state), wake=useRef<()=>void>(()=>{})
  const [failed,setFailed]=useState(false)
  useEffect(()=>{live.current=state;wake.current()},[state])
  useEffect(()=>{
    const el=host.current
    if(!el)return
    let renderer:THREE.WebGLRenderer
    try{
      const canvas=document.createElement('canvas')
      const context=canvas.getContext('webgl2',{antialias:true,alpha:true})
      if(!context)throw new Error('WebGL2')
      renderer=new THREE.WebGLRenderer({canvas,context,antialias:true,alpha:true})
    }
    catch{queueMicrotask(()=>setFailed(true));return}
    renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio,1.5),2))
    el.appendChild(renderer.domElement)
    renderer.domElement.setAttribute('aria-hidden','true')
    const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-4,4,2,-2,.1,80)
    camera.position.set(0,3.13,12);camera.lookAt(0,0,0)
    if(portrait){camera.position.set(0,1.56,12);camera.lookAt(0,.145,0)}
    scene.add(new THREE.HemisphereLight('#fffcff','#8cc6ff',1.58))
    const key=new THREE.DirectionalLight('#fff6dc',2.64); key.position.set(-3,6,4);scene.add(key)
    const rim=new THREE.DirectionalLight('#4eaeff',4.82);rim.position.set(3,6,-4);scene.add(rim)
    const fill=new THREE.DirectionalLight('#ff945b',1.4);fill.position.set(-5,-1,1);scene.add(fill)
    const {pose,haloTexture,look}=makeWorkshop(scene,portrait)
    const follow=(event:PointerEvent)=>{
      if(!live.current.motion||event.pointerType!=='mouse')return
      const bounds=el.getBoundingClientRect()
      look.set(2*(event.clientX-bounds.left)/bounds.width-1,2*(event.clientY-bounds.top)/bounds.height-1)
    }
    const reset=()=>look.set(0,0)
    if(portrait){
      el.addEventListener('pointermove',follow)
      el.addEventListener('pointerleave',reset)
    }
    let raf=0,last=0,elapsed=2,visible=true,lost=false,disposed=false
    const render=(now:number)=>{
      raf=0
      if(document.hidden||!visible||lost||disposed)return
      const dt=Math.min((now-last)/1000,.08);last=now
      const state=live.current
      if(state.motion)elapsed+=dt
      pose(state,elapsed,dt,camera.right,state.motion)
      renderer.render(scene,camera)
      if(state.motion)raf=requestAnimationFrame(render)
    }
    const start=()=>{
      if(!raf&&visible&&!lost&&!disposed&&!document.hidden)raf=requestAnimationFrame(render)
    }
    wake.current=start
    const resize=()=>{
      const w=el.clientWidth,h=el.clientHeight
      if(!w||!h)return
      const halfWidth=portrait?Math.max(1.68,1.72*w/h):Math.max(3.17,1.94*w/h)
      camera.left=-halfWidth;camera.right=halfWidth;camera.top=halfWidth*h/w;camera.bottom=-camera.top
      camera.updateProjectionMatrix()
      renderer.setSize(w,h,false);start()
    }
    const observer=new ResizeObserver(resize);observer.observe(el)
    const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;start()});intersection.observe(el)
    const onLost=(e:Event)=>{e.preventDefault();lost=true;if(raf)cancelAnimationFrame(raf);renderer.domElement.style.display='none';setFailed(true)}
    document.addEventListener('visibilitychange',start)
    renderer.domElement.addEventListener('webglcontextlost',onLost)
    resize()
    return()=>{
      disposed=true;wake.current=()=>{}
      if(raf)cancelAnimationFrame(raf)
      observer.disconnect();intersection.disconnect()
      el.removeEventListener('pointermove',follow)
      el.removeEventListener('pointerleave',reset)
      document.removeEventListener('visibilitychange',start)
      renderer.domElement.removeEventListener('webglcontextlost',onLost)
      const geometries=new Set<THREE.BufferGeometry>(), materials=new Set<THREE.Material>()
      scene.traverse(obj=>{
        if(obj instanceof THREE.Mesh||obj instanceof THREE.Sprite){
          if(obj instanceof THREE.Mesh)geometries.add(obj.geometry)
          materials.add(obj.material)
        }
      })
      geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose())
      haloTexture.dispose();renderer.dispose();renderer.domElement.remove()
    }
  },[portrait])
  if(portrait)return <div className="spark-portrait" ref={host} aria-hidden="true">
    {failed&&<img alt="" src={import.meta.env.BASE_URL+'workshop/iskra.webp'}/>}
  </div>
  const pose=state.sleeping?'sleep':state.signal==='complete'?'success':'idle'
  return <div className="workshop-visual spark-window">
    <div className="spark-lab" style={{backgroundImage:'url('+import.meta.env.BASE_URL+'workshop/lab.webp)'}}>
      <div ref={host} className="workshop-canvas" role="img" aria-label={state.sleeping?'Искра спит':state.station?'Искра показывает этап «'+names[stations.indexOf(state.station)]+'»':'Искра ждёт запуска программы'} hidden={failed}/>
      {failed&&staticPose&&<img className="workshop-fallback iskra-pose" src={import.meta.env.BASE_URL+'workshop/iskra-'+pose+'.webp'} alt="" />}
      {state.marker&&(!failed||staticPose)&&<div className="spark-marker" aria-hidden="true" key={state.stepIndex} data-for={state.station} data-moving={state.motion} data-coins={state.coins}>
        <span>{state.marker.label}</span>
        <div>{state.marker.old&&<small>{state.marker.old} →</small>}<strong>{state.marker.text}</strong></div>
      </div>}
      {failed&&!staticPose&&<div className="workshop-fallback">
        {state.marker?<strong>{state.marker.label} · {state.marker.old&&state.marker.old+' → '}{state.marker.text}</strong>:<strong>Разбор без 3D</strong>}
        {state.coins!==undefined&&<div className="spark-flat-coins" aria-hidden="true">{Array.from({length:state.coins},(_,i)=><i key={i}/>)}</div>}
        <span>Все шаги программы доступны в 2D.</span>
      </div>}
    </div>
    <div className="workshop-stations">{stations.map((id,i)=><span key={id} data-station={id} aria-current={state.station===id?'step':undefined}>{names[i]}</span>)}</div>
  </div>
}
