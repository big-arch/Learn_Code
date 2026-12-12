import { useState } from 'react'
import { ArrowRight, Check, Compass, MapPin } from 'lucide-react'
import { courses } from '../data/courses'
import { useProgress } from '../state/useProgress'
import { routeFor } from '../lib/courseRoute'
import { art } from '../data/atlas'
import type { LanguageId } from '../types'

export function MapView({onStartMission}:{onStartMission:(id:LanguageId,index:number)=>void}){
  const {progress}=useProgress()
  const routes=courses.map(c=>routeFor(c,progress.completed))
  const [selected,setSelected]=useState(()=>Math.max(0,routes.findIndex(r=>!r.complete)))
  const active=courses[selected],route=routes[selected]
  return <div className="chart-view">
    <div className="chart-head"><div><h1>Карта знаний</h1><p>Выбери остров, чтобы увидеть ближайшее задание.</p></div>
      <span><Compass size={21}/>Пройдено направлений · {routes.filter(r=>r.complete).length} из {courses.length}</span></div>
    <div className="chart-explorer">
      <section className="chart-sea" aria-label="Интерактивная карта языков">
        <img src={import.meta.env.BASE_URL+'workshop/chart.webp'} alt=""/>
        {courses.map((course,i)=><button type="button" key={course.id} aria-pressed={i===selected}
          className={routes[i].complete?'complete':''}
          style={{left:((i%3+.5)*100/3)+'%',top:i<3?'35%':'82%'}}
          onClick={()=>setSelected(i)}>
          {routes[i].complete?<Check size={16}/>:selected===i?<MapPin size={16}/>:null}
          {course.name} <span>{routes[i].done}/{routes[i].steps.length}</span>
        </button>)}
      </section>
      <aside className="chart-side" key={active.id} aria-live="polite">
        <img src={art(active.id)} alt=""/>
        <div><h2>{active.name}</h2><span>Пройдено {route.done} из {route.steps.length}</span></div>
        <progress value={route.done} max={route.steps.length} aria-label={'Прогресс '+active.name}/>
        <small>{route.complete?'Можно повторить':(active.id==='python'?'Урок ':'Миссия ')+(route.nextIndex+1)+' · +'+route.next.xp+' XP'}</small>
        <h3>{route.next.title}</h3><p>{route.next.summary}</p>
        <button className="button primary" type="button" onClick={()=>onStartMission(active.id,route.nextIndex)}>
          {route.complete?'Повторить':route.done?'Продолжить':'Начать'} {active.name}<ArrowRight size={18}/>
        </button>
      </aside>
    </div>
  </div>
}
