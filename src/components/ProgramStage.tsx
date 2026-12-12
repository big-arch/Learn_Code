import { useEffect, useLayoutEffect, useState } from 'react'
import { ArrowRight, Check, ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react'
import type { PythonResult, PythonStep } from '../lib/pythonRunner'
import { useProgress } from '../state/useProgress'
import { SparkWorkshop } from './SparkWorkshop'
import './program-stage.css'

function describe(line:string,step:PythonStep|undefined,outputChanged:boolean) {
  if(step?.event==='exception')return 'Здесь возникло исключение. Следующая строка покажет, удалось ли программе его обработать.'
  if(outputChanged)return 'Программа добавила текст в вывод. Сравни его с предыдущим шагом.'
  if(/\binput\s*\(/.test(line))return 'Функция input() прочитала строку из поля ввода.'
  if(/^\s*(for|while)\b/.test(line))return 'Программа проверяет, нужен ли ещё один повтор цикла.'
  if(/^\s*(if|elif)\b/.test(line))return 'От результата условия зависит, какая команда выполнится дальше.'
  return 'Посмотри, какие значения остались в памяти после этой строки.'
}

interface Props {
  result:PythonResult|null
  source:string
  demo:boolean
  busy:boolean
  onDemo:()=>void
  onStep:(line:number|undefined)=>void
}

export function ProgramStage({result,source,demo,busy,onDemo,onStep}:Props) {
  const {progress}=useProgress()
  const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const motion=progress.motion&&!reduced
  const frames=result?.trace??[]
  // The trace can stop before the last Python instruction. Reserve a summary for the actual terminal state.
  const count=frames.length+Number(Boolean(result?.traceTruncated))
  const end=Math.max(0,count-1)
  const [index,setIndex]=useState(0)
  const [speed,setSpeed]=useState(1)
  const [playing,setPlaying]=useState(()=>motion&&count>1)
  const [manual,setManual]=useState(false)
  const cursor=Math.min(end,index)
  const step=frames[cursor]
  const prior=frames[cursor-1]
  const atEnd=cursor===end
  const currentLine=step?source.split('\n')[step.line-1]??'':''
  const output=atEnd?result?.output??'':step?.output??''
  const memory=atEnd&&result&&!result.error?result.variables:step?.variables??[]
  const wrote=Boolean(output&&output!==prior?.output)
  const error=atEnd?result?.error:''
  const passed=Boolean(atEnd&&result&&!error&&result.tests.length&&result.tests.every(t=>t.passed))
  const station=!result||!count?null:wrote?'output':/\binput\s*\(/.test(currentLine)?'input':'memory'
  const signal=error||step?.event==='exception'?'error':passed?'complete':result?'active':'waiting'
  const note=error?'Выполнение прервано. Проверь сообщение об ошибке.':!step?'Показано состояние после завершения программы.':describe(currentLine,step,wrote)
  useLayoutEffect(()=>{
    onStep(!demo?step?.line:undefined)
    return()=>onStep(undefined)
  },[step,demo,onStep])
  useEffect(()=>{
    const query=matchMedia('(prefers-reduced-motion: reduce)')
    const change=()=>{setReduced(query.matches);if(query.matches)setPlaying(false)}
    query.addEventListener('change',change)
    return ()=>query.removeEventListener('change',change)
  },[])
  useEffect(()=>{
    if(!playing||atEnd||!count)return
    const timer=setTimeout(()=>{
      setIndex(cursor+1)
      if(cursor+1===end)setPlaying(false)
    },1200/speed)
    return()=>clearTimeout(timer)
  },[playing,atEnd,count,cursor,end,speed])
  const seek=(next:number)=>{setIndex(next);setPlaying(false);setManual(true)}
  const replay=()=>{setIndex(0);setPlaying(count>1);setManual(true)}
  const play=()=>{if(atEnd)replay();else{setPlaying(!playing);setManual(true)}}

  return <section className="program-stage spark-stage" aria-label="Пошаговое выполнение Python">
    <header>
      <h3>Мастерская Искры</h3>
      <span className="stage-mode">{busy?'Запускаем Python…':demo?'Учебный пример':result?'Твоя программа':'До запуска'}</span>
    </header>
    <SparkWorkshop state={{station,signal,playing,motion,stepIndex:cursor}}/>
    {!result?<div className="stage-intro">
      <strong>Как работает твой код?</strong>
      <p>Запусти программу. Искра покажет, где Python читает данные, как меняются переменные и что появляется в выводе.</p>
      <button className="button secondary" type="button" onClick={onDemo} disabled={busy}><Play size={17}/>Показать пример в действии</button>
    </div>:<>
      {count>0&&<div className="stage-controls">
        <div className="spark-transport">
          <button type="button" aria-label="Предыдущий шаг" title="Предыдущий шаг" disabled={cursor===0} onClick={()=>seek(cursor-1)}><ChevronLeft size={21}/></button>
          <button className="spark-play" type="button" aria-label={playing?'Приостановить разбор':'Воспроизвести разбор'} title={playing?'Пауза':'Воспроизвести'} disabled={count<2} onClick={play}>{playing?<Pause fill="currentColor" size={17}/>:<Play fill="currentColor" size={17}/>}</button>
          <button type="button" aria-label="Следующий шаг" title="Следующий шаг" disabled={atEnd} onClick={()=>seek(cursor+1)}><ChevronRight size={21}/></button>
          <button type="button" aria-label="Повторить разбор" title="Повторить разбор" disabled={count<2} onClick={replay}><RotateCcw size={18}/></button>
          <select aria-label="Скорость разбора" value={speed} onChange={e=>setSpeed(Number(e.target.value))}>
            <option value={.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option>
          </select>
        </div>
        {count>1&&<input className="spark-slider" aria-label="Перейти к шагу" type="range" min={1} max={count} value={cursor+1} onChange={e=>seek(Number(e.target.value)-1)}/>}
        <span>{cursor+1} / {count}</span>
        <button className="spark-end" type="button" disabled={atEnd} onClick={()=>seek(end)}>{atEnd?<><Check size={17}/>Итог</>:<>К результату<ArrowRight size={17}/></>}</button>
      </div>}
      {!motion&&!manual&&!atEnd&&<div className="spark-summary">
        <strong>Итог программы</strong>
        <pre>{result.error||result.output||'Без вывода'}</pre>
        <small>Автопоказ выключен. Изучай шаги стрелками или включи воспроизведение.</small>
      </div>}
      <div className="stage-step" key={cursor}>
        <span>{step?'Строка '+step.line+' · '+(step.scope==='<module>'?'основная программа':step.scope):error?'Ошибка Python':count?'Итог программы':'Нет команд'}</span>
        {step&&<code>{currentLine.trim()}</code>}
        <p>{!count&&!error?'Добавь команду и запусти код снова.':passed?'Все проверки пройдены. '+(wrote?'Ниже виден итоговый вывод.':'Проверь итоговые значения переменных.'):note}</p>
      </div>
      {error&&<pre className="spark-error">{error}</pre>}
      {(count>0||memory.length>0)&&<dl className="stage-memory" aria-label="Память на текущем шаге">
        {memory.length?memory.map(v=>{
          const changed=!prior?.variables.some(old=>old.name===v.name&&old.type===v.type&&old.value===v.value)
          return <div key={v.name} data-changed={changed}><dt>{v.name}<small>{v.type}</small></dt><dd>{v.value}</dd></div>
        }):<div><dt>Память</dt><dd>Нет переменных</dd></div>}
      </dl>}
      {output&&<div className="stage-output">
        <span>{atEnd?'Итоговый вывод':'Вывод к этому шагу'}</span><pre>{output}</pre>
      </div>}
      {result.traceTruncated&&<p className="stage-note">Записаны первые {frames.length} шагов. Последняя точка шкалы показывает итог всей программы.</p>}
    </>}
  </section>
}
