import * as T from 'three'
import { modelKit } from '../adventure/harbor'
import { home, mooring, passage } from './voyageSeaRoute'

const tau=Math.PI*2, half=Math.PI/2
const white='#fff4ce', red='#ec392e', ink='#173652', ochre='#f09123', gold='#ffd058', blue='#078d96', wood='#83432d'
const ground=.53

// Fixed camera. The shader works in the same world coordinates as the six
// beaches. Two offshore contours, breakwaters and sunlight move independently.
function tide(scene:T.Scene) {
  const uniforms={
    time:{value:0}, port:{value:new T.Vector2()}, boat:{value:new T.Vector2()}, direction:{value:new T.Vector2()}, wake:{value:0},
  }
  const water=new T.Mesh(new T.PlaneGeometry(21,23),new T.ShaderMaterial({
    uniforms, vertexShader:`
      varying vec2 p;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float time, wake;
      uniform vec2 boat, direction, port;
      varying vec2 p;
      void main(){
        float t=time*.65;
        vec2 cell=vec2(round(p.x/6.)*6.,step(.65,p.y)*10.-4.35);
        vec2 q=p-cell;
        float noise=sin(p.x*5.+t)*sin(p.y*6.-t)+.48*cos(p.x*8.+p.y*11.+t);
        float n=sin(p.x*2.+t)*cos(p.y*2.4-t)+noise*.21;
        float d=length(q*vec2(.91,1.13))-2.04+n*.112+noise*.058;
        vec3 sea=mix(vec3(.014,.18,.35),vec3(.0,.42,.58),.5+.21*n+.18*cos(.57*p.x+p.y*.45));
        sea=mix(vec3(.01,.7,.71),sea,smoothstep(.0,1.42,d+.15*n));
        float light=smoothstep(1.,1.55,sin(p.x*2.2+.51*t+p.y*3.)+noise*.64);
        sea+=.065*light+.03*noise;
        float reef=1.-smoothstep(.02,.7,d);
        sea+=vec3(.21,.2,.07)*reef;
        sea*=.73+.27*smoothstep(-.07,.6,d+.22*q.x);
        float foam=1.-smoothstep(.035,.153,abs(d-.095-.07*sin(n+1.6*t)));
        float wash=1.-smoothstep(.01,.066,abs(d-.31-.13*sin(n+t)));
        // Broken specular streaks and shallow-water caustics.
        float sheen=sin(p.y*19.+n*2.2+t+sin(p.x*1.5));
        float sun=exp(-.75*abs(p.x+7.6+p.y*.14+n*.51))*smoothstep(5.,9.,-p.y);
        float fleck=smoothstep(.84,.995,sheen)*smoothstep(.84-sun*.65,.999,sin(p.x*5.+noise+n*3.-t));
        float refract=sin(p.y*5.+n*6.+t)*cos(p.x*3.+noise+t);
        float caustic=1.-smoothstep(.01,.22,abs(refract-.4));
        sea+=vec3(.067,.126,.093)*caustic*(reef+.26);
        sea+=sun*vec3(.92,.41,.07)+sun*smoothstep(.37,.79,sheen)*.48;
        sea+=.035*refract;
        sea*=.83+.17*smoothstep(.0,1.35,9.-abs(p.x));
        vec2 trail=p-boat;
        float dist=-dot(trail,direction);
        float sides=abs(dot(trail,vec2(-direction.y,direction.x)));
        float boatWash=smoothstep(.05,.46,dist)*(1.-smoothstep(.5,1.6,dist))*(1.-smoothstep(0.,.11,abs(sides-dist*.44+.04*noise)))*wake;
        sea=mix(sea,vec3(.87,1.,1.),clamp(foam*.92+wash*.55+.85*fleck+boatWash,0.,1.));
        if (length(port-cell)<1.) {
          float dist=length(q*vec2(.91,1.13));
          float stroke=1.-smoothstep(.008,.036,abs(dist-2.62-.026*sin(2.*t)));
          float halo=1.-smoothstep(.0,.4,abs(dist-2.62));
          sea=mix(sea,vec3(1.,.83,.36),stroke*.94+halo*.19);
        }
        gl_FragColor=vec4(sea,1.);
      }`
  }))
  water.rotation.x=-half
  scene.add(water)
  return uniforms
}

// Use the same painted, instanced parts as the walkable island. All six
// static islands share one batch. Only active mechanisms have local pivots.
export function buildSea(scene:T.Scene, initial:number) {
  const batch=modelKit(), scenery=batch(scene), sea=tide(scene)
  let seed=9275
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const turns:T.Group[]=[], smoke:T.Group[]=[], flags:T.Group[]=[]
  const bulbs:T.Mesh[][]=[]
  const shade=document.createElement('canvas')
  shade.width=512;shade.height=404
  const brush=shade.getContext('2d')!
  brush.scale(134,134);brush.translate(1.91,1.505)
  function dab(x:number,z:number,w:number,h:number,color:string){
    brush.save();brush.translate(x,z);brush.scale(w,h)
    const paint=brush.createRadialGradient(0,0,0,0,0,1)
    paint.addColorStop(0,color);paint.addColorStop(.5,color);paint.addColorStop(1,'transparent')
    brush.fillStyle=paint;brush.fillRect(-1,-1,2,2);brush.restore()
  }
  brush.beginPath();brush.ellipse(0,0,1.79,1.412,0,0,tau);brush.clip()
  dab(0,0,1.4,1.25,'#2a262c82')
  for(const s of [-1,1]){
    dab(s*1.5,-.27,.64,.99,'#192b38ae')
    dab(s*1.32,.76,.49,.35,'#342119aa')
    dab(s*.96,.38,.62,.58,'#3124246e')
  }
  for(let n=0;n<470;n++)dab(random()*3.6-1.8,random()*2.8-1.4,.048,.031,n%2?'#47240935':'#fff88d68')
  const texture=new T.CanvasTexture(shade)
  texture.colorSpace=T.SRGBColorSpace
  const detail=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false})
  const field=new T.PlaneGeometry(3.82,3.01)
  const lamp=new T.SphereGeometry(.075,8,6)
  const lit=new T.MeshBasicMaterial({color:'#fff782'})
  const off=new T.MeshBasicMaterial({color:'#715043'})
  const lampTop=new T.MeshBasicMaterial({color:'#ffea75'})
  const flash=new T.Mesh(new T.CylinderGeometry(.22,.22,.41,12),lampTop)
  const glow=new T.Mesh(new T.SphereGeometry(.45,16,10),new T.MeshBasicMaterial({color:'#ffd046',transparent:true,opacity:.3,depthWrite:false}))
  for(let i=0;i<6;i++){
    const {x:X,z:Z}=home(i)
    const add=(kind:Parameters<typeof scenery.add>[0],paint:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0)=>
      scenery.add(kind,paint,X+x,y,Z+z,w,h,d,rx,ry,rz)
    const drum=(paint:string,x:number,y:number,z:number,r:number,h:number)=>add('post',paint,x,y,z,r,h,r)
    const land=['#90c332','#87b549','#deae43','#c2915b','#65a567','#75b474'][i]
    const paint=new T.Mesh(field,detail)
    paint.rotation.x=-half;paint.position.set(X,ground+.002,Z)
    scene.add(paint)
    const trim=['#ff6d32','#1fa2b1','#d65329','#2088a0','#f4a023','#e33a30'][i]
    // Varied rock faces below the grass, with a low entrance on the right.
    add('post','#f0ba70',0,.036,0,2.14,.18,1.75)
    add('taper','#b27554',0,.212,0,2.04,.45,1.68)
    add('post',land,0,.46,0,1.87,.14,1.49)
    for(let k=0;k<40;k++){
      const a=k*tau/40,x=Math.sin(a),z=Math.cos(a)
      if(z>.58&&x>.16&&x<.67)continue
      const r=.18+random()*.21, h=.32+random()*(z>.38?.21:.56)
      add('pebble',['#6b6d70','#c18a69','#997769','#cc9d75','#967d71'][k%5],x*1.88,.11,z*1.52,r,h,r,.1,a,random()*.34)
      if(k%3!==0)add('pebble','#cfb596',x*2.17,.01,z*1.82,r*.62,h*.37,r*.62,.56,a)
      if(k%2===0)add('pebble',k%4?'#578934':'#87b322',x*1.79,h*.8+.12,z*1.42,r*.93,r*.57,r*.93,.2,a)
    }
    const palette=[
      ['#237143','#8ab91d','#509f25'],['#7a55ab','#cc67aa','#ed99bd'],
      ['#e58112','#f2af08','#f6cb31'],['#518436','#a7a22c','#b6bd36'],
      ['#2c7258','#5ca33a','#409288'],['#1d705d','#1f8d74','#449733']
    ][i]
    function tree(x:number,z:number,h:number,slim=false){
      drum(wood,x,ground+h*.32,z,h*.078,h*.7)
      if(slim){
        add('pebble','#236047',x,ground+h*.63,z,h*.129,h*.56,h*.129)
        add('pebble','#559531',x-.023,ground+h*.77,z,h*.104,h*.43,h*.104)
      }else{
        for(let b=0;b<6;b++){
          const a=b*tau/5
          add('pebble',palette[b%3],x+Math.sin(a)*h*.24,ground+h*(b===5?.99:.73+random()*.19),z+Math.cos(a)*h*.19,h*.294,h*.28,h*.26,.6,a)
        }
      }
    }
    for(const side of [-1,1]){
      const height=i===3&&side>0?.68:1
      tree(1.49*side,-.52,height*(1.08+random()*.41),side>0&&i%2===0)
      tree(1.07*side,-.94,height*(1.1+random()*.42),side<0||i===2)
      tree(1.66*side,.19,.69+random()*.23,i===2&&side>0)
      if((i+side)%3!==0)tree(1.48*side,.57,.65+random()*.25,true)
      for(let j=0;j<10;j++){
        const x=side*(1.08+random()*.38),z=.52+random()*.45
        add('pebble',j%2?'#2b7837':'#669928',x,.615,z,.144,.122,.14)
        add('ball',j%3?trim:white,x,.706+random()*.055,z,.058,.052,.053)
      }
    }
    // Shared dock and a trail of four lights, one per solved lesson.
    const lights:T.Mesh[]=[]
    for(let k=0;k<11;k++)add('box',k%2?'#be7440':'#e6944e',.75,.29+Math.max(0,3-k)*.065,1.28+k*.128,.72,.12,.115)
    for(let k=0;k<4;k++){
      const x=k%2?.45:1.05,z=k<2?2.5:1.8
      drum(wood,x,.23,z,.067,.6)
      drum(ink,x,.513,z,.082,.058)
      const bulb=new T.Mesh(lamp,off)
      bulb.position.set(X+x,.582,Z+z)
      scene.add(bulb);lights.push(bulb)
    }
    bulbs.push(lights)
    // A flag is raised on completing the chapter.
    const flag=new T.Group(), banner=batch(flag)
    flag.position.set(X-.76,.51,Z+1.09)
    banner.add('post',white,0,.47,0,.027,.96,.027)
    banner.add('box','#e8302e',.234,.82,0,.47,.278,.028)
    banner.add('ball',gold,0,.978,0,.056,.056,.056)
    banner.bake();flags.push(flag);scene.add(flag)
    for(let n=0;n<6;n++)add('pebble','#f3c97d',.15+.088*n,.532,.64+.126*n,.171,.031,.086,0,-.28)
    // A small tiled cottage with a pitched roof, timber door and shutters.
    const cottage=(x:number,z:number)=>{
      add('box',white,x,.866,z,.74,.686,.61)
      for(let j=0;j<6;j++)add('box',white,x,1.22+.055*j,z,.74-j*.107,.055,.61)
      for(const side of [-1,1]){
        for(let j=0;j<6;j++)add('box',j%2?trim:'#cc582a',x+.221*side,1.351,z-.346+j*.139,.628,.09,.14,0,0,-side*.69)
        add('box',ink,x+.226*side,.948,z+.32,.139,.205,.028)
        add('box','#ffd76f',x+.226*side,.948,z+.344,.094,.15,.018)
      }
      add('box',wood,x,.736,z+.324,.183,.416,.028)
      add('box',gold,x+.055,.745,z+.344,.026,.025,.013)
      add('box',wood,x-.185,1.519,z-.092,.106,.375,.121)
      add('box',white,x-.185,1.712,z-.092,.133,.086,.149)
    }

    if(i===0){
      const x=-.14,z=-.2
      cottage(-1,.49);cottage(.93,.29)
      drum('#966445',x,.621,z,.617,.19)
      for(let j=0;j<4;j++){
        const radius=.512-.064*j
        add('taper',j%2?red:white,x,.896+j*.35,z,radius,.36,radius)
      }
      add('box',ink,x,.93,z+.467,.196,.437,.064)
      add('box',white,x,1.411,z+.431,.154,.235,.031)
      add('box',ink,x,1.411,z+.454,.098,.16,.021)
      drum(ink,x,2.104,z,.493,.09)
      drum(ochre,x,2.174,z,.495,.063)
      for(let k=0;k<10;k++){
        const a=k*tau/10
        drum(ink,x+.414*Math.sin(a),2.271,z+.414*Math.cos(a),.017,.24)
        if(k%2===0)drum(ink,x+.235*Math.sin(a),2.373,z+.235*Math.cos(a),.028,.45)
      }
      add('hoop',gold,x,2.381,z,.429,.429,.185,half)
      flash.position.set(X+x,2.391,Z+z);glow.position.copy(flash.position)
      scene.add(flash,glow)
      add('cone',red,x,2.751,z,.36,.345,.36)
      drum(ink,x,2.991,z,.029,.232)
      add('ball',gold,x,3.123,z,.087,.087,.087)
    } else if(i===1){
      drum(ink,0,.65,0,1.045,.231)
      drum(white,0,1.191,0,.95,.92)
      for(let k=0;k<12;k++){
        const a=k*tau/12
        add('box',ink,.915*Math.sin(a),1.18,.915*Math.cos(a),.244,.636,.075,0,a)
        add('box',gold,.959*Math.sin(a),1.18,.959*Math.cos(a),.154,.51,.041,0,a)
        drum(white,1.002*Math.sin(a+.26),1.18,1.002*Math.cos(a+.26),.073,.88)
      }
      drum(ochre,0,1.677,0,1.104,.113)
      drum(ink,0,1.781,0,1.051,.132)
      add('ball',blue,0,1.771,0,.97,.91,.97)
      for(let k=0;k<6;k++)add('hoop',gold,0,1.79,0,.97,.901,.209,0,k*tau/12)
      drum(ochre,0,2.677,0,.16,.12)
      add('ball',gold,0,2.827,0,.094,.126,.094)
      // Telescope pointed up and out, with a dark lens framed in brass.
      for(const [offset,r,h,c] of [[.926,.235,1.2,ink],[.89,.267,.163,ochre],[1.48,.278,.174,gold],[1.579,.208,.04,ink]] as const){
        add('post',c,.78*offset,1.862+.5*offset,.381*offset,r,h,r,Math.PI/3,1.119)
      }
    } else if(i===2){
      cottage(1.032,.332)
      // The second tower has a longer neck so the roof does not hide
      // the tips of its blades in the fixed camera projection.
      for(const [x,z,s,extra] of [[.9,-.61,.63,.84],[-.411,.181,1,0]]){
        const hub=ground+1.397*s+extra
        add('taper',white,x,ground+.72*s+extra*.5,z,.501*s,1.49*s+extra,.501*s)
        add('box',wood,x,ground+.217*s,z+.479*s,.217*s,.445*s,.06*s)
        add('cone',trim,x,hub+.313*s,z,.553*s,.682*s,.553*s)
        add('post',wood,x,hub,z+.364*s,.084*s,.624*s,.084*s,half)
        const turn=new T.Group(), sails=batch(turn)
        turn.position.set(X+x,hub,Z+z+.651*s)
        turn.scale.setScalar(s)
        for(let k=0;k<4;k++){
          const a=k*half, dx=Math.sin(a),dy=Math.cos(a)
          sails.add('box',wood,.519*dx,.519*dy,0,.066,1.064,.071,0,0,-a)
          sails.add('box',white,.727*dx+.088*dy,.727*dy-.088*dx,.005,.222,.648,.046,0,0,-a)
          for(let j=0;j<3;j++)sails.add('box',ochre,(.5+j*.235)*dx+.08*dy,(.5+j*.235)*dy-.08*dx,.036,.255,.045,.032,0,0,-a)
        }
        sails.add('ball',red,0,0,.065,.15,.15,.141)
        sails.bake();turns.push(turn);scene.add(turn)
      }
    } else if(i===3){
      cottage(-1,.33)
      // Working port, striped containers below the high gantry crane.
      for(const [x,y,z,c] of [[.09,.747,-.64,red],[.09,1.197,-.64,blue],[.94,.747,.081,red],[.148,.746,.518,blue]] as const){
        add('box',c,x,y,z,.979,.43,.521)
        for(let k=0;k<7;k++)add('box',ink,x-.389+.132*k,y,z+.26,.025,.382,.026)
        add('box',ink,x,y+.209,z,.996,.041,.532)
      }
      for(const side of [-1,1])add('box',ochre,-.517+side*.201,1.557,-.312,.098,2.055,.145)
      for(let j=0;j<5;j++)add('box',gold,-.517,.756+j*.388,-.312,.566,.095,.115,0,0,j%2?.771:-.771)
      add('box',ink,-.51,2.495,-.307,.687,.218,.617)
      add('box',gold,-.369,2.737,-.102,.565,.465,.468)
      add('box',ink,-.369,2.775,.136,.47,.255,.032)
      add('box',ochre,.131,2.941,-.303,2.671,.159,.231)
      for(let j=0;j<12;j++)add('box',ink,-.844+j*.212,2.945,-.173,.081,.158,.023,0,0,.412)
      for(const x of [.702,1.031])drum(ink,x,2.44,-.264,.02,.878)
      add('box','#c64020',.864,1.824,-.264,.527,.396,.429)
      for(const side of [-1,1])add('box',gold,.864+side*.132,1.824,-.264,.064,.41,.45)
    } else if(i===4){
      for(let j=0;j<2;j++){
        const x=-.76+j*1.582,h=1.91-j*.31
        drum(ink,x,ground+h*.5,-.653,.178,h)
        drum(ochre,x,ground+h-.064,-.653,.218,.125)
        const puff=new T.Group(), steam=batch(puff)
        puff.position.set(X+x,ground+h+.069,Z-.653)
        steam.add('ball','#eee5da',.01,0,0,.127,.108,.114)
        steam.add('ball','#fff6df',.187,.176,-.016,.168,.131,.156)
        steam.add('ball','#eee5da',.442,.271,-.009,.101,.085,.085)
        steam.bake();scene.add(puff);smoke.push(puff)
      }
      add('box',ink,0,.941,0,1.91,.866,1.165)
      add('box',ochre,0,1.354,0,2.012,.157,1.213)
      add('box',wood,0,.918,.602,.779,.768,.145)
      for(let k=0;k<4;k++)add('box',gold,0,.611+k*.157,.688,.753,.045,.052)
      add('box',white,0,1.931,.061,1.636,1.091,1.034)
      add('box',ink,0,1.939,.61,1.387,.754,.129)
      for(const side of [-1,1]){
        add('box','#82fffc',side*.321,1.93,.69,.172,.351,.087)
        drum(ochre,side*.844,1.942,.012,.194,.511)
      }
      drum(ink,0,2.571,0,.042,.387)
      add('ball',red,0,2.803,0,.139,.139,.139)
    }else{
      for(let j=0;j<3;j++)drum(j%2?gold:ink,0,.581+.156*j,0,1.009-j*.133,.155)
      drum(white,0,1.814,0,.388,1.597)
      drum(red,0,1.606,0,.399,.144)
      drum(ochre,0,2.581,0,.409,.087)
      add('cone',red,0,2.975,0,.401,.797,.401)
      for(const side of [-1,1]){
        drum(blue,side*.49,1.553,0,.179,.989)
        add('cone',ochre,side*.49,2.171,0,.191,.284,.191)
        add('box',red,side*.641,1.338,0,.244,.697,.133,0,0,side*.38)
      }
      add('post',ochre,0,2.157,.38,.233,.102,.233,half)
      add('post',ink,0,2.157,.452,.174,.064,.174,half)
      add('ball','#54dcee',-.037,2.2,.49,.107,.101,.047)
      for(const side of [-1,1]){
        add('box',ink,side*1.214,.86,.51,.075,.721,.077)
        add('box',gold,side*1.214,1.141,.51,.679,.075,.793,.351,side*.33)
        add('box','#3771c8',side*1.214,1.179,.51,.602,.073,.715,.351,side*.33)
      }
    }
  }
  scenery.bake()
  // The shadow map is baked at the first frame. Keep moving parts out
  // of it so that rotating blades do not leave stale shadows on the roof.
  for(const group of [...turns,...smoke])group.children.forEach(m=>m.castShadow=false)

  const boat=new T.Group(), b=batch(boat)
  scene.add(boat)
  b.add('ball',red,0,0,0,.215,.163,.445)
  b.add('ball',white,0,.059,0,.217,.134,.444)
  b.add('ball',wood,0,.099,0,.207,.121,.414)
  b.add('post',wood,0,.635,0,.023,.941,.023)
  b.add('box',red,0,1.049,-.112,.037,.125,.254)
  b.add('ball',gold,0,1.127,0,.045,.048,.045)
  b.bake()
  // Billowing jibs. At the quay the mast leans a little with the swell.
  for(const side of [-1,1]){
    const points:number[]=[]
    const vertex=(u:number,v:number)=>points.push(.102*Math.sin(Math.PI*u)*(1-v),.292+.687*v,side*(.018+.396*u*(1-v)))
    for(let k=0;k<12;k++){
      const u=k/12,v=(k+1)/12
      vertex(u,0);vertex(v,0);vertex(0,1)
    }
    const sheet=new T.BufferGeometry()
    sheet.setAttribute('position',new T.Float32BufferAttribute(points,3))
    const sail=new T.Mesh(sheet,new T.MeshBasicMaterial({color:side===1?'#ffd254':'#fffaec',side:T.DoubleSide}))
    boat.add(sail)
  }
  const bow=mooring(initial)
  let target=initial,route:ReturnType<typeof passage>=[],heading=1.28,speed=0,spin=0
  const update=(selected:number,cleared:number[],now:number,dt:number,motion:boolean)=>{
    const dest=home(selected)
    sea.port.value.set(dest.x,dest.z)
    if(!motion){
      Object.assign(bow,mooring(selected));heading=1.28;speed=0;route=[];target=selected
    }else if(target!==selected){
      route=passage(bow,selected)
      target=selected
    }
    const waypoint=route[0]
    const desired=waypoint?Math.atan2(waypoint.x-bow.x,waypoint.z-bow.z):1.28
    heading+=Math.atan2(Math.sin(desired-heading),Math.cos(desired-heading))*(1-Math.exp(-11*dt))
    if(waypoint){
      const dx=waypoint.x-bow.x,dz=waypoint.z-bow.z
      const d=Math.hypot(dx,dz)
      speed=Math.min(8,speed+36*dt,route.length===1?2+d*6:8)
      if(d<=speed*dt){Object.assign(bow,waypoint);route.shift()}
      else{bow.x+=dx*speed*dt/d;bow.z+=dz*speed*dt/d}
    }else speed=Math.max(0,speed-dt*25)
    const t=motion?now:0
    boat.position.set(bow.x,.027+.021*Math.sin(t*2.11),bow.z)
    boat.rotation.set(.021*Math.cos(t*1.43),heading,.078*Math.sin(t*1.56),'YXZ')
    sea.time.value=t;sea.boat.value.set(bow.x,bow.z)
    sea.direction.value.set(Math.sin(heading),Math.cos(heading));sea.wake.value=speed/8
    if(motion)spin+=dt*(.13+cleared[2]*.203)
    turns.forEach((g,i)=>g.rotation.z=.57+i*.55-spin*(1+.4*i))
    smoke.forEach((g,i)=>{g.scale.setScalar(.911+.135*Math.cos(t*2+i));g.rotation.z=.129*Math.sin(t*1.8+i)})
    glow.scale.setScalar(.88+.22*Math.sin(t*2.4))
    flags.forEach((flag,i)=>{
      flag.visible=cleared[i]>=4
      flag.rotation.y=.36*Math.sin(t*2.12+i)
      bulbs[i].forEach((bulb,n)=>bulb.material=cleared[i]>n?lit:off)
    })
  }
  return {update,turns,boat,dispose(){texture.dispose();lit.dispose();off.dispose()}}
}
