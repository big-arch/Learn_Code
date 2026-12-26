import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronLeft, ChevronRight, CircleCheck, Compass, Radio, ScanSearch, Ship, X } from 'lucide-react'
import { PYTHON_PRACTICE_VERSION } from '../lib/pythonCompletion'
import { ports, dispatches, voyageState, suggestedCase } from '../data/voyage'
import { pythonLessons } from '../data/pythonCourse'
import { investigations } from '../data/detectiveCases'
import { solvedCases } from '../lib/detectiveStorage'
import { useProgress } from '../state/useProgress'
import { VoyageSea } from '../components/VoyageSea'
import { PolarisRadio } from '../components/PolarisRadio'
import './voyage.css'

interface VoyageProps {
  initialChapter:number|null
  signal:boolean
  onLesson:(index:number)=>void
  onDetective:(chapter:number)=>void
  onIsland:()=>void
}

const art=(n:number)=>import.meta.env.BASE_URL+'atlas/'+String(n).padStart(2,'0')+'.webp'
const two=(n:number)=>String(n).padStart(2,'0')

export function VoyageView({initialChapter,signal,onLesson,onDetective,onIsland}:VoyageProps){
  const {progress}=useProgress()
  const {chapters,cleared,total,next,finished}=voyageState(pythonLessons,progress.completed)
  const [chosen,choose]=useState(initialChapter)
  const [panel,setPanel]=useState<'radio'|'log'|null>(signal?'radio':null)
  const modal=useRef<HTMLDialogElement>(null)
  const selected=chosen??next?.chapter??(ports.length-1)
  const port=ports[selected], chapter=chapters[selected], complete=cleared[selected]===chapter.length
  const first=chapter.find(step=>!step.done)
  const cases=solvedCases()
  const solved=cases.includes(selected)
  const clue=suggestedCase(Object.values(progress.learning??{}),cases,PYTHON_PRACTICE_VERSION)
  const revisit=clue&&pythonLessons.find(l=>l.id===clue.lesson)
  const change=(i:number)=>choose((i+ports.length)%ports.length)
  useEffect(()=>{
    if(!panel)return
    const dialog=modal.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[panel])
  return <div className="polaris">
    <header className="pl-header">
      <div>
        <div className="pl-label"><Compass size={16}/> Приключение на Python</div>
        <h1>Курс на <em>Полярис</em></h1>
      </div>
      <div className="pl-tools">
        <button type="button" className="pl-radio" onClick={()=>setPanel('radio')}><Radio size={20}/>Сигнал SOS</button>
        <button type="button" onClick={()=>setPanel('log')}><BookOpen size={18}/>Бортовой журнал</button>
      </div>
    </header>
    {finished&&<section className="pl-end"><img src={art(36)} alt=""/><div><strong>Все 24 миссии пройдены!</strong>
      <p>С орбиты видны огни всех шести островов. «Полярис» на связи, смена окончена. В журнале собрана история твоего путешествия.</p></div>
    </section>}
    <div className="pl-grid">
      <section className="pl-chart">
        <VoyageSea selected={selected} cleared={cleared} onSelect={change} motion={progress.motion&&!panel}/>
        <div className="pl-caption">
          <span><Ship size={18}/>Выбери остров на карте</span>
          <strong>{total} из {pythonLessons.length} миссий</strong>
        </div>
        <div className="pl-progress" aria-hidden="true">
          {chapters.map((ch,c)=><span key={c}>{ch.map(s=><i key={s.index} className={s.done?'done':s.index===next?.index?'current':''}/>)}</span>)}
        </div>
        {clue&&revisit&&<button type="button" className="pl-review" onClick={()=>onDetective(clue.index)}>
          <ScanSearch size={26}/><span><strong>Закрепи тему · {investigations[clue.index].skill}</strong>
          <small>{clue.helped?'Ты решал с подсказкой':'Осталась ошибка'} в уроке «{revisit.title}». Попробуй дело «{investigations[clue.index].title}».</small></span><ArrowRight size={19}/>
        </button>}
      </section>

      <section className="pl-port" aria-label="Миссии острова">
        <div className="pl-port-head">
          <span className="pl-label">Остров {two(selected+1)} / 06</span>
          <div>
            <button type="button" aria-label="Предыдущий остров" onClick={()=>change(selected-1)}><ChevronLeft size={18}/></button>
            <button type="button" aria-label="Следующий остров" onClick={()=>change(selected+1)}><ChevronRight size={18}/></button>
          </div>
        </div>
        <div className="pl-report" key={selected} aria-live="polite">
          <h2>{port.name}</h2>
          <p>{complete?port.after:port.intro}</p>
          <div className="pl-steps">
            {chapter.map(s=><button type="button" key={s.index} className={s.done?'reached':first===s?'target':''} onClick={()=>onLesson(s.index)}>
              <span>{s.done?<><Check size={19}/><span className="assist-sr-only">Пройдено</span></>:two(s.index+1)}</span>
              <span><strong>{dispatches[s.index].title}</strong><small>{pythonLessons[s.index].title}</small></span>
              <ArrowRight size={19} aria-hidden="true"/>
            </button>)}
          </div>
          {complete&&<button className="pl-earned" type="button" onClick={()=>setPanel('log')}><CircleCheck size={18}/>Получено · {port.item}<ArrowRight size={16}/></button>}
          {complete&&next&&<button className="pl-next" type="button" onClick={()=>change(next.chapter)}>Дальше · {ports[next.chapter].name}<ArrowRight size={18}/></button>}
        </div>
        <button className="pl-case" type="button" onClick={()=>onDetective(selected)}>
          <ScanSearch size={27}/><span><small>Детектив кода · {solved?'Дело раскрыто':'Дело '+two(selected+1)}</small>
          <strong>{investigations[selected].title}</strong></span><ArrowRight size={19}/>
        </button>
      </section>
    </div>
    <footer className="pl-bottom">
      <button type="button" onClick={onIsland}><ArrowLeft size={17}/>Остров Тихой бухты</button>
      <span>Прогресс общий с курсом Python. Раскрыто дел · {cases.length} из {ports.length} на этом устройстве</span>
    </footer>
    {panel&&<dialog ref={modal} className="pl-modal" aria-label={panel==='radio'?'Сигнал SOS':'Бортовой журнал'}
      onClick={e=>{if(e.target===e.currentTarget)setPanel(null)}} onCancel={e=>{e.preventDefault();setPanel(null)}}>
      <div className="pl-page">
        <button className="pl-close" type="button" onClick={()=>setPanel(null)} aria-label="Закрыть"><X size={20}/></button>
        {panel==='radio'?<PolarisRadio onEnter={()=>{choose(next?.chapter??0);setPanel(null)}}/>:<>
          <h2>Бортовой журнал</h2>
          <p>{total} из {pythonLessons.length} миссий. Выполни четыре миссии на острове, чтобы поднять флаг и получить предмет для корабля.</p>
          {chapters.map((ch,i)=><section className="pl-log" key={i}>
            <button type="button" onClick={()=>{choose(i);setPanel(null)}}>
              <img src={art(ports[i].art)} alt=""/><span><strong>{ports[i].name}</strong>
                <small>{cleared[i]===ch.length?'✓ Получено · ':cleared[i]+' / '+ch.length+' · '}{ports[i].item}</small></span><ArrowRight size={20}/>
            </button>
            {ch.filter(step=>step.done).map(s=><p key={s.index}><b>{two(s.index+1)}</b> {dispatches[s.index].result}</p>)}
          </section>)}
        </>}
      </div>
    </dialog>}
  </div>
}
