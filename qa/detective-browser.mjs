import assert from 'node:assert/strict'

const edits = [
  [1, 'boats + 2','boats * 2'], [5, 'stars > 5','stars >= 5'], [1, 'range(1, turns)','range(1, turns + 1)'],
  [3, 'len(seen)','len(set(seen))'], [50, 'level + 15','level + step'], [10, 'Rocket.fuel','self.fuel'],
]
export async function detectiveBrowser(page, origin='http://127.0.0.1:5323/', shots=false) {
  const browser = page.context().browser()
  const context=await browser.newContext({viewport:{width:1440,height:960}})
  try {
    const p=await context.newPage(),errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(24000)
    const button=name=>p.getByRole('button',{name,exact:true})
    const click=async name=>button(name).click()
    const shot=async name=>{if(shots){
      await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
      await p.waitForTimeout(450)
      await p.screenshot({path:'qa/detective-'+name+'.png',fullPage:true})
    }}
    const open=async()=>{
      await p.goto(origin)
      await click('Все разделы')
      await p.locator('.atlas-popover').getByRole('button',{name:'Детектив кода',exact:true}).click()
      await p.locator('.dt-source').waitFor()
    }
    const saved=async()=>p.evaluate(()=>JSON.parse(localStorage.getItem('code-arena-detective-solved-v1')||'[]'))
    const xp=async()=>p.evaluate(()=>JSON.parse(localStorage.getItem('code-arena-progress-v1')).xp)
    let checks=0
    const check=(value,expected)=>{assert.deepEqual(value,expected);checks++}
    const measure=async()=>{
      for(const width of [1440,1024,768,410,390,320]){
        await p.setViewportSize({width,height:900})
        check(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
      }
      await p.setViewportSize({width:1440,height:960})
    }
    await open()
    const before=await xp()
    await shot('full')
    await measure()
    await click('Запустить тест')
    await click('Остановить')
    await p.locator('.dt-result').getByText(/Проверка остановлена/).waitFor()
    check(await saved(),[])
    await click('Нужна подсказка?')
    check(await saved(),[])
    await click('Запустить тест')
    await p.locator('.dt-result').getByText(/Здесь всё сходится/).waitFor({timeout:60000})
    check(await p.locator('textarea[aria-label="Исправленный код"]').count(),0)
    for (const [i,[n,old,fix]] of edits.entries()) {
      const editor = p.getByLabel('Исправленный код')
      if(i>0)await measure()
      await click(String(n))
      await click('Запустить тест')
      await editor.waitFor({timeout:60000})
      const source=await editor.inputValue()
      check(source.includes(old),true)
      check(await saved(),edits.slice(0,i).map((_,k)=>k))
      if(i===0){
        await editor.fill('print(')
        await click('Проверить правку')
        await p.locator('.dt-error').waitFor()
        check((await p.locator('.dt-error').innerText()).includes('SyntaxError'),true)
        await click('Сбросить код')
        check(await editor.inputValue(),source)
        await editor.fill('print(2)')
        await click('Проверить правку')
        await p.locator('.dt-error').waitFor()
        check(await saved(),[])
        await click('Сбросить код')
        await shot('edit')
      }
      if (i===5) {
        await measure()
        await p.emulateMedia({reducedMotion:'reduce'})
        await p.setViewportSize({width:390,height:844})
      }
      await editor.fill(source.replace(old,fix))
      await editor.press('Control+Enter')
      await p.locator('.dt-success').waitFor({timeout:60000})
      check(await saved(),edits.slice(0,i+1).map((_,k)=>k))
      if(i===0)await shot('done')
      if(i===5)await shot('rocket')
      if(i!==5)await click('Следующее дело')
    }
    await measure()
    check(await xp(),before)
    await p.locator('.dt-success .dt-main').click()
    const island=p.locator('.pl-case')
    check((await island.innerText()).includes('Общий бак'),true)
    check((await island.innerText()).includes('Дело раскрыто'),true)
    await island.click()
    check(await p.locator('.dt-image h2').innerText(),'Общий бак')
    await open()
    check(await p.locator('.dt-done').count(),6)
    await p.setViewportSize({width:390,height:844})
    await shot('phone')
    check(errors,[])
    return {checks, errors}
  } finally { await context.close() }
}
