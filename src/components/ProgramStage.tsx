import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, Coins, ListOrdered, Pause, Play, RotateCcw } from 'lucide-react'
import type { PythonResult } from '../lib/pythonRunner'
import { simulate, type MemoryRow } from '../lib/simulator'
import { useProgress } from '../state/useProgress'
import { SparkWorkshop } from './SparkWorkshop'
import './program-stage.css'

interface Props {
  result:PythonResult|null
  source:string
  demo:boolean
  busy:boolean
  onDemo:()=>void
  onCounter?:()=>void
  onStep:(line:number|undefined)=>void
}

function Memory({rows}:{rows:MemoryRow[]}) {
  return <dl className="stage-memory" aria-label="Память на текущем шаге">
    {rows.length?rows.map(({value,before,change})=>{
      const updated=change==='updated'&&before
      return <div key={value.name} data-change={change} data-changed={change!=='stable'}>
        <dt>{value.name}<small>{value.type}</small></dt>
        <dd>
          {updated&&<>
            <span className="spark-before"><span className="assist-sr-only">Было </span>
              {before.value}{before.type!==value.type&&<small>{before.type}</small>}
            </span>
            <ArrowRight aria-hidden="true" size={16}/>
            <span className="assist-sr-only">Стало </span>
          </>}
          {change==='new'&&<small>Новое</small>}
          {change==='removed'?<s>{value.value}</s>:<span className="spark-value">{value.value}</span>}
          {change==='removed'&&<small>Удалено</small>}
        </dd>
      </div>
    }):<div><dt>Память</dt><dd>Нет переменных</dd></div>}
  </dl>
}

export function ProgramStage({result,source,demo,busy,onDemo,onCounter,onStep}:Props) {
  const {progress}=useProgress()
  const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const motion=progress.motion&&!reduced
  const [cursor,setCursor]=useState(0)
  const {step,count,index,end,last,signal,station,line,code,rows,output,clipped,error,note,marker,coins,restingCoins}=simulate(result,source,cursor)
  const [speed,setSpeed]=useState(1)
  const [playing,setPlaying]=useState(()=>motion&&count>1)
  const [manual,setManual]=useState(false)
  const [visible,setVisible]=useState(false)
  const transport=useRef<HTMLDivElement>(null)
  const printed=useRef<HTMLPreElement>(null)
  const sample=useRef<HTMLElement>(null)
  const running=playing&&!last&&count>1&&(motion||manual)
  const lines=source.split('\n')
  const hits:number[]=[]
  if(step)result?.trace.forEach((s,i)=>{if(s.line===step.line)hits.push(i)})
  const hit=hits.indexOf(index)
  const caption=step?'Строка '+line+' · '+(step.scope==='<module>'?'основная программа':step.scope):error?'Ошибка Python':count?'Итог программы':'Нет команд'
  useLayoutEffect(()=>{
    onStep(!demo?line:undefined)
    return()=>onStep(undefined)
  },[line,demo,onStep])
  useLayoutEffect(()=>{
    if(printed.current)printed.current.scrollTop=printed.current.scrollHeight
  },[output])
  useLayoutEffect(()=>{
    const block=sample.current
    const current=block?.querySelector<HTMLElement>('[aria-current=step]')
    if(!block||!current)return
    if(current.offsetTop<block.scrollTop)block.scrollTop=current.offsetTop
    else if(current.offsetTop+current.offsetHeight>block.scrollTop+block.clientHeight){
      block.scrollTop=current.offsetTop+current.offsetHeight-block.clientHeight
    }
  },[line])
  useEffect(()=>{
    const query=matchMedia('(prefers-reduced-motion: reduce)')
    const change=()=>{setReduced(query.matches);if(query.matches)setPlaying(false)}
    query.addEventListener('change',change)
    return ()=>query.removeEventListener('change',change)
  },[])
  useEffect(()=>{
    const panel=transport.current
    if(!panel)return
    let inView=false
    const check=()=>setVisible(inView&&!document.hidden)
    const observer=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;check()})
    observer.observe(panel)
    document.addEventListener('visibilitychange',check)
    return()=>{observer.disconnect();document.removeEventListener('visibilitychange',check)}
  },[count])
  useEffect(()=>{
    if(!running||!visible)return
    const timer=setTimeout(()=>{
      setCursor(index+1)
      if(index+1===end)setPlaying(false)
    },1200/speed)
    return()=>clearTimeout(timer)
  },[running,visible,index,end,speed])
  const seek=(next:number)=>{setCursor(next);setPlaying(false);setManual(true)}
  const replay=()=>{setCursor(0);setPlaying(count>1);setManual(true)}
  const play=()=>{if(last)replay();else{setPlaying(!running);setManual(true)}}

  return <section className="program-stage spark-stage" aria-label="Пошаговое выполнение Python">
    <header>
      <h3>Мастерская Искры</h3>
      <span className="stage-mode">{busy?'Запускаем Python…':demo?'Учебный пример':result?'Твоя программа':'До запуска'}</span>
    </header>
    <SparkWorkshop state={{station,signal,playing:running,motion:motion&&(!result||running),stepIndex:index,marker,coins,restingCoins}}/>
    {!result?<div className="stage-intro">
      <strong>Как работает твой код?</strong>
      <p>Запусти программу. Искра покажет каждую строку, значения до и после неё и то, что Python напечатал.</p>
      <button className="button secondary" type="button" onClick={onDemo} disabled={busy}><Play size={17}/>Показать пример в действии</button>
      {onCounter&&<button className="button spark-counter" type="button" onClick={onCounter} disabled={busy}><Coins size={20}/>Как работает цикл с монетами</button>}
    </div>:<>
      {count>0&&<div className="stage-controls" ref={transport}>
        <div className="spark-transport">
          <button type="button" aria-label="Предыдущий шаг" title="Предыдущий шаг" disabled={index===0} onClick={()=>seek(index-1)}><ChevronLeft size={21}/></button>
          <button className="spark-play" type="button" aria-label={running?'Приостановить разбор':'Воспроизвести разбор'} title={running?'Пауза':'Воспроизвести'} disabled={count<2} onClick={play}>{running?<Pause fill="currentColor" size={17}/>:<Play fill="currentColor" size={17}/>}</button>
          <button type="button" aria-label="Следующий шаг" title="Следующий шаг" disabled={last} onClick={()=>seek(index+1)}><ChevronRight size={21}/></button>
          <button type="button" aria-label="Повторить разбор" title="Повторить разбор" disabled={count<2} onClick={replay}><RotateCcw size={18}/></button>
          <select aria-label="Скорость разбора" value={speed} onChange={e=>setSpeed(Number(e.target.value))}>
            <option value={.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option>
          </select>
        </div>
        {count>1&&<input className="spark-slider" aria-label="Перейти к шагу" type="range" min={1} max={count} value={index+1} aria-valuetext={'Шаг '+(index+1)+' из '+count+(line?', строка '+line:', итог')} onChange={e=>seek(Number(e.target.value)-1)}/>}
        <span>{index+1} / {count}</span>
        <button className="spark-end" type="button" disabled={last} onClick={()=>seek(end)}>{last?<><Check size={17}/>Итог</>:<>К результату<ArrowRight size={17}/></>}</button>
      </div>}
      {!motion&&!manual&&!last&&<div className="spark-summary">
        <strong>Итог программы</strong>
        <pre>{result.error||result.output||'Без вывода'}</pre>
        <small>Автопоказ выключен. Изучай шаги стрелками или включи воспроизведение.</small>
      </div>}
      <div className="stage-step">
        {count>1?<label className="spark-lines" title="Найти шаг по строке">
          <ListOrdered size={18} aria-hidden="true"/><span>{caption}</span><ChevronDown size={17} aria-hidden="true"/>
          <select aria-label="Найти шаг по строке" value={index} onPointerDown={()=>setPlaying(false)} onKeyDown={()=>setPlaying(false)} onChange={e=>seek(Number(e.target.value))}>
            {result.trace.map((s,i)=><option key={i} value={i}>{i+1} · Строка {s.line}　{lines[s.line-1]?.trim().slice(0,55)}</option>)}
            {result.traceTruncated&&<option value={end}>Итог программы</option>}
          </select>
        </label>:<span>{caption}</span>}
        {demo?<code aria-label="Код учебного примера" ref={sample} className="spark-demo">
          {lines.map((s,i)=><span key={i} aria-current={line===i+1?'step':undefined} data-row={i+1}>{s}</span>)}
        </code>:line&&<code>{code}</code>}
        {hits.length>1&&<div className="spark-repeat">
          <button type="button" disabled={hit===0} aria-label="К предыдущему выполнению этой строки" onClick={()=>seek(hits[hit-1])}><ChevronLeft size={18}/></button>
          <span>Эта строка · {hit+1} из {hits.length}</span>
          <button type="button" disabled={hit===hits.length-1} aria-label="К следующему выполнению этой строки" onClick={()=>seek(hits[hit+1])}><ChevronRight size={18}/></button>
        </div>}
        <p>{note}</p>
      </div>
      {error&&<pre className="spark-error">{error}</pre>}
      {(count>0||rows.length>0)&&<Memory key={index} rows={rows}/>}
      {output&&<div className="stage-output">
        <span>{last?'Итоговый вывод':'Вывод к этому шагу'}{clipped?' · показан конец':''}</span><pre ref={printed}>{output}</pre>
      </div>}
      {result.traceTruncated&&<p className="stage-note">Записаны первые {result.trace.length} шагов. Последняя точка шкалы показывает итог всей программы.</p>}
    </>}
  </section>
}
