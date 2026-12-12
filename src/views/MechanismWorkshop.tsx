import {useEffect,useRef,useState} from 'react'
import {ArrowRight,Check,Droplets,Fan,Lamp,Lock,Signpost,ChevronLeft,ChevronRight,Lightbulb,Pause,Play,RotateCcw,Square,Wrench} from 'lucide-react'
import {mechanismMissions,mechanismState,devices,pythonHelp} from '../lib/mechanisms'
import type {Device} from '../lib/mechanisms'
import {PythonRunner} from '../lib/pythonRunner'
import type {PythonResult} from '../lib/pythonRunner'
import {useProgress} from '../state/useProgress'
import {AssistedCodeInput} from '../components/AssistedCodeInput'
import {MechanismScene} from '../components/MechanismScene'
import './mechanisms.css'

const icons={power:Lamp,water:Droplets,speed:Fan,label:Signpost}
const orderNames=['Фонарь','Кристаллы','Насос','Турбина','Табличка','Станция']
const overview=()=>document.querySelector('.mechanism-orders')?.scrollIntoView({block:'start',behavior:'instant'})
export function MechanismWorkshop() {
  const {progress}=useProgress()
  const [index,setIndex]=useState(()=>{const n=mechanismMissions.findIndex(m=>!progress.completed.includes(m.id));return n<0?0:n})
  const done=mechanismMissions.filter(m=>progress.completed.includes(m.id)).length
  const firstUnfinished=mechanismMissions.findIndex(m=>!progress.completed.includes(m.id))
  return <section className="mechanisms">
    <header className="mechanism-heading">
      <h1>Мастерская механизмов</h1>
      <div className="mechanism-progress"><Wrench size={19}/><strong>{done} / 6</strong> заказов</div>
    </header>
    <nav className="mechanism-orders" aria-label="Заказы мастерской">
      {mechanismMissions.map((m,i)=>{
        const complete=progress.completed.includes(m.id)
        const locked=firstUnfinished>=0&&i>firstUnfinished&&!complete
        return <button type="button" key={m.id} disabled={locked} aria-current={index===i?'step':undefined}
          aria-label={m.title+(complete?' · выполнено':locked?' · пока закрыто':'')} title={m.title+' · '+m.topic}
          className={complete?'done':''} onClick={()=>{setIndex(i);overview()}}>
          <span>{complete?<Check size={17}/>:locked?<Lock size={15}/>:String(i+1).padStart(2,'0')}</span>{orderNames[i]}
        </button>
      })}
    </nav>
    <MechanismOrder key={mechanismMissions[index].id} index={index} onNext={()=>{setIndex(i=>Math.min(5,i+1));overview()}}/>
  </section>
}

function MechanismOrder({index,onNext}:{index:number;onNext:()=>void}) {
  const mission=mechanismMissions[index],{progress,saveDraft,completeMission}=useProgress()
  const code=progress.drafts[mission.id]??mission.starter
  const [theory,setTheory]=useState(false),[choice,setChoice]=useState<number|null>(null),[hints,setHints]=useState(0)
  const [result,setResult]=useState<PythonResult|null>(null),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('')
  const [demo,setDemo]=useState(false),[source,setSource]=useState(''),[step,setStep]=useState(0),[playing,setPlaying]=useState(false),[selected,setSelected]=useState<Device>(mission.device as Device)
  const [earned,setEarned]=useState(false)
  const runner=useRef(new PythonRunner()),generation=useRef({value:0}),running=useRef(false),oldCode=useRef(code)
  const trace=result?(result.traceTruncated?[...result.trace,{line:0,variables:result.variables,output:result.output}]:result.trace):[]
  const traceLength=trace.length
  useEffect(()=>{const r=runner.current,g=generation.current;return()=>{g.value++;r.stop()}},[])
  useEffect(()=>{
    if(code!==oldCode.current){setDemo(false);oldCode.current=code;generation.current.value++;runner.current.stop();running.current=false;setBusy(false);setStatus('');setResult(null);setError('');setPlaying(false)}
  },[code])
  useEffect(()=>{
    if(!playing||!traceLength)return
    if(step>=traceLength-1)return
    const timer=setTimeout(()=>{setStep(s=>s+1);if(step+1>=traceLength-1)setPlaying(false)},950);return()=>clearTimeout(timer)
  },[playing,step,traceLength])
  function change(next:string){setDemo(false);setStatus('');generation.current.value++;runner.current.stop();running.current=false;setBusy(false);setResult(null);setError('');setPlaying(false);saveDraft(mission.id,next)}
  async function run(example=false) {
    if(running.current)return
    if(example)setTheory(true)
    setEarned(false);setSelected(mission.device as Device)
    const request=++generation.current.value,submitted=example?mission.example:code
    running.current=true;setBusy(true);setDemo(example);setSource(submitted);setResult(null);setError('');setPlaying(false);setStatus('Подготовка Python…')
    try {
      const r=await runner.current.run(submitted,example?[]:mission.checks,'',s=>{if(request===generation.current.value)setStatus(s)})
      if(request!==generation.current.value)return
      const autoplay=!r.error&&r.trace.length>1&&progress.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches
      setResult(r)
      setStep(autoplay?0:Math.max(0,r.trace.length+Number(r.traceTruncated)-1))
      setPlaying(autoplay)
      if(!example&&!r.error&&r.tests.length&&r.tests.every(t=>t.passed))setEarned(completeMission(mission.id,mission.xp))
    }catch(e){if(request===generation.current.value)setError((e as Error).message)}
    finally {if(request===generation.current.value){running.current=false;setBusy(false);setStatus('')}}
  }
  const passed=Boolean(result&&!demo&&!result.error&&result.tests.length&&result.tests.every(t=>t.passed))
  const snapshot=trace[step],vars=snapshot?.variables??result?.variables??[],state=mechanismState(vars)
  const currentDevice=devices.find(d=>d.id===selected)!,currentVar=vars.find(v=>v.name===selected)
  const failure=error||result?.error||''
  const initialPump=selected==='water'&&index===2&&!result
  const target=mission.targets.find(t=>t.name===selected)
  return <>
    <div className="mechanism-layout">
      <div className="mechanism-desk">
        <div className="mechanism-brief">
          <div className="mechanism-pace"><span>Заказ {index+1} · {mission.topic}</span><b>{progress.completed.includes(mission.id)?'Выполнено':'+'+mission.xp+' XP'}</b></div>
          <h2>{mission.title}</h2><p>{mission.story}</p>
        </div>
        <div className="bench-lessons">
          <button type="button" className="mechanism-theory-toggle" aria-expanded={theory} onClick={()=>setTheory(!theory)}><Lightbulb size={17}/>Как это работает <span>{theory?'−':'+'}</span></button>
          <button type="button" disabled={busy} onClick={()=>void run(true)}><Play size={15}/>Посмотреть пример</button>
        </div>
        {theory&&<div className="mechanism-theory"><p>{mission.theory}</p><pre>{mission.example}</pre><p className="mechanism-example-note">{mission.explain}</p><fieldset><legend>{mission.prediction}</legend>{mission.options.map((option,i)=><button type="button" key={option} aria-pressed={choice===i} onClick={()=>setChoice(i)}>{option}</button>)}</fieldset>{choice!==null&&<p className="mechanism-prediction" role="status">{choice===mission.correct?'Верно. Теперь проверь идею своей программой.':'Попробуй ещё раз. Выполни пример по шагам и посмотри на значения.'}</p>}</div>}
        <div className="mechanism-task"><p>{mission.task}</p></div>
        <div className="mechanism-code">
          <div className="bench-file"><label htmlFor="mechanism-code">workshop.py</label>
            <button type="button" aria-label="Вернуть начальный код" title="Вернуть начальный код" onClick={()=>change(mission.starter)}><RotateCcw size={16}/></button>
          </div>
          <AssistedCodeInput id="mechanism-code" label="Python-код механизмов" autoGrow language="python" value={code} onChange={change} onRun={()=>void run()}/>
          <div className="bench-submit">
            <span>Ctrl + Enter</span>
            {busy?<button type="button" className="button secondary" onClick={()=>runner.current.stop()}><Square size={16}/>Остановить</button>:<button type="button" className="button primary" onClick={()=>void run()}><Play size={17} fill="currentColor"/>Запустить устройства</button>}
          </div>
        </div>
        <div className="mechanism-status" role="status">{busy?status:failure?'':demo?'Учебный пример. Черновик сохранён, опыт не начисляется.':result?'Значения каждого шага видны на приборах.':''}</div>
        {failure&&<div className="mechanism-error" role="alert"><strong>{pythonHelp(failure)}</strong><pre>{failure}</pre></div>}
        {result&&<button type="button" className="mechanism-mobile-jump" onClick={()=>document.querySelector('.mechanism-world')?.scrollIntoView({block:'start'})}>Посмотреть устройства ↑</button>}
        {result&&!demo&&<section className={`mechanism-verdict ${passed?'is-passed':''}`} aria-label="Проверка заказа"><h3>{passed?'Работает! Заказ готов.':'Проверь решение'}</h3>{passed&&index<5&&<button type="button" className="button primary" onClick={onNext}>Следующий заказ <ArrowRight size={17}/></button>}{result.tests.map(t=><p key={t.label}><span>{t.passed?'✓':'○'}</span>{t.label}</p>)}{!passed&&!failure&&<p>Сравни значение и тип с целью под устройством. Для проверки формулы используется и другой набор исходных данных.</p>}{passed&&<><strong>{mission.reward} · {earned?'+'+mission.xp+' XP':'Уже зачтено'}</strong><p>{mission.reply}</p>{index===5&&<div className="mechanism-finale"><Wrench size={22}/><span>Мастер механизмов<br/><small>Все шесть заказов доступны для повторения и экспериментов.</small></span></div>}</>}</section>}

        <button className="mechanism-hint" type="button" disabled={hints>=mission.hints.length} onClick={()=>setHints(h=>h+1)}><Lightbulb size={17}/>Подсказка {hints}/{mission.hints.length}</button>
        {hints>0&&<p className="mechanism-hint-text">{mission.hints[hints-1]}</p>}
      </div>
      <div className="mechanism-world">
        <MechanismScene state={initialPump?{...state,water:2}:state} selected={selected} motion={progress.motion} preview={!result} target={target?.value} finished={passed&&step===traceLength-1}/>
        <div className="mechanism-device-grid" aria-label="Устройства мастерской">{devices.map(d=>{
          const v=vars.find(v=>v.name===d.id),Icon=icons[d.id]
          return <button type="button" key={d.id} aria-pressed={selected===d.id} onClick={()=>setSelected(d.id)}>
            <Icon size={19}/><span>{d.title}</span><small>{v?v.value:d.id}</small>
          </button>
        })}</div>
        <div className="mechanism-inspector">
          <div><strong>{currentDevice.title}</strong><code>{selected}</code></div>
          <span>{currentVar?currentVar.value+' · '+currentVar.type:initialPump?'В начале 2 л':result?'Пока нет значения':'До запуска'}</span>
          <p>{currentDevice.description}</p>
          {currentVar&&typeof state[selected]==='number'&&Number(currentVar.value)!==state[selected]&&<p>Шкала ограничена диапазоном прибора. Точное значение Python показано выше.</p>}
        </div>
        <button type="button" className="mechanism-mobile-jump" onClick={()=>document.querySelector('.mechanism-desk')?.scrollIntoView({block:'start'})}>К заданию и коду ↓</button>
        {result&&<>        <div className="mechanism-trace">
          <div className="mechanism-trace-heading"><strong>Код в действии</strong><span>{snapshot?`Шаг ${step+1} / ${traceLength}`:'После запуска здесь появятся шаги'}</span></div>
          {snapshot?<><div className="mechanism-current-line"><span>{snapshot.line?`Строка ${snapshot.line}`:'Результат'}</span><code>{snapshot.line?source.split('\n')[snapshot.line-1]:'Программа завершена'}</code></div><div className="mechanism-playback"><button type="button" aria-label="Предыдущий шаг" disabled={!step} onClick={()=>{setPlaying(false);setStep(s=>s-1)}}><ChevronLeft size={19}/></button><button type="button" onClick={()=>{if(step>=traceLength-1)setStep(0);setPlaying(traceLength>1&&!playing)}}>{playing?<Pause size={17}/>:<Play size={17}/>} {playing?'Пауза':'Воспроизвести'}</button><button type="button" aria-label="Следующий шаг" disabled={step>=traceLength-1} onClick={()=>{setPlaying(false);setStep(s=>s+1)}}><ChevronRight size={19}/></button><button type="button" onClick={()=>{setPlaying(false);setStep(traceLength-1)}}>К результату</button></div><dl className="mechanism-variables">{vars.map(v=><div key={v.name}><dt>{v.name}<small>{v.type}</small></dt><dd>{v.value}</dd></div>)}</dl>{snapshot.output&&<pre className="mechanism-output">{snapshot.output}</pre>}{result!.traceTruncated&&<p>Записаны первые 120 шагов. «К результату» показывает итоговые значения всей программы.</p>}</>:<p>Python выполнит строки сверху вниз. Ты сможешь остановить воспроизведение и увидеть значения после каждой строки.</p>}
        </div>
        </>}
      </div>
    </div>
  </>
}
