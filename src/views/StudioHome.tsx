import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, Bookmark, Check, ChevronDown, Code2, Gamepad2, Globe2, GraduationCap, LayoutGrid, Maximize2, Minimize2, Pause, Play, Shuffle, X } from 'lucide-react'
import { AtlasSphere } from '../components/AtlasSphere'
import { LearningPath } from '../components/LearningPath'
import { atlasItems, featured } from '../data/atlas'
import type { Destination } from '../data/atlas'
import { pythonLessons } from '../data/pythonCourse'
import { useProgress } from '../state/useProgress'
import type { LanguageId, ViewId } from '../types'
import type { PracticeTrack } from '../lib/practice'
import { nextGreenLesson } from '../lib/learning'
import './studio-atlas.css'

type Props = {
  onNavigate:(view:ViewId)=>void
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
  useEffect(()=>{
    const el=ref.current!
    el.showModal()
    return()=>el.close()
  },[])
  return <dialog className="atlas-detail" aria-label={title} ref={ref}
    onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <div><button type="button" className="atlas-close" aria-label="Закрыть карточку" onClick={close}><X size={21}/></button>{children}</div>
  </dialog>
}

function shuffleTiles(){
  const next=atlasItems.slice()
  for(let i=next.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    const swap=next[i]
    next[i]=next[j]
    next[j]=swap
  }
  return next
}

function Atlas({onPick,covered}:{onPick:(d:Destination)=>void;covered:boolean}) {
  const {progress}=useProgress()
  const [paused,setPaused]=useState(false),[shuffle,setShuffle]=useState(0)
  const [tiles,setTiles]=useState(atlasItems)
  function rearrange(){
    setTiles(shuffleTiles())
    setShuffle(n=>n+1)
    setHover(null)
  }
  const [hover,setHover]=useState<number|null>(null),[expanded,setExpanded]=useState(false),[grid,setGrid]=useState(false)
  const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const expand=useRef<HTMLButtonElement>(null),stage=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    const changed=()=>setReduced(motion.matches)
    motion.addEventListener('change',changed)
    return()=>motion.removeEventListener('change',changed)
  },[])
  useEffect(()=>{
    if(!expanded)return
    const target=stage.current!
    const header=document.querySelector<HTMLElement>('.atlas-bar')!
    const sibling=target.previousElementSibling as HTMLElement
    const below=Array.from(target.parentElement!.parentElement!.children).slice(1) as HTMLElement[]
    for(const node of [sibling,header,...below])node.inert=true
    expand.current?.focus({preventScroll:true})
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')){setExpanded(false);expand.current?.focus({preventScroll:true})}}
    document.addEventListener('keydown',escape)
    return()=>{
      document.removeEventListener('keydown',escape)
      for(const node of [sibling,header,...below])node.inert=false
    }
  },[expanded])
  const still=reduced||!progress.motion
  return <div ref={stage} className={'atlas-stage'+(expanded?' atlas-expanded':'')+(grid?' atlas-as-grid':'')} aria-label="Интерактивная карта занятий">
    {grid?<div className="atlas-grid-list" key={shuffle}>
      {tiles.map(d=><button type="button" key={d.id} onClick={()=>onPick(d)}><img src={d.image} alt=""/><span>{d.title}</span></button>)}
    </div>:<div className="atlas-stage-canvas">
      <AtlasSphere items={atlasItems} paused={paused||covered||still} shuffle={shuffle} zoom={1} onHover={setHover} onSelect={i=>onPick(atlasItems[i])}/>
    </div>}
    {!grid&&hover!==null&&<div className="atlas-caption" aria-hidden="true">{atlasItems[hover].title}</div>}
    <div className="atlas-controls" role="group" aria-label="Управление картой занятий">
      <button type="button" onClick={()=>{setGrid(!grid);setHover(null)}} title={grid?'Показать сферу':'Показать список'} aria-label={grid?'Показать сферу':'Показать список'}>{grid?<Globe2/>:<LayoutGrid/>}</button>
      {!grid&&!still&&<button type="button" onClick={()=>setPaused(!paused)} title={paused?'Вращать':'Пауза'} aria-label={paused?'Продолжить вращение':'Остановить вращение'}>{paused?<Play fill="currentColor"/>:<Pause fill="currentColor"/>}</button>}
      <i/>
      <button type="button" className="atlas-shuffle" onClick={rearrange}><Shuffle key={shuffle}/><span>Перемешать</span></button>
      <i/>
      <button type="button" ref={expand} onClick={()=>setExpanded(!expanded)} title={expanded?'Свернуть':'На весь экран'} aria-label={expanded?'Свернуть карту':'Развернуть карту'}>{expanded?<Minimize2/>:<Maximize2/>}</button>
    </div>
  </div>
}

export function StudioHome({onNavigate,onPython,onGreenhouse,onExpedition,onStartMission,onPractice}:Props) {
  const {progress}=useProgress()
  const [selected,setSelected]=useState<Destination|null>(null)
  const [filter,setFilter]=useState<typeof categories[number]>('Все')
  const [more,setMore]=useState(false)
  const [saved,setSaved]=useState<string[]>(()=>{
    try{const value:unknown=JSON.parse(localStorage.getItem(bookmarkKey)||'[]');return Array.isArray(value)?resources.filter(d=>value.includes(d.id)).map(d=>d.id):[]}catch{return []}
  })
  const [storageWarning,setStorageWarning]=useState(false)
  const completed=pythonLessons.filter(l=>progress.completed.includes(l.id)).length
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
          <span>Искра<small>Напарник<span> по Python</span></small></span>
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
      <Atlas onPick={setSelected} covered={!!selected}/>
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
