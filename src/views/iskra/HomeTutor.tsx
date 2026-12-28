import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUp, BookOpen, Check, CircleHelp, CodeXml, Pause, Play, RotateCcw, Square, X } from 'lucide-react'
import { SparkWorkshop } from '../../components/SparkWorkshop'
import { pythonLessons } from '../../data/pythonCourse'
import { PythonRunner } from '../../lib/pythonRunner'
import type { LanguageId, ViewId } from '../../types'
import type { PracticeTrack } from '../../lib/practice'
import { answerQuestion } from './tutor'
import type { Destination, TutorAnswer } from './tutor'
import inspection from './inspect.py?raw'
import './home-tutor.css'

type Actions={
  onPython:(lesson?:number)=>void
  onIskra:(lesson?:number)=>void
  onNavigate:(view:ViewId)=>void
  onPractice:(track:PracticeTrack)=>void
  onStartMission:(id:LanguageId)=>void
}
type Props=Actions & {completed:string[];motion:boolean}
type Turn={id:number;question:string;answer:TutorAnswer}
const icon=import.meta.env.BASE_URL+'iskra.svg'

function Welcome({motion,typing,paused,pause}:{motion:boolean;typing:boolean;paused:boolean;pause:(value:boolean)=>void}){
  const [media]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)'))
  const [reduced,reduce]=useState(media.matches)
  useEffect(()=>{
    const change=()=>reduce(media.matches)
    media.addEventListener('change',change)
    return ()=>media.removeEventListener('change',change)
  },[media])
  const moving=motion&&!reduced&&!paused
  return <div className="tutor-scene" data-moving={moving}>
    <svg className="tutor-sky" viewBox="0 0 600 300" fill="none" aria-hidden="true">
      <path d="M45 207C2 133 215 100 361 119S590 221 534 245C458 279 163 222 98 157S132 58 204 72" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="3 8"/>
      <g fill="currentColor">
        <circle cx="100" cy="98" r="3"/><circle cx="176" cy="253" r="2.5"/><circle cx="528" cy="103" r="2.5"/><circle cx="423" cy="44" r="2"/>
        <circle cx="40" cy="145" r="1.5"/><circle cx="152" cy="49" r="1.7"/><circle cx="112" cy="240" r="1.7"/><circle cx="578" cy="185" r="2"/>
      </g>
      <path className="tutor-flash" fill="#ffdc86" d="M142 57q1 15 15 16-14 1-15 16-1-15-15-16 14-1 15-16M518 216q1 10 11 11-10 1-11 11-1-10-11-11 10-1 11-11"/>
      <path fill="#80e9fa" d="M457 37q1 10 11 11-10 1-11 11-1-10-11-11 10-1 11-11M55 222q1 8 9 9-8 1-9 9-1-8-9-9 8-1 9-9"/>
    </svg>
      <span className="tutor-token tutor-braces" aria-hidden="true">{'{ }'}</span>
    <span className="tutor-token tutor-code" aria-hidden="true"><CodeXml/></span>
    <SparkWorkshop portrait state={{station:null,signal:'waiting',stepIndex:0,playing:typing,motion:moving}}/>
    {motion&&!reduced&&<button type="button" className="tutor-icon tutor-pause" onClick={()=>pause(!paused)}
      aria-label={paused?'Включить анимацию Искры':'Остановить анимацию Искры'}>
      {paused?<Play size={15}/>:<Pause size={15}/>}
    </button>}
  </div>
}

function revealResult(element:HTMLElement|null){
  const article=element?.closest('article')
  const log=article?.parentElement
  if(!article||!log)return
  const bottom=article.offsetTop+article.offsetHeight
  if(log.scrollTop+log.clientHeight<bottom)log.scrollTop=bottom-log.clientHeight
}

function TryPython({answer,lessonIndex,edit}:{answer:TutorAnswer;lessonIndex:number;edit:(value:string)=>void}){
  const runner=useRef<PythonRunner|null>(null)
  const [status,setStatus]=useState('')
  const [output,setOutput]=useState('')
  const [failed,setFailed]=useState(false)
  const result=useRef<HTMLDivElement>(null)
  const example=pythonLessons[lessonIndex]
  const inspect=answer.source!==undefined
  useEffect(()=>()=>{runner.current?.stop();runner.current=null},[])
  useLayoutEffect(()=>{if(output)revealResult(result.current)},[output])
  async function run(){
    if(runner.current)return
    setOutput('')
    setFailed(false)
    setStatus('Открываю Python…')
    const current=new PythonRunner()
    runner.current=current
    try{
      // Never execute a pasted program. Only our inspector or an authored
      // course example can become the worker's executable source.
      const data=inspect?JSON.stringify(answer.source).replaceAll('\u2028','\\u2028').replaceAll('\u2029','\\u2029').replaceAll('\u0085','\\u0085'):example.stdin
      const response=await current.run(inspect?inspection:example.example,[],data,setStatus)
      if(current!==runner.current)return
      setFailed(!!response.error)
      setOutput(response.error||response.output.trimEnd()||'Нет вывода')
    }catch{
      if(current!==runner.current)return
      setFailed(true)
      setOutput('Не удалось запустить проверку Python. Повтори попытку или открой урок.')
    }finally{
      if(current===runner.current){setStatus('');runner.current=null}
    }
  }
  return <div className="tutor-sample">
    {!inspect&&<pre><code>{example.example}</code></pre>}
    {status?<button type="button" onClick={()=>{runner.current?.stop();runner.current=null;setStatus('')}}><Square size={14}/>Остановить</button>:
      <button type="button" onClick={run}><Play size={15} fill="currentColor"/>{inspect?'Проверить синтаксис':'Запустить пример'}</button>}
    <div ref={result} role="status" className="tutor-result" data-error={failed}>
      {status||output}
    </div>
    {answer.source&&output&&<button type="button" onClick={()=>edit(answer.source!)}>Изменить код</button>}
  </div>
}

function Quiz({index}:{index:number}){
  const {quiz}=pythonLessons[index]
  const [pick,setPick]=useState<number>()
  const feedback=useRef<HTMLParagraphElement>(null)
  useLayoutEffect(()=>{if(pick!==undefined)revealResult(feedback.current)},[pick])
  return <div className="tutor-quiz">
    <p>{quiz.question}</p>
    <div>{quiz.options.map((o,i)=><button type="button" key={i} onClick={()=>setPick(i)} aria-pressed={pick===i}>
      {pick===i&&(i===quiz.correct?<Check size={16}/>:<X size={16}/>)}{o}
    </button>)}</div>
    <p role="status" ref={feedback}>{pick===undefined?'':pick===quiz.correct?'Верно! '+quiz.explanation:'Попробуй ещё раз. '+quiz.explanation}</p>
  </div>
}

function Response({answer,go,ask,edit,last}:{answer:TutorAnswer;go:(to:Destination|number,lesson?:number)=>void;ask:(s:string)=>void;edit:(s:string)=>void;last:boolean}){
  const index=(answer.lesson??1)-1
  const suggestions=answer.suggestions??(answer.example?['Объясни проще','Проверь меня']:answer.lesson&&!answer.quiz?['Покажи пример','Проверь меня']:[])
  return <div className="tutor-response">
    <p>{answer.text}</p>
    {(answer.example||answer.source)&&<TryPython answer={answer} lessonIndex={index} edit={edit}/>}
    {answer.quiz&&<Quiz index={index}/>}
    {answer.lesson&&<button type="button" className="tutor-lesson" onClick={()=>go(index)}><BookOpen size={17}/><span>Урок {answer.lesson} · {pythonLessons[index].title}</span><ArrowRight size={16}/></button>}
    {answer.lesson&&<button type="button" className="tutor-write" onClick={()=>go('iskra',answer.lesson)}><CodeXml size={17}/>Решить задачу по теме<ArrowRight size={16}/></button>}
    {answer.link&&<button type="button" className="tutor-lesson" onClick={()=>go(answer.link![0],answer.challenge)}>{answer.link[1]}<ArrowRight size={16}/></button>}
    {last&&suggestions.length>0&&<div className="tutor-options">{suggestions.map(s=>
      <button type="button" key={s} onClick={()=>ask(s)}>{s.includes('\n')?'Пример с ошибкой':s}</button>
    )}</div>}
  </div>
}

export function HomeTutor({motion,completed,onPython,onPractice,onNavigate,onStartMission,onIskra}:Props){
  const [turns,update]=useState<Turn[]>([])
  const [value,write]=useState('')
  const [info,showInfo]=useState(false)
  const [paused,pause]=useState(false)
  const box=useRef<HTMLElement>(null)
  const log=useRef<HTMLDivElement>(null)
  const input=useRef<HTMLTextAreaElement>(null)
  const last=turns.at(-1)
  const started=pythonLessons.some(l=>completed.includes(l.id))
  const suggested=[started?'Что дальше?':'С чего начать?','Дай задачу','Объясни цикл','Найди ошибку']
  const canSubmit=!!value.trim()
  const go=(to:Destination|number,lesson?:number)=>{
    if(typeof to==='number')onPython(to)
    else if(to==='iskra')onIskra(lesson)
    else if(to==='web')onPractice('web')
    else if(to==='javascript')onStartMission('javascript')
    else onNavigate(to)
  }
  const edit=(source:string)=>{
    write(source)
    input.current?.focus()
  }
  const ask=(question:string,fromInput=false)=>{
    if(!question.trim())return
    const answer=answerQuestion(question,pythonLessons,completed,last?.answer.lesson)
    update(list=>[...list.slice(-7),{id:(last?.id??0)+1,question,answer}])
    if(fromInput)write('')
    showInfo(false)
    if(matchMedia('(pointer:coarse)').matches)input.current?.blur()
    else input.current?.focus({preventScroll:true})
  }
  useLayoutEffect(()=>{
    const field=input.current!
    field.style.height='auto'
    field.style.height=Math.min(field.scrollHeight,132)+'px'
  },[value])
  useLayoutEffect(()=>{
    if(!last)return
    const history=log.current!
    const current=history.lastElementChild as HTMLElement
    history.scrollTop=current.offsetTop
    if(current.offsetHeight>history.clientHeight&&last.answer.source){
      history.scrollTop=history.scrollHeight
    }
    box.current?.scrollIntoView({block:'nearest',behavior:'instant'})
  },[last])
  return <section ref={box} className="home-tutor" aria-labelledby="tutor-title" data-chat={!!last}>
    {!last&&<Welcome motion={motion} typing={canSubmit} paused={paused} pause={pause}/>}
    <div className="tutor-heading">
      {last&&<img src={icon} alt="" width="40" height="40"/>}
      <h2 id="tutor-title">Искра <span>ИИ-помощник</span></h2>
      <button type="button" className="tutor-icon" aria-label="Как отвечает Искра" aria-expanded={info} onClick={()=>showInfo(!info)}><CircleHelp size={18}/></button>
      {last&&<button type="button" className="tutor-icon tutor-reset" aria-label="Начать новый диалог" title="Начать новый диалог"
        onClick={()=>{update([]);write('');showInfo(false);input.current?.focus({preventScroll:true})}}><RotateCcw size={18}/></button>}
    </div>
    {info&&<div className="tutor-help">
      <p>Хочешь писать код сам? Нажми «Дай задачу» или напиши «Дай задачу на циклы». Откроется одна из 48 задач с редактором и подсказками.</p>
      <p>Моя локальная модель подбирает объяснения из курса. В чате я проверяю синтаксис без запуска кода. Вопросы остаются в браузере и удаляются при выходе с главной.</p>
      <button type="button" aria-label="Закрыть справку" className="tutor-icon" onClick={()=>showInfo(false)}><X size={17}/></button>
    </div>}
    <div hidden={!last} className="tutor-log" ref={log} role="log" aria-label="Разговор с Искрой" tabIndex={0}>
      {turns.map(turn=><article key={turn.id}>
        <p className="tutor-question">{turn.answer.source?<code>{turn.answer.source}</code>:turn.question}</p>
        <Response answer={turn.answer} go={go} ask={ask} edit={edit} last={turn===last}/>
      </article>)}
    </div>
    <form className="tutor-compose" onSubmit={e=>{e.preventDefault();ask(value,true)}}>
      <textarea ref={input} rows={1} maxLength={2000} aria-label="Вопрос Искре" value={value}
        placeholder={last?'Задай ещё вопрос…':'Спроси Искру о Python…'}
        onChange={e=>write(e.target.value)}
        onKeyDown={e=>{
          if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing&&!matchMedia('(pointer:coarse)').matches){
            e.preventDefault()
            ask(value,true)
          }
        }}/>
      <button type="submit" disabled={!canSubmit} aria-label="Отправить вопрос"><ArrowUp size={22} strokeWidth={2.45}/></button>
    </form>
    {value.length>=1900&&<small role="status">Вопрос до 2000 символов. Осталось {2000-value.length}.</small>}
    {!last&&<div className="tutor-options">{suggested.map(s=><button key={s} type="button" onClick={()=>ask(s)}>{s}</button>)}</div>}
  </section>
}
