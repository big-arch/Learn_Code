// Pass a Playwright page, a fresh context is created before changing any progress.
export async function expeditionChecks(page, lessons, base='http://127.0.0.1:5222/Learn_Code/', shots='') {
  const context = await page.context().browser().newContext({viewport:{width:1440,height:1080}})
  const p = await context.newPage(), checks = [], errors = []
  p.setDefaultTimeout(15000)
  p.on('pageerror', error=>errors.push(error.message))
  const check = (value, name) => {if (!value) throw Error(name); checks.push(name)}
  const button = name => p.getByRole('button',{name,exact:true})
  const editor = p.getByRole('textbox',{name:'Код решения', exact:true})
  const progress = () => p.evaluate(()=>JSON.parse(localStorage.getItem('code-arena-progress-v1')))
  const start = async () => {
    await button('Все разделы').click()
    await p.locator('.atlas-popover').getByRole('button',{name:'Орбитальная почта',exact:true}).click()
    await p.locator('.orbit-map').waitFor()
  }
  const solution = async i => {
    await editor.fill(lessons[i].solution)
    await button('Запустить код').click()
    await p.locator('.orbit-verdict.is-passed').waitFor({timeout:60000})
  }
  const shot = async name => {if(shots)await p.screenshot({path:shots+'/expedition-'+name+'.png'})}
  try {
    await p.goto(base,{waitUntil:'commit'}); await start()
    await shot('first')
    await button('Запустить код').click()
    await p.locator('.orbit-verdict').waitFor({timeout:60000})
    check((await p.locator('.orbit-map figcaption').innerText()).includes('Вега') && (await progress()).xp===0,'wrong code animates its actual output and gives no XP')
    await solution(0); await p.waitForTimeout(850); await shot('result')
    check((await p.locator('.orbit-map figcaption').innerText()).includes('Луна') && (await progress()).xp===40,'a correct moon delivery awards 40 XP')
    check(await p.locator('.orbit-mail').evaluate(el=>{
      const rect=el.getBoundingClientRect(),moon=document.querySelector('.orbit-beacon').getBoundingClientRect()
      return Math.abs(rect.left+rect.width/2-moon.left-moon.width/2)<5 && Math.abs(rect.top+rect.height/2-moon.top-moon.height/2)<5
    }),'animated mail reaches the exact moon point')
    await button('Предыдущий шаг').click()
    check(await p.locator('.orbit-count').count()===0,'rewinding removes future parcels')
    await button('Следующий шаг').click()
    check(await p.locator('.orbit-count').count()===1,'single step restores the delivery')
    await p.emulateMedia({reducedMotion:'reduce'})
    await solution(0)
    check((await progress()).xp===40,'repeating a launch does not double XP')
    for(let i=1;i<lessons.length;i++) {
      await button('Следующий рейс').click()
      if (lessons[i].prediction) {
        await p.locator('.orbit-forecast button').nth(lessons[i].prediction.answer).click()
        check((await p.locator('.orbit-forecast [role=status]').innerText()).includes('Верно.'),'prediction '+(i+1))
      }
      await solution(i)
      check((await progress()).completed.includes(lessons[i].id),'delivery '+(i+1)+' recorded')
    }
    check(await p.locator('.orbit-mail').evaluate(e=>getComputedStyle(e).animationName==='none'),'reduced motion preserves the final data without moving mail')
    check((await progress()).xp===400 && await p.locator('.orbit-nav button.is-passed').count()===6,'all six missions completed for 400 XP')
    check((await p.locator('.orbit-log pre').innerText()).trimEnd()==='Луна\nМарс\nЛуна\nМарс','all four deliveries are present in order')
    await button('Предыдущий шаг').click();await button('Предыдущий шаг').click()
    check((await p.locator('.orbit-log pre').innerText()).trimEnd()==='Луна\nМарс\nЛуна','step controls remove only the last delivery')
    await button('К итогу').click()
    for (const width of [1280,1024,768,390,320]) {
      await p.setViewportSize({width,height:844})
      check(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+'px has no page overflow')
      check(await p.locator('.orbit-nav').evaluate(e=>[...e.children].every(b=>b.scrollWidth<=b.clientWidth+1)),width+'px preserves all six labels')
      if(width===390){await p.locator('.orbit-panel').scrollIntoViewIfNeeded();await shot('mobile')}
    }
    await p.reload({waitUntil:'commit'});await start()
    check((await progress()).xp===400 && await p.locator('.orbit-nav button.is-passed').count()===6,'progress persists after reload')
    check(await editor.inputValue()===lessons[0].solution,'draft persists after reload')
    check(!errors.length,'no uncaught browser errors');return {checks,errors}
  } catch(error) {
    await shot('failure')
    throw Error([error.message,...errors,'Passed: '+checks.join(', ')].join('\n'))
  } finally { await context.close() }
}
