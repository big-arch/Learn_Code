import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, Check, CircleAlert, CircleCheck, FileCode2,
  Lightbulb, LockKeyhole, Package, PencilLine, Play, Rocket, RotateCcw, ScanSearch, Square, Star, Zap,
} from 'lucide-react'
import { AssistedCodeInput } from '../components/AssistedCodeInput'
import { detectiveChecks, investigations } from '../data/detectiveCases'
import { saveSolvedCase, solvedCases } from '../lib/detectiveStorage'
import { PythonRunner } from '../lib/pythonRunner'
import { pythonHelp } from '../lib/mechanisms'
import type { PythonResult } from '../lib/pythonRunner'
import './code-detective.css'

const number = (n:number) => String(n).padStart(2,'0')
type Evidence = { input: number; output: string }
type Report = { output:string; error:string; failed:string[]; passed:boolean }

interface DetectiveProps { initialCase:number; onClose:(index:number)=>void }

export function CodeDetective({ initialCase, onClose }: DetectiveProps) {
  const [index,setIndex] = useState(investigations[initialCase] ? initialCase : 0)
  const [solved,setSolved] = useState(solvedCases)
  const heading = useRef<HTMLHeadingElement>(null)
  const select = (i:number) => {
    setIndex(i)
    heading.current?.focus({preventScroll:true})
    heading.current?.scrollIntoView({block:'start',behavior:'instant'})
  }

  return <section className="detective" aria-label="Детектив кода">
    <header className="dt-head">
      <div>
        <button type="button" className="dt-back" onClick={()=>onClose(index)}><ArrowLeft size={18}/>К карте</button>
        <h1 tabIndex={-1} ref={heading}>Детектив кода</h1>
      </div>
      <nav aria-label="Дела">
        <span>Раскрыто {solved.length} из {investigations.length}</span>
        <div>{investigations.map((task,i) => {
          const done = solved.includes(i)
          return <button key={i} type="button" title={task.title}
            aria-label={`Дело ${i+1}. ${task.title}${done ? '. Раскрыто' : ''}`}
            aria-current={i===index ? 'step' : undefined}
            className={done ? 'dt-done' : ''} onClick={()=>i!==index && select(i)}>
            {done ? <Check size={19}/> : number(i+1)}
          </button>
        })}</div>
      </nav>
    </header>
    <CaseFile key={index} index={index} onClose={()=>onClose(index)} onNext={()=>select(index+1)}
      onSolved={()=> {
        const stored = saveSolvedCase(index)
        setSolved(items=>[...new Set([...items,...solvedCases(),index])])
        return stored
      }}/>
  </section>
}

interface CaseProps { index:number; onClose:()=>void; onNext:()=>void; onSolved:()=>boolean }

function CaseFile({index,onClose,onNext,onSolved}: CaseProps) {
  const task = investigations[index]
  const [sample,setSample] = useState(task.start)
  const [code,setCode] = useState(task.source)
  const [evidence,setEvidence] = useState<Evidence|null>(null)
  const [report,setReport] = useState<Report|null>(null)
  const [notice,setNotice] = useState('')
  const [status,setStatus] = useState('')
  const [hint,setHint] = useState(false)
  const [localSave,setLocalSave] = useState(true)
  const run = useRef<PythonRunner|null>(null)
  const work = useRef<HTMLDivElement>(null)
  const result = useRef<HTMLDivElement>(null)
  const solved = !!report?.passed
  const editing = !!evidence && !solved
  const expected = task.expected(sample)
  const shown = report?.error ? 'Ошибка' : report ? (report.output.slice(0,80) || 'Нет вывода') : evidence?.output
  const busy = Boolean(status)

  useEffect(()=>()=>{run.current?.stop();run.current=null},[])
  const reveal = (section: 'work'|'result') => requestAnimationFrame(()=>{
    const target = section==='work' ? work.current : result.current
    if (target && (target.getBoundingClientRect().bottom > innerHeight || target.getBoundingClientRect().top < 80))
      target.scrollIntoView({block:'nearest',behavior:'instant'})
  })

  const attempt = async () => {
    if (run.current || solved) return
    const runner = new PythonRunner()
    run.current = runner
    setReport(null); setNotice(''); setStatus('Подготовка Python…')
    const checks = editing ? detectiveChecks(task, sample) : []
    try {
      const answer = await runner.run(editing ? code : task.source, checks, String(sample),setStatus)
      if (run.current!==runner) return
      const output = answer.output.replace(/\n$/, '')
      if (!editing) {
        if (answer.error) { setNotice(answer.error); return }
        if (output!==expected) {
          setEvidence({input:sample,output}); setHint(false); reveal('work')
        } else {
          setReport({output,error:'',passed:false,failed:[]}); reveal('result')
        }
      } else {
        const verdict = checkReport(answer, output, expected, checks.length)
        setReport(verdict)
        if (verdict.passed) {
          setLocalSave(onSolved()); setHint(false)
        }
        reveal('result')
      }
    } catch(error) {
      if (run.current===runner) setNotice(error instanceof Error ? error.message : 'Не удалось выполнить программу. Повтори запуск.')
    } finally {
      if (run.current===runner) { run.current = null; setStatus('') }
    }
  }
  const update = (text:string) => {setCode(text);setReport(null);setNotice('')}
  const stop = () => run.current?.stop('Проверка остановлена. Можешь повторить запуск.')
  const reset = () => {
    update(task.source)
    if (solved) { setSample(task.start);setEvidence(null);setHint(false) }
  }

  return <div className="dt-layout">
    <div className="dt-brief">
      <div className="dt-image">
        <img alt="" src={import.meta.env.BASE_URL+task.image+'.webp'}/>
        <span><ScanSearch size={19}/>Дело {number(index+1)} · {task.location}</span>
        <h2>{task.title}</h2>
      </div>
      <div className="dt-info">
        <p>{task.briefing}</p>
        {!evidence ? <>
          <fieldset disabled={busy}>
            <legend>{task.input}</legend>
            <div className="dt-samples">{task.samples.map(n=><button type="button" key={n}
              aria-pressed={sample===n} onClick={()=>{setSample(n);setReport(null);setNotice('')}}>{n}</button>)}</div>
          </fieldset>
          <p className="dt-small">Выбери число и запусти тест. Найди вход, на котором ответ программы отличается от ожидаемого.</p>
          {busy ? <StopButton onClick={stop}/> :
            <button type="button" className="dt-main" onClick={attempt}><Play size={17} fill="currentColor"/>Запустить тест</button>}
        </> : <div className="dt-evidence" data-fixed={solved}>
          <strong>{solved ? <><CircleCheck size={20}/>Сбой устранён</> : <><ScanSearch size={20}/>Сбой обнаружен</>}</strong>
          <p>{task.input} · <b>{evidence.input}</b></p>
          <p>{solved ? <>Было <code>{evidence.output}</code>, стало <code>{expected}</code></> :
            <>Программа выдала <code>{evidence.output}</code> вместо <code>{expected}</code></>}</p>
        </div>}
        {!solved && <div className="dt-hint">
          <button type="button" aria-expanded={hint} onClick={()=>setHint(v=>!v)}><Lightbulb size={18}/>{hint?'Скрыть подсказку':'Нужна подсказка?'}</button>
          {hint && <p>{editing?task.hint:task.clue}</p>}
        </div>}
      </div>
    </div>

    <div className="dt-work" ref={work}>
      <div className="dt-step">
        <span>{solved ? <CircleCheck size={23}/> : editing ? <PencilLine size={21}/> : <ScanSearch size={22}/> }
          {solved ? 'Дело раскрыто' : editing ? 'Исправь программу' : 'Найди сбой'}</span>
        <span>{task.skill}</span>
      </div>
      <div className="dt-editor">
        <div className="dt-tools">
          <span><FileCode2 size={18}/>case_{number(index+1)}.py</span>
          {editing ? <button type="button" onClick={reset} disabled={busy} title="Вернуть исходный код"><RotateCcw size={16}/>Сбросить код</button>
            : <span>{solved ? <><Check size={16}/>Проверено</> : <><LockKeyhole size={15}/>Для чтения</>}</span>}
        </div>
        {editing ? <AssistedCodeInput label="Исправленный код" value={code} onChange={update} onRun={attempt} autoGrow language="python" readOnly={busy}/>
          : <Source code={solved ? code : task.source}/>}
        {editing && <div className="dt-actions">
          <span>Вход · {sample}</span>
          {busy ? <StopButton onClick={stop}/> :
            <button type="button" className="dt-main" onClick={attempt}><Play size={17} fill="currentColor"/>Проверить правку</button>}
        </div>}
      </div>
      <div className="dt-result" role="status" ref={result}>
        <div className="dt-outputs">
          <div><span>Ожидается</span><strong>{expected}</strong>
            <Reading index={index} value={expected}/></div>
          <div data-tone={solved ? 'ok' : report?.error || (editing && report?.output!==expected) ? 'miss' : ''}>
            <span>{editing && !report ? 'До правки' : 'Результат'}</span>
            <strong>{shown??'?'}</strong>
            <Reading index={index} value={shown}/>
          </div>
        </div>
        {busy ? <p className="dt-running">{status}</p> : notice ? <p className="dt-error">{notice}</p> :
          solved ? <div className="dt-success">
            <strong><CircleCheck size={21}/>Все проверки пройдены</strong>
            <p>{task.conclusion}</p>
            <p className="dt-small">{localSave?'Результат сохранён в этом браузере.':'Браузер запретил сохранение. Отметка останется до выхода из игры.'}</p>
            <div>
              {index < investigations.length-1 ? <button type="button" className="dt-main" onClick={onNext}>Следующее дело<ArrowRight size={18}/></button>
                : <button type="button" className="dt-main" onClick={onClose}>К карте<ArrowRight size={18}/></button>}
              <button type="button" className="dt-replay" onClick={reset}><RotateCcw size={16}/>Пройти снова</button>
            </div>
          </div> :
          editing && report ? <div className="dt-error">
            <strong><CircleAlert size={19}/>{report.error?'Python остановился':'Проверь ещё раз'}</strong>
            {report.error ? <p>{advice(report.error)}<br/><code>{report.error}</code></p> : <p>Нужны такие результаты для входных данных<br/>{report.failed.join(' · ')}</p>}
          </div> : editing ? <p>Исправь код и нажми «Проверить правку». Программа должна верно работать на всех шести входах.</p>
            : report ? <p>Здесь всё сходится. Попробуй другое число.</p>
              : <p>Когда обнаружишь расхождение, сможешь отредактировать код.</p>}
      </div>
    </div>
  </div>
}

function advice(error:string) {
  if (/^(Name|Syntax|Type|Value)Error/.test(error)) return pythonHelp(error)
  if (/^(Indentation|Tab)Error/.test(error)) return 'Проверь отступы. Вложенный блок обычно сдвигают на четыре пробела вправо.'
  if (error.startsWith('EOFError')) return 'У тебя есть одно входное число. Прочитай его один раз с помощью input().'
  return 'Проверь строку, на которой программа остановилась.'
}

function Reading({index,value}:{index:number; value?:string}) {
  // Decorative readouts always mirror the text result, including the unknown state before running.
  if (index===4 || index===5) {
    const readings = value?.split(' ')??[]
    const max = index===4 ? 100 : 10
    return <div className="dt-bars" aria-hidden="true">
      {Array.from({length:index===4 ? 1 : 2},(_,i)=>{
        const n = Number(readings[i])
        const width = Number.isFinite(n) && n>=0 && n<=max ? n*100/max : 0
        return <div key={i}>{index===5 && <Rocket size={17}/>}<i><b style={{width:width+'%'}}/></i></div>
      })}
    </div>
  }
  const Icon = [Lightbulb, Star, Zap, Package][index]
  const total = [12,5,15,5][index]
  const filled = index===1 ? (value==='Открыт' ? total : 0) : Number(value)
  return <div className="dt-symbols" data-count={total} aria-hidden="true">
    {Array.from({length:total},(_,i)=><Icon key={i} size={19}
      className={Number.isInteger(filled) && filled<=total && i<filled?'dt-lit':''} style={{animationDelay:i*32+'ms'}}/>)}
  </div>
}

function StopButton({onClick}:{onClick:()=>void}) {
  return <button type="button" className="dt-main" onClick={onClick}><Square size={15} fill="currentColor"/>Остановить</button>
}

function checkReport(answer:PythonResult, output:string, expected:string, total:number): Report {
  const failed = answer.tests.filter(test=>!test.passed).map(test=>test.label)
  return { output, error:answer.error, failed, passed: !answer.error && output===expected && answer.tests.length===total && failed.length===0 }
}

function Source({code}:{code:string}) {
  // The supplied short starter files are formatted as ordinary text nodes.
  return <pre className="dt-source"><code>{code.split(/(#[^\n]*|"[^"\n]*"|\b(?:class|def|for|in|if|else|return|print|int|input|range|len|min|\d+)\b)/g)
    .map((part,i)=> i%2 ? <span key={i} className={/^["#0-9]/.test(part)?'dt-value':'dt-fn'}>{part}</span> : part)}</code></pre>
}
