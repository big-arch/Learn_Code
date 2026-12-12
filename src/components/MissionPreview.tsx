import { Gem, PanelsTopLeft, Radio } from 'lucide-react'
import { RobotWorld } from './RobotWorld'
import { readPondStyle } from '../lib/missionEngine'
import type { CSSProperties } from 'react'
import type { Course, ValidationResult } from '../types'

interface MissionPreviewProps {
  course: Course
  code: string
  result: ValidationResult | null
  step?: number
}

function PondFrog(){
  return <svg aria-label="Лягушка" role="img" viewBox="0 0 128 111">
    <defs>
      <linearGradient id="ma-green" x2=".18" y2="1"><stop stopColor="#d2f06c"/><stop offset=".58" stopColor="#81cf41"/><stop offset="1" stopColor="#339752"/></linearGradient>
    </defs>
    <ellipse cx="64" cy="97" rx="55" ry="9" fill="#04473a" opacity=".46"/>
    {[0,1].map(i=><g key={i} transform={i?'translate(128 0) scale(-1 1)':undefined}>
      <ellipse cx="24" cy="79" rx="15" ry="20" fill="url(#ma-green)" stroke="#216947" strokeWidth="3" transform="rotate(-30 24 79)"/>
      <path d="M30 92Q5 87 7 96Q13 103 38 99" fill="#99d951" stroke="#216947" strokeWidth="3"/>
    </g>)}
    <ellipse cx="64" cy="73" rx="37" ry="28" fill="url(#ma-green)" stroke="#216947" strokeWidth="3"/>
    <ellipse cx="64" cy="77" rx="24" ry="22" fill="#fff7cb"/>
    <path d="M12 53Q12 42 23 34C15-1 54-3 60 20L68 20C77-3 113 1 105 34Q117 40 116 53C116 92 12 92 12 53Z" fill="url(#ma-green)" stroke="#216947" strokeWidth="3"/>
    {[36,92].map(x=><g key={x}>
      <g className="ma-eyes">
        <circle cx={x} cy="29" r="16" fill="#fffff7"/><circle cx={x+3} cy="30" r="10" fill="#152d35"/>
        <circle cx={x+6} cy="26" r="3.6" fill="white"/>
      </g>
      <ellipse cx={x} cy="54" rx="9" ry="5.5" fill="#ffa48c"/>
      <ellipse cx={x<64?45:83} cy="95" rx="11" ry="6" fill="#a9e652" stroke="#216947" strokeWidth="2.8"/>
    </g>)}
    <path d="M50 55Q63 69 78 55" stroke="#253937" strokeWidth="3.5" fill="none" strokeLinecap="round"/>
    <path d="M59 45v.5m10-.5v.5" stroke="#3c8654" strokeWidth="4" strokeLinecap="round"/>
  </svg>
}

const previewStyle=`html{color-scheme:dark}body{margin:0;min-height:100vh;display:grid;place-items:center;gap:12px;background:radial-gradient(1.8px 1.8px at 17px 36px,#ffcfff,transparent) 0 0/73px 65px,radial-gradient(1.5px 1.5px at 26px 7px,#9db9fb,transparent) 0 0/49px 51px,radial-gradient(ellipse at 78% 4%,#4c3177,transparent 70%),radial-gradient(ellipse at 0% 80%,#215389,transparent 60%),#101831;color:#f6f3ff;font:18px system-ui;overflow-wrap:anywhere}main{background:#0a102896;border:1px solid #ffffff40;border-radius:21px;text-align:center;padding:clamp(14px,6vw,40px);min-width:52%;max-width:87%;box-sizing:border-box;box-shadow:0 20px 50px #0911484a}a{color:#ffdc85;text-underline-offset:5px}h1{font-size:clamp(24px,5vw,42px);letter-spacing:-1px;margin:0 0 18px}button{padding:14px 24px;border:0;border-radius:40px;background:#ffdb83;color:#231e19;font-weight:800;font-size:16px}`
export function MissionPreview({ course, code, result, step = 0 }: MissionPreviewProps) {
  const { mission } = course
  const style = { '--course-color': course.color } as CSSProperties
  if(mission.kind==='html'){
    const empty=!code.replace(/<!--[\s\S]*?-->|<\/?main\s*>/g,'').trim()
    return <>
      <div className="ma-scene-label"><Radio size={17}/>Предпросмотр страницы</div>
      <div className="ma-page">
        <iframe title="Предпросмотр HTML-задания" sandbox="" srcDoc={`<!doctype html><html lang="ru"><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'none'"><style>${previewStyle}</style></head><body>${code}</body></html>`} />
        {empty&&<div><PanelsTopLeft size={46} strokeWidth={1.5}/>Добавь заголовок внутри <code>&lt;main&gt;</code></div>}
      </div>
    </>
  }
  if(mission.kind==='css'){
    const pondStyle=readPondStyle(code)
    return <>
      <div className="ma-scene-label"><Radio size={17}/>Пруд · Flexbox</div>
      <div className="ma-pond">
        <span className="ma-sun"/>
        <div className="ma-ridge"/>
        <div className="ma-pond-surface"/>
        <div className="ma-row" style={pondStyle}>
          <div className="ma-lily" style={mission.variant==='center'?{right:'50%',transform:'translateX(50%)'}:undefined}><i/></div>
          <div className="ma-frog"><PondFrog/></div>
        </div>
        <div className="ma-reeds"/>
      </div>
      <div className="ma-pond-key"><code>justify-content</code><span>{pondStyle.display!=='flex'?'Нужен display: flex':pondStyle.justifyContent||'flex-start'}</span></div>
    </>
  }
  const current = result?.positions[step] ?? mission.start ?? { x: 0, y: 2 }
  const outside=current.x<0||current.y<0||current.x>2||current.y>2
  const path = result?.positions.slice(0,step+1).filter(p=>p.x>=0&&p.y>=0&&p.x<3&&p.y<3) ?? []
  const goal=mission.goal??{x:2,y:0}
  return <div style={style}>
    <div className="ma-scene-label"><Gem size={18}/>Путь к кристаллу<span>{outside?'За границей поля':current.x===goal.x&&current.y===goal.y?'Цель достигнута':'Цель · '+(goal.x+1)+' : '+(goal.y+1)}</span></div>
    <RobotWorld position={outside?path.at(-1)??mission.start!:current} goal={goal} path={path} color={course.color} />
  </div>
}
