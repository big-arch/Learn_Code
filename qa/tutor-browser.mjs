// Always exercise the public entry point in fresh guest profiles.
import assert from 'node:assert/strict'
import course from '../src/data/python-course.json' with {type:'json'}

export async function tutorChecks(page,base='http://127.0.0.1:5392/Learn_Code/'){
  const checks=[],errors=[]
  const check=(ok,label)=>{assert.ok(ok,label);checks.push(label)}
  for(const phone of [false,true]){
    const ctx=await page.context().browser().newContext({
      viewport:phone?{width:390,height:844}:{width:1536,height:896},
      reducedMotion:phone?'reduce':'no-preference',hasTouch:phone,isMobile:phone,
    })
    try{
      if(phone)await ctx.addInitScript(lessons=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:get.call(this,type,...args)}
        if(!localStorage.getItem('code-arena-progress-v1')){
          localStorage.setItem('code-arena-progress-v1',JSON.stringify({
            version:1,completed:lessons.slice(0,4).map(l=>l.id),drafts:{[lessons[4].id]:'my private existing draft'},
          }))
        }
      },course.lessons)
      const p=await ctx.newPage()
      p.setDefaultTimeout(16500)
      const requests=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)})
      p.on('request',r=>requests.push({method:r.method(),url:r.url()}))
      const tutor=p.locator('.home-tutor')
      const btn=(name,el=tutor)=>el.getByRole('button',{name,exact:true})
      const hit=locator=>phone?locator.tap():locator.click()
      const ask=async text=>{
        await field.fill(text)
        if(phone)await hit(btn('Отправить вопрос'))
        else await field.press('Enter')
        await current.waitFor()
      }
      const current=tutor.locator('article').last()
      const field=tutor.getByRole('textbox',{name:'Вопрос Искре'})
      const reset=()=>hit(btn('Начать новый диалог'))
      const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('code-arena-progress-v1')))
      const checkWidth=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)
      await p.goto(base,{waitUntil:'domcontentloaded'})
      await field.waitFor()
      await p.evaluate(()=>document.fonts.ready)
      const before=await saved()
      check(p.url()===base,'home link unchanged')
      const img=p.locator('.atlas-brand img')
      await img.evaluate(e=>e.decode())
      check(await img.evaluate(el=>el.src===document.querySelector('link[rel=icon][type="image/svg+xml"]').href&&el.naturalWidth>0),'header uses the actual browser icon')
      check(!await p.locator('.atlas-sphere,.atlas-controls,.atlas-stage').count(),'no obsolete globe UI')
      check(await tutor.getByRole('heading',{name:/Искра.*ИИ-помощник/}).isVisible(),'assistant clearly named')
      check(await field.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight+1&&el.scrollHeight<=el.clientHeight+1),'question field on first screen')
      check(await btn('Отправить вопрос').isDisabled(),'empty question disabled')
      if(phone){
        await tutor.locator('.spark-portrait img').evaluate(el=>el.decode())
        check(await tutor.locator('.spark-portrait img').evaluate(el=>el.naturalWidth>700),'detailed fallback without WebGL')
        check(!await tutor.locator('.tutor-pause').count(),'reduced motion honoured')
        await hit(btn('Что дальше?'))
        check((await current.innerText()).includes('Пройдено 4 из 24'),'real progress read locally')
        check((await current.locator('.tutor-lesson').innerText()).includes('Урок 5'),'next incomplete lesson')
        await reset()
      }else{
        const canvas=tutor.locator('.spark-portrait canvas')
        await canvas.waitFor()
        check(await canvas.evaluate(el=>el.width>=el.clientWidth),'WebGL portrait ready')
        await hit(btn('Остановить анимацию Искры'))
        check(await tutor.locator('.tutor-scene').getAttribute('data-moving')==='false','manual pause')
        await hit(btn('С чего начать?'))
        check((await current.locator('.tutor-lesson').innerText()).includes('Урок 1'),'start from scratch')
        await reset()
        check(await btn('Включить анимацию Искры').isVisible(),'pause persists through a new conversation')
        await hit(btn('Включить анимацию Искры'))
        await canvas.evaluate(el=>el.dispatchEvent(new Event('webglcontextlost',{cancelable:true})))
        await tutor.locator('.spark-portrait img').waitFor()
        check(await canvas.isHidden(),'context loss falls back in place')
      }
      await hit(btn('Как отвечает Искра'))
      check((await tutor.locator('.tutor-help').innerText()).includes('локальная модель'),'model limits explained')
      await hit(btn('Закрыть справку'))
      requests.length=0
      await hit(btn('Объясни цикл'))
      check((await current.locator('.tutor-response').innerText()).includes('Луна'),'loop explanation')
      check((await current.locator('.tutor-sample code').innerText()).includes('for name'),'course source')
      await hit(btn('Запустить пример',current))
      await current.locator('.tutor-result').filter({hasText:'Луна'}).waitFor({timeout:60000})
      check(await current.locator('.tutor-result').innerText()==='Луна\nМарс','actual Pyodide result')
      check(await field.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight+1),'composer remains visible after running')
      await hit(btn('Объясни проще',current))
      check((await current.innerText()).includes('полки'),'follow-up keeps lesson')
      await hit(btn('Проверь меня',current))
      const quiz=current.locator('.tutor-quiz')
      await hit(quiz.locator('button').first())
      check((await quiz.innerText()).includes('Попробуй ещё раз'),'quiz explains incorrect answer')
      await hit(quiz.locator('button').nth(1))
      check((await quiz.innerText()).includes('Верно!'),'retry quiz')
      await ask('Привет, Искра, что такое функция?')
      check((await current.locator('.tutor-lesson').innerText()).includes('Урок 16'),'typed question supersedes context')
      await ask('NameError, строка 3: name foo is not defined')
      check((await current.locator('.tutor-response').innerText()).includes('строка 3'),'traceback with line')
      const sample='fish = 42\nif fish > 10\n    print("LOCAL_TUTOR_PROBE")'
      const initialHeight=await field.evaluate(e=>e.clientHeight)
      await field.fill(sample)
      check(await field.evaluate(e=>e.clientHeight)>initialHeight,'input grows with pasted code')
      await hit(btn('Отправить вопрос'))
      await hit(btn('Проверить синтаксис',current))
      await current.locator('.tutor-result').filter({hasText:'двоеточие'}).waitFor({timeout:60000})
      check((await current.innerText()).includes('Строка 2'),'analyser localises the missing colon')
      await hit(btn('Изменить код',current))
      check(await field.inputValue()===sample,'retry keeps indentation and code')
      await ask(sample.replace('10\n','10:\n'))
      await hit(btn('Проверить синтаксис',current))
      await current.locator('.tutor-result').filter({hasText:'Синтаксис верный'}).waitFor({timeout:60000})
      check(!(await current.locator('.tutor-result').innerText()).includes('LOCAL_TUTOR_PROBE'),'no execution of pasted code')
      await ask('погода завтра?')
      check(!await current.locator('.tutor-lesson').count(),'outside the course asks for clarification')
      await ask('<img src=x onerror="throw Error(1)">')
      check(!await current.locator('img').count(),'untrusted content displayed as text')
      await ask('x'.repeat(2000))
      check(await checkWidth()&&await current.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'long messages fit')
      check(await tutor.locator('article').count()<=8,'bounded conversation')
      check(await p.evaluate(()=>![JSON.stringify(localStorage),JSON.stringify(sessionStorage)].some(s=>s.includes('LOCAL_TUTOR_PROBE'))),'question not stored')
      check(requests.every(r=>r.method==='GET'&&!r.url.includes('LOCAL_TUTOR_PROBE')&&new URL(r.url).origin===new URL(base).origin),'no external or posted prompts')
      check(JSON.stringify(await saved())===JSON.stringify(before),'no XP, completion or draft changes')
      await reset()
      check(!await tutor.locator('article').count(),'reset clears log')
      await ask('как работают циклы')
      await hit(current.locator('.tutor-lesson'))
      await p.locator('.python-course').waitFor()
      check((await p.locator('.python-course .lesson-header h2').innerText()).includes('каждый сигнал'),'opens the matching lesson')
      await hit(p.locator('.atlas-brand'))
      check(await field.isVisible()&&await field.inputValue()==='','return to new conversation')
      check(await checkWidth(),'home fits again')
    }finally{await ctx.close()}
  }
  check(!errors.length,'no request or runtime errors '+errors.join(','))
  return {checks,errors}
}
