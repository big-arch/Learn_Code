// Browser QA for Vite. The scene probe exists only inside the isolated test page.
// Inspect all transformed vertices, including the helmet, antenna, sparks and orbit.
// Each horizontal radius bounds the whole model, making the gap conservative.
async function inspectClearance(p,run,editor,check){
  await p.locator('.spark-world canvas').waitFor()
  await p.evaluate(async()=>{
    const T=await import(performance.getEntriesByType('resource').find(e=>e.name.includes('/three.js?')).name)
    const previous=T.Scene.prototype.onAfterRender
    window.metrics={frames:0,r:0,gap:5,minY:10,crystalY:10,mid:0,arrivals:0}
    T.Scene.prototype.onAfterRender=function(...args){
     const orb=this.children.find(m=>m.isGroup&&m.children.some(c=>c.geometry?.type==='OctahedronGeometry'))
     const robot=this.children.find(m=>m.isGroup&&m.children.length===3&&m.position.y>0)
     if(orb&&robot){
      const stats=window.metrics;stats.frames++
      const v=new T.Vector3()
      function limits(o){
        let radius=0,y=999
        o.traverse(part=>{
          if(!part.isMesh)return
          const pos=part.geometry.attributes.position
          for(let i=0;i<pos.count;i++){
            v.fromBufferAttribute(pos,i).applyMatrix4(part.matrixWorld)
            radius=Math.max(radius, Math.hypot(v.x-o.position.x,v.z-o.position.z))
            y=Math.min(y,v.y)
          }
        })
        return [radius,y]
      }
      const [r,y]=limits(robot)
      stats.r=Math.max(stats.r,r)
      stats.minY=Math.min(stats.minY,y)
      if(orb.visible){
        const [gr,gy]=limits(orb)
        stats.crystalY=Math.min(stats.crystalY,gy)
        const d=Math.hypot(robot.position.x-orb.position.x,robot.position.z-orb.position.z)
        stats.gap=Math.min(stats.gap,d-gr-r)
        if(orb.scale.x<.99)stats.mid++
      }else stats.arrivals++
     }
     return previous?.apply(this,args)
    }
  })
  for(const route of [['right','right','up','up'],['up','up','right','right']]){
    await editor.fill(route.map(v=>'hero.move("'+v+'")').join('\n'))
    await run()
    await p.waitForFunction(()=>window.metrics.arrivals>0)
    await p.getByRole('button',{name:'Предыдущий шаг',exact:true}).click()
    await p.waitForFunction(()=>window.metrics.mid>0)
    await p.waitForTimeout(450)
    await p.getByRole('button',{name:'Следующий шаг',exact:true}).click()
    await p.waitForTimeout(450)
    const stats=await p.evaluate(()=>{
      const snapshot={...window.metrics}
      window.metrics.mid=0;window.metrics.arrivals=0
      return snapshot
    })
    check(stats.frames>0&&stats.mid>0&&stats.arrivals>0,'approach and capture rendered')
    check(stats.gap>0,'gem and orbit clear the helmet and arms on approach and rewind')
    check(stats.minY>.115&&stats.crystalY>.115,'boots and crystal above tile surface')
  }
}

export async function arenaChecks(page,base='http://127.0.0.1:5195/Learn_Code/'){
  const context=await page.context().browser().newContext({viewport:{width:1440,height:1040},reducedMotion:'no-preference'})
  const p=await context.newPage(),report={checks:[],errors:[]}
  const check=(ok,label)=>{if(!ok)throw Error(label);report.checks.push(label)}
  p.on('pageerror',error=>report.errors.push(error.message))
  p.setDefaultTimeout(15000)
  const btn=(name,root=p)=>root.getByRole('button',{name,exact:true})
  const editor=p.getByRole('textbox',{name:'Код решения'})
  const run=()=>btn('Запустить код').click()
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('code-arena-progress-v1')))
  try{
    await p.goto(base,{waitUntil:'commit'})
    await btn('Все разделы').click()
    await btn('Арена',p.locator('.atlas-popover')).click()
    await p.locator('.ma-languages').waitFor()
    const all=await p.evaluate(async url=>{
      const {courses}=await import(new URL('src/data/courses.ts',url).href)
      const {getLessons}=await import(new URL('src/data/lessons.ts',url).href)
      return courses.map(c=>({name:c.name,missions:getLessons(c)}))
    },base)
    await editor.fill('hero.move("left")')
    await run()
    await p.locator('.ma-verdict.is-error').waitFor()
    check((await state()).xp===0,'out of bounds motion gives no XP')
    await btn('Сбросить код').click()
    await inspectClearance(p,run,editor,check)
    await p.emulateMedia({reducedMotion:'reduce'})
    let xp=0
    for(const course of all){
      await btn(course.name,p.locator('.ma-languages')).click()
      for(const [i,m] of course.missions.entries()){
        await p.locator('.ma-lessons button').nth(i).click()
        await editor.fill(m.solution)
        await run()
        await p.locator('.ma-verdict.is-passed').waitFor()
        xp+=m.xp
        const saved=await state()
        check(saved.xp===xp&&saved.completed.includes(m.id),'completion '+m.id)
        if(m.kind==='robot'){
          const trace=p.locator('.ma-trace-tools span')
          check((await trace.innerText()).includes('4 из 4'),'reduced motion final step')
          await btn('Предыдущий шаг').click()
          check((await trace.innerText()).includes('3 из 4'),'step back')
          await btn('Следующий шаг').click()
          check((await trace.innerText()).includes('4 из 4'),'step forward')
        }
        await run()
        check((await state()).xp===xp,'no double reward')
      }
    }
    for(const width of [1280,1024,960,900,768,390,320]){
      await p.setViewportSize({width,height:860})
      for(const name of ['Python','HTML','CSS']){
        await btn(name,p.locator('.ma-languages')).click()
        check(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no overflow '+width+' '+name)
      }
    }
    await btn('Python',p.locator('.ma-languages')).click()
    const lost=await p.locator('.spark-world canvas').evaluate(c=>{
      const ext=c.getContext('webgl2')?.getExtension('WEBGL_lose_context')
      ext?.loseContext()
      return !!ext
    })
    if(lost){
      await p.locator('.spark-flat').waitFor()
      check(await p.locator('.spark-flat>div').count()===9,'2D board survives context loss')
    }
    check(!report.errors.length,'no browser exceptions')
    return report
  }finally{await context.close()}
}
