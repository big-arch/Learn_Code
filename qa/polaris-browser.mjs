import { strict as assert } from 'node:assert'
import course from '../src/data/python-course.json' with {type:'json'}
import quests from '../src/data/adventure-quests.json' with {type:'json'}
import { dispatches } from '../src/data/voyage.ts'

// Isolated guest only. Use the Pages build to exercise the same runtime as the public portal.
export async function polarisChecks(page,base='http://127.0.0.1:5325/Learn_Code/'){
  const ctx=await page.context().browser().newContext({reducedMotion:'reduce',viewport:{width:1440,height:980}})
  const p=await ctx.newPage(),report={checks:[],errors:[]}
  p.setDefaultTimeout(20000)
  p.on('pageerror',err=>report.errors.push(err.message))
  p.on('response',res=>{if(res.status()>=400)report.errors.push(res.status()+' '+new URL(res.url()).pathname)})
  const check=(ok,msg)=>{assert.ok(ok,msg);report.checks.push(msg)}
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('code-arena-progress-v1')))
  const seed=async ids=>{
    await p.evaluate(ids=>{
      const key='code-arena-progress-v1',s=JSON.parse(localStorage.getItem(key))
      s.completed=ids
      s.completedAt=Object.fromEntries(ids.map(id=>[id,new Date().toISOString()]))
      localStorage.setItem(key,JSON.stringify(s))
    },ids)
    await p.reload({waitUntil:'commit'})
    await p.locator('.polaris-entry').waitFor()
  }
  const click=name=>p.getByRole('button',{name,exact:true}).click()
  const tab=name=>p.getByRole('tab',{name:new RegExp(name)}).click()
  const enter=async()=>{await p.locator('.polaris-entry').click();await p.locator('.pl-port').waitFor()}
  const send=async()=>{await click('Отправить сигнал');await p.locator('.pl-output samp').waitFor({timeout:65000});return p.locator('.pl-output samp').innerText()}
  const mission=async i=>{await p.locator('.pl-steps button').nth(i).click();await p.locator('.pl-brief').waitFor()}
  const lesson=course.lessons[0]
  const run=async source=>{
    await p.getByRole('textbox',{name:'Код решения',exact:true}).fill(source)
    await click('Запустить код')
    await p.locator('.python-checks').waitFor({timeout:65000})
  }
  try{
    await p.goto(base,{waitUntil:'commit'})
    await p.locator('.polaris-entry').waitFor()
    await seed(quests.map(q=>q.id))
    await click('Все разделы')
    await p.locator('.atlas-popover').getByRole('button',{name:'Приключение',exact:true}).click()
    await click('Принять SOS')
    const xp=(await saved()).xp
    await p.locator('.pl-methods button').nth(1).click()
    check((await send()).includes('  POLARIS  '),'Python keeps spaces after upper')
    await p.locator('.pl-methods button').first().click()
    check((await send())==='"POLARIS"','Python accepts corrected calls')
    await click('К карте островов')
    check((await saved()).xp===xp,'prologue cannot give course XP')
    await mission(0)
    await tab('Проверить себя')
    await p.getByRole('radio').nth(lesson.quiz.correct).check()
    await click('Проверить ответ')
    await tab('Написать код')
    await run('print("пока")')
    check(!(await saved()).completed.includes(lesson.id),'wrong answer not credited')
    await run(lesson.solution)
    await p.locator('.pl-dispatch').waitFor()
    const passed=await saved()
    check(passed.xp===xp+lesson.xp+10,'one quiz and one mission reward')
    check((await p.locator('.pl-dispatch').innerText()).includes(dispatches[0].result),'crew responds to solution')
    await click('Карта островов')
    check(await p.locator('.pl-steps .reached').count()===1,'one lamp')
    await click('Бортовой журнал')
    check(await p.locator('.pl-log p').count()===1,'one log entry')
    await p.keyboard.press('Escape')
    await p.reload({waitUntil:'commit'})
    await enter()
    await mission(0)
    await tab('Написать код')
    check((await p.getByRole('textbox',{name:'Код решения',exact:true}).inputValue())===lesson.solution,'draft after reload')
    await run(lesson.solution)
    check((await saved()).xp===passed.xp,'no repeat award')
    await click('К карте')
    await p.locator('.pl-case').click()
    await p.locator('.dt-back').click()
    check((await p.locator('.pl-caption').innerText()).includes('1 из 24'),'case returns to the chart')
    await mission(2)
    await tab('Написать код')
    await run('print("не хватает топлива")')
    await click('К карте')
    const review=p.locator('.pl-review')
    check((await review.innerText()).includes('Арифметика'),'failed arithmetic suggests relevant case')
    await review.click()
    check((await p.locator('.dt-image h2').innerText()).includes('Сигналы маяка'),'suggestion opens corresponding case')
    await p.locator('.dt-back').click()
    await mission(2)
    await tab('Написать код')
    await run(course.lessons[2].solution)
    await click('К карте')
    await p.locator('.pl-port').waitFor()
    check(await review.count()===0,'independent success clears suggestion')
    await seed(course.lessons.map(l=>l.id))
    await enter()
    await p.locator('.pl-end').waitFor()
    check(await p.locator('.voyage-cleared').count()===6,'all flags visible')
    await click('Бортовой журнал')
    check(await p.locator('.pl-log p').count()===24,'all 24 log entries')
    await p.keyboard.press('Escape')
    for(let i=0;i<6;i++){
      await p.locator('.voyage-sea button').nth(i).click()
      check(await p.locator('.pl-steps .reached').count()===4,'all four missions at port '+i)
      for(let j=0;j<4;j++){
        const index=4*i+j
        const button=p.locator('.pl-steps button').nth(j)
        check((await button.innerText()).includes(dispatches[index].title),'mission '+(index+1)+' has correct title')
      }
    }
    await mission(3)
    for(let i=0;i<course.lessons.length;i++){
      await p.locator('.syllabus section button').nth(i).click()
      check((await p.locator('.lesson-header h2').innerText())===dispatches[i].title
        &&(await p.locator('.pl-brief').innerText()).includes(dispatches[i].brief)
        &&(await p.locator('.pl-dispatch').innerText()).includes(dispatches[i].result),'course and story match '+(i+1))
    }
    await click('Финал путешествия')
    await p.locator('.pl-end').waitFor()
    check(!report.errors.length,'no page or HTTP errors '+JSON.stringify(report.errors))
    return report
  } finally{await ctx.close()}
}
