import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, Bookmark, Check, ChevronDown, Code2, Gamepad2, GraduationCap, X } from 'lucide-react'
import { HomeTutor } from './iskra/HomeTutor'
import { LearningPath } from '../components/LearningPath'
import { atlasItems, featured } from '../data/atlas'
import type { Destination } from '../data/atlas'
import { pythonLessons } from '../data/pythonCourse'
import { countIskra, iskraItems } from '../data/iskraRoute'
import { useProgress } from '../state/useProgress'
import type { LanguageId, ViewId } from '../types'
import type { PracticeTrack } from '../lib/practice'
import { nextGreenLesson } from '../lib/learning'
import './studio-atlas.css'

type Props = {
  onNavigate:(view:ViewId)=>void
  onIskra:(lesson?:number)=>void
  onPython:(lesson?:number)=>void
  onExpedition:(lesson?:number)=>void
  onGreenhouse:(index?:number,review?:boolean)=>void
  onStartMission:(id:LanguageId)=>void
  onPractice:(track:PracticeTrack)=>void
}
const bookmarkKey='arena-atlas-bookmarks-v1'
const coverIcons={'Курс':GraduationCap,'Игра':Gamepad2,'Практика':Code2}
const categories=['Все','Курсы','Игры','Практика','Избранное'] as const
const categoryNames={'Курс':'Курсы','Игра':'Игры','Практика':'Практика'}
const resources=Array.from(new Map([...atlasItems,...featured].map(d=>[d.id,d])).values())

function Modal({title,close,children}:{title:string;close:()=>void;children:ReactNode}) {
  const ref=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const el=ref.current!
    const opener=document.activeElement
    el.showModal()
    return()=>{
      el.close()
      if(opener instanceof HTMLButtonElement&&opener.isConnected)opener.focus({preventScroll:true})
    }
  },[])
  return <dialog className="atlas-detail" aria-label={title} ref={ref}
    onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <div><button type="button" className="atlas-close" aria-label="Закрыть карточку" onClick={close}><X size={21}/></button>{children}</div>
  </dialog>
}

export function StudioHome({onNavigate,onPython,onGreenhouse,onExpedition,onStartMission,onPractice,onIskra}:Props) {
  const {progress}=useProgress()
  const [selected,setSelected]=useState<Destination|null>(null)
  const [filter,setFilter]=useState<typeof categories[number]>('Все')
  const [more,setMore]=useState(false)
  const [saved,setSaved]=useState<string[]>(()=>{
    try{const value:unknown=JSON.parse(localStorage.getItem(bookmarkKey)||'[]');return Array.isArray(value)?resources.filter(d=>value.includes(d.id)).map(d=>d.id):[]}catch{return []}
  })
  const [storageWarning,setStorageWarning]=useState(false)
  const completed=pythonLessons.filter(l=>progress.completed.includes(l.id)).length
  const solved=countIskra(progress.completed)
  const started=completed>0||pythonLessons.some(l=>progress.completed.includes(l.id+'-quiz')||l.id in progress.drafts)
  const toggle=(id:string)=>{
    const next=saved.includes(id)?saved.filter(n=>n!==id):[...saved,id]
    setSaved(next)
    try{localStorage.setItem(bookmarkKey,JSON.stringify(next));setStorageWarning(false)}catch{setStorageWarning(true)}
  }
  const open=(d:Destination)=>{
    if(d.track)onPractice(d.track)
    else if(d.language)onStartMission(d.language)
    else if(d.view==='python')onPython(d.index)
    else if(d.view==='expedition')onExpedition(d.index)
    else if(d.view==='greenhouse')onGreenhouse(nextGreenLesson(progress))
    else onNavigate(d.view)
  }
  const items=filter==='Избранное'?resources.filter(d=>saved.includes(d.id)):featured.filter(d=>filter==='Все'||categoryNames[d.kind]===filter)
  const bookmark=(d:Destination)=><button type="button" className="atlas-bookmark" aria-label={(saved.includes(d.id)?'Убрать из избранного — ':'В избранное — ')+d.title} aria-pressed={saved.includes(d.id)} onClick={()=>toggle(d.id)}><Bookmark size={19} fill={saved.includes(d.id)?'currentColor':'none'}/></button>
  return <div className="studio-home atlas-home">
    <section className="atlas-hero" aria-label="Начало обучения">
      <div className="atlas-intro">
        <div className="atlas-quick-start">
        <button type="button" className="atlas-kicker polaris-entry" onClick={()=>onNavigate('voyage')}>
          <img alt="" src={import.meta.env.BASE_URL+'atlas/24.webp'} width="54" height="38"/>
          <span>Курс на Полярис <small>{completed?completed+' из 24 миссий':'Игра на Python'}</small></span>
          <ArrowUpRight size={18} aria-hidden="true"/>
        </button>
        <button type="button" className="iskra-entry" onClick={()=>onNavigate('iskra')}>
          <img src={import.meta.env.BASE_URL+'iskra.svg'} alt="" width="36" height="36"/>
          <span>Задачи с Искрой<small>{solved?solved+' из '+iskraItems.length+' задач':iskraItems.length+' задач Python'}</small></span>
          <ArrowUpRight size={18} aria-hidden="true"/>
        </button>
        </div>
        <h1>Учись писать<br/>код, <em>играя<svg viewBox="0 0 230 20" preserveAspectRatio="none" aria-hidden="true"><path d="M3 16Q91 -1 225 8Q173 7 95 15"/></svg></em></h1>
        <p>Освой Python, решай головоломки и оживляй 3D‑миры. Всё прямо в браузере.</p>
        <div className="atlas-actions">
          <button type="button" className="atlas-primary" onClick={()=>onPython()}>{started?(completed===24?'Повторить Python':'Продолжить Python'):'Начать с нуля'}<ArrowRight size={21}/></button>
          <button type="button" className="atlas-secondary" onClick={()=>onNavigate('courses')}><GraduationCap size={21}/>Все курсы</button>
        </div>
        <div className="atlas-assurance"><Check size={16}/> Бесплатно <b/> Без установки <b/> На русском</div>
      </div>
      <HomeTutor motion={progress.motion&&!selected} completed={progress.completed} onPython={onPython} onIskra={onIskra} onNavigate={onNavigate} onPractice={onPractice} onStartMission={onStartMission}/>
    </section>
    <section className="atlas-collection" aria-label="Подборка занятий">
      <div className="atlas-collection-head">
        <h2>Выбери занятие</h2>
        <div role="group" className="atlas-filter" aria-label="Тип занятия">{categories.map(category=>
          <button key={category} aria-label={category} type="button" aria-pressed={category===filter} onClick={()=>{setFilter(category);setMore(false)}}>{category==='Избранное'&&<Bookmark size={16}/>}<span>{category}</span></button>)}</div>
      </div>
      {storageWarning&&<p role="alert">Закладки доступны до закрытия страницы. Браузер не разрешил сохранить их на устройстве.</p>}
      <div className="atlas-covers">
        {items.slice(0,filter==='Все'&&!more?4:undefined).map(d=>{
          const Icon=coverIcons[d.kind]
          return <article className="atlas-cover" key={d.id}>
            <button type="button" className="atlas-cover-link" onClick={()=>open(d)}>
              <span className="atlas-cover-art"><img src={d.image} alt="" loading="lazy"/><span><Icon size={16}/>{d.kind}</span></span>
              <span className="atlas-cover-name">{d.title}<ArrowUpRight size={20}/></span>
              <span className="atlas-cover-meta">{progress.completed.includes(d.id)?'Пройдено · ':''}{d.meta}</span>
            </button>{bookmark(d)}
          </article>
        })}
      </div>
      {items.length===0&&<div className="atlas-empty"><Bookmark size={25}/><p>Здесь будут занятия, которые ты сохранишь на этом устройстве.</p><button type="button" onClick={()=>setFilter('Все')}>Выбрать занятие <ArrowRight size={17}/></button></div>}
      {(filter==='Курсы'||(filter==='Все'&&more))&&<div className="atlas-directory">
        {(['python','expedition'] as const).map(view=>{
          const lessons=atlasItems.filter(d=>d.view===view&&d.index!==undefined)
          return <details key={view}>
            <summary>{view==='python'?'Уроки Python':'Миссии орбитальной почты'} <span>{lessons.length}</span><ChevronDown size={18}/></summary>
            <div className="atlas-grid-list">
              {lessons.map(d=><button type="button" key={d.id} onClick={()=>setSelected(d)}>
                <img src={d.image} loading="lazy" alt=""/><span>{d.index!+1}. {d.title}</span>
                {progress.completed.includes(d.id)&&<Check size={17} aria-label="Пройдено"/>}
              </button>)}
            </div>
          </details>
        })}
      </div>}
      {filter==='Все'&&<button type="button" className="atlas-more" aria-expanded={more} onClick={()=>setMore(!more)}>{more?'Свернуть':'Ещё занятия'}<ChevronDown size={18}/></button>}
    </section>
    <LearningPath onPython={()=>onPython()} onGreenhouse={onGreenhouse}/>
    {selected&&<Modal title={selected.title} close={()=>setSelected(null)}>
      <img className="atlas-modal-art" src={selected.image} alt=""/>
      <div className="atlas-detail-copy"><span>{selected.meta}</span><h2>{selected.title}</h2><p>{selected.description}</p>
        <div className="atlas-actions"><button className="atlas-primary" type="button" onClick={()=>open(selected)}>{selected.index!==undefined?'Открыть урок':selected.view==='adventure'?'Отправиться на остров':'Открыть занятие'}<ArrowRight size={20}/></button>{bookmark(selected)}</div>
      </div>
    </Modal>}
  </div>
}
