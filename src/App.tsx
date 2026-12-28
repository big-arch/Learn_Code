import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { AccountDialog } from './components/AccountDialog'
import { AppShell } from './components/AppShell'
import { SectionBoundary } from './components/SectionBoundary'
import { CommandPalette } from './components/CommandPalette'
import { CourseDialog } from './components/CourseDialog'
import { ProgressProvider } from './state/ProgressContext'
import { CoursesView } from './views/CoursesView'
import { StudioHome } from './views/StudioHome'
import { PythonView } from './views/PythonView'
import { PracticeView } from './views/PracticeView'
import type { PracticeTrack } from './lib/practice'
import type { Course, LanguageId, ViewId } from './types'
const VoyageView=lazy(()=>import('./views/VoyageView').then(m=>({default:m.VoyageView})))
const CodeDetective=lazy(()=>import('./views/CodeDetective').then(m=>({default:m.CodeDetective})))
const Iskra=lazy(()=>import('./views/iskra/IskraPractice'))
const GameLab=lazy(()=>import('./views/GameLab').then(m=>({default:m.GameLab})))
const AdventureView=lazy(()=>import('./views/AdventureView').then(m=>({default:m.AdventureView})))
const Arena=lazy(()=>import('./components/Arena').then(m=>({default:m.Arena})))
const MapView=lazy(()=>import('./views/MapView').then(m=>({default:m.MapView})))
const HandbookView=lazy(()=>import('./views/HandbookView').then(m=>({default:m.HandbookView})))
const ProgressView=lazy(()=>import('./views/ProgressView').then(m=>({default:m.ProgressView})))
const GreenhouseView=lazy(()=>import('./views/GreenhouseView').then(module=>({default:module.GreenhouseView})))
const PracticeExpedition=lazy(()=>import('./components/PracticeExpedition').then(module=>({default:module.PracticeExpedition})))

const titles: Record<ViewId, string> = {
  iskra:'Искра — напарник по Python · КодАрена',
  voyage:'Курс на Полярис — КОД:АРЕНА',
  detective:'Детектив кода — КОД:АРЕНА',
  expedition:'Орбитальная почта — КОД:АРЕНА',
  greenhouse:'Умная теплица: условия Python — КОД:АРЕНА',
  practice: 'Практикум: Python, HTML и CSS — КОД:АРЕНА',
  games: 'Игровая мастерская — КОД:АРЕНА',
  adventure: 'Остров Тихой бухты — КОД:АРЕНА',
  home: 'КОД:АРЕНА — программирование через игру',
  courses: 'Курсы — КОД:АРЕНА',
  map: 'Карта знаний — КОД:АРЕНА',
  arena: 'Игровая арена — КОД:АРЕНА',
  progress: 'Мой прогресс — КОД:АРЕНА',
  research: 'Справочник — КОД:АРЕНА',
  python: 'Курс Python — КОД:АРЕНА',
}

function AppContent() {
  const [view, setView] = useState<ViewId>(()=>{
    const play=new URLSearchParams(location.search).get('play')
    if(play==='polaris')return 'voyage'
    if(play==='iskra')return 'iskra'
    return 'home'
  })
  const [voyage,setVoyage]=useState<{chapter:number|null;signal:boolean}>({chapter:null,signal:false})
  const [voyageLesson,setVoyageLesson]=useState<number|null>(null)
  const [caseNumber,setCaseNumber]=useState(0)
  const [iskraLesson,setIskraLesson]=useState<number>()
  const [arenaStart,setArenaStart]=useState<number|null>(null)
  const [activeCourseId, setActiveCourseId] = useState<LanguageId>('python')
  const [detailCourse, setDetailCourse] = useState<Course | null>(null)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [pythonStart, setPythonStart] = useState<number | null>(null)
  const [pythonLesson,setPythonLesson]=useState<number|null>(null)
  const [lessonRequest,setLessonRequest]=useState(0)
  const [orbitStart,setOrbitStart]=useState<number|null>(null)
  const [practiceTrack, setPracticeTrack] = useState<PracticeTrack>('python')
  const [greenStart,setGreenStart]=useState({index:0,review:false})
  const [toast, setToast] = useState('')
  const toastTimer = useRef<number | null>(null)

  const notify = useCallback((message: string) => {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 8000)
  }, [])

  useEffect(() => () => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
  }, [])

  useEffect(() => {
    document.title = titles[view]
  }, [view])

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen(true)
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  const navigate = useCallback((nextView: ViewId) => {
    setVoyageLesson(null)
    setIskraLesson(undefined)
    if(nextView==='voyage')setVoyage({chapter:null,signal:false})
    if(nextView==='detective')setCaseNumber(0)
    if (nextView !== 'python') {setPythonLesson(null);setPythonStart(null)}
    if (nextView !== 'greenhouse') setGreenStart({index:0,review:false})
    if (nextView !== 'expedition') setOrbitStart(null)
    if (nextView !== 'arena') setArenaStart(null)
    setView(nextView)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  const chart=(chapter:number|null=null,signal=false)=>{
    navigate('voyage')
    setVoyage({chapter,signal})
  }
  const investigate=(chapter:number)=>{
    navigate('detective')
    setCaseNumber(chapter)
  }
  const sail=(index:number)=>{
    setVoyageLesson(index)
    setLessonRequest(n=>n+1)
    window.scrollTo({top:0,behavior:'instant'})
  }

  const startMission = useCallback((id: LanguageId, index?:number) => {
    setArenaStart(id==='python'?null:index??null)
    setActiveCourseId(id)
    setDetailCourse(null)
    setPythonStart(null)
    setPythonLesson(id==='python'?index??null:null)
    setOrbitStart(null)
    setView(id === 'python' ? 'python' : 'arena')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  return (
    <AppShell view={view} onNavigate={navigate} onOpenPalette={() => setPaletteOpen(true)}>
      <SectionBoundary key={view} home={view==='home'?undefined:()=>navigate('home')}>
      <Suspense fallback={<div className="loading-screen" role="status">Открываем раздел…</div>}>
      {view === 'home' && <StudioHome onIskra={lesson=>{navigate('iskra');setIskraLesson(lesson)}} onGreenhouse={(index=0,review=false)=>{setGreenStart({index,review});navigate('greenhouse')}} onNavigate={navigate} onPython={(lesson) => {setPythonStart(null); setPythonLesson(lesson ?? null); navigate('python') }} onExpedition={i=>{setOrbitStart(i??null);navigate('expedition')}} onStartMission={startMission} onPractice={track=>{setPracticeTrack(track);navigate('practice')}} />}
      {view === 'expedition' && <Suspense fallback={<div className="loading-screen" role="status">Загружаем орбитальную почту…</div>}><PracticeExpedition startLesson={orbitStart} onBack={()=>navigate('home')}/></Suspense>}
      {view==='voyage' && (voyageLesson===null
        ?<VoyageView initialChapter={voyage.chapter} signal={voyage.signal} onLesson={sail} onDetective={investigate} onIsland={()=>navigate('adventure')}/>
        :<PythonView key={'polaris-'+lessonRequest} campaign startLesson={voyageLesson} onChart={chart} onDetective={investigate}/>)}
      {view==='detective' && <CodeDetective initialCase={caseNumber} onClose={i=>chart(i)}/>}
      {view==='iskra' && <Iskra startLesson={iskraLesson} onLesson={index=>startMission('python',index)} onPractice={()=>investigate(0)}/>}
      {view === 'adventure' && <AdventureView onSignal={()=>chart(null,true)} onCourse={() => { setPythonStart(null); navigate('python') }} />}
      {view === 'python' && <PythonView onChart={chart} key={String(pythonStart)+'-'+String(pythonLesson)+'-'+lessonRequest} onExpedition={()=>navigate('expedition')} startLesson={pythonLesson} startChapter={pythonStart} onGreenhouse={()=>{setGreenStart({index:0,review:false});navigate('greenhouse')}} onAdventure={()=>navigate('adventure')} onPractice={() => { setPracticeTrack('python'); navigate('practice') }} />}
      {view === 'greenhouse' && <Suspense fallback={<div className="loading-screen" role="status">Открываем теплицу…</div>}><GreenhouseView start={greenStart.index} review={greenStart.review} onHome={()=>navigate('home')} onPython={()=>{setPythonStart(1);navigate('python')}}/></Suspense>}
      {view === 'practice' && <PracticeView key={practiceTrack} startTrack={practiceTrack} onPython={chapter => { setPythonStart(chapter); navigate('python') }} />}
      {view === 'courses' && <CoursesView onNavigate={navigate} onOpenCourse={setDetailCourse} onStartMission={startMission} onPractice={track => { setPracticeTrack(track); navigate('practice') }} />}
      {view === 'map' && <MapView onStartMission={startMission} />}
      {view === 'games' && <GameLab />}
      {view === 'arena' && <Arena key={activeCourseId+'-'+arenaStart} startIndex={arenaStart} courseId={activeCourseId} onCourseChange={id=>{setActiveCourseId(id);setArenaStart(null)}} onNotify={notify} />}
      {view === 'progress' && <ProgressView onIskra={()=>navigate('iskra')} onExpedition={()=>navigate('expedition')} onGreenhouse={(index,review)=>{setGreenStart({index,review});navigate('greenhouse')}} onStartMission={startMission} onGames={() => navigate('games')} onPractice={() => navigate('practice')} />}
      {view === 'research' && <HandbookView onPython={index=>startMission('python',index)} />}
      </Suspense>
      </SectionBoundary>
      <AccountDialog />
      <CourseDialog course={detailCourse} onClose={() => setDetailCourse(null)} onStart={index => detailCourse && startMission(detailCourse.id,index)} />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} onNavigate={navigate} onStartMission={startMission} onLesson={i=>{setLessonRequest(n=>n+1);setPythonStart(null);setPythonLesson(i);navigate('python')}} />
      <div className={`toast ${toast ? 'visible' : ''}`} role="status" aria-live="polite" aria-atomic="true">
        {toast && <><CheckCircle2 size={19} aria-hidden="true" /><span>{toast}</span></>}
      </div>
    </AppShell>
  )
}

export default function App() {
  return <ProgressProvider><AppContent /></ProgressProvider>
}
