// Isolated guest contexts only. Do not seed or update linked accounts.
import assert from 'node:assert/strict'

export async function iskraChecks(page,base='http://127.0.0.1:5392/Learn_Code/'){
  const checks=[],errors=[]
  const check=(condition,label)=>{assert.ok(condition,label);checks.push(label)}
  for(const width of [1410,390]){
    const phone=width<500
    const ctx=await page.context().browser().newContext({viewport:{width,height:888},hasTouch:phone,reducedMotion:'reduce'})
    try{
      if(phone)await ctx.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:get.call(this,type,...args)}
      })
      const p=await ctx.newPage()
      p.setDefaultTimeout(18000)
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)})
      const game=p.locator('.iskra-lab')
      const guided=()=>p.locator('.ip-switch').getByRole('button',{name:/Разборы/}).click()
      const byId=name=>game.locator('[data-id="'+name+'"]')
      const hit=name=>byId(name).click()
      const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('code-arena-progress-v1')))
      await p.goto(base,{waitUntil:'domcontentloaded'})
      await p.locator('.iskra-entry').waitFor()
      const before=await saved()
      check(p.url()===base,'old home URL')
      check(await p.locator('link[rel="icon"][type="image/svg+xml"]').getAttribute('href')===new URL('iskra.svg',base).pathname,'icon uses base path')
      if(phone)await p.locator('.iskra-entry').tap()
      else {await p.locator('.iskra-entry').focus();await p.keyboard.press('Enter')}
      await p.locator('.ip-desk textarea').waitFor()
      check(await p.locator('.ip-desk textarea').inputValue()==='','independent task by default')
      await guided()
      await game.locator(phone?'.workshop-fallback':'.sky canvas').waitFor()
      check(p.url()===base,'no new address for the game')
      check(await game.locator('h1').innerText()==='Сигналы маяка','first mission')
      for(const n of [1,2,0]){
        await hit('mission-'+n)
        check(await game.locator('.badge').innerText()==='Расхождение','starts on a failing example '+n)
      }
      check(await byId('auto').count()===0,'reduced motion')
      // 2 + 2 happens to equal 2 * 2. Try another input to expose the defect.
      await hit('value-2')
      check(await game.locator('.badge').innerText()==='Один пример','matching a single example is not a pass')
      await hit('predict')
      await hit('guess-6')
      check((await game.locator('.display b').allTextContents()).join(',')==='6,5','expected 6 and actual 5')
      await hit('debug')
      await hit('next-step')
      check((await byId('memory').innerText()).includes('flashes = 5'),'debug variables')
      check(await byId('row-2').getAttribute('aria-current')==='step','debug source line')
      await hit('prepare')
      const question=await game.locator('dialog[open] textarea').inputValue()
      check(question.includes('boats + 2')&&question.includes('flashes = 5'),'manual question prep')
      await p.keyboard.press('Escape')
      await hit('to-code')
      await byId('snippet').selectOption('1')
      await hit('run')
      check(await game.locator('[data-test=pass]').count()===6,'six tests')
      await hit('teach')
      await hit('reason-0')
      await hit('transfer-1')
      check(await game.locator('footer b').innerText()==='1 из 3','teach back')
      check(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'responsive page')
      await p.locator('.atlas-brand').click()
      await p.getByRole('button',{name:phone?'Все разделы':'Игры',exact:true}).first().click()
      await p.locator('.atlas-popover').getByRole('button',{name:/Искра/}).click()
      await guided()
      check(await game.locator('footer b').innerText()==='1 из 3','badges survive leaving and returning')
      check(await game.locator('h1').innerText()==='Купол обсерватории','next unsolved walkthrough')
      await p.goto(base+'?v=36870d3&play=polaris')
      await p.locator('.pl-port').waitFor()
      check((await p.title()).includes('Курс на Полярис'),'saved campaign link')
      await p.goto(base+'?play=iskra')
      await guided()
      check(await game.locator('footer b').innerText()==='1 из 3','optional deep link')
      check(before.xp===(await saved()).xp,'no artificial XP')
      await p.locator('.atlas-brand').click()
      await p.getByRole('button',{name:'Открыть быстрый поиск'}).click()
      await p.locator('.command-input input').fill('Искра')
      await p.locator('.command-results').getByRole('button',{name:/Искра —/}).click()
      await p.locator('.ip-desk').waitFor()
      check((await p.title()).includes('Искра'),'search from home')
    }finally{await ctx.close()}
  }
  check(errors.length===0,'no broken requests: '+errors.join(', '))
  return {checks,errors}
}
