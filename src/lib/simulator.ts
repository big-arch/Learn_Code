import type { PythonResult, PythonStep, PythonVariable } from './pythonRunner'

type Change = 'new' | 'updated' | 'removed' | 'stable'
export type MemoryRow = { value:PythonVariable; before?:PythonVariable; change:Change }
type Signal = 'complete'|'error'|'active'|'waiting'
type Station = 'input'|'memory'|'output'

function variablesAt(after:PythonVariable[],before?:PythonVariable[]) {
  const rows:MemoryRow[]=after.map(value=>{
    const old=before?.find(v=>v.name===value.name)
    const change=!before?'stable':!old?'new':
      old.type===value.type&&old.value===value.value?'stable':'updated'
    return {value, before:old, change}
  })
  // The runner keeps at most eight names. A ninth name missing from a full
  // snapshot is not evidence that the student deleted a variable.
  if(after.length<8)for(const old of before??[]){
    if(!after.some(v=>v.name===old.name))rows.push({value:old,before:old,change:'removed'})
  }
  return rows
}

function explain(line:string,step:PythonStep|undefined,station:Station|null,change:MemoryRow|undefined) {
  if(step?.event==='exception')return 'Здесь возникло исключение. Посмотри, обработает ли его программа.'
  if(!step)return 'Показаны значения в конце программы.'
  if(station==='input')return 'Функция input() возвращает строку. Проверь тип сохранённого значения.'
  if(station==='output')return 'Новый текст появился в выводе программы.'
  if(/^\s*for\b/.test(line)){
    const name=line.match(/^\s*for\s+(\w+)\s+in\b/)?.[1]
    if(change&&change.value.name===name&&change.change!=='removed'){
      return 'Цикл for взял следующий элемент. Теперь '+name+' = '+change.value.value+'.'
    }
    return 'Цикл for запрашивает следующий элемент. Если элементы закончились, Python выйдет из цикла.'
  }
  if(/^\s*while\b/.test(line))return 'Цикл while проверяет условие перед каждым повтором. При False он завершится.'
  if(/^\s*(if|elif)\b/.test(line))return 'Посмотри на следующую строку, чтобы узнать, какую ветку выбрал Python.'
  if(/^\s*return\b/.test(line))return 'Функция возвращает результат к месту вызова.'
  if(/^\s*def\b/.test(line))return 'Python запомнил функцию. Её команды выполнятся при вызове.'
  if(change?.change==='removed')return 'Имя больше не встречается среди переменных в этой части программы.'
  if(change?.change==='new')return 'В памяти появилось новое имя. Рядом показаны его тип и значение.'
  if(change?.change==='updated')return change.before?.type!==change.value.type
    ?'Тип значения изменился. Обрати внимание на кавычки и подписи типов.'
    :'Слева показано прежнее значение, справа — новое.'
  return 'На этом шаге показанные значения не изменились.'
}

export function simulate(result:PythonResult|null,source:string,cursor:number) {
  const steps=result?.trace??[]
  const count=steps.length+Number(Boolean(result?.traceTruncated))
  const end=Math.max(0,count-1)
  const index=Math.max(0,Math.min(end,cursor))
  const step=steps[index]
  const prior=steps[index-1]
  const last=index===end
  const error=last?result?.error:''
  const fault=error&&Number(error.match(/, строка (\d+)/)?.[1])
  const line=step?.line||(fault||undefined)
  const code=line?source.split('\n')[line-1]?.trim()??'':''
  const output=(last?result?.output:step?.output)??''
  const memory=last&&result&&!error?result.variables:step?.variables??[]
  // We intentionally never infer a before/after pair for the summary of a
  // truncated trace. A hundred unrecorded lines might separate the two.
  const before=step?.before??(step?.scope==='<module>'&&prior?.scope==='<module>'?prior?.variables:undefined)
  const rows=variablesAt(memory,before)
  const change=rows.find(row=>row.change!=='stable')
  const written=step?.outputLength!==undefined
    ?step.outputLength-(prior?.outputLength??0)
    :output!==prior?.output?Array.from(output).length:0
  const read=step?.readInput??/\binput\s*\(/.test(code)
  const station:Station|null=!result||!count?null:read?'input':written>0?'output':'memory'
  const passed=Boolean(last&&result&&!error&&result.tests.length&&result.tests.every(t=>t.passed))
  const signal:Signal=error||step?.event==='exception'?'error':passed?'complete':result?'active':'waiting'
  // Coins represent a count, not a numeric-looking string, a boolean or a rounded float.
  // The loop counter changes between additions. Keep the visible stack tied
  // to coins throughout the demonstration instead of briefly switching to i.
  const wallet=rows.find(row=>row.value.name==='coins'&&row.change!=='removed')
  const tracked=wallet??(station==='memory'?change:undefined)
  const coins=station!=='input'&&signal!=='error'&&tracked&&tracked.change!=='removed'&&
    tracked.value.type==='int'&&Number(tracked.value.value)>=0&&Number(tracked.value.value)<=12
    ? Number(tracked.value.value) : undefined
  const restingCoins=coins!==undefined&&tracked?.before?.type==='int'
    ?Math.max(0,Math.min(coins,Number(tracked.before.value))):0
  const visual=coins!==undefined?tracked:change
  const note=error?'Выполнение прервано. Проверь сообщение об ошибке.':
    !count?'Добавь команду и запусти код снова.':
    passed?'Все проверки пройдены. '+(output?'Ниже виден итоговый вывод.':'Проверь итоговые значения переменных.'):
    coins!==undefined&&tracked===change?'Каждая монета означает одну единицу. Сейчас их '+coins+'.':explain(code,step,station,change)
  const marker=signal==='error'?{label:'Строка',text:line?String(line):'Ошибка'}:
    station==='output'?{label:last?'Итог':'Напечатано',text:Array.from(output).slice(-written).join('').trimEnd().split('\n').at(-1)||'↵'}:
      visual?{label:visual.value.name,text:visual.change==='removed'?'Удалено':visual.value.value,old:visual.change==='updated'?visual.before?.value:undefined}:
        line?{label:'Строка',text:String(line)}:null
  return {count,end,index,last,line,code,step,rows,station,signal,note,error,output,marker,coins,restingCoins,
    clipped:!last&&step?.outputLength!==undefined&&step.outputLength>2000}
}
