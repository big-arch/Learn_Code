import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, Package, Mail } from 'lucide-react'
import type { PythonResult, PythonVariable } from '../lib/pythonRunner'

function Harbor({active,hasCargo}:{active:boolean;hasCargo:boolean}) {
  return <svg viewBox="0 0 480 221" role="img" aria-label="Почтовый причал и маяк Тихой бухты" className="parcel-harbor" data-running={active}>
    <defs>
      <linearGradient id="port-sky" x2="0" y2="1">
        <stop stopColor="#6657b4"/><stop offset=".44" stopColor="#fe8485"/><stop offset=".8" stopColor="#ffd486"/>
      </linearGradient>
      <linearGradient id="port-water" x2="0" y2="1"><stop stopColor="#4ba6b3"/><stop offset="1" stopColor="#264666"/></linearGradient>
      <linearGradient id="port-hull" x2="0" y2="1"><stop stopColor="#f4bc4d"/><stop offset="1" stopColor="#db531e"/></linearGradient>
      <linearGradient id="port-ray"><stop stopColor="#fff6aa" stopOpacity=".9"/><stop offset="1" stopColor="#fffa99" stopOpacity="0"/></linearGradient>
      <g id="port-tree">
        <path d="M0 0V-38" stroke="#5b372e" strokeWidth="4"/>
        <path d="M0-60L-11-37H-6L-16-20H-10L-19-7H17L10-20H16L6-37H11Z" fill="#225866"/>
        <path d="M0-60V-7H17L10-20H16L6-37H11Z" fill="#12354f"/>
      </g>
      <g id="port-house">
        <path d="M-13 0V-18L0-33L13-18V0Z" fill="#ffe5a6"/>
        <path d="M13 0V-18L0-33H25L40-18V0Z" fill="#b8604f"/>
        <path d="M-17-16L0-35H25L43-16H13L0-29L-13-16Z" fill="#653153"/>
        <path d="M-8-16H-2V-9H-8ZM3-16H9V-9H3ZM20-12H28V-7H20Z" fill="#ffce58"/>
      </g>
      <g id="port-pile"><rect x="-6" y="-28" width="12" height="48" rx="2" fill="#492e45"/><rect x="-8" y="-31" width="16" height="7" rx="3" fill="#eea658"/><path d="M-7-21H7M-7-17H7" stroke="#e49653" strokeWidth="2.6"/></g>
    </defs>
    <rect width="480" height="221" fill="url(#port-sky)"/>
    <circle cx="309" cy="100" r="68" fill="#ffcf6f" opacity=".2"/>
    <circle cx="309" cy="100" r="48" fill="#ffe688" opacity=".47"/>
    <circle cx="309" cy="100" r="41" fill="#fff1a5"/>
    <path fill="#ffccae" opacity=".6" d="M-20 48Q2 21 28 31Q54-1 81 32Q112 20 118 41Q147 38 153 48ZM338 43Q353 32 372 35Q392 9 412 27Q446 15 462 40L490 43ZM225 89Q229 77 256 81Q267 66 288 78Q301 72 310 89Z"/>
    <path d="M172 48q7-4 12 2q3-7 11-6m10-16q6-1 10 3q1-6 8-7m151 38q5-4 9 1q3-6 9-6" fill="none" stroke="#663257" strokeWidth="2.1" strokeLinecap="round"/>
    <path fill="#9f5d8b" d="M0 114L52 79L116 97L157 75L224 114L292 133L413 73L480 91V146H0Z"/>
    <path fill="#5b5387" d="M0 132L88 102L142 93L240 136L351 126L404 98L480 77V159H0Z"/>
    <path fill="url(#port-water)" d="M0 133H480V221H0Z"/>
    <path fill="#ffe692" opacity=".75" d="M283 133H339L322 136H301ZM276 138H343L318 141H295ZM264 144H355L312 147H296ZM310 150H348L302 153H282ZM249 156H336L315 159H258ZM259 166H326L318 169H283Z"/>
    <path fill="#243858" d="M-5 103L45 88L107 114L163 115L206 141H0ZM373 139L394 119L441 117L459 84H480V141Z"/>
    <use href="#port-tree" transform="translate(16 115) scale(1.24)"/><use href="#port-tree" transform="translate(40 117) scale(.86)"/>
    <use href="#port-tree" transform="translate(439 133)"/><use href="#port-tree" transform="translate(471 133) scale(1.25)"/>
    <use href="#port-house" transform="translate(397 129) scale(.81)"/>
    <use href="#port-house" transform="translate(129 126) scale(.9)"/>
    <g transform="translate(81 120)">
      <path d="M-13 0L-8-67H8L13 0Z" fill="#fff2c9"/>
      <path d="M-10-43H10L11-30H-11ZM-12-18H12L13-5H-13Z" fill="#d44c42"/>
      <path d="M0 0V-67H8L13 0Z" fill="#723452" opacity=".31"/>
      <rect x="-10" y="-83" width="20" height="17" rx="2" fill="#ffed8d" stroke="#283451" strokeWidth="3"/>
      <path d="M-16-83L0-96L16-83ZM-15-68H15V-62H-15Z" fill="#1c3754"/>
      <path d="M0-96V-103" stroke="#24304a" strokeWidth="3"/>
      <path className="harbor-beam" d="M7-78L184-102V-23L7-71Z" fill="url(#port-ray)"/>
      <circle cy="-74" r="5" fill="#fff8ca"/>
      <path d="M-3-45V-52Q0-56 3-52V-45Z" fill="#333653"/>
    </g>
    <path fill="#1a304e" d="M0 115L43 104L105 122L156 127L185 147H0Z"/>
    <g className="port-boat" transform="translate(264 161)">
      <ellipse cy="5" rx="69" ry="5" fill="#173750" opacity=".46"/>
      <path d="M-53-14H58L48-3Q44 1 33 1H-32Q-43 0-53-14Z" fill="url(#port-hull)"/>
      <path d="M-52-10H55L52-6H-48Z" fill="#fff1be"/>
      <path d="M-31-14V-43H-1L6-14Z" fill="#ffedca"/>
      <path d="M-36-43H3L5-39H-34Z" fill="#182e4e"/>
      <path d="M-26-36H-16V-25H-26ZM-12-36H-4L-2-25H-12Z" fill="#3b7392"/>
      <path d="M-23-44V-56" stroke="#243754" strokeWidth="4"/><path d="M-23-60L-40-56L-23-51Z" fill="#ed5540"/>
      {hasCargo&&<g><rect x="8" y="-30" width="20" height="16" rx="2" fill="#f2a339"/><rect x="29" y="-30" width="20" height="16" rx="2" fill="#cf6632"/><path d="M18-29V-20M39-29V-20" stroke="#ffefc2" strokeWidth="5"/></g>}
      <circle cx="-24" cy="-9" r="7" fill="#203d54" stroke="#ffb563" strokeWidth="3"/>
    </g>
    <path d="M0 159H39M123 158H179M159 170H197M361 159H396M351 169H369M431 151H465" stroke="#86dace" strokeWidth="3" strokeLinecap="round"/>
    <path d="M0 187L480 177V221H0Z" fill="#a8513e"/><path d="M0 187L480 177" stroke="#ffc579" strokeWidth="6"/>
    {[25,130,379,456].map((x,i)=><use key={x} href="#port-pile" x={x} y={185-i*2}/>)}
    <path d="M0 196L480 185V221H0Z" fill="#382c46"/>
    <path d="M0 197L480 186" stroke="#e1975a" strokeWidth="6"/>
    <path d="M0 208L480 197M0 220L480 209" stroke="#804244" strokeWidth="9"/>
  </svg>
}

function numbers(vars: PythonVariable[], name: string): number[] {
  try { const value = JSON.parse(vars.find(v => v.name === name)?.value ?? '[]'); return Array.isArray(value) && value.every(n => typeof n === 'number') ? value.slice(0, 16) : [] } catch { return [] }
}

export function ParcelTrace({ result, source, motion }: { result: PythonResult | null; source: string; motion: boolean }) {
  const [step, setStep] = useState(() => result && (!motion || matchMedia('(prefers-reduced-motion: reduce)').matches) ? Math.max(0,result.trace.length-1+Number(result.traceTruncated)) : 0), [playing, setPlaying] = useState(() => Boolean(result && !result.error && result.trace.length > 1 && motion && !matchMedia('(prefers-reduced-motion: reduce)').matches))
  const trace = result ? result.traceTruncated ? [...result.trace, { line: 0, variables: result.variables, output: result.output }] : result.trace : []
  const snapshot = trace[step], vars = snapshot?.variables ?? result?.variables ?? []
  const count = trace.length
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const pause = () => { if (document.hidden || media.matches) setPlaying(false) }
    document.addEventListener('visibilitychange', pause); media.addEventListener('change', pause)
    return () => { document.removeEventListener('visibilitychange', pause); media.removeEventListener('change', pause) }
  }, [])
  useEffect(() => {
    if (!playing || step >= count - 1) return
    const timer = setTimeout(() => { setStep(s => s + 1); if (step + 1 >= count - 1) setPlaying(false) }, 850)
    return () => clearTimeout(timer)
  }, [playing, step, count])
  const weights = numbers(vars, 'weights'), heavy = numbers(vars, 'heavy')
  const read=(name:string)=>vars.find(v=>v.name===name)?.value.replace(/^['"]|['"]$/g,'')
  const caption=read('message') ?? read('place') ?? read('route') ?? read('total_fee') ?? read('total') ?? read('scanned') ?? read('weight')
  const label=read('message')?'Сообщение':read('place')?'Адрес':read('route')?'Способ доставки':read('total_fee')?'Общая стоимость':read('total')?'Количество посылок':read('scanned')?'Считано сканером':'Вес посылки'
  const showWeights=vars.some(v=>v.name==='weights')
  const showHeavy=vars.some(v=>v.name==='heavy')
  return <section className="parcel-trace" aria-label="Почтовая лента выполнения" data-animate={motion ? 'yes' : 'no'}>
    <header><Mail size={20}/><div><strong>Почта Тихой бухты</strong><span>{snapshot ? `Шаг ${step + 1} из ${count}` : 'Станция ждёт твою программу'}</span></div></header>
    <div className="parcel-station">
      <Harbor active={playing&&!!snapshot} hasCargo={!!snapshot?.output}/>
      {showWeights && <div className="parcel-belt" aria-label="Веса посылок">{weights.length ? weights.map((n,i)=><span key={i} className={read('weight')===String(n)?'weighing':''}><Package size={21}/><b>{n} кг</b></span>):<small>weights = {read('weights')}</small>}</div>}
      {showHeavy && <div className="parcel-tray"><span>Отобрано для тележки</span><div>{heavy.length ? heavy.map((n,i)=><b key={i}><Package size={17}/>{n} кг</b>):<small>heavy = {read('heavy')}</small>}</div></div>}
      {snapshot && <div key={step} className="parcel-ticket"><small>{caption!==undefined?label:snapshot.output?'Вывод Python':'Сейчас в работе'}</small><strong>{caption??(snapshot.output||'Строка '+snapshot.line)}</strong></div>}
    </div>
    {snapshot ? <>
      <div className="parcel-source"><small>{snapshot.line ? `Строка ${snapshot.line}` : 'Итог всей программы'}</small><code>{snapshot.line ? source.split('\n')[snapshot.line - 1] : 'Программа завершена'}</code></div>
      <div className="parcel-controls"><button type="button" aria-label="Назад по выполнению" disabled={!step} onClick={() => { setPlaying(false); setStep(s => s - 1) }}><ChevronLeft size={17}/></button><button type="button" onClick={() => { if (step >= count - 1) setStep(0); setPlaying(!playing && count > 1) }}>{playing ? <Pause size={16}/> : <Play size={16}/>} {playing ? 'Пауза' : 'По шагам'}</button><button type="button" aria-label="Вперёд по выполнению" disabled={step >= count - 1} onClick={() => { setPlaying(false); setStep(s => s + 1) }}><ChevronRight size={17}/></button><button type="button" onClick={() => { setPlaying(false); setStep(count - 1) }}>Итог</button></div>
      <dl className="parcel-values">{vars.map(v => <div key={v.name}><dt>{v.name}<small>{v.type}</small></dt><dd>{v.value}</dd></div>)}</dl>
      {snapshot.output && <pre className="parcel-output">{snapshot.output}</pre>}
      {result?.traceTruncated && <p className="practice-note">Записаны первые 120 шагов. «Итог» показывает финальные значения.</p>}
    </> : <p className="practice-note">Запусти программу. Переключай шаги, чтобы проследить за значениями и найти строку, которая меняет результат.</p>}
  </section>
}
