import * as THREE from 'three'
import { buildings, trees } from './world'

const TAU = Math.PI * 2
const pi = Math.PI
const wood = '#86432f', trim = '#fff4cb', metal = '#24425c', honey = '#ffa52a', coral = '#e95135'

// Bake small, differently painted parts into a single draw call per shape and moving assembly.
export function modelKit() {
  const shapes = {
    box: new THREE.BoxGeometry(1, 1, 1),
    ball: new THREE.SphereGeometry(1, 12, 9),
    leaf: new THREE.IcosahedronGeometry(1, 0),
    pebble: new THREE.DodecahedronGeometry(1, 0),
    post: new THREE.CylinderGeometry(1, 1, 1, 12),
    taper: new THREE.CylinderGeometry(.75, 1, 1, 16),
    cone: new THREE.ConeGeometry(1, 1, 12),
    hoop: new THREE.TorusGeometry(1, .12, 6, 24),
    gem: new THREE.OctahedronGeometry(1),
  }
  const diffuse = new THREE.MeshLambertMaterial()
  const stamp = new THREE.Object3D()
  const color = new THREE.Color()
  function batch(parent: THREE.Object3D) {
    const entries = new Map<THREE.BufferGeometry, { m: THREE.Matrix4; paint: string }[]>()
    function add(kind: keyof typeof shapes, paint: string, x:number, y:number, z:number, w:number, h:number, d:number, rx=0, ry=0, rz=0) {
      const shape = shapes[kind]
      stamp.position.set(x, y, z)
      stamp.scale.set(w, h, d)
      stamp.rotation.set(rx, ry, rz, 'YXZ')
      stamp.updateMatrix()
      const list = entries.get(shape) ?? []
      list.push({m:stamp.matrix.clone(), paint})
      entries.set(shape, list)
    }
    function bake() {
      for(const [shape, list] of entries) {
        const mesh = new THREE.InstancedMesh(shape, diffuse, list.length)
        list.forEach(({m,paint}, i) => {mesh.setMatrixAt(i,m);mesh.setColorAt(i,color.set(paint))})
        mesh.castShadow = mesh.receiveShadow = true
        parent.add(mesh)
      }
      entries.clear()
    }
    return {add,bake}
  }
  return batch
}

export function makeHarbor(scene: THREE.Scene, batch:ReturnType<typeof modelKit>) {
  let seed = 2145
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const waterMaterial = new THREE.ShaderMaterial({
    uniforms:{time:{value:0}},
    vertexShader:'varying vec2 pos;void main(){pos=(modelMatrix*vec4(position,1.)).xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      uniform float time;
      varying vec2 pos;
      void main() {
        vec2 p = pos;
        float t = time * .71;
        float coast = (length(p / vec2(13.32,9.28)) - 1.) * 11.;
        float canal = 1.27 - abs(p.x - 3.5);
        float d = max(coast, canal);
        float noise = sin(p.x*3.-t)*sin(p.y*4.5+t) + .45*sin(p.x*7.+t)*sin(p.y*8.-t);
        float drift = sin(p.y*1.1+sin(p.x*1.3)+t)*.12 + sin(p.x*3.+.9*t)*.05;
        float band = d + .059*noise + drift;
        vec3 lagoon = mix(vec3(.065,.72,.75),vec3(.04,.36,.66),smoothstep(.7,7.,d + sin(p.x*.8+t*.3)*.36));
        lagoon = mix(vec3(.47,.95,.82),lagoon,smoothstep(-.45,1.32,band));
        float light = sin(p.x*3.+p.y*3.+.6*t) + sin(p.x*1.7-p.y*5.+t);
        float ripples = smoothstep(1.2,1.98,light + .1*noise);
        vec2 r = vec2(p.x*.845-p.y*.535,p.y*.845+p.x*.535);
        float glints = smoothstep(.96,.998,sin(r.y*12.+noise*.77+t)) * smoothstep(.7,.98,sin(r.x*3.+.95*noise-t));
        float foam = 1.-smoothstep(.025,.119,abs(band-.17-.13*sin(t*1.21)));
        float edge = 1.-smoothstep(.01,.066,abs(band-.44-.12*sin(t)));
        lagoon += .019*light + .048*ripples;
        lagoon = mix(lagoon,vec3(.96,1.,.97),min(.92,foam*.9+edge*.51+glints*.66));
        gl_FragColor=vec4(lagoon,1.);
      }`
  })
  const water=new THREE.Mesh(new THREE.PlaneGeometry(180,180),waterMaterial)
  water.rotation.x=-pi/2;water.position.y=-.5;scene.add(water)

  // A single continuous painted field keeps paths aligned across the two meshes.
  const painting=document.createElement('canvas')
  painting.width=2048;painting.height=1536
  const ctx=painting.getContext('2d')!
  ctx.scale(painting.width/28,painting.height/21)
  ctx.translate(14,10.5)
  ctx.fillStyle='#85c54c';ctx.fillRect(-14,-11,28,22)
  const dab=(x:number,z:number,w:number,h:number,paint:string)=>{
    ctx.fillStyle=paint;ctx.beginPath();ctx.ellipse(x,z,w,h,0,0,TAU);ctx.fill()
  }
  for(let i=0;i<280;i++)dab(rand()*26-13,rand()*18-9,rand()*2,rand()*1.4,rand()>.45?'#dbec6142':'#25895841')
  const tracks=[
    [[-9,6],[-9,3],[-8.85,1.65],[-9.7,-1.6]],
    [[-9,2],[-7,1.3],[-5.2,.1],[-3,0],[1.9,0]],
    [[-5.4,.2],[-5.95,-1.6],[-5.8,-3.75]],
    [[5,0],[6.7,-.52],[8,-1.55],[9,-3.6]],
  ]
  ctx.lineCap=ctx.lineJoin='round'
  for(const [paint, width] of [['#58894769',1.68],['#d7b36e',1.48],['#f4d891',1.35],['#ffe5a8',1.05]] as const) {
    ctx.strokeStyle=paint;ctx.lineWidth=width
    for(const track of tracks){
      ctx.beginPath()
      track.forEach(([x,z],i)=>{if(!i)ctx.moveTo(x,z);else ctx.lineTo(x,z)})
      ctx.stroke()
    }
  }
  for(let i=0;i<6800;i++){
    const x=rand()*26-13,z=rand()*18-9
    dab(x,z,.02+rand()*.075,.015+rand()*.032,rand()>.38?'#fff8a34d':'#97712936')
  }
  for(const [x,z,r] of [...trees.map(([x,z])=>[x,z,1]),...buildings.map(b=>[b.x,b.z,2.15]),[-9,2,.51],[-5,0,.51],[.5,0,.51],[8,-2,.51]]){
    const grad=ctx.createRadialGradient(x,z,0,x,z,r)
    grad.addColorStop(0,'#133546ae');grad.addColorStop(1,'#13354600')
    ctx.fillStyle=grad;ctx.fillRect(x-r,z-r,r*2,r*2)
  }
  const field=new THREE.CanvasTexture(painting)
  field.colorSpace=THREE.SRGBColorSpace;field.anisotropy=4
  const lawn=new THREE.MeshLambertMaterial({map:field})
  for(const east of [false,true]) {
    const layer=(rx:number, rz:number, depth:number, y:number, margin:number, paint:string)=>{
      const shape = new THREE.Shape()
      const limit = Math.acos((east ? 5.2-margin : 1.8+margin)/rx)
      const start = east ? -limit : limit, sweep = east ? 2*limit : TAU-2*limit
      for(let i=0;i<=138;i++) {
        const a=start+sweep*i/138
        const irregular=Math.sin(pi*i/138)*(.09*Math.sin(a*17)+.058*Math.cos(a*31))
        const x=(rx+irregular)*Math.cos(a), z=(rz+irregular)*Math.sin(a)
        if(i===0)shape.moveTo(x,z);else shape.lineTo(x,z)
      }
      shape.closePath()
      const geom = new THREE.ExtrudeGeometry(shape,{depth,bevelThickness:.05,bevelSize:.037,bevelSegments:2})
      if(!paint){
        const uv=geom.attributes.uv, p=geom.attributes.position
        for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/28+.5,p.getY(i)/21+.5)
      }
      const land=new THREE.Mesh(geom,paint?new THREE.MeshLambertMaterial({color:paint}):lawn)
      land.rotation.x=-pi/2;land.position.y=y;land.receiveShadow=true;scene.add(land)
    }
    layer(13.33,9.28,.23,-.61,.425,'#ffda91')
    layer(12.75,8.65,.27,-.358,.18,'#c8844f')
    layer(12.55,8.45,.075,-.068,.04,'#5f9b45')
    layer(12.47,8.39,.082,.039,.01,'')
  }

  const {add,bake}=batch(scene)
  const windows=new THREE.Group()
  scene.add(windows)
  const pane=(x:number,y:number,z:number,rot=0)=>{
    const light=new THREE.Mesh(new THREE.PlaneGeometry(.42,.52),new THREE.MeshBasicMaterial({color:'#fff399'}))
    light.position.set(x,y,z);light.rotation.y=rot;windows.add(light)
  }
  const blossom=(x:number,y:number,z:number,shade:string,size:number)=>{
    for(let j=0;j<5;j++){
      const angle=j*TAU/5
      add('leaf',shade,x+Math.cos(angle)*size*.63,y+Math.sin(angle)*size*.36,z+Math.sin(angle)*size*.39,size*.61,size*.54,size*.55)
    }
    add('ball','#ffc331',x,y+.03,z+.02,size*.45,size*.45,size*.45)
  }
  const grass=(x:number,z:number,s:number)=>{
    for(let i=0;i<5;i++) {
      const a=i*TAU/5
      add('leaf',i%2?'#34885a':'#75ae35',x+s*Math.sin(a)*.35,.20+s*.46,z+s*Math.cos(a)*.35,s*.3,s*.78,s*.28,.64,a)
    }
  }
  // Village cottages. Overlapping courses of tiles, timber panels, shutters and planters.
  for(const b of buildings) {
    if(b.kind==='lighthouse')continue
    const home=b.kind==='home'
    const {x,z,width:w,depth:d}=b, front=z+d/2
    const roof = home?['#df4b2d','#f86834','#e95529','#ec6733']:['#137b88','#1198a1','#208895','#2a9d9b']
    const frame=home?'#b55532':'#277675'
    add('box','#826454',x,.37,z,w+.13,.44,d+.14)
    add('box',home?'#ffdfa4':'#ffecc5',x,1.34,z,w,1.74,d)
    for(const sx of [-1,1]){
      for(const sz of [-1,1])add('box',wood,x+w/2*sx,1.33,z+d/2*sz,.13,1.85,.13)
      const dx=x+sx*(w*.31)
      add('box',wood,dx,1.4,front+.07,.58,.72,.085)
      add('box',metal,dx,1.4,front+.12,.42,.52,.04)
      pane(dx,1.4,front+.145)
      for(const sign of [-1,1])add('box',frame,dx+sign*.343,1.4,front+.12,.164,.64,.07)
      add('box',trim,dx,1.4,front+.153,.04,.55,.032)
      add('box',trim,dx,1.46,front+.153,.43,.041,.032)
      add('box','#be683a',dx,.97,front+.18,.79,.25,.26)
      add('box',wood,dx,1.08,front+.18,.84,.067,.31)
      for(let i=0;i<5;i++) {
        add('pebble','#3c9d49',dx-.28+i*.14,1.16,front+.23,.1,.1,.12)
        if(i%2===0)blossom(dx-.28+i*.14,1.24,front+.3,i===2?'#fff7c2':'#ff5482',.086)
      }
      add('box',wood,x+sx*(w/2+.02),1.33,z,.12,.98,.91)
      add('box','#274660',x+sx*(w/2+.09),1.33,z,.08,.76,.76)
      for(const k of [-1,1])pane(x+sx*(w/2+.14),1.33,z+.18*k,sx*pi/2)
      add('box',trim,x+sx*(w/2+.15),1.33,z,.068,.78,.058)
      add('box',trim,x+sx*(w/2+.15),1.35,z,.068,.058,.76)
      if(sx===1)for(let j=0;j<8;j++){
        const scale=(8-j)/8
        add('box',home?'#f7c579':'#ffdba0',x,2.23+.14*j,z,scale*w,.15,d)
      }
      const length=w/2+.315
      const slope=Math.atan(1.32/length)
      add('box',wood,x+sx*length*.5,2.745,z,Math.hypot(length,1.32),.15,d+.6,0,0,-sx*slope)
      const n=10
      for(let row=0;row<6;row++){
        const fraction=(row+.5)/6
        for(let col=0;col<n;col++) {
          const dx=x+sx*length*fraction
          add('box',roof[Math.floor(rand()*4)],dx,3.55-fraction*1.32,z-(d+.59)*(.5-(col+.5)/n),Math.hypot(length,1.32)/6+.055,.142,(d+.55)/n,0,0,-sx*(slope-.09))
        }
      }
      add('box',trim,x+sx*length*.5,2.81,front+.328,Math.hypot(length,1.32)+.08,.17,.13,0,0,-sx*slope)
      add('box',wood,x+sx*.61,2.51,front+.02,.116,.68,.11)
    }
    for(let i=0;i<12;i++)add('post',roof[1],x,3.55,z-(d+.75)*(.5-(i+.5)/12),.155,(d+.68)/12,.155,pi/2)
    add('box',wood,x,2.17,front+.09,w+.15,.13,.16)
    add('box',wood,x,1.06,front+.091,.88,1.57,.16)
    for(let i=0;i<5;i++)add('box',i%2?frame:home?'#b33929':'#105866',x-.28+.14*i,1.03,front+.19,.13,1.36,.05)
    add('ball',honey,x+.23,1.04,front+.26,.074,.074,.075)
    add('hoop',honey,x,2.7,front+.111,.32,.32,.32)
    add('post',metal,x,2.7,front+.078,.29,.12,.29,pi/2)
    add('box',trim,x,2.7,front+.166,.56,.06,.05)
    add('box',trim,x,2.7,front+.166,.06,.56,.05)
    add('box','#ffdfad',x-.9,3.29,z-.48,.49,1.36,.54)
    add('box',roof[0],x-.9,3.98,z-.48,.64,.2,.65)
    add('box',metal,x-.9,4.092,z-.48,.38,.062,.39)
    for(let i=0;i<3;i++)add('box','#bd8250',x,.37-.07*i,front+.27+.24*i,1.21+.13*i,.14,.29)
  }

  // Alternate pine, fruit and flowering trees with layered canopies.
  for(let i=0;i<trees.length;i++){
    const [x,z]=trees[i]
    const s=z>2?.83:1.07
    add('taper',wood,x,.83*s,z,.2*s,1.53*s,.2*s)
    if(i===0||i===6||i===10||i===7){
      for(let j=0;j<4;j++) {
        const r=(.99-j*.125)*s
        add('cone',['#146354','#158660','#46a850','#9bc744'][j],x,(1.46+j*.53)*s,z,r,1.67*s,r)
      }
    }else{
      const pink=[1,3,8,11].includes(i)
      const tones=pink?['#cf4b6b','#ee6482','#ff849e','#ffabb9']:['#287e3a','#41a636','#79c934','#b0e540']
      for(const side of [-1,1])add('post',wood,x+side*.19*s,1.22*s,z,.11,.9*s,.11,0,0,-side*.55)
      for(let tier=0;tier<3;tier++){
        const radius=[.68,.54,.19][tier]*s
        for(let j=0;j<7-tier*2;j++){
          const a=j*TAU/(7-tier*2)+tier
          const r=(.56+rand()*.17)*s
          add('pebble',tones[tier+Number(rand()>.5)],x+Math.sin(a)*radius,(1.59+tier*.5+rand()*.23)*s,z+Math.cos(a)*radius,r,r*.96,r,rand(),rand())
        }
      }
      for(let j=0;j<11;j++){
        const a=j*2.39
        const cx=x+Math.sin(a)*1.19*s, cy=(1.66+rand()*.75)*s, cz=z+Math.cos(a)*1.19*s
        if(pink)blossom(cx,cy,cz,'#ffebec',.096*s)
        else {
          add('ball','#f7512a',cx,cy,cz,.124*s,.138*s,.124*s)
          add('leaf','#3b8733',cx+.06,cy+.13*s,cz,.096,.044,.052,0,0,.4)
        }
      }
    }
    for(let j=0;j<5;j++){
      const a=j*TAU/5
      grass(x+Math.sin(a)*.48,z+Math.cos(a)*.48,.2+rand()*.21)
    }
  }
  for(let i=0;i<180;i++){
    const x=rand()*24-12,z=rand()*16-8
    if((x/12.2)**2+(z/8.15)**2>.99||Math.abs(x-3.5)<1.92||Math.abs(z)<1.28||Math.abs(x+9)<1.03||Math.abs(x+6)<1.07&&z<0)continue
    const s=.085+rand()*.12
    grass(x,z,s)
    if(i%4===0)for(let k=0;k<3;k++)blossom(x+.24*k-.24,.22+s+rand()*.1,z+rand()*.25,['#fff7dc','#ff9534','#ff5a94','#ead5ff'][i%7%4],.084)
  }
  for(let i=0;i<55;i++) {
    const a=rand()*TAU
    const x=13.31*Math.cos(a), z=9.28*Math.sin(a)
    if(Math.abs(x-3.5)<1.4||Math.abs(x+9.4)<2&&z>0)continue
    const r=.08+rand()*.29
    add('pebble',i%3?'#debe9c':'#7f8ca0',x,-.38,z,r,r*.7,r*1.25,.1,a)
  }
  for(let i=0;i<11;i++) {
    const z=5.1+i*.324
    add('box',i%2?'#d0924c':'#f2bc77',-9,.13,z,1.77,.175,.31,0,(rand()-.5)*.036)
    for(const x of [-9.64,-8.36])add('post',metal,x,.221,z,.026,.008,.026)
  }
  for(const x of [-9.83,-8.17])for(const z of [5.31,6.73,8.11]){
    add('post',wood,x,-.03,z,.128,1.31,.128)
    add('post',trim,x,.451,z,.141,.161,.141)
    add('post','#e9bb83',x,.626,z,.097,.022,.097)
  }
  const sailboat = new THREE.Group()
  scene.add(sailboat)
  const boatKit=batch(sailboat)
  boatKit.add('ball','#dc432b',0,0,0,.71,.47,1.5)
  boatKit.add('ball',trim,0,.105,0,.73,.38,1.47)
  boatKit.add('ball','#945734',0,.22,0,.66,.28,1.36)
  boatKit.add('post',wood,0,1.78,0,.04,2.85,.04)
  for(const side of [-1,1]){
    // Both curved sails meet the mast along their vertical edge.
    const vertices:number[]=[],colors:number[]=[]
    const vertex=(u:number,v:number,c:THREE.Color)=>{
      vertices.push(.26*Math.sin(pi*u)*(1-v),.85+1.94*v,side*(.035+(side===1?1.1:.94)*u*(1-v)))
      colors.push(c.r,c.g,c.b)
    }
    for(let row=0;row<6;row++){
      const paint=new THREE.Color(side===1||row%2?trim:'#ff6939')
      for(let k=0;k<12;k++){
        const u=k/12,v=row/6,r=(k+1)/12,t=(row+1)/6
        vertex(u,v,paint);vertex(r,v,paint);vertex(u,t,paint)
        if(row<5){vertex(r,v,paint);vertex(r,t,paint);vertex(u,t,paint)}
      }
    }
    const sheet=new THREE.BufferGeometry()
    sheet.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
    sheet.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
    sheet.computeVertexNormals()
    const sail=new THREE.Mesh(sheet,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}))
    sail.castShadow=true;sailboat.add(sail)
  }
  boatKit.add('box','#f03e45',.29,2.98,0,.63,.29,.036)
  boatKit.add('ball',honey,0,3.21,0,.09,.09,.09)
  boatKit.bake()
  sailboat.position.set(-11.22,-.399,7.8)
  sailboat.rotation.y=-.62
  // The rescue ship uses the existing hull and curved canvas. Keep its keel
  // offshore, with the signal attached to the mast as the deck rocks.
  const polaris=sailboat.clone()
  polaris.name='polaris'
  polaris.position.set(10.35,-.399,-10.75)
  polaris.rotation.y=-.96
  polaris.visible=false
  const signal=new THREE.Mesh(new THREE.SphereGeometry(.128,16,12),new THREE.MeshBasicMaterial({color:0xfffddc}))
  signal.position.y=3.21
  const halo=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),new THREE.MeshBasicMaterial({color:0xffcf60,transparent:true,depthWrite:false}))
  signal.add(halo)
  polaris.add(signal)
  scene.add(polaris)
  // Three short pulses, three long, three short. Only the small halo changes.
  const pulse='1010100011101110111000101010000000'
  // The yellow flowers lead to the locked gate. The passable road exactly follows world.ts.
  for(const side of [-1,1]){
    for(let i=0;i<13;i++) {
      const z=(1.51+i*.51)*side
      add('box',i%3?'#d1935d':'#c5884f',-3,.656,z,.15,.97,.16)
      add('box',trim,-3,1.135,z,.173,.095,.19)
      if(i!==12)for(const y of [.51,.94])add('box','#d99e63',-3,y,z+side*.254,.11,.126,.54)
      if(i%2===0)grass(-3.31,z,.26)
    }
    add('box',wood,-3,1.18,1.25*side,.29,2,.3)
    for(const y of [.43,1.85])add('box',metal,-3,y,1.25*side,.34,.122,.34)
    add('box',honey,-3,2.16,1.25*side,.31,.35,.31)
    add('cone',metal,-3,2.471,1.25*side,.33,.35,.33)
  }
  // Each leaf is mounted on its own brass hinge and lifts sideways, clear of the path.
  const gate=[-1,1].map(side=>{
    const leaf=new THREE.Group()
    leaf.position.set(-3.231,.35,side*1.158)
    scene.add(leaf)
    const barrier=batch(leaf)
    for(let i=0;i<5;i++){
      const z=-side*(.095+i*.221)
      barrier.add('box',i%2?'#b94b36':'#de6043',0,.552,z,.149,1.22,.207)
      barrier.add('cone',honey,0,1.243,z,.117,.188,.117)
    }
    for(const y of [.094,.958])barrier.add('box',metal,0,y,-side*.565,.201,.13,1.112)
    for(const x of [-.122,.122]){
      barrier.add('post',honey,x,.543,-side*.56,.24,.073,.24,0,0,pi/2)
      barrier.add('post',wood,x,.543,-side*.56,.123,.088,.123,0,0,pi/2)
    }
    barrier.bake()
    add('post',metal,-3.19,.35,side*1.158,.129,.41,.129,0,0,pi/2)
    return leaf
  })
  const bridge=new THREE.Group()
  scene.add(bridge)
  for(let i=0;i<6;i++){
    const plank=new THREE.Group()
    const piece=batch(plank), x=1.992+i*.602
    piece.add('box',i%2?'#bd7d42':'#d69952',x,0,0,.576,.164,2.07)
    for(const side of [-1,1]){
      for(const dx of [-.188,.188])piece.add('post',metal,x+dx,.084,.792*side,.035,.019,.035)
      piece.add('box','#9d6541',x,.73,1.052*side,.611,.104,.122)
      if(i%2===0||i===5){
        piece.add('post',wood,x,.22,1.052*side,.086,1.247,.086)
        piece.add('ball',honey,x,.867,1.052*side,.096,.11,.096)
      }
    }
    piece.bake()
    bridge.add(plank)
  }
  // Shuttered lighthouse with a brass gallery and a switchable lantern.
  const towerX=9, towerZ=-4.1
  add('taper',trim,towerX,1.92,towerZ,1.22,3.5,1.22)
  for(const [y,r] of [[.42,1.25],[1.54,1.151],[2.87,1.043]])add('post',coral,towerX,y,towerZ,r,.478,r)
  add('box',metal,9,.81,-2.923,.63,1.33,.11)
  add('post',metal,9,3.73,-4.1,1.257,.24,1.257)
  add('post','#809cb4',9,4.36,-4.1,.74,1.098,.74)
  for(let i=0;i<14;i++){
    const a=i*TAU/14
    for(const r of [.786,1.18]){
      add('post',metal,9+Math.sin(a)*r,r<1?4.366:4.134,-4.1+Math.cos(a)*r,.042,r<1?1.24:.64,.042)
    }
    add('box',metal,9+Math.sin(a+pi/14)*1.155,4.45,-4.1+Math.cos(a+pi/14)*1.155,.57,.066,.066,0,a+pi/14)
  }
  add('cone',coral,9,5.26,-4.1,1.068,.78,1.068)
  add('ball',honey,9,5.68,-4.1,.131,.131,.131)
  bake()
  const lamp=new THREE.Mesh(new THREE.CylinderGeometry(.755,.755,1.056,32),new THREE.MeshBasicMaterial({color:'#fff6a6'}))
  lamp.position.set(9,4.346,-4.1)
  const beam=new THREE.Mesh(new THREE.ConeGeometry(1.1,10,24,1,true),new THREE.MeshBasicMaterial({color:'#fff1ac',transparent:true,opacity:.28,depthWrite:false,side:THREE.DoubleSide}))
  beam.rotation.z=pi/2;beam.position.set(5,0,0)
  const beacon=new THREE.Group()
  beacon.position.copy(lamp.position);beacon.add(beam)
  scene.add(lamp,beacon)
  const smoke=Array.from({length:6},(_,i)=>{
    const puff=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshBasicMaterial({color:'#fffbf3',transparent:true,opacity:.76,depthWrite:false}))
    puff.position.set(i%2?-10.9:-6.7,4.22,i%2?-3.48:-5.18)
    scene.add(puff)
    return puff
  })
  function tide(time:number) {
    waterMaterial.uniforms.time.value=time
    sailboat.position.y=-.399+.061*Math.sin(time*1.7)
    sailboat.rotation.z=.073*Math.sin(time*1.45)
    if(polaris.visible){
      polaris.position.y=-.399+.056*Math.sin(time*1.54)
      polaris.rotation.z=.06*Math.sin(time*1.34)
      const beat=pulse[Math.floor(time*3.5)%pulse.length]==='1'
      halo.scale.setScalar(beat?.37:.21)
      halo.material.opacity=beat?.56:.21
    }
    smoke.forEach((puff,i)=>{
      const f=(time*.27+i/6)%1
      puff.position.x=(i%2?-10.9:-6.7)+f*f*.83
      puff.position.y=4.22+f*1.66
      puff.scale.setScalar(.078+f*.264)
      puff.material.opacity=.74*(1-f)
    })
  }
  return {tide,gate,bridge,beacon,lamp,windows,smoke,field,polaris}
}
