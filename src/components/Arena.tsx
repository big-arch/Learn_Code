import { useEffect, useState } from 'react'
import { ArrowRight, ArrowLeft, Check, ChevronDown, Lightbulb, Play, Pause, RotateCcw, Target, Trophy } from 'lucide-react'
import { courses, getCourse } from '../data/courses'
import { getLessons, lessonNotes } from '../data/lessons'
import { validateMission } from '../lib/missionEngine'
import { useProgress } from '../state/useProgress'
import type { LanguageId, ValidationResult } from '../types'
import './mission-arena.css'
import { CodeEditor } from './CodeEditor'
import { MissionPreview } from './MissionPreview'

const fileNames: Record<LanguageId, string> = {
  python: 'mission.py', csharp: 'Mission.cs', go: 'mission.go', javascript: 'mission.js', html: 'index.html', css: 'styles.css',
}

interface ArenaProps {
  startIndex?: number | null
  courseId: LanguageId
  onCourseChange: (id: LanguageId) => void
  onNotify: (message: string) => void
}

function playSuccessTone() {
  try {
    const AudioContextClass = window.AudioContext
    const context = new AudioContextClass()
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(440, context.currentTime)
    oscillator.frequency.exponentialRampToValueAtTime(880, context.currentTime + 0.18)
    gain.gain.setValueAtTime(0.08, context.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.28)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start()
    oscillator.stop(context.currentTime + 0.28)
    oscillator.addEventListener('ended', () => void context.close())
  } catch {
    return
  }
}

export function Arena(props: ArenaProps) {
  const { progress } = useProgress()
  const [lessonIndex, setLessonIndex] = useState(() => {
    const missions=getLessons(getCourse(props.courseId))
    if(props.startIndex != null && missions[props.startIndex])return props.startIndex
    return Math.max(0, missions.findIndex(m => !progress.completed.includes(m.id)))
  })
  return <ArenaLesson key={props.courseId + lessonIndex} {...props} lessonIndex={lessonIndex} onLessonChange={setLessonIndex} />
}

function ArenaLesson({ courseId, onCourseChange, onNotify, lessonIndex, onLessonChange }: ArenaProps & { lessonIndex: number; onLessonChange: (index: number) => void }) {
  const baseCourse = getCourse(courseId)
  const { progress, completeMission, saveDraft } = useProgress()
  const lessons = getLessons(baseCourse)
  const course = { ...baseCourse, mission: lessons[lessonIndex] ?? lessons[0] }
  const notes = lessonNotes(course)
  const code = progress.drafts[course.mission.id] ?? course.mission.starterCode
  const [result, setResult] = useState<ValidationResult | null>(null)
  const [hintIndex, setHintIndex] = useState(-1)
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [earned,setEarned] = useState(false)
  const completed = progress.completed.includes(course.mission.id)


  useEffect(() => {
    if (!playing || !result) return
    if (step >= result.positions.length - 1) return
    const timer = window.setTimeout(() => { setStep(step+1); if(step+1===result.positions.length-1)setPlaying(false) }, 715)
    return () => window.clearTimeout(timer)
  }, [playing, result, step])

  const changeCode = (value: string) => {
    setResult(null)
    setEarned(false)
    setStep(0)
    setPlaying(false)
    saveDraft(course.mission.id, value)
  }

  const runCode = () => {
    const validation = validateMission(course, code)
    setResult(validation)
    if(window.matchMedia('(max-width:900px)').matches)document.querySelector('.mission-arena .ma-preview')?.scrollIntoView({block:'start',behavior:'instant'})
    const animate = progress.motion && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setStep(animate ? 0 : Math.max(0, validation.positions.length - 1))
    setPlaying(animate && validation.positions.length > 1)
    if (validation.ok) {
      const firstCompletion = completeMission(course.mission.id, course.mission.xp)
      setEarned(firstCompletion)
      if (progress.sound) playSuccessTone()
      onNotify(firstCompletion ? `+${course.mission.xp} XP · ${course.mission.title} пройдена!` : 'Маршрут снова пройден. XP уже начислены ранее.')
    }
  }

  const nextCourse = courses[(courses.findIndex((item) => item.id === course.id) + 1) % courses.length]

  const robot=course.mission.kind==='robot'
  const maxStep = Math.max(0,(result?.positions.length ?? 1) - 1)
  const move = (n:number) => { setPlaying(false);setStep(n) }
  const current=result?.positions[step]
  const outside=current && (current.x<0 || current.y<0 || current.x>2 || current.y>2)
  const done=courses.flatMap(getLessons).filter(l=>progress.completed.includes(l.id)).length
  const failed=result?.tests.filter(test=>!test.passed)
  const title=lessons[lessonIndex].title
  const playingNow=playing && step<maxStep
  return <div className="mission-arena view-enter">
    <header className="ma-heading">
      <h1>Арена</h1>
      <span><Trophy size={19}/> Пройдено {done} из {courses.length*2} миссий</span>
    </header>
    <nav className="ma-languages" aria-label="Выбор языка миссии">
      {courses.map(item=>{
        const complete=getLessons(item).every(l=>progress.completed.includes(l.id))
        return <button type="button" key={item.id} onClick={()=>onCourseChange(item.id)} aria-label={item.name} aria-pressed={item.id===course.id}>
          <img src={import.meta.env.BASE_URL+'atlas/'+item.id+'.webp'} alt="" />
          {item.name}{complete&&<Check size={17} aria-label="Пройдено"/>}
        </button>
      })}
    </nav>
    <nav className="ma-lessons" aria-label="Уроки направления">
      {lessons.map((l,i)=>{
        const passed=progress.completed.includes(l.id)
        return <button key={l.id} type="button" className={passed?'ma-passed':''} onClick={()=>onLessonChange(i)} aria-current={i===lessonIndex?'step':undefined}>
          <span>{passed?<Check size={17} aria-label="Пройдено"/>:i+1}</span>{l.title}
        </button>
      })}
    </nav>
    <section className="ma-layout" aria-labelledby="mission-title">
      <div className="ma-lesson">
        <div className="ma-line"><span>{course.name} · Миссия {lessonIndex+1} из {lessons.length}</span>
          <span className={completed?'ma-credit':''}>{completed?'Пройдено':'+'+course.mission.xp+' XP'}</span></div>
        <h2 id="mission-title">{title}</h2>
        <p>{course.id==='python'&&lessonIndex===0?'Помоги Искре вернуть питание станции. Каждая команда передвигает робота на одну клетку.':course.mission.briefing}</p>
        <div className="ma-goal"><Target size={20}/><p>{course.mission.objective}</p></div>
        <details className="ma-guide">
          <summary><Lightbulb size={19}/>{notes.title}<ChevronDown size={18}/></summary>
          <pre>{notes.example}</pre>
          <ol>{notes.parts.map(part=><li key={part}>{part}</li>)}</ol>
          <p>{notes.transfer}</p>
        </details>
      </div>
      <div className="ma-editor">
        <CodeEditor assistMode={robot?'robot':'general'} value={code} fileName={fileNames[course.id]} activeLine={step?result?.lines?.[step-1]:undefined} onChange={changeCode} onRun={runCode} onReset={()=>changeCode(course.mission.starterCode)} />
        <button className="ma-hint" type="button" onClick={()=>setHintIndex((hintIndex+1)%course.mission.hint.length)}>
          <Lightbulb size={17}/>{hintIndex<0?'Нужна подсказка?':hintIndex===course.mission.hint.length-1?'Первая подсказка':'Ещё подсказка'}
        </button>
        {hintIndex>=0&&<div className="ma-advice" role="status"><b>{hintIndex+1} / {course.mission.hint.length}</b>{course.mission.hint[hintIndex]}</div>}
        <p className="ma-note">{robot?'Тренажёр понимает команды движения и циклы for. Запусти пример и посмотри, каких шагов не хватает.':course.id==='html'?'Вид страницы меняется при вводе. Нажми «Запустить код», чтобы проверить разметку.':'Положение лягушки обновляется при вводе. Нажми «Запустить код», чтобы проверить стили.'}</p>
      </div>
      <div className="ma-preview">
        <MissionPreview course={course} code={code} result={result} step={step}/>
        {robot && <div className="ma-trace">
          <div className="ma-trace-tools">
            <button type="button" aria-label="К началу" disabled={!maxStep} onClick={()=>move(0)}><RotateCcw size={17}/></button>
            <button type="button" aria-label="Предыдущий шаг" disabled={!step} onClick={()=>move(step-1)}><ArrowLeft size={19}/></button>
            <button type="button" aria-label={playingNow?'Пауза':'Воспроизвести маршрут'} disabled={!maxStep} onClick={()=>{if(step===maxStep)setStep(0);setPlaying(!playingNow)}}>{playingNow?<Pause size={17}/>:<Play size={17}/>}</button>
            <button type="button" aria-label="Следующий шаг" disabled={step>=maxStep} onClick={()=>move(step+1)}><ArrowRight size={19}/></button>
            <span>{maxStep?'Шаг '+step+' из '+maxStep:'Поле 3 × 3'}</span>
          </div>
          <p aria-live="polite">{step&&result&&current
            ? 'Строка '+result.lines?.[step-1]+' → '+({right:'вправо',left:'влево',up:'вверх',down:'вниз'})[result.commands[step-1]]+(outside?' · за границей поля':' · столбец '+(current.x+1)+', строка '+(current.y+1))
            :'Запусти программу и пройди маршрут по шагам.'}</p>
        </div>}
        {result&&<div className={'ma-verdict '+(result.ok?'is-passed':'is-error')} role="status">
          <strong>{result.ok?(earned?'Миссия пройдена · +'+course.mission.xp+' XP':'Решение верное · уже зачтено'):'Что исправить'}</strong>
          <p>{result.message.startsWith('Почти!')?'Осталось выполнить следующие условия.':result.message}</p>
          {!!failed?.length && <ul>{failed.map(t=><li key={t.label}>{t.label}</li>)}</ul>}
          {result.ok&&<button className="button primary" type="button" onClick={()=>{if(lessonIndex+1<lessons.length)onLessonChange(lessonIndex+1);else onCourseChange(nextCourse.id);window.scrollTo({top:0,behavior:'instant'})}}>{lessonIndex+1<lessons.length?'Следующий урок · '+lessons[lessonIndex+1].title:'Дальше · '+nextCourse.name}<ArrowRight size={16}/></button>}
        </div>}
      </div>
    </section>
  </div>
}
