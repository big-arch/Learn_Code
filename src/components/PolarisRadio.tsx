import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, Play, Radio, RotateCcw } from 'lucide-react'
import { PythonRunner } from '../lib/pythonRunner'

const operations=[
  {method:'.strip()',hint:'Убрать пробелы по краям'},
  {method:'.upper()',hint:'Сделать буквы заглавными'},
  {method:'.lower()',hint:'Сделать буквы строчными'},
]

export function PolarisRadio({onEnter}:{onEnter:()=>void}){
  const [chosen,setChosen]=useState<string[]>([])
  const [answer,setAnswer]=useState<string|null>(null)
  const [status,setStatus]=useState('')
  const [busy,setBusy]=useState(false)
  const runner=useRef<PythonRunner|null>(null)
  useEffect(()=>()=>{runner.current?.stop();runner.current=null},[])
  const code='signal = "  polaris  "\nname = signal'+chosen.join('')+'\nprint(name)'
  const success=answer==='POLARIS'
  function modify(next:string[]){
    setAnswer(null)
    setStatus('')
    setChosen(next)
  }
  async function send(){
    if(runner.current)return
    const run=new PythonRunner()
    runner.current=run
    setBusy(true)
    setAnswer(null)
    setStatus('Настраиваем приёмник…')
    try{
      const result=await run.run(code,[],'',s=>{if(runner.current===run)setStatus(s)})
      if(runner.current!==run)return
      if(result.error){setStatus(result.error);return}
      // Keep spaces: they are precisely what the learner is trying to remove.
      const output=result.output.replace(/\r?\n$/,'')
      setAnswer(output)
      setStatus(output==='POLARIS'?'Говорит капитан Алекс. Слышу вас! Шторм вывел из строя навигацию. Поможете провести «Полярис» через шесть островов?'
        :output!==output.trim()?'Пробелы по краям ещё на месте. Добавь .strip() и отправь снова.'
        :'Пробелов больше нет. Теперь сделай буквы заглавными с помощью .upper().')
    }catch(error){if(runner.current===run)setStatus((error as Error).message)}
    finally{if(runner.current===run){runner.current=null;setBusy(false)}}
  }
  return <div className={'pl-signal'+(success?' decoded':'')}>
    <header>
      <img src={import.meta.env.BASE_URL+'atlas/'+(success?'24':'02')+'.webp'} alt=""/>
      <span className="pl-label"><Radio size={18}/>Пролог · Радиорубка</span>
      <h2>{success?'Связь установлена':'Сигнал SOS'}</h2>
      <div className="pl-wave" aria-hidden="true">{Array.from({length:36},(_,i)=><i key={i} style={{height:6+Math.abs(Math.sin(i*1.25)*Math.cos(i*.18))*25,animationDelay:-i*.11+'s'}}/>)}</div>
    </header>
    <p>Лея поймала позывной с лишними пробелами. Выбери команды для второй строки, чтобы получить ровно <b>POLARIS</b> заглавными буквами.</p>
    <pre><code>signal = <b>"  polaris  "</b>{'\n'}name = signal<em>{chosen.join('')}</em>{'\n'}print(name)</code></pre>
    {!success&&<div className="pl-methods">{operations.map(op=><button type="button" key={op.method} disabled={busy}
      aria-pressed={chosen.includes(op.method)} onClick={()=>modify(chosen.includes(op.method)?chosen.filter(m=>m!==op.method):[...chosen,op.method])}>
      <code>{op.method}{chosen.includes(op.method)&&<Check size={16}/>}</code>{op.hint}
    </button>)}</div>}
    <div role="status" className="pl-output">
      {answer!==null&&<samp>{JSON.stringify(answer)}</samp>}
      {status}
    </div>
    <div className="pl-transmit">{!success&&<button type="button" disabled={busy} onClick={send}><Play size={17}/>{busy?'Передаём…':'Отправить сигнал'}</button>}
      {success&&<button type="button" onClick={onEnter}>К карте островов <ArrowRight size={18}/></button>}
      <button type="button" disabled={busy} onClick={()=>modify([])}><RotateCcw size={16}/>Сначала</button>
    </div>
  </div>
}
