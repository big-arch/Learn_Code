// Run against Vite to inspect the actual instances as well as the application UI.
export async function voyageSeaChecks(page,base='http://127.0.0.1:5322/',dev=true){
  const contexts=[],checks=[],errors=[]
  function check(ok,name){if(!ok)throw Error(name);checks.push(name)}
  async function open(fallback){
    const ctx=await page.context().browser().newContext({viewport:{width:1440,height:970},reducedMotion:'reduce'})
    contexts.push(ctx)
    if(fallback)await ctx.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(name,...rest){
        return name==='webgl2'?null:original.call(this,name,...rest)
      }
    })
    const p=await ctx.newPage()
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(base,{waitUntil:'commit'})
    await p.getByRole('button',{name:'Все разделы',exact:true}).click()
    await p.locator('.atlas-popover').getByRole('button',{name:'Курс на Полярис'}).click()
    const sea=p.locator('.voyage-sea')
    await sea.locator(fallback?'img':'canvas').waitFor()
    if(fallback)await p.waitForFunction(()=>document.querySelector('.voyage-sea img')?.naturalWidth>0)
    return {p,sea}
  }
  try{
    const {p,sea}=await open(false)
    if(dev){
      const result=await p.evaluate(sweepChecks)
      check(result.shafts===2,'only two hub shafts enter the swept volume')
      check(result.crossings.length===0,'rotor interference '+result.crossings.join(' / '))
      check(result.arrived,'all 36 routes arrive at their mooring')
      check(result.reduced,'reduced motion skips travel')
    }
    const fallback=await open(true)
    for(const item of [{p,sea},fallback]){
      const buttons=item.sea.locator('button')
      for(const width of [1440,390,320]){
        await item.p.setViewportSize({width,height:860})
        for(const index of [1,3,5,4,2,0]){
          await buttons.nth(index).click()
          const selected=item.sea.locator('[aria-pressed=true]')
          const heading=await item.p.locator('.pl-report h2').innerText()
          check((await selected.getAttribute('aria-label')).includes(heading),'port '+index+' at '+width)
        }
        check(await item.sea.evaluate(el=>{
          const rect=el.getBoundingClientRect()
          return rect.left>=0&&rect.right<=innerWidth&&Array.from(el.querySelectorAll('button span')).every(s=>{
            const b=s.getBoundingClientRect()
            return b.top>=rect.top&&b.bottom<=rect.bottom&&b.left>=rect.left&&b.right<=rect.right
          })
        }),'viewport and markers at '+width)
      }
      await buttons.first().focus();await item.p.keyboard.press('Tab');await item.p.keyboard.press('Enter')
      check(await buttons.nth(1).getAttribute('aria-pressed')==='true','keyboard')
    }
    return {checks,errors}
  }finally{for(const ctx of contexts)await ctx.close()}
}

async function sweepChecks(){
  const {buildSea}=await import('/src/components/voyageSeaModel.ts')
  const {mooring}=await import('/src/components/voyageSeaRoute.ts')
  const scene={children:[],add(...objects){this.children.push(...objects)}}
  const {turns,update,boat,dispose}=buildSea(scene,0)
  const done=[4,4,4,4,4,4]
  update(0,done,0,0,true)
  scene.children.forEach(m=>m.updateMatrixWorld())
  const fixed=scene.children.filter(g=>!turns.includes(g)&&g!==boat)
    .flatMap(g=>g.isGroup?g.children:[g]).filter(m=>m.isInstancedMesh)
  let shafts=0
  const crossings=[]
  for(const turn of turns){
    const pivot=turn.position
    const blades=turn.children.find(o=>o.geometry.type==='BoxGeometry')
    const m=blades.matrix.clone(),p=pivot.clone()
    let radius=0,zMin=Infinity,zMax=-Infinity
    const points=blades.geometry.attributes.position
    for(let j=0;j<blades.count;j++){
      blades.getMatrixAt(j,m);m.premultiply(blades.matrixWorld)
      for(let k=0;k<points.count;k++){
        p.fromBufferAttribute(points,k).applyMatrix4(m)
        radius=Math.max(radius,Math.hypot(p.x-pivot.x,p.y-pivot.y))
        zMin=Math.min(zMin,p.z);zMax=Math.max(zMax,p.z)
      }
    }
    // Rotation around z leaves the radial envelope and depth unchanged.
    for(const o of fixed){
      o.geometry.computeBoundingBox()
      for(let j=0;j<o.count;j++){
        o.getMatrixAt(j,m);m.premultiply(o.matrixWorld)
        const b=o.geometry.boundingBox.clone().applyMatrix4(m)
        if(b.max.z<zMin||b.min.z>zMax)continue
        b.clampPoint(pivot,p)
        if(Math.hypot(p.x-pivot.x,p.y-pivot.y)>radius+.01)continue
        b.getCenter(p)
        if(o.geometry.type==='CylinderGeometry'&&Math.hypot(p.x-pivot.x,p.y-pivot.y)<.0001&&b.max.x-pivot.x<.1)shafts++
        else crossings.push(o.geometry.type+' at '+p.toArray().join(','))
      }
    }
  }
  const at=i=>boat.position.x===mooring(i).x&&boat.position.z===mooring(i).z
  let arrived=true,reduced=true
  for(let i=0;i<6;i++)for(let j=0;j<6;j++){
    update(i,done,0,0,false)
    if(!at(i))reduced=false
    for(let frame=0;frame<210;frame++)update(j,done,frame/30,1/30,true)
    if(!at(j))arrived=false
  }
  dispose()
  return {shafts,crossings,arrived,reduced}
}
