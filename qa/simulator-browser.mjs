// Separate guest session. Pure simulator tests cover every lesson and demo.
export async function simulatorChecks(page,base='http://127.0.0.1:5324/Learn_Code/'){
  const ctx=await page.context().browser().newContext({reducedMotion:'reduce',viewport:{width:1440,height:1050}})
  const p=await ctx.newPage(),report={checks:[],errors:[]}
  const check=(ok,name)=>{if(!ok)throw Error(name);report.checks.push(name)}
  const button=name=>p.getByRole('button',{name,exact:true})
  const editor=p.getByRole('textbox',{name:'Код решения',exact:true})
  const jump=p.getByLabel('Найти шаг по строке')
  const active=p.locator('.line-numbers .active-line')
  const timeline=p.locator('.stage-controls>span')
  const memory=p.locator('.stage-memory')
  const marker=p.locator('.spark-marker')
  const run=async code=>{
    await editor.fill(code)
    await button('Запустить код').click()
    await p.locator('.stage-step').waitFor({timeout:60000})
    await p.locator('.stage-step').scrollIntoViewIfNeeded()
  }
  p.on('pageerror',e=>report.errors.push(e.message))
  p.setDefaultTimeout(16000)
  try {
    await p.goto(base,{waitUntil:'commit'})
    await button('Начать с нуля').click()
    await p.locator('.syllabus section button').nth(8).click()
    await p.getByRole('tab',{name:/Написать код/}).click()
    const draft='print("Мой черновик")'
    await editor.fill(draft)
    await button('Как работает цикл с монетами').click()
    await p.locator('.spark-demo').waitFor({timeout:60000})
    await jump.selectOption('4')
    check(await marker.getAttribute('data-coins')==='9'&&(await p.locator('.spark-demo [aria-current=step]').innerText()).includes('coins'),'coins demo highlights its own loop body')
    check(await editor.inputValue()===draft&&await active.count()===0,'demo leaves the student editor and highlight untouched')
    await button('К результату').click()
    check((await p.locator('.stage-output pre').textContent())==='11\n'&&await p.locator('.python-checks').count()===0,'demo reaches 11 without granting credit')
    await run('coins=5\nfor i in range(3):\n    coins+=2\nprint(coins)')
    check(await timeline.innerText()==='1 / 9'&&await button('Воспроизвести разбор').count()===1,'reduced motion starts paused')
    check((await p.locator('.spark-summary pre').innerText()).trim()==='11','separately labelled final result in manual mode')
    check(await marker.getAttribute('data-coins')==='5','initial count from interpreter')
    await jump.selectOption('4')
    check(await active.innerText()==='03'&&await timeline.innerText()==='5 / 9','step picker updates highlighted line and position')
    check((await memory.locator('.spark-before').first().textContent()).includes('7')&&await memory.locator('.spark-value').first().textContent()==='9','old and new value')
    check(await marker.getAttribute('data-coins')==='9','3D count for selected iteration')
    await button('К следующему выполнению этой строки').click()
    check(await timeline.innerText()==='7 / 9'&&await marker.getAttribute('data-coins')==='11','jump across iterations')
    await button('К предыдущему выполнению этой строки').click()
    check(await timeline.innerText()==='5 / 9'&&await marker.getAttribute('data-coins')==='9','rewind with accurate 3D count')
    await button('К результату').click()
    check(await active.innerText()==='04'&&(await p.locator('.stage-output pre').textContent())==='11\n','final output and highlighted print')
    await p.getByLabel('Перейти к шагу').press('Home')
    check(await timeline.innerText()==='1 / 9'&&await p.locator('.stage-output').count()===0,'rewinding removes later output')
    await p.emulateMedia({reducedMotion:'no-preference'})
    await button('Воспроизвести разбор').click()
    await button('Приостановить разбор').click()
    const paused=await timeline.innerText()
    await p.waitForTimeout(1400)
    check(await timeline.innerText()===paused,'pause freezes playback')
    await p.getByLabel('Скорость разбора').selectOption('2')
    await jump.selectOption('6')
    await button('Воспроизвести разбор').click()
    await p.waitForFunction(()=>document.querySelector('.stage-controls>span')?.textContent==='9 / 9')
    check(await p.locator('.workshop-stations [aria-current=step]').innerText()==='Вывод','playback reaches the correct final 3D station')
    await p.emulateMedia({reducedMotion:'reduce'})
    await run('total=0\nfor x in range(200):\n    total+=2\nprint(total)')
    await button('К результату').click()
    check((await p.locator('.stage-output pre').textContent())==='400\n'&&await active.count()===0,'truncated trace retains actual output, no invented final line')
    check(await memory.locator('.spark-before').count()===0,'no guessed changes across missing steps')
    await run('print(')
    check(await active.innerText()==='01'&&(await p.locator('.spark-error').innerText()).includes('SyntaxError'),'syntax error identifies source line')
    await run('a=input()\na=int(a)\nprint(a)')
    // The chosen lesson supplies no input. The program should stop at input().
    check((await p.locator('.spark-error').innerText()).includes('EOFError'),'empty input reports failed step')
    await run('a=12\nprint("🌍"*80)')
    for(const width of [1440,1024,768,390,320]){
      await p.setViewportSize({width,height:880})
      await p.locator('.stage-controls').scrollIntoViewIfNeeded()
      const layout=await p.evaluate(()=>{
        const stage=document.querySelector('.spark-stage'),marker=stage.querySelector('.spark-marker')
        const a=stage.getBoundingClientRect(),b=marker.getBoundingClientRect()
        return document.documentElement.scrollWidth<=innerWidth&&stage.scrollWidth<=stage.clientWidth+1&&b.left>=a.left&&b.right<=a.right
      })
      check(layout,width+'px stage and marker fit')
    }
    await button('К результату').click()
    const lost=await p.locator('.workshop-canvas canvas').evaluate(c=>{
      const ext=c.getContext('webgl2').getExtension('WEBGL_lose_context')
      if(ext)ext.loseContext()
      return !!ext
    })
    if(lost){
      await p.locator('.workshop-fallback').waitFor()
      check(await memory.isVisible()&&await p.locator('.stage-output').isVisible(),'fallback keeps Python output and state')
    }
    check(report.errors.length===0,'no uncaught page errors')
    return report
  }finally{await ctx.close()}
}
