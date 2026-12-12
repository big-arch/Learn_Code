import { useMemo, useState } from 'react'
import { ArrowRight, BookOpen, Check, Clock3, Play, Search, SlidersHorizontal, X } from 'lucide-react'
import { courses } from '../data/courses'
import { routeFor } from '../lib/courseRoute'
import { useProgress } from '../state/useProgress'
import type { Course, LanguageId, ViewId } from '../types'
import { art, featured } from '../data/atlas'
import { expeditionLessons } from '../data/expedition'
import { pythonLessons } from '../data/pythonCourse'
import { islandQuests } from '../data/adventure'
import { greenhouseLessons } from '../lib/greenhouse'
import { LearningPaths } from './PracticeView'
import type { PracticeTrack } from '../lib/practice'

interface CoursesViewProps {
  onNavigate: (view:ViewId)=>void
  onOpenCourse: (course: Course) => void
  onStartMission: (id: LanguageId, index?: number) => void
  onPractice: (track: PracticeTrack) => void
}

type LevelFilter = 'all' | 'Новичок' | 'Базовый'

export function CoursesView({ onOpenCourse, onStartMission, onPractice, onNavigate }: CoursesViewProps) {
  const { progress } = useProgress()
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState<LevelFilter>('all')
  const [language, setLanguage] = useState<LanguageId | 'all'>('all')

  const filtered = useMemo(() => courses.filter((course) => {
    const matchesQuery = `${course.name} ${course.tagline} ${course.description} ${course.skills.join(' ')} ${routeFor(course, []).steps.map(step => step.title).join(' ')}`.toLowerCase().includes(query.toLowerCase().trim())
    return matchesQuery && (level === 'all' || course.level === level) && (language === 'all' || course.id === language)
  }), [query, level, language])

  const clearFilters = () => { setQuery(''); setLevel('all'); setLanguage('all') }

  return (
    <div className="courses-view view-enter">
      <div className="view-heading"><div><h1>Курсы и игры</h1><p>Для первого знакомства с кодом выбери «Python с нуля». В играх можно сразу применить то, что узнал.</p></div></div>
      <section aria-label="Программы Python" className="atlas-covers course-trails">
        {featured.slice(0,4).map((item,index)=>{
          const units=[pythonLessons,islandQuests,expeditionLessons,greenhouseLessons][index]
          const count=units.filter(l=>progress.completed.includes(l.id)).length
          return <article key={item.id} className="atlas-cover"><button type="button" className="atlas-cover-link" onClick={()=>onNavigate(item.view)}>
            <span className="atlas-cover-art"><img src={item.image} alt=""/><span>{item.meta}</span></span>
            <span className="atlas-cover-name">{item.title}<ArrowRight size={19}/></span>
            <span className="atlas-cover-meta">{count?'Пройдено '+count+' из '+units.length:item.description}</span>
          </button></article>
        })}
      </section>
      <h2>Языки и технологии</h2>
      <div className="catalog-controls">
        <label className="catalog-search"><Search size={18} aria-hidden="true" /><span className="visually-hidden">Поиск курсов</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Язык, навык или урок" />{query && <button type="button" onClick={() => setQuery('')} aria-label="Очистить поиск"><X size={16} /></button>}</label>
        <div className="level-filters" aria-label="Фильтр по уровню"><SlidersHorizontal size={17} aria-hidden="true" />{(['all', 'Новичок', 'Базовый'] as const).map((item) => <button type="button" key={item} className={level === item ? 'active' : ''} onClick={() => setLevel(item)} aria-pressed={level === item}>{item === 'all' ? 'Все уровни' : item}</button>)}</div>
      </div>
      <div className="language-filters" aria-label="Фильтр по языку"><button type="button" className={language === 'all' ? 'active' : ''} onClick={() => setLanguage('all')}>Все языки <span>{courses.length}</span></button>{courses.map((course) => <button type="button" key={course.id} className={language === course.id ? 'active' : ''} onClick={() => setLanguage(course.id)}>{course.name}</button>)}</div>

      <div className="catalog-summary"><span>Найдено: <strong>{filtered.length}</strong></span></div>

      {filtered.length > 0 ? <div className="catalog-grid">{filtered.map(course => {
        const { complete: done, done: count, next, nextIndex, steps } = routeFor(course, progress.completed)
        return (
          <article className="catalog-card" key={course.id} style={{ '--course-color': course.color } as React.CSSProperties}>
            <div className="catalog-card-visual">
              <img src={art(course.id)} alt="" loading="lazy" />
              <span className="catalog-level">{course.level}</span>
            </div>
            <div className="catalog-card-content">
              <div className="catalog-title"><div><h2>{course.name}</h2><p>{course.tagline}</p></div>{done && <span className="completed-chip"><Check size={13} /> {course.id==='python'?'КУРС ПРОЙДЕН':'СТАРТ ПРОЙДЕН'}</span>}</div>
              <p className="catalog-description">{course.description}</p>
              <div className="skill-pills">{course.skills.map((skill) => <span key={skill}>{skill}</span>)}</div>
              <div className="catalog-facts"><span><BookOpen size={15} />{course.id === 'python' ? `${steps.length} урока` : `${steps.length} миссии`}</span><span><Clock3 size={15} />{course.id === 'python' ? '4–6 часов' : '10–15 минут'}</span></div>
              <div className="project-line"><span>{done ? 'ПОВТОРИТЬ' : count ? 'ДАЛЬШЕ' : 'СТАРТ'}</span><strong>{next.title}</strong></div>
              <div className="catalog-card-actions"><button className="button secondary" type="button" onClick={() => onOpenCourse(course)}>Программа</button><button className="button primary" type="button" onClick={() => onStartMission(course.id, nextIndex)}><Play size={16} fill="currentColor" />{done ? 'Повторить' : count ? 'Продолжить' : 'Начать'}<ArrowRight size={16} /></button></div>
            </div>
          </article>
        )
      })}</div> : <div className="catalog-empty"><Search size={36} /><h2>Такого маршрута пока нет</h2><p>Попробуй изменить запрос или сбросить фильтры.</p><button className="button primary" type="button" onClick={clearFilters}>Сбросить фильтры</button></div>}
      <LearningPaths onOpen={onPractice}/>
    </div>
  )
}
