import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, Code2, Compass, Download, Leaf, Lightbulb, Orbit, RotateCcw, Sparkles, Square, Trophy } from 'lucide-react'
import { pythonChapters, pythonLessons } from '../data/pythonCourse'
import type { PythonLesson } from '../data/pythonCourse'
import { PythonRunner } from '../lib/pythonRunner'
import { hasPassedPythonPractice, PYTHON_PRACTICE_VERSION } from '../lib/pythonCompletion'
import type { PythonResult } from '../lib/pythonRunner'
import { useProgress } from '../state/useProgress'
import { ProgramStage } from '../components/ProgramStage'
import { CodeEditor } from '../components/CodeEditor'
import { BookReading } from '../components/BookReading'
import { VideoCourseSources, VideoLesson } from '../components/VideoLesson'
import { PythonExperiment } from './PythonExperiment'
import { dispatches, ports, voyageState } from '../data/voyage'
import './python-atlas.css'
import './voyage-lesson.css'

interface VoyageLinks {
  campaign?:boolean
  onChart?:(chapter:number)=>void
  onDetective?:(chapter:number)=>void
}
interface PythonViewProps extends VoyageLinks {
  startChapter?: number | null
  startLesson?: number | null
  onAdventure?: () => void
  onExpedition?: () => void
  onPractice?: () => void
  onGreenhouse?: () => void
}

const compactOutline = '(max-width: 960px)'
const chapterArt = ['01', '19', '20', '30', '32', '36']

export function PythonView({ startChapter = null, startLesson = null, onAdventure, onExpedition, onPractice, onGreenhouse, campaign, onChart, onDetective }: PythonViewProps) {
  const { progress }=useProgress()
  const [index,setIndex]=useState(()=>{
    if(startLesson!==null && pythonLessons[startLesson])return startLesson
    if(startChapter!==null && pythonChapters[startChapter])return pythonLessons.findIndex(l=>l.chapter===startChapter)
    return Math.max(0,pythonLessons.findIndex(l=>!progress.completed.includes(l.id)))
  })
  const outline=useRef<HTMLDetailsElement>(null)
  const [extrasOpen,setExtrasOpen]=useState(false)
  const [expanded,setExpanded]=useState(()=>!matchMedia(compactOutline).matches)
  const completed=pythonLessons.filter(l=>progress.completed.includes(l.id)).length
  const lesson=pythonLessons[index]
  useEffect(()=>{
    const media=matchMedia(compactOutline)
    const adjust=()=>setExpanded(!media.matches)
    media.addEventListener('change',adjust)
    return()=>media.removeEventListener('change',adjust)
  },[])
  useEffect(()=>{
    const list=outline.current, current=list?.querySelector<HTMLButtonElement>('[aria-current=step]')
    if(!list || !expanded || !current)return
    const item=current.getBoundingClientRect(), box=list.getBoundingClientRect()
    if(item.top<box.top+50 || item.bottom>box.bottom)list.scrollTop+=item.top-box.top-list.clientHeight/2
  },[index,expanded])
  const select=(i:number)=>{
    setExtrasOpen(false)
    if(matchMedia(compactOutline).matches)setExpanded(false)
    setIndex(i)
    requestAnimationFrame(()=>{
      const workspace=document.getElementById('python-workspace')
      workspace?.focus({preventScroll:true})
      workspace?.scrollIntoView({behavior:'instant',block:'start'})
    })
  }
  return <div className="python-course py-atlas">
    <header className="py-overview">
      <div className="py-title">
        <img alt="" width="90" height="78" src={import.meta.env.BASE_URL+'atlas/'+(campaign?'24':'python')+'.webp'}/>
        <div><h1>{campaign?'Курс на Полярис':'Python с нуля'}</h1><p>{campaign?'Python · Остров '+(lesson.chapter+1)+' · '+ports[lesson.chapter].name:'6 глав · 24 урока · От первой строки до своей программы'}</p></div>
      </div>
      <div className="py-progress">
        <div><span>Пройдено</span><strong>{completed} из {pythonLessons.length}</strong></div>
        <div className="py-track" aria-hidden="true">{pythonLessons.map((l,i)=><i key={l.id} className={progress.completed.includes(l.id)?'finished':i===index?'current':''}/>)}</div>
      </div>
      {campaign?<button type="button" className="py-extras" onClick={()=>onChart?.(lesson.chapter)}><Compass size={18}/>К карте</button>:
      <button className="py-extras" type="button" onClick={()=>setExtrasOpen(open=>!open)} aria-expanded={extrasOpen} aria-controls="py-extra-content">
        <Sparkles size={17} aria-hidden="true"/>Игры и видео<ChevronDown size={16} aria-hidden="true"/>
      </button>}
        <div className="py-bonus-list" id="py-extra-content" hidden={!extrasOpen}>
          <div>
            {onChart&&<button type="button" onClick={()=>onChart(lesson.chapter)}><Compass size={21}/><span><strong>Курс на Полярис</strong>Твои 24 урока в одной истории</span><ArrowRight size={18}/></button>}
            {onAdventure&&<button type="button" onClick={onAdventure}><Compass size={21}/><span><strong>Остров Тихой бухты</strong>Первые четыре темы Python в игре</span><ArrowRight size={18}/></button>}
            {onExpedition&&<button type="button" onClick={onExpedition}><Orbit size={21}/><span><strong>Орбитальная почта</strong>Шесть рейсов от вывода до циклов</span><ArrowRight size={18}/></button>}
            {onPractice&&<button type="button" onClick={onPractice}><Code2 size={21}/><span><strong>Почтовый практикум</strong>Условия, циклы и функции</span><ArrowRight size={18}/></button>}
            {onGreenhouse&&<button type="button" onClick={onGreenhouse}><Leaf size={21}/><span><strong>Умная теплица</strong>Управление поливом и отладка</span><ArrowRight size={18}/></button>}
          </div>
          <VideoCourseSources onSelect={select}/>
        </div>
    </header>
    <div className="python-layout">
      <details className="syllabus" open={expanded} onToggle={event=>setExpanded(event.currentTarget.open)} ref={outline}>
        <summary><BookOpen size={19}/> Программа курса <ChevronDown size={17}/></summary>
        {pythonChapters.map((chapter,c)=><section key={chapter.title}>
          <h2><span>0{c+1}</span>{campaign?ports[c].name:chapter.title}</h2>
          {pythonLessons.map((l,i)=>{
            if(l.chapter!==c)return null
            const complete=progress.completed.includes(l.id)
            return <button type="button" key={l.id} className={[i===index?'active':'',complete?'is-complete':''].filter(Boolean).join(' ')} aria-current={i===index?'step':undefined} onClick={()=>select(i)}>
              <span aria-hidden="true">{complete?<Check size={18}/>:String(i+1).padStart(2,'0')}</span>
              <span>{campaign?dispatches[i].title:l.title.split(': ').at(-1)}</span>
              {complete&&<span className="assist-sr-only"> — урок пройден</span>}
            </button>
          })}
        </section>)}
      </details>
      <div id="python-workspace" className="python-workspace" tabIndex={-1}><PythonLessonView key={lesson.id} campaign={campaign} onChart={onChart} onDetective={onDetective} lesson={lesson} index={index} onPrevious={()=>select(index-1)} onNext={()=>select(Math.min(index+1,23))}/></div>
    </div>
  </div>
}
function PythonLessonView({lesson,index,onPrevious,onNext,campaign,onChart,onDetective}:VoyageLinks & {lesson:PythonLesson;index:number;onPrevious:()=>void;onNext:()=>void}) {
  const {progress,completeMission,saveDraft,recordLearning,storageStatus}=useProgress()
  const [tab,setTab]=useState<'theory'|'quiz'|'code'>('theory')
  const code=progress.drafts[lesson.id]??lesson.starter
  const [stdin,setStdin]=useState(lesson.stdin)
  const [answer,setAnswer]=useState<number|null>(null),[checked,setChecked]=useState(false)
  const [result,setResult]=useState<PythonResult|null>(null),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[error,setError]=useState('')
  const [visual,setVisual]=useState<{result:PythonResult;source:string;demo:boolean}|null>(null),[runId,setRunId]=useState(0)
  const [activeLine,setActiveLine]=useState<number|undefined>()
  const [hint,setHint]=useState(0),[solutionOpen,setSolutionOpen]=useState(false)
  const runner=useRef(new PythonRunner()),alive=useRef(true),busyRef=useRef(false),generation=useRef(0),priorCode=useRef(code)
  const quizDone=progress.completed.includes(lesson.id+'-quiz')
  const done=progress.completed.includes(lesson.id)
  const correct=Boolean(result&&!result.error&&result.tests.length&&result.tests.every(t=>t.passed))
  const voyage=campaign?voyageState(pythonLessons,progress.completed):null
  const port=ports[lesson.chapter],dispatch=dispatches[index]
  const islandDone=voyage?.cleared[lesson.chapter]===4
  const nextPort=voyage?.next?.chapter
  const practiceDone=hasPassedPythonPractice(progress,lesson.id)
  function openStep(next: 'quiz'|'code') {
    setTab(next)
    document.getElementById('tab-'+next)?.focus({preventScroll:true})
    document.getElementById('python-workspace')?.scrollIntoView({behavior:'instant'})
  }
  useEffect(()=>{alive.current=true;const current=runner.current;return()=>{alive.current=false;current.stop()}},[])
  useEffect(()=>{if(practiceDone&&quizDone&&!done)completeMission(lesson.id,lesson.xp)},[practiceDone,quizDone,done,completeMission,lesson.id,lesson.xp])
  // A cloud draft update also invalidates an in-flight run of the previous code.
  useEffect(()=>{if(priorCode.current!==code){priorCode.current=code;generation.current++;runner.current.stop();busyRef.current=false;setBusy(false);setStatus('');setResult(null);setVisual(null);setActiveLine(undefined)}},[code])
  const stop=()=>{generation.current++;runner.current.stop();busyRef.current=false;setBusy(false);setStatus('')}
  const run=async(demo=false,sample=lesson.example)=>{
    if(busyRef.current)return
    const request=++generation.current,source=demo?sample:code
    const isCurrent=()=>alive.current&&generation.current===request
    busyRef.current=true;setBusy(true);setError('');setResult(null);setVisual(null);setActiveLine(undefined);setStatus('Подготавливаем запуск…')
    try{const value=await runner.current.run(source,demo?[]:lesson.checks,stdin,s=>{if(isCurrent())setStatus(s)});if(isCurrent()){
      if(!demo){setResult(value);recordLearning({lesson:lesson.id,version:PYTHON_PRACTICE_VERSION,kind:'attempt',variant:'lesson',passed:!value.error&&value.tests.length>0&&value.tests.every(t=>t.passed),helped:hint>0||solutionOpen})}
      setVisual({result:value,source,demo});setRunId(i=>i+1)
    }}
    catch(e){if(isCurrent())setError((e as Error).message)}
    finally{if(isCurrent()){busyRef.current=false;setBusy(false);setStatus('')}}
  }
  const change=(value:string)=>{stop();priorCode.current=value;saveDraft(lesson.id,value);setResult(null);setVisual(null);setActiveLine(undefined);setError('')}
  const checkAnswer=()=>{setChecked(true);if(answer===lesson.quiz.correct)completeMission(lesson.id+'-quiz',10)}
  const download=()=>{const blob=new Blob([code],{type:'text/x-python;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=lesson.id+'.py';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
  return <>
    <header className="lesson-header">
      <div>
        <div className="py-meta"><span>Глава {lesson.chapter+1}</span><span>Урок {index+1}</span><span>≈ {lesson.minutes} мин</span>{done&&<strong role="status"><Check size={16}/>Пройден</strong>}</div>
        <h2>{campaign?dispatch.title:lesson.title}</h2>
        {campaign?<p className="pl-brief"><strong>{port.crew}</strong> · {dispatch.brief}</p>:<p>{lesson.story}</p>}
      </div>
      <div className="py-chapter-art" aria-hidden="true">
        <img src={import.meta.env.BASE_URL+'atlas/'+(campaign?String(port.art).padStart(2,'0'):chapterArt[lesson.chapter])+'.webp'} alt="" width="144" height="93"/>
      </div>
    </header>
    <div className="lesson-step-tabs" role="tablist" aria-label="Этапы урока">
      {([{id:'theory',label:'Разобраться',icon:BookOpen},{id:'quiz',label:'Проверить себя',icon:Lightbulb},{id:'code',label:'Написать код',icon:Code2}] as const).map((t,i)=>{
        const passed = t.id==='quiz' ? quizDone : t.id==='code' && (practiceDone || done)
        return <button key={t.id} type="button" role="tab" tabIndex={tab===t.id?0:-1}
          onKeyDown={e=>{
            const ids=['theory','quiz','code'] as const
            let next=i
            if(e.key==='ArrowRight')next=(i+1)%3
            else if(e.key==='ArrowLeft')next=(i+2)%3
            else if(e.key==='Home')next=0
            else if(e.key==='End')next=2
            else return
            e.preventDefault()
            setTab(ids[next])
            document.getElementById('tab-'+ids[next])?.focus()
          }}
          aria-selected={tab===t.id} aria-controls={'panel-'+t.id} id={'tab-'+t.id} onClick={()=>setTab(t.id)}>
          <span>0{i+1}</span>{passed?<Check className="py-tab-check" size={17}/>:<t.icon size={17}/>}{t.label}
        </button>
      })}
    </div>
    {tab==='theory'&&<section id="panel-theory" role="tabpanel" aria-labelledby="tab-theory" className="theory-panel">
      <div className="py-reading-layout">
        <div className="theory-copy">
          <h3>{lesson.reading.title}</h3><p>{lesson.reading.explanation}</p>
          <p className="py-goal"><strong>Задача урока</strong>{lesson.task}</p>
        </div>
        <PythonExperiment lesson={lesson}/>
        <div className="py-details">{lesson.theory.slice(1).map((p,i)=><p key={i}>{p}</p>)}</div>
      </div>
      <div className="book-walkthrough">
        <h3>Разберём исходный пример по шагам</h3>
        <ol>{lesson.reading.walkthrough.map(step=><li key={step}>{step}</li>)}</ol>
        <button className="button secondary" type="button" onClick={()=>{openStep('code');void run(true)}}>Посмотреть выполнение примера <ArrowRight size={17}/></button>
      </div>
      <BookReading reading={lesson.reading}/>
      <VideoLesson key={lesson.id} lessonId={lesson.id}/>
      <div className="concept-callout"><BookOpen size={20}/><p>
        {done ? 'Урок пройден. Можешь снова решить задачу или выбрать следующую тему в программе курса.'
          : quizDone ? 'На вопрос ты уже ответил верно. Осталось написать программу и пройти проверки кода.'
          : practiceDone ? 'Код прошёл все проверки. Для зачёта осталось правильно ответить на один вопрос.'
          : <><strong>Что сделает программа и почему?</strong> Объясни своими словами. Для зачёта ответь на вопрос и пройди проверки кода.</>}
      </p></div>
      <button className="button primary" type="button" onClick={()=>openStep(quizDone?'code':'quiz')}>
        {quizDone?'Перейти к практике':'Проверить понимание'} <ArrowRight size={17}/>
      </button>
    </section>}
    {tab==='quiz'&&<section id="panel-quiz" role="tabpanel" aria-labelledby="tab-quiz" className="quiz-panel">
      <span className="reading-label">ПРЕДСКАЖИ РЕЗУЛЬТАТ</span><h3>{lesson.quiz.question}</h3><div className="quiz-options">{lesson.quiz.options.map((o,i)=><label key={o} className={answer===i?'selected':''}><input type="radio" name={lesson.id+'-answer'} checked={answer===i} onChange={()=>{setAnswer(i);setChecked(false)}}/><span>{String.fromCharCode(65+i)}</span>{o}</label>)}</div>
      <button className="button primary" type="button" onClick={checkAnswer} disabled={answer===null}>Проверить ответ</button>
      {checked&&<div className={'quiz-feedback '+(answer===lesson.quiz.correct?'success':'retry')} role="status"><strong>{answer===lesson.quiz.correct?'Верно. Идём дальше!':'Давай разберёмся.'}</strong><p>{lesson.quiz.explanation}</p>{answer!==lesson.quiz.correct&&<p>Вернись к теории или попробуй ещё раз. За ошибку ничего не снимается.</p>}</div>}
      {quizDone&&<button className="button secondary" type="button" onClick={()=>openStep('code')}>Перейти к практике <ArrowRight size={17}/></button>}
    </section>}
    {tab==='code'&&<section id="panel-code" role="tabpanel" aria-labelledby="tab-code" className="practice-panel">
      <div className="practice-task"><span className="reading-label">ТВОЯ МИССИЯ</span><p>{lesson.task}</p></div>
      <details className="lesson-acceptance"><summary>Что проверяется в твоём решении</summary><ul>{lesson.checks.map(c=><li key={c.label}>{c.label}</li>)}</ul></details>
      <div className="python-lab-grid"><div><CodeEditor activeLine={visual?.demo?undefined:activeLine} value={code} fileName={'lesson_'+(index+1)+'.py'} onChange={change} onRun={()=>void run()} onReset={()=>change(lesson.starter)}/>
        <div className="python-run-tools"><label>Ввод для input()<textarea aria-label="Ввод для Python" value={stdin} maxLength={10000} onChange={e=>{stop();setStdin(e.target.value);setResult(null);setVisual(null);setActiveLine(undefined)}} rows={2} placeholder="Один ответ на строку"/></label><button type="button" className="button secondary" onClick={download}><Download size={15}/>Скачать .py</button></div>
        {busy&&<div className="python-loading" role="status"><i/>{status}<button type="button" onClick={()=>{stop();setStatus('');setError('Выполнение остановлено. Код сохранён — можно запустить снова.')}}><Square size={14}/> Остановить</button></div>}
        {error&&<div className="python-error" role="alert">{error}</div>}
        <div className="python-console" aria-live="polite"><div>КОНСОЛЬ PYTHON <span>{result?'Запуск завершён':'Здесь появится результат'}</span></div><pre>{result?.output||'›'}</pre>{result?.error&&<p role="alert">{result.error}</p>}</div>
      </div><div className="lesson-world"><ProgramStage key={runId} result={visual?.result??null} source={visual?.source??code} demo={visual?.demo??false} busy={busy} onDemo={()=>void run(true)} onCounter={()=>void run(true,'coins = 5\nfor i in range(3):\n    coins += 2\nprint(coins)')} onStep={setActiveLine}/>{Boolean(result?.variables.length)&&<details className="final-memory"><summary>Все значения в конце программы</summary><dl className="variable-list" aria-label="Значения переменных">{result!.variables.map(v=><div key={v.name}><dt><code>{v.name}</code><small>{v.type}</small></dt><dd><code>{v.value}</code></dd></div>)}</dl></details>}{result&&<div className="python-checks">{result.tests.map(t=><p key={t.label} className={t.passed?'passed':''}>{t.passed?<Check size={16}/>:<RotateCcw size={16}/>} {t.label}</p>)}</div>}</div></div>
      <div className="lesson-help"><button type="button" onClick={()=>setHint(h=>Math.min(h+1,lesson.hints.length))}><Lightbulb size={17}/>Подсказка {hint}/{lesson.hints.length}</button><button type="button" onClick={()=>setSolutionOpen(v=>!v)}>{solutionOpen?'Скрыть разбор':'Разобрать решение'}</button></div>
      {hint>0&&<p className="lesson-hint">{lesson.hints[hint-1]}</p>}
      {solutionOpen&&<details className="solution-panel" open><summary>Пример решения: прочитай, затем напиши самостоятельно</summary><pre>{lesson.solution}</pre><p>Сравни каждую строку с целью задания. Измени данные и предскажи, как изменится результат.</p></details>}
      <div className="lesson-finish" role="status">{done?<p><Trophy size={20}/>Урок пройден · {lesson.xp} XP получено. Можно переходить дальше.</p>:<p>{practiceDone||correct?'Практика зачтена и сохранена. Осталось правильно ответить на вопрос во вкладке «Проверить себя».':quizDone?'Вопрос пройден. Запусти своё решение: после успешных проверок урок зачтётся автоматически.':'Ответь на вопрос и пройди проверки кода — урок зачтётся автоматически.'}</p>}</div>
    </section>}
    {campaign&&done&&<section className="pl-dispatch" aria-label="Ответ экипажа">
      <div role="status">
        <img alt="" src={import.meta.env.BASE_URL+'atlas/'+String(port.art).padStart(2,'0')+'.webp'}/>
        <div><strong><Check size={18}/>{port.crew} · {islandDone?'Получено · '+port.item:'Ответ экипажа'}</strong>
          <p>{dispatch.result} {islandDone&&port.after}</p>
        </div>
      </div>
      <div>
        <button type="button" onClick={()=>onChart?.(lesson.chapter)}><Compass size={17}/>{voyage?.finished?'Финал путешествия':'Карта островов'}</button>
        {islandDone&&<button type="button" onClick={()=>onDetective?.(lesson.chapter)}>Детектив кода <ArrowRight size={16}/></button>}
        {islandDone&&nextPort!==undefined&&<button type="button" onClick={()=>onChart?.(nextPort)}>Дальше · {ports[nextPort].name} <ArrowRight size={16}/></button>}
      </div>
    </section>}
    <footer className="lesson-navigation"><button className="lesson-nav-button" type="button" onClick={onPrevious} disabled={index===0}><ArrowLeft size={18}/><span>Назад</span></button><small>{done?'✓ Урок пройден · ':''}{storageStatus}</small>{index<23?<button className="lesson-nav-button" type="button" onClick={onNext}><span>Следующий урок</span><ArrowRight size={18}/></button>:<span>Финал курса <Trophy size={17}/></span>}</footer>
    {done&&index===23&&!campaign&&<div className="course-certificate"><Trophy size={32}/><h3>Твой первый проект работает.</h3><p>Продолжай развивать диспетчер: добавь сохранение в файл, меню команд и проверки. Код можно скачать во вкладке практики.</p></div>}
  </>
}
