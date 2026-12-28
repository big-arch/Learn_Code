import assert from 'node:assert/strict'
import {challenges} from '../src/views/iskra/challenges.ts'
import {solutions} from './iskra-fixtures.mjs'

// Play the entire route with touch input, reduced motion, and the no-WebGL scene.
export async function routeChecks(page,base='http://127.0.0.1:5392/Learn_Code/'){
  const checks=[],errors=[]
  function check(ok,label){assert.ok(ok,label);checks.push(label)}
  const ctx=await page.context().browser().newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'ru-RU'})
  try{
    await ctx.addInitScript(()=>{
      const normal=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:normal.call(this,type,...args)}
    })
    const p=await ctx.newPage()
    p.setDefaultTimeout(14000)
    p.on('pageerror',e=>errors.push(e.message.slice(0,100)))
    p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)})
    const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('code-arena-progress-v1')))
    const button=name=>p.getByRole('button',{name,exact:true})
    const field=p.locator('.ip-desk textarea')
    const run=p.locator('.ip-desk .run-button')
    const win=p.locator('.ip-readout[data-state=win]')
    const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)
    const first=p.getByRole('heading',{name:challenges[0].title,exact:true})
    const launch=async i=>{
      await run.tap()
      await p.locator('.ip-readout:is([data-state=retry],[data-state=win])').waitFor({timeout:65000})
      check(!!await win.count(),challenges[i].title+' '+await p.locator('.ip-readout').innerText())
    }
    await p.goto(base+'?play=iskra')
    await first.waitFor()
    await p.locator('.ip-visual .workshop-fallback').waitFor()
    const pose=async name=>p.locator('.ip-visual .iskra-pose').evaluate(async(img,pose)=>{
      await img.decode()
      return img.src.endsWith('/workshop/iskra-'+pose+'.webp')&&img.naturalWidth>=900
    },name)
    check(await pose('sleep'),'fallback shows sleeping Iskra')
    check(await p.locator('.ip-board').getAttribute('data-quiet')==='true','motion preference')
    check(await field.inputValue()==='','fresh mobile guest')
    await button('Спросить Искру').tap()
    await p.locator('.ip-hint').tap()
    check((await p.locator('.ip-advice').innerText()).includes(challenges[0].hints[0]),'mobile hint')
    await button('Вернуться к коду').tap()
    check(await field.evaluate(el=>document.activeElement===el),'return to editor')
    await field.fill('код')
    await button('Сбросить код').tap()
    check(await field.inputValue()==='','clear')
    await button('Отменить').tap()
    check(await field.inputValue()==='код','restore')
    await field.fill('')
    let xp=0
    for(let step=0;step<48;step++){
      const i=step%24*2+(step>=24?1:0)
      const task=challenges[i]
      await p.getByRole('heading',{name:task.title,exact:true}).waitFor()
      check(await field.inputValue()===task.starter,'own starter '+task.id)
      if(step===1)check(await pose('idle'),'Iskra waits at the desk')
      check(!await win.count()&&await fits(),'fresh and fits '+task.id)
      await field.fill(solutions[i])
      await launch(i)
      if(step===0){
        check(await pose('success'),'fallback shows awake Iskra')
        check(await p.locator('.ip-visual').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight),'mobile reward is in view')
      }
      xp+=step>=24?30:20
      const award=await saved()
      check(award.xp===xp&&award.completed.length===step+1&&award.completed.includes(task.id),'separate award '+task.id)
      check(award.drafts[task.id]===solutions[i]&&await fits(),'draft and layout '+task.id)
      if(step<47)await win.getByRole('button',{name:'Следующая задача',exact:true}).tap()
    }
    await button('Все 48 задач решены').tap()
    check(await p.locator('.ip-choice[data-solved=true]').count()===48,'all 48 marks')
    await button('Закрыть список').tap()
    await p.reload()
    await first.waitFor()
    check(await p.locator('.ip-count').innerText()==='48 из 48','completion counter restored')
    check(await field.inputValue()===solutions[0],'completed program preserved')
    await button('Решить заново').tap()
    check(await field.inputValue()===''&&(await saved()).completed.length===48,'replay keeps marks')
    await button('Отменить').tap()
    check(await field.inputValue()===solutions[0],'replay undo restores original')
    check((await saved()).xp===1200,'no course awards')
    check(!errors.length,'no page or network errors: '+errors.join(', '))
  }finally{await ctx.close()}
  return {checks,errors}
}
