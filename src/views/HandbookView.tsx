import { useState } from 'react'
import { ArrowRight, Check, ChevronDown, Copy, Search, X } from 'lucide-react'
import { pythonLessons, pythonChapters } from '../data/pythonCourse'
import { atlasItems } from '../data/atlas'
import { useProgress } from '../state/useProgress'
import { PythonExperiment } from './PythonExperiment'
import './python-atlas.css'

export function HandbookView({onPython}:{onPython:(index?:number)=>void}) {
  const [query,setQuery]=useState(''),[chapter,setChapter]=useState(-1)
  const [copied,setCopied]=useState(''),[opened,setOpened]=useState('')
  const {progress}=useProgress()
  const term=query.trim().toLowerCase().replaceAll('ё','е')
  const found=pythonLessons.map((l,i)=>({l,i})).filter(({l})=>(chapter===-1||chapter===l.chapter)&&
    [l.title,l.example,pythonChapters[l.chapter].subtitle,...l.theory,l.task].join(' ').toLowerCase().replaceAll('ё','е').includes(term))
  const reset=()=>{setQuery('');setChapter(-1);setOpened('')}
  async function copy(id:string,example:string){
    try{await navigator.clipboard.writeText(example);setCopied(id)}
    catch{setCopied('failed')}
  }
  return <div className="field-guide">
    <div className="chart-head"><div><h1>Справочник Python</h1><p>Найди команду, проверь пример и перейди к нужному уроку.</p></div>
      <label><Search size={20}/><input type="search" aria-label="Найти понятие" value={query}
        onChange={e=>{setQuery(e.target.value);setOpened('')}} placeholder="Например, print или циклы"/>
        {query&&<button type="button" aria-label="Очистить поиск" onClick={()=>setQuery('')}><X size={18}/></button>}</label>
    </div>
    <nav aria-label="Главы справочника">{['Все темы','Основы','Строки и условия','Циклы и списки','Коллекции и функции','Ошибки и файлы','Проект'].map((v,i)=>
      <button key={v} type="button" aria-pressed={chapter===i-1} onClick={()=>{setChapter(i-1);setOpened('')}}>{v}</button>)}</nav>
    <p role="status">Найдено тем · {found.length}</p>
    {found.map(({l,i})=><section key={l.id} className="guide-card">
      <button type="button" id={'topic-'+i} aria-expanded={opened===l.id} onClick={()=>{setOpened(opened===l.id?'':l.id);setCopied('')}}>
        <img src={atlasItems.find(item=>item.id===l.id)?.image} alt=""/>
        <span><small>{pythonChapters[l.chapter].title} · Урок {i+1}</small>{l.title}</span>
        {progress.completed.includes(l.id)&&<Check size={19} aria-label="Урок пройден"/>}<ChevronDown size={20}/>
      </button>
      {opened===l.id&&<div className="guide-body">
        <div>{l.theory.map(t=><p key={t}>{t}</p>)}
        <button className="button primary" type="button" onClick={()=>onPython(i)}>Открыть урок {i+1}<ArrowRight size={16}/></button>
        <button className="button secondary" type="button" onClick={()=>void copy(l.id,l.example)}>
          <Copy size={16}/>{copied===l.id?'Скопировано':'Скопировать исходный пример'}</button>
        {copied==='failed'&&<p role="status">Выдели код и скопируй его вручную.</p>}</div>
        <div className="py-atlas"><PythonExperiment lesson={l}/></div>
      </div>}
    </section>)}
    {!found.length&&<section className="guide-none"><p>Совпадений нет. Попробуй «списки» или «return».</p>
      <button type="button" className="button secondary" onClick={reset}>Показать все темы</button></section>}
  </div>
}
