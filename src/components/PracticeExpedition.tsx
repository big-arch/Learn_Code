import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Lightbulb, Pause, Play, RotateCcw, Square } from 'lucide-react'
import { CodeEditor } from './CodeEditor'
import { expeditionLessons } from '../data/expedition'
import type { ExpeditionLesson } from '../data/expedition'
import { pythonHelp } from '../lib/mechanisms'
import { PythonRunner } from '../lib/pythonRunner'
import type { PythonResult } from '../lib/pythonRunner'
import { useProgress } from '../state/useProgress'
import './practice-expedition.css'

const ports = [
  { name: 'Луна', x: 262, y: 65, r: 29, light: '#fff9e6', dark: '#74748b', path: 'M115 137 Q164 46 262 65' },
  { name: 'Марс', x: 419, y: 144, r: 41, light: '#ffdf9f', dark: '#ad3856', path: 'M125 151 Q278 112 419 144' },
  { name: 'Вега', x: 281, y: 245, r: 28, light: '#e3d7ff', dark: '#6950d8', path: 'M106 177 Q174 258 281 245' },
]
const stars = Array.from({ length: 83 }, (_, i) => ({ x: ((i * 117 + 13) % 499), y: (i * i * 73 + 19) % 315 }))
const number = (n: number) => String(n).padStart(2, '0')

function OrbitMap({ output, cargo, started }: { output: string; cargo: boolean; started: boolean }) {
  const labels = output.replace(/\n$/, '').split('\n')
  const current = labels.at(-1) ?? ''
  const quantity = cargo && /^\d+$/.test(current) ? Number(current) : 0
  const destination = cargo ? quantity > 0 ? ports[2] : undefined : ports.find(port => port.name === current)
  const counts = ports.map(port => cargo ? port === destination ? current : '' : labels.filter(item => port.name === item).length || '')
  const description = !output ? started ? 'Корабль на Земле. В выводе ещё нет команд.' : 'Корабль на Земле. Запусти код, чтобы проложить маршрут.' :
    destination ? 'С Земли на станцию «' + destination.name + '»' + (cargo ? ' · посылок ' + current : ' · рейс ' + labels.length) :
      cargo ? 'Для загрузки нужно положительное целое число.' : 'Такого адреса нет. Проверь регистр букв и пробелы.'
  return <figure className="orbit-map">
    <svg viewBox="0 0 500 320" role="img" aria-label={description}>
      <defs>
        <radialGradient id="orbit-earth" cx=".25" cy=".2" r=".82">
          <stop stopColor="#b8fff2"/><stop offset=".4" stopColor="#45c6cd"/><stop offset=".78" stopColor="#256996"/><stop offset="1" stopColor="#203057"/>
        </radialGradient>
        <clipPath id="orbit-globe"><circle r="49"/></clipPath>
        {ports.map((port, i) => <radialGradient key={port.name} id={'orbit-planet-' + i} cx=".25" cy=".18" r=".83">
          <stop stopColor={port.light}/><stop offset=".65" stopColor={port.dark}/><stop offset="1" stopColor="#242139"/>
        </radialGradient>)}
      </defs>
      {stars.map(({x,y},i)=><circle key={i} cx={x} cy={y} r={i%7===0?1.4:.82} opacity={i%3===0?.7:.35} fill="#dceafe" className={i%7===0?'orbit-star':undefined} style={{animationDelay:-(i%11)*.42+'s'}}/>)}
      <g stroke="#bbd8ff" opacity=".11" fill="none">
        {[92,174,244,333].map(radius=><circle key={radius} cx="86" cy="154" r={radius}/>)}
      </g>
      {ports.map(port => <path key={port.name} d={port.path} fill="none" stroke={port===destination?'#ffdc83':'#6b7898'} strokeDasharray="5 7" strokeWidth={port===destination?2.7:1.5} className={port===destination?'orbit-trail':undefined}/>)}
      <g transform="translate(86 154)">
        <circle r="55" fill="none" stroke="#6ddfe8" strokeOpacity=".27"/>
        <circle r="49" fill="url(#orbit-earth)"/>
        <g clipPath="url(#orbit-globe)">
          <path d="M-47 -31 L-22 -39 -13 -31 -18 -19 -8 -14 4 -17 11 -7 2 3 -16 4 -23 -5 -34 -9 -39 -20 -54 -17Z M-10 8 L4 7 17 16 8 26 5 39 -6 43 -4 27 -14 19Z M21 -35 L56 -19 40 10 30 6 23 -12 9 -18Z" fill="#90e1a8" opacity=".88"/>
          <path d="M-51 3 Q-29 11 -2 1 M-10 -30 Q8 -21 33 -31 M-14 34 Q4 30 30 28" stroke="#efffff" strokeWidth="4" strokeLinecap="round" opacity=".64" fill="none"/>
        </g>
        <text y="83">Земля</text>
      </g>
      {ports.map((port,i)=><g key={port.name} transform={'translate('+port.x+' '+port.y+')'}>
        {port===destination && <circle r={port.r+7} stroke="#ffdc83" strokeWidth="2" fill="none" className="orbit-beacon"/>}
        <circle r={port.r} fill={'url(#orbit-planet-'+i+')'}/>
        {i===0 && <g fill="#696878" opacity=".5"><circle cx="-10" cy="-8" r="7"/><circle cx="9" cy="6" r="5"/><circle cx="4" cy="-16" r="3"/></g>}
        {i===1 && <path d="M-36 -8 Q-22 -5 -6 -14 T34 -13 M-33 2 Q-5 0 9 10 T29 17" fill="none" stroke="#f7a56a" opacity=".38" strokeWidth="6" strokeLinecap="round"/>}
        {i===2 && <path d="M-27 -3 C-78 23 -5 25 39 -5 Q51 -17 25 -12" stroke="#cbafff" strokeWidth="5" fill="none" opacity=".9" transform="rotate(-14)"/>}
        <text y={port.r+30}>{port.name}</text>
        {counts[i]!=='' && <g transform={'translate('+(port.r-2)+' '+(-port.r+5)+')'}><circle r="17" fill="#ffdc83"/><text y="6" className="orbit-count">{String(counts[i]).length>2?'99+':counts[i]}</text></g>}
      </g>)}
      <g key={output} className={destination?'orbit-mail orbit-flying':'orbit-mail'} style={destination?{offsetPath:'path("'+destination.path+'")'}:{transform:'translate(121px, 137px)'}}>
        <rect x="-17" y="-12" width="34" height="24" rx="4" fill="#ffe5a0" stroke="#5d4117" strokeWidth="1.5"/>
        <path d="M-16 -9 L0 2 16 -9 M-16 10 L-5 -1 M16 10 L5 -1" stroke="#925924" strokeWidth="1.8" fill="none"/>
      </g>
    </svg>
    <figcaption>{description}</figcaption>
  </figure>
}

function Mission({ lesson, index, onAdvance, onBack, finished }: {
  lesson: ExpeditionLesson; index: number; onAdvance: () => void; onBack: () => void; finished: boolean
}) {
  const { progress, saveDraft, completeMission, storageStatus } = useProgress()
  const code = progress.drafts[lesson.id] ?? lesson.starter
  const complete = progress.completed.includes(lesson.id)
  const runner = useRef(new PythonRunner()), ticket = useRef({ id: 0, busy: false }), lastCode = useRef(code)
  const [hint, setHint] = useState(0), [prediction, setPrediction] = useState<number | null>(null)
  const [result, setResult] = useState<PythonResult | null>(null), [status, setStatus] = useState(''), [error, setError] = useState('')
  const [step, setStep] = useState(0), [playing, setPlaying] = useState(false)
  const [reduce, setReduce] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [earned, setEarned] = useState(false)
  const motion = progress.motion && !reduce
  const { example, exampleOutput, prediction: forecast } = lesson
  // A truncated trace needs a separate final snapshot, without highlighting a stale line.
  const end = result ? result.trace.length + Number(result.traceTruncated) : 0
  const frame = result?.trace[step-1]
  const atEnd = step === end
  const output = atEnd ? result?.output ?? '' : frame?.output ?? ''
  const variables = atEnd ? result?.variables : frame?.variables
  const success = Boolean(result && !result.error && result.tests.length && result.tests.every(t => t.passed))
  const failed = result?.tests.find(t => !t.passed)
  const outputRef = useRef<HTMLElement>(null)
  const codeRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const current = runner.current, pending = ticket.current
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduce(mq.matches)
    mq.addEventListener('change', update)
    return () => { pending.id++; current.stop(); mq.removeEventListener('change', update) }
  }, [])
  useEffect(() => {
    if (code === lastCode.current) return
    lastCode.current = code
    ticket.current.id++; ticket.current.busy = false; runner.current.stop()
    setStatus(''); setResult(null); setError(''); setPlaying(false); setStep(0)
  }, [code])
  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      const next = motion ? Math.min(end, step+1) : end
      setStep(next)
      if (next === end) setPlaying(false)
    }, !motion || atEnd ? 0 : step === 0 ? 240 : 780)
    return () => clearTimeout(timer)
  }, [motion, playing, step, end, atEnd])

  function stop() {
    ticket.current.id++; ticket.current.busy = false; runner.current.stop()
    setStatus(''); setPlaying(false); setStep(0); setResult(null); setError('')
  }
  function change(next: string) {
    stop(); lastCode.current = next; saveDraft(lesson.id,next)
  }
  function jump(next: number) { setPlaying(false); setStep(next) }
  async function run() {
    if (ticket.current.busy) return
    const id = ++ticket.current.id
    ticket.current.busy = true
    setPlaying(false); setResult(null); setStep(0); setError(''); setStatus('Готовим корабль…')
    try {
      const response = await runner.current.run(code, lesson.checks, '', s => { if (ticket.current.id === id) setStatus(s) })
      if (ticket.current.id !== id) return
      setResult(response)
      if (response.trace.length && motion && !response.error && !response.traceTruncated) setPlaying(true)
      else setStep(response.trace.length)
      if (!response.error && response.tests.length && response.tests.every(t => t.passed)) {
        setEarned(completeMission(lesson.id, lesson.xp))
      }
      const panel = outputRef.current
      if (panel && panel.getBoundingClientRect().top > innerHeight * .65) panel.scrollIntoView({block:'start', behavior:'instant'})
    } catch (cause) {
      if (ticket.current.id === id) setError((cause as Error).message)
    } finally {
      if (ticket.current.id === id) { ticket.current.busy = false; setStatus('') }
    }
  }
  return <div className="orbit-layout">
    <div className="orbit-brief">
      <div className="orbit-kicker">{lesson.kind} · {complete ? 'Рейс пройден' : '+'+lesson.xp+' XP'}</div>
      <h2>{lesson.title}</h2>
      <p>{lesson.theory}</p>
      <details className="orbit-example">
        <summary>Пример кода и вывод</summary>
        <pre>{example}</pre><span>Вывод примера</span><pre>{exampleOutput}</pre>
      </details>
      {forecast && <div className="orbit-forecast">
        <strong>{forecast.question}</strong>
        <div>{forecast.options.map((option, i) => <button type="button" key={option} aria-pressed={prediction===i} onClick={()=>setPrediction(i)}>{option}</button>)}</div>
        {prediction!==null && <p role="status"><b>{prediction===forecast.answer ? 'Верно. ' : 'Проверь ещё раз. '}</b>{forecast.explanation}</p>}
      </div>}
      <div className="orbit-task" ref={codeRef}>
        <h3>Твоя задача</h3>
        <p>{lesson.goal}</p>
        <CodeEditor fileName={'flight_'+number(index+1)+'.py'} value={code} activeLine={frame?.line} onChange={change} onReset={()=>change(lesson.starter)} onRun={()=>void run()}/>
      </div>
      {status && <div className="orbit-busy" role="status">{status}<button type="button" onClick={stop}><Square size={14}/>Остановить</button></div>}
      {error && <p role="alert" className="orbit-error">{error}</p>}
      <div className="orbit-help">
        <button type="button" onClick={()=>setHint(h=>h===lesson.hints.length?0:h+1)}><Lightbulb size={17}/>{hint===lesson.hints.length?'Скрыть подсказки':'Подсказка '+(hint+1)+' из '+lesson.hints.length}</button>
        <small>{storageStatus}</small>
      </div>
      {hint>0 && <p className="orbit-hint">{lesson.hints[hint-1]}</p>}
      {hint===lesson.hints.length && <details className="orbit-example"><summary>Сравнить с решением</summary><pre>{lesson.solution}</pre></details>}
    </div>
    <section className="orbit-panel" ref={outputRef} aria-label="Карта доставки">
      <header><h3>Карта доставки</h3>
        {success && atEnd
          ? <button type="button" className="orbit-advance" onClick={finished?onBack:onAdvance}>{finished?'На главную':'Следующий рейс'}<ArrowRight size={17}/></button>
          : <span>{status?'Запуск…':!result?'До запуска':atEnd?'Итог':'По шагам'}</span>}
      </header>
      <OrbitMap output={output} cargo={lesson.id==='orbit-v1-03'} started={Boolean(result || status)}/>
      {result && <>
        {end>0 && <div className="orbit-controls">
          <button type="button" aria-label="Предыдущий шаг" disabled={!step} onClick={()=>jump(step-1)}><ChevronLeft size={19}/></button>
          {motion && <button type="button" aria-label={playing?'Пауза':atEnd?'Повторить полёт':'Продолжить полёт'} onClick={()=>{if(atEnd)setStep(0);setPlaying(!playing)}}>{playing?<Pause size={18}/>:atEnd?<RotateCcw size={18}/>:<Play size={18}/>}</button>}
          <button type="button" aria-label="Следующий шаг" disabled={atEnd} onClick={()=>jump(step+1)}><ChevronRight size={19}/></button>
          <span>{step} / {end}</span>
          <button type="button" className="orbit-final" disabled={atEnd} onClick={()=>jump(end)}>К итогу</button>
        </div>}
        <div className="orbit-log">
          {frame && <div><span>Строка {frame.line}</span><code>{code.split('\n')[frame.line-1]?.trim()}</code></div>}
          {result.traceTruncated && <p>Записаны первые 120 шагов. В конце показан полный вывод.</p>}
          {Boolean(variables?.length) && <div><span>Переменные</span>{variables?.map(v=><code key={v.name}>{v.name} = {v.value}</code>)}</div>}
          <div><span>Вывод</span><pre>{output || 'Пока пусто'}</pre></div>
        </div>
      </>}
      <div aria-live="polite">
        {result && atEnd && (success ? <div className="orbit-verdict is-passed">
          <strong><Check size={20}/>{finished?'Все шесть рейсов пройдены!':'Рейс пройден'}{earned?' · +'+lesson.xp+' XP':''}</strong>
        </div> : <div className="orbit-verdict">
          <strong>{result.error?'Исправь ошибку в программе':'Проверь решение'}</strong>
          {result.error && <code>{result.error}</code>}
          <p>{result.error ? result.error.startsWith('IndentationError') ? 'После for, if и else нужен блок с отступом. Добавь четыре пробела на каждый уровень вложенности.' : pythonHelp(result.error) : failed?.label}</p>
          <button type="button" onClick={()=>{codeRef.current?.scrollIntoView({block:'start',behavior:'instant'});codeRef.current?.querySelector('textarea')?.focus({preventScroll:true})}}>Вернуться к коду</button>
        </div>)}
      </div>
    </section>
  </div>
}

export function PracticeExpedition({ onBack, startLesson = null }: { onBack: () => void; startLesson?: number | null }) {
  const { progress } = useProgress()
  const first = expeditionLessons.findIndex(lesson => !progress.completed.includes(lesson.id))
  const [index, setIndex] = useState(() => startLesson !== null && expeditionLessons[startLesson] ? startLesson : Math.max(0, first))
  const count = expeditionLessons.filter(lesson => progress.completed.includes(lesson.id)).length
  const next = expeditionLessons.findIndex((lesson,i) => i > index && !progress.completed.includes(lesson.id))
  const nav = useRef<HTMLElement>(null)
  function choose(i: number) {
    setIndex(i)
    nav.current?.scrollIntoView({block:'start',behavior:'instant'})
  }
  return <div className="orbit-course">
    <button className="orbit-back" type="button" onClick={onBack}><ArrowLeft size={17}/>На главную</button>
    <header className="orbit-header">
      <div><div className="orbit-kicker">Python · Курс с нуля</div><h1>Орбитальная почта</h1></div>
      <span>{count} из {expeditionLessons.length} рейсов пройдено</span>
    </header>
    <nav ref={nav} aria-label="Рейсы орбитальной почты" className="orbit-nav">
      {expeditionLessons.map((lesson,i)=>{
        const done=progress.completed.includes(lesson.id)
        return <button type="button" key={lesson.id} aria-current={index===i?'step':undefined} className={done?'is-passed':''} onClick={()=>choose(i)}>
          <span>{done?<Check size={18}/>:number(i+1)}</span>{lesson.skill}{done&&<span className="visually-hidden">пройдено</span>}
        </button>
      })}
    </nav>
    <Mission key={index} index={index} lesson={expeditionLessons[index]} finished={first<0} onAdvance={()=>choose(next<0?Math.max(0,first):next)} onBack={onBack}/>
  </div>
}
