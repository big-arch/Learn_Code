import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Device, MechanismState } from '../lib/mechanisms'

const tau=Math.PI*2
type Material=T.Material
type Update=(state:MechanismState,dt:number,time:number,animate:boolean)=>void

// All objects use one bench, one scale and a front-facing local +Z axis.
export function buildInstrument(device:Device) {
  const body=new T.Group()
  const textures:T.Texture[]=[]
  function material(color:string,metalness=.48,roughness=.29){
    return new T.MeshStandardMaterial({color,metalness,roughness})
  }
  const enamel=material('#08768a',.45,.22),night=material('#143447'),rubber=material('#15232c',.05,.58)
  const brass=material('#ffc368',.78,.245), copper=material('#d67139',.71,.27),trim=material('#fff2bf',.24)
  const red=material('#ee4a24',.36,.22),steel=material('#9ebdc8',.73,.28)
  const clearcoat=new T.MeshPhysicalMaterial({color:'#bdedff',roughness:.13,metalness:.13,clearcoat:1,transparent:true,opacity:.16,depthWrite:false})
  function mesh(g:T.BufferGeometry,m:Material,x=0,y=0,z=0,parent=body){
    const a=new T.Mesh(g,m);a.position.set(x,y,z);parent.add(a);return a
  }
  const box=(w:number,h:number,d:number,m:Material,x:number,y:number,z:number,round=.04,p=body)=>
    mesh(new RoundedBoxGeometry(w,h,d,2,round),m,x,y,z,p)
  const cyl=(r:number,h:number,m:Material,x:number,y:number,z:number,top=r,p=body)=>
    mesh(new T.CylinderGeometry(top,r,h,56),m,x,y,z,p)
  const bead=(r:number,m:Material,x:number,y:number,z:number,p=body)=>mesh(new T.SphereGeometry(r,20,12),m,x,y,z,p)
  function rim(r:number,t:number,m:Material,x:number,y:number,z:number,flat=true,p=body){
    const a=mesh(new T.TorusGeometry(r,t,12,56),m,x,y,z,p)
    if(flat)a.rotation.x=Math.PI/2
    return a
  }
  function pipe(points:number[][],r:number,m:Material){
    const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)))
    mesh(new T.TubeGeometry(curve,44,r,12,false),m)
  }
  function studRing(n:number,r:number,y:number,center=0){
    for(let i=0;i<n;i++){
      const a=i*tau/n
      cyl(.043,.06,brass,center+Math.cos(a)*r,y,Math.sin(a)*r)
    }
  }
  function pedestal(r:number,x=0){
    cyl(r,.1,rubber,x,.06,0)
    cyl(r,.14,night,x,.16,0,r*.94)
    rim(r*.97,.044,brass,x,.15,0)
    cyl(r*.92,.19,enamel,x,.29,0,r*.83)
    rim(r*.82,.043,copper,x,.39,0)
    cyl(r*.79,.08,brass,x,.4,0)
    studRing(12,r*.9,.265,x)
  }
  function face(w:number,h:number,x:number,y:number,z:number,round=false){
    const canvas=document.createElement('canvas')
    canvas.width=round?384:1280;canvas.height=round?384:384
    const ctx=canvas.getContext('2d')!
    const tex=new T.CanvasTexture(canvas);textures.push(tex)
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
    mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true}),x,y,z).name='dial-face'
    return {ctx,tex}
  }
  function meter(x:number,y:number,z:number){
    const r=.348
    cyl(r,.14,night,x,y,z).rotation.x=Math.PI/2
    rim(r-.025,.04,brass,x,y,z+.09,false)
    const {ctx,tex}=face(.61,.61,x,y,z+.095,true)
    ctx.translate(192,192)
    ctx.fillStyle='#ffeec9';ctx.beginPath();ctx.arc(0,0,191,0,tau);ctx.fill()
    for(let i=0;i<17;i++){
      ctx.save();ctx.rotate(-2+i*.25);ctx.fillStyle=i>13?'#d54121':'#173443'
      ctx.fillRect(-5,-174,10,i%4===0?52:27);ctx.restore()
    }
    ctx.fillStyle='#254649';ctx.font='bold 39px sans-serif';ctx.textAlign='center'
    ctx.fillText('0',-98,95);ctx.fillText('10',98,95);tex.needsUpdate=true
    const hand=new T.Group();body.add(hand);hand.position.set(x,y,z+.107)
    box(.022,.25,.014,red,0,.09,0,.008,hand)
    bead(.038,brass,x,y,z+.133)
    return hand
  }
  function glass(r:number,h:number,x:number,y:number){
    cyl(r,h,clearcoat,x,y,0).name='glass'
    const light=new T.MeshBasicMaterial({color:'#e3fdff',transparent:true,opacity:.52,depthWrite:false})
    for(const [a,width] of [[-.76,.11],[-.59,.035],[.84,.05]]){
      const m=mesh(new T.CylinderGeometry(r+.009,r+.009,h*.93,8,1,true,a,width),light,x,y,0)
      m.renderOrder=5
    }
  }
  function pump():Update{
    const x=-.24
    pedestal(1.19,x)
    // Brass cage, calibrated sight glass and feed pipe.
    cyl(.93,.14,night,x,.51,0)
    for(const y of [.57,2.59]){
      rim(.9,.064,brass,x,y,0)
      rim(.851,.028,copper,x,y+(y<1?.07:-.07),0)
    }
    for(const s of [-1,1])for(const back of [-.35,.36]){
      const bx=x+s*.832
      cyl(.039,2,brass,bx,1.58,back)
      for(const y of [.68,2.47])cyl(.067,.15,copper,bx,y,back)
    }
    cyl(.96,.18,enamel,x,2.695,0,.92);rim(.92,.043,brass,x,2.77,0)
    cyl(.73,.155,night,x,2.845,0,.56);studRing(10,.825,2.801,x)
    cyl(.32,.09,brass,x,2.95,0)
    pipe([[x,2.96,0],[x,3.1,0],[.06,3.22,0],[.94,3.22,0],[1.28,3.13,0],[1.36,2.87,0],[1.36,.92,0],[1.19,.61,0],[.65,.6,0]],.122,copper)
    for(const y of [.96,1.15,2.27,2.72,2.9])cyl(.171,.098,brass,1.36,y,0)
    cyl(.226,.52,enamel,1.36,1.42,0)
    rim(.19,.044,brass,1.36,1.68,0)
    cyl(.096,.48,steel,1.36,1.46,.21).rotation.x=Math.PI/2
    const wheel=new T.Group();wheel.name='valve';body.add(wheel);wheel.position.set(1.36,1.46,.49)
    rim(.32,.058,red,0,0,0,false,wheel)
    for(let i=0;i<3;i++)box(.044,.62,.05,red,0,0,0,.02,wheel).rotation.z=i*Math.PI/3
    bead(.089,brass,0,0,.03,wheel)
    // Short elbow joins the back of the dial to the vertical feed.
    pipe([[1.36,2.52,0],[1.17,2.52,0],[1.02,2.53,.025],[.98,2.53,.12],[.98,2.53,.25]],.063,brass)
    const needle=meter(.98,2.53,.31)
    glass(.82,1.98,x,1.58)
    const waterMat=material('#008ab9',.12,.19)
    waterMat.emissive.set('#003569');waterMat.transparent=true;waterMat.opacity=.88
    const water=cyl(.806,1,waterMat,x,.61,0)
    water.name='liquid'
    const lid=cyl(.805,.032,material('#51f3ff',.2,.16),x,.61,0)
    const meniscus=rim(.799,.014,new T.MeshBasicMaterial({color:'#a9fcff'}),x,.61,0)
    for(let i=0;i<=10;i++){
      const arc=i%5===0?.29:.15
      mesh(new T.CylinderGeometry(.825,.825,.023,12,1,true,.365-arc,arc),trim,x,.62+i*.192,0)
    }
    const foam=new T.MeshBasicMaterial({color:'#ccffff',transparent:true,opacity:.8})
    const bubbles=Array.from({length:18},(_,i)=>{
      const bubble=bead(.013+.008*(i%4),foam,x,.7,0)
      bubble.name='bubble'
      return bubble
    })
    let amount=0
    return (state,dt,t,animate)=>{
      amount=animate?T.MathUtils.damp(amount,state.water,5.5,dt):state.water
      const height=amount*.192
      wheel.rotation.z=-amount*.6
      needle.rotation.z=2-amount*.4
      water.scale.y=Math.max(height,.001);water.position.y=.62+height/2
      lid.position.y=meniscus.position.y=.62+height
      lid.visible=meniscus.visible=water.visible=height>.003
      bubbles.forEach((b,i)=>{
        b.visible=height>.09
        const u=(i*.371+t*(.19+.04*(i%4)))%1
        const phi=Math.sin(i*72+t*.65)*1.16
        b.position.set(x+Math.sin(phi)*.75,.66+u*(height-.08),Math.cos(phi)*.75)
        b.scale.setScalar(Math.max(.04,Math.sin(u*Math.PI)))
      })
    }
  }
  function lamp():Update{
    pedestal(1.08)
    cyl(.79,.23,night,0,.57,0)
    for(let i=0;i<24;i++){
      const a=i*tau/24
      box(.04,.15,.05,copper,.798*Math.sin(a),.57,.798*Math.cos(a)).rotation.y=a
    }
    cyl(.85,.15,enamel,0,.76,0,.94)
    for(const y of [.84,2.53])rim(.906,.057,brass,0,y,0)
    glass(.89,1.66,0,1.685)
    for(const s of [-1,1])for(const z of [-.35,.35])cyl(.051,1.76,copper,s*.881,1.68,z)
    box(1.12,.105,.42,brass,0,.86,.22,.03)
    box(1.31,1.62,.46,night,0,1.685,.22,.11).name='panel'
    const sections=Array.from({length:12},(_,i)=>{
      const bulb=material('#405565',.25,.18)
      const x=(i%3-1)*.393,y=1.137+Math.floor(i/3)*.365
      box(.382,.345,.18,brass,x,y,.425,.076)
      box(.321,.29,.162,bulb,x,y,.492,.058).name='light'
      return bulb
    })
    cyl(.99,.175,night,0,2.66,0,.94)
    cyl(1.05,.4,enamel,0,2.92,0,.39)
    rim(1.045,.042,brass,0,2.725,0)
    for(let i=0;i<6;i++)cyl(.4-i*.023,.036,i%2===0?brass:copper,0,3.13+i*.034,0)
    bead(.121,brass,0,3.38,0)
    const light=new T.PointLight('#ff9e31',0,3,2);light.position.set(0,1.58,1.1);body.add(light)
    return (state,_dt,t,animate)=>{
      sections.forEach((m,i)=>{
        const active=i<state.power
        m.color.set(active?'#ffc236':'#263c53')
        m.emissive.set(active?'#ff9d1b':'#000000')
        m.emissiveIntensity=active?2.35:0
      })
      light.intensity=state.power*(animate?.16+.013*Math.sin(t*3):.16)
    }
  }
  function turbine():Update{
    pedestal(1.02)
    // The bearing alone bridges the air gap. The cage sits outside the entire swept blade disk.
    const axis=2.06,depth=.91,radius=1.367
    const stand=cyl(.5,1.57,enamel,0,1.2,-.12,.232)
    stand.name='stand'
    rim(.465,.039,copper,0,.63,-.12).name='stand-collar'
    function axial(radius:number,from:number,to:number,mat:Material){
      const part=cyl(radius,to-from,mat,0,axis,(from+to)/2)
      part.rotation.x=Math.PI/2
      return part
    }
    axial(.38,-.57,.36,night).name='motor'
    axial(.34,-.63,-.53,copper)
    axial(.259,.36,.52,brass).name='bearing'
    axial(.125,.52,depth,steel)
    for(const z of [.67,1.15]){
      rim(radius,.049,brass,0,axis,z,false).name='guard'
    }
    for(let i=0;i<12;i++){
      const a=i*tau/12,x=Math.sin(a)*radius,y=axis+Math.cos(a)*radius
      cyl(.027,.48,copper,x,y,depth).rotation.x=Math.PI/2
      bead(.035,copper,x,y,1.19)
      if(i%3===0){
        const brace=box(.081,1.05,.082,night,x*.62,axis+(y-axis)*.62,.26,.019)
        if(i===6){brace.scale.y=.56;brace.position.y=axis-1.08}
        brace.rotation.z=-a;brace.name='brace'
        cyl(.042,.44,copper,x,y,.47).rotation.x=Math.PI/2
      }
    }
    const rotor=new T.Group();rotor.position.set(0,axis,depth);rotor.name='rotor';body.add(rotor)
    for(let i=0;i<6;i++){
      const group=new T.Group();group.rotation.z=i*tau/6;rotor.add(group)
      const blade=new T.Shape()
      blade.moveTo(-.05,.24);blade.bezierCurveTo(-.33,.69,-.35,1,-.28,1.13)
      blade.bezierCurveTo(-.16,1.29,.33,1.22,.39,1.11)
      blade.quadraticCurveTo(.03,.56,.11,.24);blade.closePath()
      const fin=mesh(new T.ExtrudeGeometry(blade,{depth:.055,bevelThickness:.022,bevelSize:.022,bevelSegments:3}),i%2?trim:enamel,0,0,0,group)
      fin.rotation.y=.28;fin.name='blade'
      box(.07,.32,.06,brass,0,.315,0,.028,group)
    }
    cyl(.347,.24,enamel,0,0,.035,.347,rotor).rotation.x=Math.PI/2
    rim(.344,.046,brass,0,0,.15,false,rotor)
    bead(.303,red,0,0,.15,rotor).scale.z=.69
    bead(.098,brass,0,0,.35,rotor)
    return (state,dt,_t,animate)=>{if(animate)rotor.rotation.z-=state.speed*.67*dt;else rotor.rotation.z=-state.speed*.25}
  }
  function sign():Update{
    for(const s of [-1,1]){
      pedestal(.45,s*1.49)
      cyl(.102,2.64,brass,s*1.49,1.68,0);bead(.166,copper,s*1.49,3.02,0)
    }
    box(3.59,1.6,.26,night,0,1.822,0,.119)
    box(3.49,1.51,.22,brass,0,1.824,.065,.102)
    box(3.38,1.39,.2,enamel,0,1.82,.107,.082).name='plaque'
    for(const x of [-1.51,1.51])for(const y of [1.3,2.34])bead(.049,brass,x,y,.22)
    const {ctx,tex}=face(3.03,.97,0,1.84,.218)
    let prev:string|undefined
    return state=>{
      if(state.label===prev)return
      prev=state.label
      ctx.clearRect(0,0,1280,384)
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff6cb'
      ctx.font='bold 145px Segoe UI, sans-serif'
      ctx.fillText(state.label.length>26?state.label.slice(0,25)+'…':state.label||'•  •  •',640,191,1230)
      tex.needsUpdate=true
    }
  }
  const update=({power:lamp,water:pump,speed:turbine,label:sign})[device]()
  const dispose=()=>{
    const materials=new Set<Material>()
    body.traverse(child=>{if(child instanceof T.Mesh){child.geometry.dispose();materials.add(child.material)}})
    materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose())
  }
  return {body,update,dispose}
}
