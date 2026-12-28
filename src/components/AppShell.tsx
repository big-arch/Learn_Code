import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowUpRight, BarChart3, BookOpen, Bot, Check, ChevronDown, Code2, Compass, Gamepad2, Globe2, House, Menu, Orbit, Search, Sparkles, Sprout, UserRound, Ship, ScanSearch, X } from 'lucide-react'
import { LofiPlayer } from './LofiPlayer'
import { useAccount } from '../state/useAccount'
import { useProgress } from '../state/useProgress'
import type { ViewId } from '../types'

const sections = [
  ['home','Главная',House], ['courses','Курсы',BookOpen], ['python','Курс Python',Code2],
  ['practice','Практикум',BookOpen], ['progress','Прогресс',BarChart3],
  ['voyage','Курс на Полярис',Ship], ['iskra','Искра · 48 задач Python',Bot], ['detective','Детектив кода',ScanSearch],
  ['adventure','Приключение',Compass], ['expedition','Орбитальная почта',Orbit],
  ['greenhouse','Умная теплица',Sprout], ['games','Мастерская',Sparkles],
  ['arena','Арена',Gamepad2], ['research','Справочник',BookOpen], ['map','Карта знаний',Globe2],
] as const
const mainLinks = ['home','courses','practice','progress']
const gameLinks = ['voyage','iskra','detective','adventure','expedition','greenhouse','games','arena']

export function AppShell({ view, onNavigate, onOpenPalette, children }: {
  view: ViewId; onNavigate: (view: ViewId) => void; onOpenPalette: () => void; children: ReactNode
}) {
  const {user,device,configured,setOpen}=useAccount()
  const {progress}=useProgress()
  const [menu,setMenu]=useState<'games'|'all'|null>(null)
  const header=useRef<HTMLElement>(null),trigger=useRef<HTMLButtonElement|null>(null)
  useEffect(()=>{
    const outside=(event:Event)=>{
      const target=event.target as Element
      if(!header.current?.contains(target)||!target.closest('.music-dock'))header.current?.querySelector('details')?.removeAttribute('open')
      if(!target.closest('.atlas-popover, .atlas-toggle'))setMenu(null)
    }
    const escape=(e:KeyboardEvent)=>{
      if(e.key!=='Escape')return
      const music=header.current?.querySelector('details[open]')
      if(music){music.removeAttribute('open');music.querySelector('summary')?.focus()}
      if(menu){setMenu(null);trigger.current?.focus()}
    }
    document.addEventListener('pointerdown',outside)
    document.addEventListener('focusin',outside)
    document.addEventListener('keydown',escape)
    return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('focusin',outside);document.removeEventListener('keydown',escape)}
  },[menu])
  const go=(id:ViewId)=>{setMenu(null);onNavigate(id)}
  const toggle=(id:'all'|'games',button:HTMLButtonElement,keyboard:boolean)=>{
    trigger.current=button
    setMenu(menu===id?null:id)
    if(keyboard&&menu!==id)requestAnimationFrame(()=>header.current?.querySelector<HTMLButtonElement>('.atlas-popover button')?.focus())
  }
  return <div className={'app-shell atlas-shell'+(view==='adventure'?' adventure-mode':'')} data-page={view} data-motion={progress.motion?'on':'off'}>
    <a className="skip-link" href="#main-content">Перейти к содержанию</a>
    <div className="workspace">
      <header className="topbar atlas-bar" ref={header}>
        <div className="atlas-bar-inner">
          <button className="atlas-brand" type="button" onClick={()=>go('home')} aria-label="КОД:АРЕНА — на главную">
            <img src={import.meta.env.BASE_URL+'iskra.svg'} alt="" width="44" height="44"/>Код<span>Арена</span>
          </button>
          <nav className="atlas-nav" aria-label="Основная навигация">
            {sections.filter(([id])=>mainLinks.includes(id)&&id!=='progress').map(([id,label])=>
              <button type="button" key={id} aria-current={view===id?'page':undefined} onClick={()=>go(id)}>{label}</button>)}
            <button type="button" className="atlas-toggle" aria-expanded={menu==='games'} aria-current={gameLinks.includes(view)?'page':undefined} onClick={e=>toggle('games',e.currentTarget,e.detail===0)}>Игры<ChevronDown size={15}/></button>
            <button type="button" aria-current={view==='progress'?'page':undefined} onClick={()=>go('progress')}>Прогресс</button>
          </nav>
          <div className="atlas-tools">
            <button className="atlas-tool" type="button" onClick={onOpenPalette} title="Поиск (Ctrl + K)" aria-label="Открыть быстрый поиск"><Search size={20}/></button>
            <LofiPlayer/>
            {configured?<button type="button" className="atlas-account" onClick={()=>setOpen(true)} aria-label={user||device?'Открыть аккаунт':'Подключить синхронизацию'}><UserRound size={17}/><span>{user||device?'Аккаунт':'Войти'}</span></button>
            :<button type="button" className="atlas-account" onClick={()=>go('progress')} aria-label="Открыть профиль и прогресс"><UserRound size={17}/><span>{progress.xp} XP</span></button>}
            <button type="button" className="atlas-tool atlas-toggle" onClick={e=>toggle('all',e.currentTarget,e.detail===0)} aria-expanded={menu==='all'} aria-label={menu==='all'?'Закрыть меню':'Все разделы'}>{menu==='all'?<X size={20}/>:<Menu size={20}/>}</button>
          </div>
          {menu&&<nav className={'atlas-popover side-nav '+(menu==='games'?'atlas-game-menu':'')} aria-label={menu==='games'?'Игры и мастерские':'Все разделы'}>
            <div><strong>{menu==='games'?'Игры и мастерские':'Все разделы'}</strong><span>{progress.xp} XP</span></div>
            {sections.filter(([id])=>menu==='all'||gameLinks.includes(id)).map(([id,label,Icon])=>
              <button type="button" key={id} aria-current={view===id?'page':undefined} onClick={()=>go(id)}>
                <Icon size={18}/>{label}{view===id?<Check size={15}/>:<ArrowUpRight size={15}/>}
              </button>)}
          </nav>}
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>{children}</main>
    </div>
  </div>
}
