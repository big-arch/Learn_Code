import { useEffect, useRef } from 'react'
import { ArrowRight, Check, Play, X } from 'lucide-react'
import { pythonChapters } from '../data/pythonCourse'
import { art } from '../data/atlas'
import { routeFor } from '../lib/courseRoute'
import { useProgress } from '../state/useProgress'
import type { Course } from '../types'

interface CourseDialogProps {
  course: Course | null
  onClose: () => void
  onStart: (index?:number) => void
}

export function CourseDialog({course,onClose,onStart}:CourseDialogProps) {
  const ref=useRef<HTMLDialogElement>(null)
  const {progress}=useProgress()
  useEffect(()=>{
    const el=ref.current
    if(!el)return
    if(course&&!el.open){el.showModal();el.scrollTop=0}
    else if(!course&&el.open)el.close()
  },[course])
  const route=course&&routeFor(course,progress.completed)
  const isPython=course?.id==='python'
  return <dialog ref={ref} className="course-dialog route-dialog" aria-labelledby="course-dialog-title" onClose={onClose}>
    {course&&route&&<>
      <div className="route-heading">
        <img src={art(course.id)} alt=""/>
        <div><h2 id="course-dialog-title">{course.name}</h2>
          <p>{isPython?'6 глав · 24 урока':'2 вводные миссии'} · Пройдено {route.done} из {route.steps.length}</p>
        </div>
        <form method="dialog"><button className="icon-button" aria-label="Закрыть программу курса"><X size={20}/></button></form>
      </div>
      <div className="route-main">
        <p>{isPython?'В каждом уроке можно изменить пример, проверить понимание и запустить свой код.':'Выполни короткие задания в игровом тренажёре. Оба задания можно открыть сразу.'}</p>
        <button className="button primary" type="button" onClick={()=>onStart(route.nextIndex)}>
          {route.complete?'Повторить':route.done?'Продолжить':'Начать'} <ArrowRight size={17}/>
        </button>
        {(isPython?pythonChapters:[{title:'Первые шаги'}]).map((chapter,i)=><section key={chapter.title}>
          <h3>{isPython&&(i+1)+'. '}{chapter.title}</h3>
          {route.steps.map((s,k)=>s.chapter===i&&<button className={'route-lesson'+(progress.completed.includes(s.id)?' passed':'')} key={s.id} type="button" onClick={()=>onStart(k)}>
            {progress.completed.includes(s.id)?<Check size={19} aria-label="Пройдено"/>:<Play size={16}/>}
            <span>{s.title}</span><small>{s.xp} XP</small>
          </button>)}
        </section>)}
      </div>
    </>}
  </dialog>
}
