import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BookOpen, Check, Compass, Footprints, MapPin, MessageCircle, Sparkles } from 'lucide-react'
import { IslandWorld } from '../adventure/IslandWorld'
import { QuestDialog } from '../adventure/QuestDialog'
import { islandQuests } from '../data/adventure'
import { SPAWN } from '../adventure/world'
import type { Position } from '../adventure/world'
import { useProgress } from '../state/useProgress'
import './adventure-harbor.css'

export function AdventureView({onCourse,onSignal}:{onCourse:()=>void;onSignal:()=>void}) {
  const {progress,storageStatus}=useProgress()
  const [position,setPosition]=useState<Position>(SPAWN),[nearby,setNearby]=useState<number|null>(null),[active,setActive]=useState<number|null>(null)
  const [direction,setDirection]=useState({x:0,y:0}),[zoom,setZoom]=useState(1),[destination,setDestination]=useState<{index:number;serial:number}|null>(null)
  const [fallback,setFallback]=useState(false),[message,setMessage]=useState('')
  useEffect(()=>{if(!matchMedia('(max-width:560px)').matches)return;const frame=requestAnimationFrame(()=>document.querySelector('.adventure-stage')?.scrollIntoView({block:'start',behavior:'instant'}));return()=>cancelAnimationFrame(frame)},[])
  const serial=useRef(0),storyPanel=useRef<HTMLDivElement>(null)
  const [solved,setSolved]=useState<number|null>(null),[event,setEvent]=useState<number|null>(null)
  useEffect(()=>{if(event!==null)storyPanel.current?.focus({preventScroll:true})},[event])
  const visualCompleted=solved===null?progress.completed:progress.completed.filter(id=>id!==islandQuests[solved].id)
  const closeQuest=()=>{setActive(null);if(solved!==null){setEvent(solved);setSolved(null)}else requestAnimationFrame(()=>document.querySelector<HTMLElement>('.island-canvas')?.focus({preventScroll:true}))}

  const done=islandQuests.filter(q=>progress.completed.includes(q.id)).length
  const current=Math.max(0,islandQuests.findIndex(q=>!progress.completed.includes(q.id)))
  const finished=done===islandQuests.length
  const quest=islandQuests[current]
  const updatePosition=useCallback((p:Position,n:number|null)=>{setPosition(p);setNearby(n)},[])
  const unavailable=useCallback(()=>setFallback(true),[])
  const interact=(index:number)=>{
    if(!progress.completed.includes(islandQuests[index].id)&&islandQuests.slice(0,index).some(q=>!progress.completed.includes(q.id))){setMessage('Сначала помоги предыдущему жителю: '+quest.npc+'.');return}
    setDirection({x:0,y:0});setActive(index)
  }
  const goTo=(index:number)=>{setEvent(null);if(fallback||index===nearby||islandQuests.slice(0,index).some(q=>!progress.completed.includes(q.id))){interact(index);return}document.querySelector('.adventure-stage')?.scrollIntoView({block:'start',behavior:'instant'});setDestination({index,serial:++serial.current});document.querySelector<HTMLElement>('.island-canvas')?.focus({preventScroll:true})}
  const visit=(index:number)=>{
    const locked=islandQuests.slice(0,index).some(q=>!progress.completed.includes(q.id))
    setMessage(locked?'Сначала помоги предыдущему жителю. Сейчас тебя ждёт '+quest.npc+'.':'')
    if(!locked)goTo(index)
  }
  return <div className="adventure-view">
    <header className="adventure-heading"><div><span className="section-kicker">Python · Приключение</span><h1>Остров Тихой бухты</h1><p>Четыре программы, чтобы открыть путь к маяку и вернуть свет в бухту.</p></div><button className="button secondary" type="button" onClick={onCourse}><BookOpen size={17}/>Курс Python</button></header>
    <section className={`adventure-stage${event!==null?' has-story':''}`} aria-label="Игровой мир">
      <IslandWorld completed={visualCompleted} event={event} paused={active!==null||event!==null} motion={progress.motion} zoom={zoom} direction={direction} destination={destination} onPosition={updatePosition} onInteract={interact} onVisit={visit} onUnavailable={unavailable}/>
      <div className="island-objective"><span><Compass size={18}/>{finished?'Глава пройдена':'Задание '+(current+1)+' из 4'}</span><strong>{finished?'Маяк зажжён':quest.name}</strong><small>{finished?'Лея поймала сигнал SOS.':quest.npc+' · '+quest.topic}</small>{finished&&<button type="button" onClick={onSignal}>Принять SOS</button>}{!finished&&!fallback&&<button type="button" onClick={()=>goTo(current)}><Footprints size={15}/>Идти к цели</button>}{fallback&&!finished&&<button type="button" onClick={()=>interact(current)}>Открыть задание</button>}</div>
      <div className="island-minimap" aria-label="Карта острова">{done===0&&<strong className="map-locked">Карта у Миры</strong>}<svg viewBox="-14 -10 28 20" role="img" aria-label="Твоё положение и четыре жителя">
        <ellipse rx="13" ry="9.2" fill="#ffdfa1"/><ellipse rx="12.2" ry="8.4" fill="#79b95d"/>
        <path d="M-9 5V2L-5 0H6L8 -2" fill="none" stroke="#fff1b4" strokeWidth=".66"/>
        <path d="M-3 -8V8" stroke="#815738" strokeWidth=".49" strokeDasharray=".35 .32"/>
        <path d="M1.8 -10H5.2V10H1.8Z" fill="#1984a7"/>
        {progress.completed.includes(islandQuests[2].id)&&<path d="M1.5 -.9h4v1.8h-4Z" fill="#f7b472"/>}
        <path d="M-11.2 -2V-4H-8.9V-2ZM-7 -3.7V-5.7H-4.6V-3.7Z" fill="#d96437"/>
        <circle cx="9" cy="-4.1" r="1.1" fill={finished?'#ffe06f':'#f3eee7'}/>
        {islandQuests.filter((_,i)=>done>0||i===0).map((q,i)=><circle key={q.id} cx={q.x} cy={q.z} r=".79" stroke="#2b5840" strokeWidth=".2" fill={progress.completed.includes(q.id)?'#238757':i===current?'#ffcb4e':'#dbf2ae'}/>)}<circle cx={position.x} cy={position.z} r=".79" fill="#146be4" stroke="white" strokeWidth=".29"/></svg><span><MapPin size={12}/>{done}/4 жителей получили помощь</span></div>
      {done>0&&<div className="island-inventory" aria-label="Полученные предметы"><span>✦ Искра с тобой</span>{islandQuests.filter(q=>progress.completed.includes(q.id)).map(q=><span key={q.id}>{q.reward}</span>)}</div>}
      {event!==null&&<div ref={storyPanel} tabIndex={-1} className="island-story" role="region" aria-label="Продолжение истории">
        <div className="story-badge">{event===3?'ГЛАВА ПРОЙДЕНА':'МИР ИЗМЕНИЛСЯ'} · +{islandQuests[event].xp} XP</div>
        <h2>{['Искра просыпается','Дорога открыта','На другой берег','Свет Тихой бухты'][event]}</h2>
        <p><strong>{islandQuests[event].npc}:</strong> {event===3?'Видишь огонёк у горизонта? Три коротких вспышки, три длинных, три коротких. Это SOS! Расшифруем позывной корабля?':islandQuests[event].reply}</p>
        <span className="story-reward"><Check size={16}/>{islandQuests[event].effect}</span>
        <div className="story-actions">{event<3?<button className="button primary" type="button" onClick={()=>goTo(event+1)}>Идти к {['Мире','Тиму','Бобу','Лее'][event+1]} <ArrowRight size={18}/></button>:<button className="button primary" type="button" onClick={onSignal}>Ответить на сигнал <ArrowRight size={18}/></button>}<button className="story-explore" type="button" onClick={()=>{setEvent(null);requestAnimationFrame(()=>document.querySelector<HTMLElement>('.island-canvas')?.focus({preventScroll:true}))}}>Исследовать самостоятельно</button></div>
      </div>}
      <label className="island-zoom">Масштаб<input aria-label="Масштаб острова" type="range" min=".7" max="1.5" step=".1" value={zoom} onChange={e=>setZoom(Number(e.target.value))}/></label>
      <div className="island-interaction" aria-live="polite">{nearby!==null&&!fallback?<button type="button" onClick={()=>interact(nearby)}><span>E</span><MessageCircle size={18}/>{islandQuests[nearby].npc}: поговорить</button>:<p>Нажми на жителя или иди по стрелкам</p>}</div>
      <div className="island-dpad" aria-label="Управление героем">{([{label:'Идти вверх',x:0,y:1,icon:ArrowUp,cls:'up'},{label:'Идти влево',x:-1,y:0,icon:ArrowLeft,cls:'left'},{label:'Идти вниз',x:0,y:-1,icon:ArrowDown,cls:'down'},{label:'Идти вправо',x:1,y:0,icon:ArrowRight,cls:'right'}]).map(d=><button type="button" key={d.label} className={d.cls} aria-label={d.label} onKeyDown={e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();setDirection({x:d.x,y:d.y})}}} onKeyUp={()=>setDirection({x:0,y:0})} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);setDirection({x:d.x,y:d.y})}} onPointerUp={()=>setDirection({x:0,y:0})} onPointerCancel={()=>setDirection({x:0,y:0})} onLostPointerCapture={()=>setDirection({x:0,y:0})} onBlur={()=>setDirection({x:0,y:0})}><d.icon size={20}/></button>)}</div>
    </section>
    <div className="island-status" role="status"><Sparkles size={17}/><p>{message || (finished?'У горизонта сигнал бедствия. Прими SOS или продолжай прогулку.':'Нажми на имя жителя или на кнопку «Идти к цели». Для прогулки используй WASD или стрелки.')}</p><small>{storageStatus}</small></div>
    <section className="island-journal" aria-label="Журнал приключения"><div><span className="section-kicker">ЖУРНАЛ ПУТЕШЕСТВИЯ</span><h2>Жители бухты</h2><p>Выполняй задания по порядку. Подсказки жителей помогут написать каждую программу.</p></div><ol>{islandQuests.map((q,i)=>{const complete=progress.completed.includes(q.id),locked=islandQuests.slice(0,i).some(x=>!progress.completed.includes(x.id));return <li key={q.id} className={complete?'done':i===current?'current':''}><span>{complete?<Check size={20}/>:String(i+1).padStart(2,'0')}</span><div><strong>{q.name}</strong><small>{q.topic}</small><p>{complete?q.reward:locked?'Сначала помоги жителю выше':q.npc+' ждёт помощи'}</p></div><button type="button" disabled={locked} onClick={()=>fallback?interact(i):goTo(i)}>{fallback?'Открыть':complete?'Навестить':'Найти'}<ArrowRight size={15}/></button></li>})}</ol></section>
    {finished&&<section className="island-finale"><Sparkles size={28}/><div><h2>Ты зажёг маяк четырьмя программами.</h2><p>В эфире появился неизвестный корабль. Помоги Лее восстановить его позывной.</p></div><button className="button primary" type="button" onClick={onSignal}>Расшифровать сигнал <ArrowRight size={16}/></button></section>}
    {active!==null&&<QuestDialog key={islandQuests[active].id} quest={islandQuests[active]} onSolved={()=>{setSolved(active);setMessage(islandQuests[active].effect)}} onClose={closeQuest}/>}
  </div>
}
