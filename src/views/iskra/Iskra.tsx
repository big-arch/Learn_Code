import {useCallback,useEffect,useRef,useState} from 'react'
import type { CSSProperties, RefObject } from 'react'
import {useProgress} from '../../state/useProgress'
import {Copy,ChevronDown,ChevronLeft,ChevronRight,ArrowRight,ArrowUp,Check,CheckCheck,BookOpen,Lightbulb,RotateCcw,Sparkles,Play,Pause,Bug,GraduationCap,Info,CodeXml,MessageCircle,CheckCircle2,CircleAlert,FlaskConical,MapPin,X,Flag,RadioTower,Telescope,Wind,UnlockKeyhole,LockKeyhole,MousePointerClick} from 'lucide-react'
import {cards} from './cards'
import type {Run} from './cards'
import './iskra.css'
import {menu,goals,exercise,compare,explainQuestion} from './coach'
import {SparkWorkshop} from '../../components/SparkWorkshop'

const labels=['Напарник','Отладчик','Я объясню']
const roleIcons=[MessageCircle,Bug,GraduationCap]
const icons=[RadioTower,Telescope,Wind]
const files=['beacon.py','dome.py','mill.py']
const start=(id:number)=>({value:exercise[id].test,variant:0,tested:false,hint:0,selected:-1,transfer:-1,
  line:0,role:0,cursor:0,notice:'',prompt:'',reveal:false,predict:false,guess:'',entry:'',reply:exercise[id].intro})
type Progress=ReturnType<typeof start>
const finished=(s:Progress,id:number)=>s.tested&&cards[id].variants[s.variant].samples.every(a=>a.ok)&&s.selected===exercise[id].correct&&s.transfer===exercise[id].result
// Only the three earned badges survive navigation. Questions and the account's
// course progress stay separate, including when the browser blocks storage.
const badgeKey='code-arena-iskra-badges-v1'
function restoreBadges(){
 let marks=''
 try {marks=sessionStorage.getItem(badgeKey)||''} catch { /* private session */ }
 return cards.map((card,id)=>{
  const s=start(id)
  if(marks[id]!=='1')return s
  const variant=card.variants.findIndex(v=>v.samples.every(run=>run.ok))
  return {...s,variant,tested:true,selected:exercise[id].correct,transfer:exercise[id].result,
    reply:card.conclusion,notice:'Задача решена'}
 })
}
const format=(s:string)=>s.split(/(\b(?:input|int|print|range)\b|\b(?:if|else|for|in)\b|\d+|"[^"]*"|[()])/).map((word,i)=>(
  <span key={i} className={/^(input|int|print|range)$/.test(word)?'fn':/^(if|else|for|in)$/.test(word)?'keyword':/^\d/.test(word)?'num':/^"/.test(word)?'str':/^[()]/.test(word)?'parens':''}>{word}</span>))
const html=(s:string)=>s.split(/(range\([^)]+\)|\b(?:turns|boats|flashes|energy|if|else|for|stars|int|input|print|range|i)\b)/).map((word,i)=>i%2?<code key={i}>{word}</code>:word)
function readStep(id:number,sample:Run,idx:number,variant:number){
  const [n,vars,out]=sample.steps[idx]
  const get=(k:string)=>vars.find(v=>v[0]===k)?.[1]
  if(n===1)return 'Ввод «'+sample.value+'» стал целым числом. Оно хранится в '+vars[0]?.[0]+'.'
  if(out)return 'В консоль попало «'+out+'». '+(sample.ok?'На этом примере ответ верный.':'Нужно «'+sample.goal+'». Вернись к строке '+cards[id].problem+'.')
  if(id===0)return 'Получаем '+sample.value+[' + 2',' × 2','²'][variant]+' = '+get('flashes')+'. '+(sample.ok?'Теперь число хранится в flashes.':'А маяку нужно '+sample.goal+'. Здесь и разошлись результаты.')
  if(id===1)return 'Проверка '+cards[1].variants[variant].part.replace('stars',String(sample.value))+' дала '+(sample.answer==='Открыт'?'True. Следующей выполнится строка 3.':'False. Поэтому Python перейдёт к строке 5 внутри else.')
  if(n===2)return 'До первого оборота в накопителе ноль единиц энергии.'
  if(n===3)return sample.steps[idx+1]?.[0]===4?'Цикл получил номер '+get('i')+'. Сейчас его прибавим к energy.':'Номера закончились. Цикл завершён, переходим к выводу.'
  return 'К прежнему запасу '+sample.steps[idx-1][1].find(v=>v[0]==='energy')?.[1]+' добавили '+get('i')+'. Теперь energy равно '+get('energy')+'.'
}
function Output({id,value}:{id:number,value:string}){
 const Open=value==='Открыт'?UnlockKeyhole:LockKeyhole
 return <span className="display" key={value}><b>{value}</b>
 {id===1?<Open size={18} aria-hidden/>:<span className={'bars unit'+id} aria-hidden>{Array.from({length:Number(value)},(_,i)=><i key={i} style={{animationDelay:Math.min(i*42,700)+'ms'}}/>)}</span>}</span>
}
export default function Iskra({onPractice,onWrite}:{onPractice:()=>void;onWrite:()=>void}){
 const {progress}=useProgress()
 const [list,setList]=useState(restoreBadges)
 const badges=list.map((item,i)=>finished(item,i)?'1':'0').join('')
 useEffect(()=>{
  try {sessionStorage.setItem(badgeKey,badges)} catch { /* only in memory */ }
 },[badges])
 const [id,open]=useState(()=>Math.max(0,list.findIndex((item,i)=>!finished(item,i))))
 const [quiet,mute]=useState(()=>!progress.motion||matchMedia('(prefers-reduced-motion:reduce)').matches)
 const [auto,play]=useState(false)
 const [complete,showComplete]=useState(false)
 const [question,prepare]=useState('')
 const info=useRef<HTMLDialogElement>(null)
 const pane=useRef<HTMLElement>(null),desk=useRef<HTMLElement>(null)
 const mission=cards[id],x=exercise[id],s=list[id],choice=mission.variants[s.variant]
 const samples=choice.samples,sample=samples.find(a=>a.value===s.value)!
 const steps=sample.steps,step=steps[s.cursor],last=steps.length-1
 const all=samples.every(a=>a.ok),count=samples.filter(a=>a.ok).length
 const winner=finished(s,id),score=list.filter(finished).length,solved=s.tested&&all
 const feedback=solved?mission.conclusion:compare(id,s.variant,s.value)
 const current=s.role===1?step[0]:s.line
 const mismatch=!sample.ok
 const goalLine=mission.problem
 const askTest=samples.find(a=>a.value===x.test&&!a.ok)??samples.find(a=>!a.ok)
 const completedReason=s.selected===x.correct
 const learningDone=completedReason&&s.transfer===x.result
 const station=s.role!==1?'memory':s.cursor===0?'input':s.cursor===last?'output':'memory'
 const save=useCallback((patch:Partial<Progress>)=>{
  setList(old=>old.map((it,j)=>j===id?{...it,...patch}:it))
 },[id])
 function bring(ref:RefObject<HTMLElement|null>,always=false){
  if(!always&&!matchMedia('(max-width:850px)').matches)return
  requestAnimationFrame(()=>{const el=ref.current
   if(el){el.scrollIntoView({behavior:quiet?'instant':'smooth',block:'start'});el.focus({preventScroll:true})}
  })
 }
 function change(j:number){
  open(j);play(false);showComplete(false)
  window.scrollTo({top:0,behavior:'instant'})
 }
 function reset(){play(false);save(start(id));showComplete(false);bring(desk)}
 useEffect(()=>{
  const media=matchMedia('(prefers-reduced-motion:reduce)')
  const changed=()=>{if(media.matches){mute(true);play(false)}}
  media.addEventListener('change',changed)
  return ()=>media.removeEventListener('change',changed)
 },[])
 useEffect(()=>{
  if(!auto||s.role!==1||s.cursor>=last||quiet)return
  const t=setTimeout(()=>{
   save({cursor:s.cursor+1})
   if(s.cursor+1===last)play(false)
  },1730)
  return ()=>clearTimeout(t)
 },[auto,s.cursor,s.role,last,quiet,save])
 function codeChanged(variant:number,value:number){
  const c=mission.variants[variant],r=c.samples.find(a=>a.value===value)!
  const tested=s.variant===variant&&s.tested
  const reply=tested&&r.ok&&c.samples.every(a=>a.ok)?(learningDone?'Твой код и объяснение прошли проверку.':mission.conclusion):compare(id,variant,value)
  play(false)
  save({variant,value,cursor:0,line:r.ok?0:goalLine,role:s.role===1?1:0,reply,notice:'',prompt:'',predict:false,reveal:false,guess:'',tested})
 }
 function check(){
  const failing=sample.ok?askTest:sample
  play(false)
  if(failing){
   save({tested:true,value:failing.value,reply:compare(id,s.variant,failing.value),role:0,notice:'Ввод '+failing.value+' · '+count+' из 6 верно',line:goalLine,cursor:0,predict:false,prompt:'',reveal:false,guess:''})
  }else{
   save({tested:true,role:0,reply:mission.conclusion,notice:'Все 6 проверок пройдены',line:goalLine,cursor:last,predict:false,prompt:'',reveal:false,guess:''})
  }
  bring(pane)
 }
 function setRole(role:number){play(false);save({role})}
 function infoRow(line:number){play(false);save({role:0,line,notice:'Строка '+line,prompt:'',reply:x.rows[line-1],predict:false,reveal:false});bring(pane)}
 function hint(text=''){
  const h=s.hint
  if(h>=2){save({reveal:true,notice:'Шаг 3 из 3',prompt:text,predict:false,reply:'На этом шаге я покажу точное исправление. Можешь ещё попробовать самостоятельно.'});return}
  const promptForTest=(mismatch&&h===0)?['Сравни количество пар огней и результат расчёта. Посмотри, что меняется при добавлении одной лодки.','Проверь, какие числа должны открыть купол. Сравни 5 и 6.','Разбери запуск в «Отладчике». Какой последний номер получил i?'][id]:x.hints[h]
  save({reply:promptForTest,hint:h+1,line:h===1?goalLine:0,prompt:text,notice:'Намёк '+(h+1)+' из 2',predict:false,reveal:false})
 }
 function ask(q:string){
  const question=q.trim();if(!question)return
  const valueText=question.match(/(?:а если|если ввести|ввод|введи|ввести|число|проверь|попробуй|подставь|возьми|тест|для)\s*(\d{1,3})/i)
  if(valueText){
   const num=Number(valueText[1])
   if(samples.some(x=>x.value===num)){codeChanged(s.variant,num);save({prompt:question,entry:'',notice:'Проверяю ввод '+num})}
   else save({reply:'Для этого примера я могу проверить числа '+samples.map(v=>v.value).join(', ')+'. Выбери одно из них.',entry:'',notice:'Ввод',prompt:question,predict:false,reveal:false})
   return
  }
  const r=explainQuestion(question,id)
  const blank={entry:'',prompt:question,reveal:false,predict:false,notice:'',line:0}
  save(blank)
  if(r.debug){setRole(1);save({reply:'Можно пройти программу по шагам. Текущая строка подсвечена в отладчике.'});return}
  if(r.teach){setRole(2);save({reply:'Объясни правило и попробуй его на другом примере.'});return}
  if(r.hint){hint(question);return}
  if(r.reveal){save({reveal:true,reply:'Показать, какое выражение выбрать? Редактировать код будешь ты.'});return}
  if(r.line!==undefined){
   if(!x.rows[r.line]){save({reply:'В этом примере всего '+x.rows.length+' строк. Можно нажать на номер любой из них.'});return}
   save({reply:r.answer||x.rows[r.line],line:r.line+1,notice:'Строка '+(r.line+1)});return
  }
  save({reply:r.compare?feedback:r.answer||x.example})
 }
 function share(){
  play(false)
  const line=s.role===1?step[0]:s.line
  prepare([
   'Я изучаю Python. Побудь моим напарником. Ответь по-русски, подскажи один следующий шаг и задай один вопрос для самопроверки. Сначала дай мне возможность найти решение самостоятельно.',
   'Задача «'+mission.title+'». '+goals[id],
   'Мой вариант кода на Python\n'+choice.code,
   'Ввод '+s.value+'. Программа выводит «'+sample.answer+'». Цель — «'+sample.goal+'».',
   s.tested?'Пройдено проверок '+count+' из '+samples.length+'.':'',
   line?'Разбираю строку '+line+'.':'',
   s.role===1?'Шаг '+(s.cursor+1)+' из '+steps.length+'. В памяти '+step[1].map(([k,v])=>k+' = '+v).join(', ')+'. Вывод на этом шаге — '+(step[2]||'пока пусто')+'.':'',
   s.entry.trim()||s.prompt||(s.role===1?'Как этот шаг изменил состояние программы?':mismatch?'Как найти причину расхождения?':solved?'Как проверить, что я понял правило?':'Какой ещё вход стоит проверить и почему?')
  ].filter(Boolean).join('\n\n'))
 }
 const exportButton=<button data-id="prepare" onClick={share}><Copy/>Вопрос для ИИ</button>
 function predict(){
  if(!askTest)return
  save({predict:true,reveal:false,guess:'',prompt:'',line:goalLine,notice:'Сначала предположи',reply:'Если ввести '+askTest.value+', что выведет текущая программа?'})
 }
 function answerPrediction(guess:string){
  if(!askTest)return
  const right=guess===askTest.answer
  save({value:askTest.value,cursor:0,predict:false,guess,line:goalLine,notice:right?'Точный прогноз':'Проверим догадку',reply:(right?'Ты точно прочитал код. ':'Ты выбрал «'+guess+'». ')+compare(id,s.variant,askTest.value)})
 }
 function next(){
  if(score===3){showComplete(true);return}
  const j=[1,2,3].map(n=>(id+n)%3).find(k=>!finished(list[k],k))
  if(j!==undefined)change(j)
 }
 const nextButton=<button className="primary" data-id="next" onClick={next}>{score===3?'Мои результаты':'Дальше'} <ArrowRight/></button>
 const toDesk=<button className="chip" data-id="to-code" onClick={()=>{setRole(0);bring(desk,true)}}><CodeXml/>К коду</button>
 const answers=completedReason?x.values:x.reasons
 const smallScore=score+' из 3'
 return <div className="iskra-lab">
 <header><div className="top">
   <div className="iskra-title">Разборы · {score} из 3</div>
   <nav aria-label="Задачи">{menu.map((name,i)=>{const Icon=finished(list[i],i)?Check:icons[i];return <button className={finished(list[i],i)?'done':''} key={name} data-id={'mission-'+i} aria-current={i===id?'page':undefined} onClick={()=>change(i)}><Icon/>{name}</button>})}</nav>
   <div className="tools">
    <button className="about" onClick={()=>info.current?.showModal()} data-id="info" aria-label="Как работает Искра"><Info/>Как играть</button>
    <button className="circle" title={quiet?'Включить анимацию':'Остановить анимацию'} aria-label={quiet?'Включить анимацию':'Остановить анимацию'} data-id="motion" onClick={()=>{mute(!quiet);play(false)}}>{quiet?<Play/>:<Pause/>}</button>
   </div>
 </div></header>
 <div className={'iskra-board'+(quiet?' still':'')}>
 <div className="grid">
  <section className="desk" aria-label="Задача и код" ref={desk} tabIndex={-1}>
   <div className="cover" key={id}>
     <div className={'panorama map'+id} aria-hidden style={{backgroundImage:'url('+import.meta.env.BASE_URL+mission.image+'.webp)'}}>
       {id===0&&<span key={s.variant+'-'+s.value+'-'+s.tested} className="lamp" style={{'--lit':solved?1:.65} as CSSProperties}/>}
       {id===1&&[[83,14],[71,18],[91,25],[77,32],[62,8],[96,11],[64,26]].slice(0,s.value).map(([x,y],k)=><i key={k} style={{left:x+'%',top:y+'%',animationDelay:(k*140)+'ms'}}/>)}
     </div>
     <div className="story">
      <div className="kicker"><MapPin/>{mission.location}<span>·</span>{mission.topic}</div>
      <h1>{mission.title}</h1>
      <p>{goals[id]}</p>
     </div>
   </div>
   <div className="bench">
    <div className="numbers"><label id="valueTitle">{x.input}</label><div className="choices" role="group" aria-labelledby="valueTitle">{samples.map(a=><button key={a.value} aria-pressed={a.value===s.value} data-id={'value-'+a.value} data-test={s.tested?(a.ok?'pass':'fail'):undefined} onClick={()=>codeChanged(s.variant,a.value)}>{a.value}{s.tested&&(a.ok?<Check/>:<X/>)}</button>)}</div></div>
    <div className="editor">
     <div className="file"><span><CodeXml/>{files[id]}</span><span>Python 3</span></div>
     <div className="code">
      {choice.code.split('\n').map((row,i)=>{
        const n=i+1,editable=n===goalLine
        return <div key={n} className={'row '+(n===current?'on':'')} data-id={'row-'+n} aria-current={n===current?'step':undefined}>
         <button className="number" title={'Объяснить строку '+n} aria-label={'Объяснить строку '+n} onClick={()=>infoRow(n)}>{n===current?<ChevronRight/>:null}{n}</button>
         {editable?<code>{format(row.split(choice.part)[0])}<span className="fragment">
         <select value={s.variant} data-id="snippet" aria-label={'Изменить выражение в строке '+goalLine} onChange={e=>codeChanged(Number(e.currentTarget.value),s.value)}>
          {mission.variants.map((v,k)=><option value={k} key={k}>{v.part}</option>)}
         </select><span aria-hidden>{choice.part}<ChevronDown/></span></span>{format(row.split(choice.part)[1])}</code>:<button className="plain" onClick={()=>infoRow(n)} title="Объяснить строку"><code>{format(row)}</code></button>}
        </div>
      })}
     </div>
     <div className="editorHelp"><MousePointerClick/>Выбери выражение в рамке. Нажми на номер строки для разбора.</div>
    </div>
    <div className={'checkline '+(mismatch?'off':'')} aria-live="polite">
      <div><small>Цель</small><Output id={id} value={sample.goal}/></div>
      <div><small>{s.role===1?'Итог запуска':'Вывод'}</small><Output id={id} value={sample.answer}/></div>
      <span className="badge">{mismatch?<CircleAlert/>:solved?<CheckCircle2/>:<FlaskConical/>}{mismatch?'Расхождение':solved?'Проверено':'Один пример'}</span>
    </div>
    <div className="submit"><button className="circle" title="Начать эту задачу заново" aria-label="Начать эту задачу заново" data-id="reset" onClick={reset}><RotateCcw/></button>
    <span aria-live="polite">{s.tested?count+' из 6 проверок':all?'Подтверди решение':sample.ok?'Проверь другие числа':'Поищи ошибку в строке '+goalLine}</span>
    <button className={'primary '+(solved?'success':'')} data-id="run" onClick={check}>{solved?<CheckCheck/>:<Play fill="currentColor"/>}{solved?'Проверено':'Проверить все'}</button>
    </div>
    <button className="toCompanion" onClick={()=>bring(pane,true)}><MessageCircle/>Поговорить с Искрой <ArrowRight/></button>
   </div>
  </section>
  <section className="companion" aria-label="Искра" ref={pane} tabIndex={-1}>
   <div className="sky" data-phase={station}>
     <SparkWorkshop state={{station,signal:s.role===1&&s.cursor<last?'active':winner||solved?'complete':mismatch?'error':'active',stepIndex:s.cursor,playing:auto,motion:!quiet}}/>
     <strong className="name"><Sparkles/>Искра</strong>
     <div className="scene-label">{s.role===1?['Ввод','Память','Вывод'][['input','memory','output'].indexOf(station)]:winner?'Задача решена':s.role===2?'Твой ход':'На связи'}</div>
   </div>
   <div className="roles" role="group" aria-label="Роль Искры">{labels.map((name,i)=>{const Icon=roleIcons[i];return <button key={name} data-id={'role-'+i} aria-pressed={s.role===i} onClick={()=>setRole(i)}><Icon/>{name}</button>})}</div>
   <div className="body" key={id+'-'+s.role}>
    {s.role===0&&<>
     <div className="talk" aria-live="polite" aria-atomic="true">
      {s.prompt&&<div className="mine">{s.prompt}</div>}
      {s.notice&&<strong className="tagline">{s.notice}</strong>}
      <p className="reply" key={s.reply}>{html(s.reply)}</p>
     </div>
     <div className="buttons">
     {s.reveal?<><button className="chip strong" data-id="reveal" onClick={()=>save({reply:x.hints[2],hint:3,line:goalLine,prompt:'',reveal:false,notice:'Решение'})}>Показать решение</button><button className="chip" onClick={()=>save({reply:'Хорошо. '+x.analogy,reveal:false,prompt:'',notice:''})}>Попробую сам</button></>
     :s.predict&&askTest?<>{Array.from(new Set(mission.variants.map(v=>v.samples.find(a=>a.value===askTest.value)!.answer))).sort((a,b)=>a.localeCompare(b,'ru',{numeric:true})).map(v=><button className="chip choice" key={v} data-id={'guess-'+v} onClick={()=>answerPrediction(v)}>{v}</button>)}
      <button className="chip" data-id="skip-guess" onClick={()=>codeChanged(s.variant,askTest.value)}>Проверить сразу</button></>
     :solved?<>{winner?nextButton:<button className="primary" data-id="teach" onClick={()=>setRole(2)}><GraduationCap/>Я объясню</button>}
       <button className="chip" onClick={()=>setRole(1)}><Bug/>По шагам</button></>
     :<>
       {!mismatch&&askTest&&<button className="chip strong" data-id="predict" onClick={predict}><FlaskConical/>Попробовать {askTest.value}</button>}
       {mismatch&&<button className="chip strong" data-id="debug" onClick={()=>setRole(1)}><Bug/>По шагам</button>}
       {all?<button className="chip strong" onClick={check}><Play/>Проверить все</button>:<button className="chip" data-id="hint" onClick={()=>hint()}><Lightbulb/>{s.hint<2?'Намёк '+(s.hint+1)+'/2':'Решение'}</button>}
       <button className="chip" data-id="simple" onClick={()=>ask('Объясни проще')}><BookOpen/>Проще</button>
     </>}
     </div>
     <form onSubmit={e=>{e.preventDefault();ask(s.entry)}}><input aria-label="Задать вопрос Искре" placeholder={'Что делает строка '+goalLine+'?'} autoComplete="off" maxLength={160} value={s.entry} onChange={e=>save({entry:e.currentTarget.value})}/><button className="send" type="submit" aria-label="Отправить вопрос" disabled={!s.entry.trim()}><ArrowUp/></button></form>
     <div className="sub"><span>Ответы по сценарию</span>{exportButton}</div>
     <div className="mobileBack">{toDesk}</div>
    </>}
    {s.role===1&&<>
     <div className="stepnav">
      <span>Шаг {s.cursor+1} из {steps.length}</span>
      <div><button aria-label="Шаг назад" className="circle" data-id="prev-step" disabled={s.cursor===0} onClick={()=>{play(false);save({cursor:s.cursor-1})}}><ChevronLeft/></button>
       {!quiet&&<button aria-label={auto?'Пауза':'Смотреть шаги'} data-id="auto" className="circle auto" onClick={()=>{if(s.cursor===last)save({cursor:0});play(!auto)}}>{auto?<Pause/>:<Play/>}</button>}
       <button aria-label="Шаг вперёд" className="circle" data-id="next-step" disabled={s.cursor===last} onClick={()=>{play(false);save({cursor:s.cursor+1})}}><ChevronRight/></button>
      </div>
     </div>
     <input aria-label="Шаг выполнения" aria-valuetext={'Шаг '+(s.cursor+1)+' из '+steps.length} type="range" min={0} max={last} value={s.cursor} onChange={e=>{play(false);save({cursor:Number(e.currentTarget.value)})}}/>
     <div className="trace" aria-live="polite">
      <div className="snapshot"><small>Строка {step[0]}</small><code data-id="current-line">{format(choice.code.split('\n')[step[0]-1].trim())}</code></div>
      <div className="memory" data-id="memory">{step[1].map(([name,value])=><code key={name} className={steps[s.cursor-1]?.[1].find(a=>a[0]===name)?.[1]!==value?'changed':''}>{name} = {value}</code>)}{step[2]&&<code className="stdout">Вывод · {step[2]}</code>}</div>
      <p data-id="step-story">{html(readStep(id,sample,s.cursor,s.variant))}</p>
     </div>
     <div className="buttons">{toDesk}<div className="sub shortcut">{exportButton}</div>{s.cursor===last&&<button className="chip" data-id="replay" onClick={()=>{play(false);save({cursor:0})}}><RotateCcw/>С начала</button>}</div>
    </>}
    {s.role===2&&<>
     {learningDone?<div className="summary" aria-live="polite">
       <div className="tagline"><CheckCircle2/>Правило усвоено</div><p>{x.explain}</p>
       <p>{winner?'Ты исправил программу и объяснил правило на новом примере.':'Осталось исправить программу и нажать «Проверить все».'}</p>
       {winner?nextButton:all?<button className="primary" onClick={check}>Проверить все</button>:toDesk}
      </div>:<>
      <div className="tagline"><GraduationCap/>{completedReason?'2 из 2 · Новая ситуация':'1 из 2 · Объясни мне'}</div>
      {completedReason&&<div className="proof">{x.proof}</div>}
      <p className="why">{completedReason?x.transfer:x.why}</p>
      <div className="answers" key={String(completedReason)}>{answers.map((v,k)=><button key={v} className={'answer '+((completedReason?s.transfer:s.selected)===k?'mistake':'')} data-id={(completedReason?'transfer-':'reason-')+k} onClick={()=>save(completedReason?{transfer:k}:{selected:k})}>
       <span>{'АБВ'[k]}</span>{v}
      </button>)}</div>
      <div aria-live="polite" className="tip">{completedReason&&s.transfer>=0?['Посчитай четыре одинаковые группы по три.','Слова «хотя бы» включают сам порог.','Какую границу нужно поставить сразу после 5?'][id]:s.selected>=0&&!completedReason?x.mistakes[s.selected]:null}</div>
     </>}
    </>}
   </div>
  </section>
 </div>
 <footer><div><Flag/>Объяснено и решено <b>{smallScore}</b><span className="marks">{list.map((it,i)=><i key={i} className={finished(it,i)?'ok':it.tested&&cards[i].variants[it.variant].samples.every(a=>a.ok)?'half':''}/>)}</span></div>
 <button onClick={()=>info.current?.showModal()}><Info/>Как пройти задачу</button></footer>
 </div>
 <dialog ref={info} aria-labelledby="helpTitle" onClick={e=>{if(e.target===info.current)info.current?.close()}}>
  <article>
  <button className="circle close" onClick={()=>info.current?.close()} aria-label="Закрыть"><X/></button>
  <div className="tagline"><Sparkles/>КодАрена · Три разбора Python</div>
  <h2 id="helpTitle">Искра рядом</h2>
  <ol><li>Поменяй входное число и сравни цель с выводом.</li>
  <li>Замени выражение в рамке и нажми «Проверить все». Для каждой задачи есть шесть тестов.</li>
  <li>В «Отладчике» посмотри изменения по шагам. Во вкладке «Я объясню» ответь на два вопроса. Зачёт получишь за верный код и оба ответа.</li></ol>
  <p>Искра отвечает по готовым сценариям без подключения к ИИ. Попробуй «А если 3?», «Объясни строку 2», «Что делает print?» или «По шагам».</p>
  <p>Результаты и шаги всех 54 запусков заранее рассчитаны в Python. В каждой задаче можно выбрать одно из трёх выражений. Результаты игры остаются в этой вкладке. На баллы курса они не влияют. Вопросы не сохраняются.</p>
  <button className="primary" data-id="got" onClick={()=>info.current?.close()}>Понятно <Check/></button>
  </article>
 </dialog>
 {question&&<Question context={question} onClose={()=>prepare('')}/>}
 {complete&&<Final onPractice={onPractice} onWrite={onWrite} close={()=>showComplete(false)} restart={()=>{showComplete(false);setList(cards.map((_,i)=>start(i)));change(0)}}/>}
 </div>
}
function Question({context,onClose}:{context:string,onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),area=useRef<HTMLTextAreaElement>(null)
 const [copied,setCopied]=useState('')
 useEffect(()=>{dialog.current?.showModal()},[])
 function select(){area.current?.focus();area.current?.select()}
 async function copy(){
  if(!area.current?.value.trim()){setCopied('Сначала впиши вопрос.');area.current?.focus();return}
  try{await navigator.clipboard.writeText(area.current.value);setCopied('Скопировано. Вставь текст в выбранный тобой чат.')}
  catch{select();setCopied('Текст выделен. Выбери «Копировать» или нажми Ctrl + C.')}
 }
 return <dialog ref={dialog} aria-labelledby="qtitle" onCancel={onClose} onClick={e=>{if(e.target===dialog.current)onClose()}}>
  <article className="question">
   <button className="circle close" onClick={onClose} aria-label="Закрыть вопрос"><X/></button>
   <div className="tagline"><Sparkles/>Искра · Помощь</div>
   <h2 id="qtitle">Вопрос для ИИ</h2>
   <p>Проверь текст, убери лишнее и скопируй его в свой чат с ИИ. Сама Искра ничего не отправляет.</p>
   <textarea aria-label="Текст для копирования" ref={area} onChange={()=>setCopied('')} spellCheck={false} defaultValue={context}/>
   <div className="buttons"><button className="primary" data-id="copy" onClick={copy}><Copy/>Скопировать</button><button className="chip" data-id="select-text" onClick={select}>Выделить всё</button></div>
   <p className="copied" role="status">{copied}</p>
  </article>
 </dialog>
}
function Final({close,restart,onPractice,onWrite}:{close:()=>void;restart:()=>void;onPractice:()=>void;onWrite:()=>void}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{ref.current?.showModal()},[])
 return <dialog aria-labelledby="endTitle" ref={ref} onCancel={close}><article>
  <button className="circle close" onClick={close} aria-label="Закрыть результаты"><X/></button>
  <div className="tagline"><CheckCheck/>3 из 3 · Пройдено</div>
  <h2 id="endTitle">Мы справились!</h2>
  <p>Ты исправил три программы, прошёл 18 проверок и объяснил мне три правила.</p>
  {['Проверяй формулу на разных числах.','Проверяй значение точно на границе условия.','Помни, что правая граница range не входит в цикл.'].map((t,i)=><div className="recap" key={i}><CheckCircle2/><span>{t}</span></div>)}
  <p>Теперь попробуй написать программу сам. Я подготовила 48 задач с подсказками и проверкой твоего кода.</p>
  <div className="buttons">
   <button className="primary" onClick={onWrite}>К самостоятельным задачам <ArrowRight/></button>
   <button className="chip" onClick={onPractice}>В «Детектив кода»</button>
   <button className="chip" onClick={restart}><RotateCcw/>Пройти заново</button>
  </div>
 </article></dialog>
}
