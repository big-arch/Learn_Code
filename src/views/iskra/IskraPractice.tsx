import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, ArrowUp, BookOpen, Bug, Check, CheckCircle2, ChevronLeft, ChevronRight, Circle,
  CircleAlert, CodeXml, Flag, GraduationCap, Lightbulb, ListChecks, ListTree, MapPin, MessageCircle,
  Pause, PenLine, Play, RotateCcw, Sparkles, Trophy, X, Zap,
} from 'lucide-react'
import { useProgress } from '../../state/useProgress'
import { CodeEditor } from '../../components/CodeEditor'
import { SparkWorkshop } from '../../components/SparkWorkshop'
import { countIskra, suggestIskra } from '../../data/iskraRoute'
import { ports } from '../../data/voyage'
import { pythonLessons } from '../../data/pythonCourse'
import { PythonRunner } from '../../lib/pythonRunner'
import type { PythonResult } from '../../lib/pythonRunner'
import { simulate } from '../../lib/simulator'
import { answerQuestion } from './tutor'
import { topics } from './tutorTopics'
import Iskra from './Iskra'
import { challenges, feedback, following, solved } from './challenges'
import type { Mission } from './challenges'
import './practice.css'

type Choose=(index:number)=>void
type Props={startLesson?:number; onLesson:Choose; onPractice:()=>void}
const asset=import.meta.env.BASE_URL
const pad=(n:number)=>String(n).padStart(2,'0')
const scenes=[2,25,8,24,13,32,31,19,23,17,11,20,24,4,30,22,9,18,28,6,32,25,17,36]
const sceneFor=(index:number)=>asset+'atlas/'+pad(scenes[Math.floor(index/2)])+'.webp'
const size=challenges.length
const doneLabel=(task:Mission)=>task.extra?'Сложнее':'Основная'
const intro:Record<Mission['kind'],string>={
  'С нуля':'Здесь ты пишешь программу с чистого листа. Введи код в редактор и запусти его. Я проверю, что получилось.',
  'Исправь':'В программе есть ошибка. Запусти её, сравни вывод с целью и исправь код. Подскажу, если застрянешь.',
  'Дополни':'Я оставила исходные данные. Допиши недостающие команды и нажми «Запустить код».',
}
const parts=(s:string)=>s.split(/(\b[a-zA-Z_]\w*(?:\(\))?\b)/).map((v,i)=>i%2?<code key={i}>{v}</code>:v)

function Directory({index,onChoose,close}:{index:number;onChoose:Choose;close:()=>void}){
  const {progress}=useProgress()
  const dialog=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const el=dialog.current!
    el.showModal()
    const active=el.querySelector<HTMLElement>('[aria-current=step]')
    active?.scrollIntoView({block:'nearest'})
    active?.focus({preventScroll:true})
    return ()=>el.close()
  },[])
  return <dialog className="ip-directory" ref={dialog} aria-labelledby="ip-dir-title"
    onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===dialog.current)close()}}>
    <div>
      <div className="ip-dir-title">
        <div><h2 id="ip-dir-title">Все задачи</h2><p>24 темы, по две задачи в каждой. Начни с любой.</p></div>
        <button type="button" className="ip-square" onClick={close} aria-label="Закрыть список"><X/></button>
      </div>
      <div className="ip-chapters">
      {ports.map((p,chapter)=><section key={p.name}>
        <h3><img src={sceneFor(8*chapter)} alt=""/>{p.name}</h3>
        {challenges.slice(8*chapter,8*chapter+8).map((c,i)=>{
          const current=index===8*chapter+i
          const done=progress.completed.includes(c.id)
          const draft=!done&&!!progress.drafts[c.id]?.trim()
          return <button type="button" key={c.id} aria-current={current?'step':undefined} data-solved={done}
            className="ip-choice" onClick={()=>onChoose(8*chapter+i)}>
            <span>{pad(c.lesson)}{c.extra?'Б':'А'}</span>
            <span>{c.title}<small>{c.skill}{draft?' · Черновик':''}{done?' · Решено':''}</small></span>
            {done?<CheckCircle2/>:draft?<PenLine/>:current?<ArrowRight/>:<Circle/>}
          </button>
        })}
      </section>)}
      </div>
    </div>
  </dialog>
}

export default function IskraPractice({startLesson,onLesson,onPractice}:Props){
  const {progress}=useProgress()
  const [index,select]=useState(()=>suggestIskra(progress.completed,progress.drafts,startLesson))
  const [showList,toggleList]=useState(false)
  const [guided,toggle]=useState(false)
  const [paused,pause]=useState(false)
  const done=countIskra(progress.completed)
  const open=(next:number)=>{
    toggleList(false)
    toggle(false)
    select(next)
    requestAnimationFrame(()=>{
      window.scrollTo({top:0,behavior:'instant'})
      document.getElementById('ip-title')?.focus({preventScroll:true})
    })
  }
  return <div className="iskra-practice">
    <div className="ip-bar">
      <div className="ip-brand"><img src={asset+'iskra.svg'} width={38} height={38} alt=""/>Искра</div>
      <div className="ip-switch" role="group" aria-label="Режим Искры">
        <button type="button" aria-pressed={!guided} onClick={()=>{if(guided)open(index)}}><CodeXml/>Писать код</button>
        <button type="button" aria-pressed={guided} onClick={()=>toggle(true)}><Bug/>Разборы · 3</button>
      </div>
      <div className="ip-count"><span><Flag/>{done} из {size}</span><progress max={size} value={done} aria-label="Решено задач"/></div>
      <button type="button" className="ip-outline ip-list" aria-haspopup="dialog" onClick={()=>toggleList(true)}><ListTree/>Все задачи</button>
    </div>
    {guided?<Iskra onPractice={onPractice} onWrite={()=>open(suggestIskra(progress.completed,progress.drafts))}/>:<Exercise key={index} index={index} choose={open} onLesson={onLesson}
      paused={paused} pause={pause} showList={()=>toggleList(true)} allDone={done===size}/>}
    {showList&&<Directory index={index} onChoose={open} close={()=>toggleList(false)}/>}
  </div>
}

interface Session {
  result:PythonResult
  earned:boolean
}
function diagnose(task:Mission,result:PythonResult,completed:string[]){
  if(result.error.startsWith('EOFError'))return task.stdin?
    'Ввод уже задан над редактором. Каждый input() читает одну строку. Проверь, нет ли лишнего вызова.':
    'У этой задачи нет ввода через input(). Используй значения из условия или заготовки.'
  if(result.error){
    const advice=answerQuestion(result.error,pythonLessons,completed,task.lesson)
    return advice.lesson?advice.text:task.hints[0]
  }
  return feedback(task,result)
}
function useRun(task:Mission,code:string){
  const {completeMission}=useProgress()
  const runner=useRef<PythonRunner|null>(null)
  const [attempt,update]=useState<{code:string;status?:string;warning?:string;record?:Session}>()
  // A draft change (including one from cloud sync) invalidates the in-flight run.
  useLayoutEffect(()=>()=>{runner.current?.stop();runner.current=null},[code])
  const stop=()=>{
    runner.current?.stop()
    runner.current=null
    update({code,warning:'Запуск остановлен. Исправь код и попробуй снова.'})
  }
  const run=async()=>{
    if(runner.current)return
    if(!code.split('\n').some(row=>row.trim()&&!row.trim().startsWith('#'))){
      update({code,warning:'Напиши первую команду в редакторе. Если не знаешь, с чего начать, открой подсказку.'})
      return
    }
    const current=new PythonRunner()
    runner.current=current
    update({code,status:'Загружаю Python…'})
    try{
      const result=await current.run(code,task.rules,task.stdin??'',s=>{if(runner.current===current)update({code,status:s})})
      if(runner.current!==current)return
      const earned=solved(task,result)&&completeMission(task.id,task.xp)
      update({code,record:{result,earned}})
    }catch(e){
      if(runner.current===current)update({code,warning:e instanceof Error?e.message:'Не удалось запустить Python. Повтори попытку.'})
    }finally{
      if(runner.current===current)runner.current=null
    }
  }
  const active=attempt?.code===code?attempt:undefined
  return {status:active?.status,record:active?.record,warning:active?.warning,run,stop,clear:()=>update(undefined)}
}
type Pane='coach'|'tests'|'trace'
function Exercise({index,choose,onLesson,paused,pause,showList,allDone}:{
  index:number;choose:Choose;onLesson:Choose;paused:boolean;pause:(quiet:boolean)=>void;showList:()=>void;allDone:boolean
}){
  const {progress,saveDraft,storageStatus}=useProgress()
  const task=challenges[index]
  const code=progress.drafts[task.id]??task.starter
  const previous=progress.completed.includes(task.id)
  const chapter=Math.floor(index/8)
  const {status,record,warning,run,stop,clear}=useRun(task,code)
  const result=record?.result
  const correct=result&&solved(task,result)
  const reason=result?diagnose(task,result,progress.completed):''
  const {another,alternate}=following(index,progress.completed)
  const [pane,view]=useState<Pane>('coach')
  const [cursor,seek]=useState(0)
  const frame=simulate(result??null,code,cursor)
  const [help,hint]=useState(0)
  const [reply,answer]=useState('')
  const [question,type]=useState('')
  const [undo,keep]=useState<string>()
  const [reduced,reduce]=useState(()=>matchMedia('(prefers-reduced-motion:reduce)').matches)
  const motion=!paused&&!reduced&&progress.motion
  const desk=useRef<HTMLDivElement>(null)
  const panel=useRef<HTMLDivElement>(null)
  const consoleRef=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion:reduce)')
    const update=()=>reduce(media.matches)
    media.addEventListener('change',update)
    return ()=>media.removeEventListener('change',update)
  },[])
  useLayoutEffect(()=>{
    if(!record&&!warning)return
    const showReward=correct&&matchMedia('(max-width:850px)').matches
    consoleRef.current?.scrollIntoView({block:showReward?'start':'nearest',behavior:'instant'})
  },[record,warning,correct])
  const move=(el:HTMLElement|null)=>{
    el?.scrollIntoView({block:'nearest',behavior:'instant'})
    el?.focus({preventScroll:true})
  }
  const toEditor=()=>move(desk.current?.querySelector('textarea')??null)
  const showTrace=(step:number)=>{
    seek(step)
    view('trace')
    requestAnimationFrame(()=>{
      if(matchMedia('(max-width:850px)').matches){
        panel.current?.parentElement?.scrollIntoView({block:'start',behavior:'instant'})
        panel.current?.focus({preventScroll:true})
      }else move(panel.current)
    })
  }
  const edit=(value:string)=>{
    if(value===code)return
    clear()
    keep(undefined)
    view('coach')
    seek(0)
    answer('')
    saveDraft(task.id,value)
  }
  const reset=()=>{
    if(code!==task.starter){edit(task.starter);keep(code)}
    toEditor()
  }
  const execute=()=>{
    if(status)return
    view('coach')
    seek(0)
    answer('')
    void run()
  }
  const askHint=()=>{
    view('coach')
    const count=help===3?1:help+1
    hint(count)
    answer(task.hints[count-1])
  }
  const ask=()=>{
    const query=question.trim()
    if(!query)return
    type('')
    const lower=query.toLowerCase()
    if(/подска|помоги|начать|что делать|нам[её]к|решени|напиши|ответ|дальше/.test(lower)){
      askHint()
      return
    }
    const line=Number(query.match(/строк[ауие]?\s*(\d+)/i)?.[1])
    if(line){
      const step=result?.trace.findIndex(s=>s.line===line)??-1
      if(step>=0)showTrace(step)
      else answer(result?'Эта строка не выполнялась или не попала в запись. Проверь условия и отступы.':'Сначала запусти программу, потом я покажу, что сделала эта строка.')
      return
    }
    if(/ошиб|проверь|не работает|что не так|не так|неверно/.test(lower)||result&&/почему/.test(lower)){
      answer(correct?topics[task.lesson-1].explanation:reason||warning||'Запусти свой код в редакторе. Тогда я смогу сверить вывод, увидеть ошибки и разобрать выполненные строки.')
      return
    }
    const advice=answerQuestion(query,pythonLessons,progress.completed,task.lesson)
    answer(advice.source?'Вставь программу в редактор и запусти её. Так я смогу проверить все условия задачи.':
      advice.link||advice.quiz?'Могу объяснить тему, дать подсказку или разобрать ошибку после запуска. Для выбора задания открой «Все задачи».':advice.text)
  }
  const isDebug=pane==='trace'&&frame.count>0
  const sleeping=index===0&&!correct&&(!previous||code===task.starter||!!result)
  const label=status?'Выполняю…':sleeping?'Спит':correct?'Готово':result?'Есть ошибка':'На связи'
  const canMove=frame.count>0
  const stepLine=isDebug?frame.line:result?.error?Number(result.error.match(/строка (\d+)/)?.[1])||undefined:undefined
  const primary=index-index%2
  const explain=previous&&!result&&code!==task.starter?'Задачу ты уже решил. Можешь проверить свой черновик, начать заново или выбрать новую задачу.':intro[task.kind]
  const traceButton=<button className="ip-link" type="button" onClick={()=>showTrace(0)}><ListChecks/>По шагам</button>
  return <div className="ip-board" data-quiet={!motion}>
    <section className="ip-desk" aria-label="Задание и программа" ref={desk}>
      <div className="ip-landscape">
        <img src={sceneFor(index)} alt=""/>
        <div className="ip-scene-title">
          <div><MapPin size={16}/>{ports[chapter].name} <span>·</span> Тема {pad(task.lesson)}</div>
          <h1 id="ip-title" tabIndex={-1}>{task.title}</h1>
          <div className="ip-kicker"><span>{task.skill}</span><span>·</span>{task.kind}
            {previous?<b><Check size={16}/>Решено</b>:<strong><Zap size={16}/>+{task.xp} XP</strong>}
          </div>
        </div>
      </div>
      <div className="ip-detail">
        <div className="ip-lanes">
          <div role="group" aria-label="Сложность">
            {[primary,primary+1].map(i=><button key={i} type="button" aria-pressed={i===index} onClick={()=>choose(i)}>
              {progress.completed.includes(challenges[i].id)&&<CheckCircle2/>}
              {doneLabel(challenges[i])}
            </button>)}
          </div>
          <button type="button" className="ip-link" onClick={()=>onLesson(task.lesson-1)}><BookOpen/>Урок {task.lesson}</button>
        </div>
        <p className="ip-goal">{parts(task.goal)}</p>
        <div className="ip-spec">
          {task.stdin&&<div><span>Ввод для input()</span><pre>{task.stdin}</pre></div>}
          <div><span>Нужный вывод</span><pre>{task.target}</pre></div>
        </div>
        <CodeEditor value={code} fileName={'iskra_'+pad(task.lesson)+(task.extra?'b':'a')+'.py'} activeLine={stepLine} onChange={edit}
          onRun={execute} onReset={reset} busy={!!status} onStop={stop} placeholder="Пиши код здесь…"/>
        {undo!==undefined&&<div className="ip-undo">Код сброшен <button type="button" className="ip-link" onClick={()=>{edit(undo);toEditor()}}>Отменить</button></div>}
        <div className="ip-readout" ref={consoleRef} aria-live="polite" data-state={status?'busy':warning||result&&!correct?'retry':correct?'win':'ready'}>
          {status?<span className="ip-status"><i/>{status}</span>:warning?<p><CircleAlert/>{warning}</p>:result?<>
            <div className="ip-check-heading">
              <strong>{correct?<CheckCircle2/>:<CircleAlert/>}{correct?record.earned?'Решено! +'+task.xp+' XP':'Верно, задача уже зачтена':result.error?'Ошибка Python':result.tests[0]?.passed?'Вывод верный, есть ещё условие':'Вывод отличается'}</strong>
              {canMove&&traceButton}
            </div>
            {result.output&&<div className="ip-actual"><span>Твой вывод</span><pre>{result.output.trimEnd()||'Пустая строка'}</pre></div>}
            {!result.output&&!result.error&&<small>В консоли нет вывода</small>}
            {result.error&&<pre className="ip-error">{result.error}</pre>}
            <p>{reason}</p>
            {correct?<div className="ip-actions">
              {another!==null?<button type="button" className="ip-primary" onClick={()=>choose(another)}>Следующая задача<ArrowRight/></button>
                :<button type="button" className="ip-primary" onClick={showList}><Trophy/>Все 48 задач решены</button>}
              {alternate!==null&&<button type="button" className="ip-link" onClick={()=>choose(alternate)}>{task.extra?'К основной задаче':'Попробовать сложнее'}<ChevronRight/></button>}
            </div>:<div className="ip-actions">
              <button type="button" className="ip-link" onClick={toEditor}><PenLine/>Исправить код</button>
              {!result.error&&<button type="button" className="ip-link" onClick={()=>{view('tests');requestAnimationFrame(()=>move(panel.current))}}>Все проверки<ArrowRight/></button>}
            </div>}
          </>:previous?<div className="ip-replay">
            <span className="ip-quiet">Задача уже зачтена. Баллы сохранятся.</span>
            {code!==task.starter&&<button type="button" className="ip-link" onClick={reset}><RotateCcw/>Решить заново</button>}
            {another!==null&&<button type="button" className="ip-link" onClick={()=>choose(another)}>К новой задаче<ArrowRight/></button>}
          </div>:<span className="ip-quiet">Запусти код, чтобы увидеть свой результат.</span>}
        </div>
        <div className="ip-mobile">
          <button className="ip-outline" type="button" onClick={()=>{view('coach');requestAnimationFrame(()=>move(panel.current))}}><MessageCircle/>Спросить Искру</button>
        </div>
      </div>
    </section>
    <section className="ip-partner" aria-label="Помощь Искры">
      <div className="ip-visual" data-sleeping={sleeping}>
        <SparkWorkshop staticPose state={{
          sleeping,
          station:isDebug?frame.station:'memory',signal:isDebug?frame.signal:correct?'complete':result?'error':status?'active':'waiting',
          stepIndex:isDebug?frame.index:0,motion,playing:!!status,marker:isDebug?frame.marker:null,
          coins:isDebug?frame.coins:undefined,restingCoins:isDebug?frame.restingCoins:undefined,
        }}/>
        {!isDebug&&<span className="ip-online" data-pass={!!correct}><i/>Искра · {label}</span>}
        {sleeping&&!isDebug&&<span className="ip-zzz" aria-hidden="true">z Z</span>}
        {progress.motion&&!reduced&&!isDebug&&<button type="button" className="ip-square" aria-label={paused?'Включить анимацию':'Остановить анимацию'} onClick={()=>pause(!paused)}>{paused?<Play/>:<Pause/>}</button>}
      </div>
      <div className="ip-panel" ref={panel} tabIndex={-1}>
        <div className="ip-tabs" role="group" aria-label="Работа с Искрой">
          <button type="button" aria-pressed={pane==='coach'} onClick={()=>view('coach')}><MessageCircle/>Напарник</button>
          <button type="button" aria-pressed={pane==='tests'} onClick={()=>view('tests')}><ListChecks/>Проверки{result&&!result.error?' '+result.tests.filter(t=>t.passed).length+'/'+task.rules.length:''}</button>
          <button type="button" aria-pressed={pane==='trace'} onClick={()=>showTrace(cursor)}><Bug/>По шагам</button>
        </div>
        <div className="ip-pad">
        {pane==='coach'?<>
          <div className="ip-advice" aria-live="polite">
            <h2>{reply?<Lightbulb/>:correct?<Trophy/>:<Sparkles/>}
              {reply?reply===task.hints[help-1]?'Подсказка '+help+' из 3':'Ответ Искры':correct?'Получилось!':result?'Что проверить':'Твой ход'}</h2>
            <p>{parts(reply||(correct?topics[task.lesson-1].simpler:reason||explain))}</p>
          </div>
          <div className="ip-actions">
            {!correct&&<button type="button" className="ip-outline ip-hint" onClick={askHint}><Lightbulb/>{help===3?'Повторить подсказки':'Подсказка '+(help+1)+'/3'}</button>}
            <button type="button" className="ip-outline" onClick={()=>answer(correct?topics[task.lesson-1].explanation:topics[task.lesson-1].simpler)}><GraduationCap/>{correct?'Повторить правило':'Объясни проще'}</button>
            {correct&&another!==null&&<button type="button" className="ip-link" onClick={()=>choose(another)}>Дальше<ArrowRight/></button>}
          </div>
          <form className="ip-ask" onSubmit={e=>{e.preventDefault();ask()}}>
            <input aria-label="Спросить Искру" maxLength={280} placeholder={result?'Почему так?':'Спроси о задаче…'} value={question} onChange={e=>type(e.target.value)}/>
            <button type="submit" disabled={!question.trim()} aria-label="Отправить вопрос"><ArrowUp/></button>
          </form>
          <small className="ip-quiet">Искра подбирает подсказки по материалам курса.</small>
        </>:pane==='tests'?<>
          <h2><ListChecks/>{!result?'Что я проверю':result.error?'Запуск прервался':'Результаты проверок'}</h2>
          <ul className="ip-checks">
            {task.rules.map((rule,i)=>{
              const pass=result?.tests[i]?.passed
              return <li key={rule.label} data-pass={pass}>
                {pass===undefined?<Circle/>:pass?<CheckCircle2/>:<CircleAlert/>}
                <div>{rule.label}{pass===false&&<p>{rule.help}</p>}</div>
              </li>
            })}
          </ul>
          {!result&&<p>Сначала напиши свой код и запусти его. Для зачёта должны пройти все проверки.</p>}
          {result?.error&&<p>Сначала исправь ошибку Python и запусти код ещё раз.</p>}
          <button type="button" className="ip-link" onClick={toEditor}><PenLine/>К редактору</button>
        </>:isDebug?<>
          <div className="ip-transport">
            <button type="button" aria-label="Шаг назад" className="ip-square" disabled={!frame.index} onClick={()=>seek(frame.index-1)}><ChevronLeft/></button>
            <input type="range" min={0} max={frame.end} value={frame.index} disabled={frame.end===0} aria-label="Шаг выполнения" onChange={e=>seek(Number(e.target.value))}/>
            <button type="button" aria-label="Шаг вперёд" className="ip-square" disabled={frame.last} onClick={()=>seek(frame.index+1)}><ChevronRight/></button>
          </div>
          <div className="ip-frame" aria-live="polite">
            <h2>Шаг {frame.index+1} из {frame.count} · {frame.line?'строка '+frame.line:'итог'}</h2>
            {frame.code&&<pre>{frame.code}</pre>}
            <p>{frame.note}</p>
            {frame.rows.length>0&&<div className="ip-memory">{frame.rows.map(row=>
              <code key={row.value.name} data-changed={row.change!=='stable'}>
                {row.value.name} = {row.change==='updated'&&row.before?row.before.value+' → ':''}{row.change==='removed'?'удалено':row.value.value}
                {row.change!=='removed'&&<small> · {row.value.type}</small>}
              </code>
            )}</div>}
            <div className="ip-actual"><span>Вывод к этому шагу</span><pre>{frame.output||'Пока пусто'}</pre></div>
            {frame.clipped&&<small>Показаны последние 2000 символов. В конце будет полный вывод.</small>}
            {frame.error&&<pre className="ip-error">{frame.error}</pre>}
          </div>
          {result?.traceTruncated&&<p>Записаны первые {result.trace.length} шагов и итог.</p>}
          <button type="button" className="ip-link" onClick={()=>seek(0)}><RotateCcw/>К началу</button>
        </>:<>
          <h2><Bug/>Разбор твоего кода</h2>
          <p>{result?.error?'Исправь ошибку и повтори запуск. Пока нет выполненных строк.':'Запусти программу, и здесь можно будет пройти её по строкам, посмотреть значения переменных и вывод.'}</p>
          <button type="button" className="ip-link" onClick={toEditor}><PenLine/>Написать код</button>
        </>}
        <div className="ip-mobile"><button type="button" className="ip-link" onClick={toEditor}><ArrowUp/>Вернуться к коду</button></div>
        </div>
      </div>
    </section>
    <div className="ip-nav">
      <button type="button" className="ip-outline" disabled={index<2} onClick={()=>choose(index-2)}><ArrowLeft/>Назад</button>
      <span>{allDone?'Пройдены все 48 задач':storageStatus}</span>
      <button type="button" className="ip-outline" onClick={()=>index+2<size?choose(index+2):showList()}>{index+2<size?'Следующая тема':'Все задачи'}<ArrowRight/></button>
    </div>
  </div>
}
