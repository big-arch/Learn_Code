import { pythonLessons } from './pythonCourse'
import { expeditionLessons } from './expedition'
import type { LanguageId, ViewId } from '../types'
import type { PracticeTrack } from '../lib/practice'

export const art = (n: number | string) => import.meta.env.BASE_URL+'atlas/'+String(n).padStart(2,'0')+'.webp'
type Kind='Курс'|'Игра'|'Практика'
export interface Destination {
  id:string; kind:Kind; image:string; title:string; description:string; meta:string
  view:ViewId; index?:number; language?:LanguageId; track?:PracticeTrack
}
export const featured:Destination[]=[
  {id:'python',kind:'Курс',image:art('python'),title:'Python с нуля',description:'От первого print до собственной программы. Начни с короткого примера и измени его прямо в уроке.',meta:'24 урока',view:'python'},
  {id:'island',kind:'Игра',image:art('island'),title:'Остров Тихой бухты',description:'Пройдись по острову, познакомься с жителями и зажги маяк четырьмя программами на Python.',meta:'4 задания',view:'adventure'},
  {id:'orbit',kind:'Курс',image:art('orbit'),title:'Орбитальная почта',description:'Напиши маршрут для почтового корабля. За шесть рейсов ты освоишь переменные, условия и циклы.',meta:'6 миссий',view:'expedition'},
  {id:'green',kind:'Практика',image:art('greenhouse'),title:'Умная теплица',description:'Научи датчики включать полив и проветривание. Проверь свои условия на разных показаниях.',meta:'8 задач',view:'greenhouse'},
  {id:'devices',kind:'Игра',image:art('devices'),title:'Мастерская механизмов',description:'Включи фонарь, наполни бак и запусти турбину с помощью кода.',meta:'6 заказов',view:'games'},
  {id:'web',kind:'Практика',image:art('web'),title:'Сайт почтовой станции',description:'Собери страницу на HTML и CSS и посмотри, как расположение элементов меняется от твоих команд.',meta:'7 заданий',view:'practice',track:'web'},
  {id:'robot',kind:'Игра',image:art('robot'),title:'Путь к кристаллу',description:'Проведи робота через поле с помощью команд JavaScript. Затем выбери другой язык и сравни синтаксис.',meta:'JavaScript',view:'arena',language:'javascript'},
  {id:'post',kind:'Практика',image:art('post'),title:'Почта острова',description:'Собери работающую программу для расчёта доставки и сортировки отправлений на Python.',meta:'6 заданий',view:'practice',track:'python'},
]
const lessonImages = [1,22,28,18,13,32,19,26,20,11,36,30,12,15,31,8,23,33,16,14,29,5,35,27]
const missionImages = [4,25,34,21,10,24]
export const atlasItems:Destination[]=[
  ...pythonLessons.map((lesson,index):Destination=>({
    id:lesson.id,kind:'Курс',image:art(lessonImages[index]),title:lesson.title,description:lesson.story+'. '+lesson.task,
    meta:'Python · Урок '+(index+1)+' из 24',view:'python',index,
  })),
  ...expeditionLessons.map((lesson,index):Destination=>({
    id:lesson.id,kind:'Курс',image:art(missionImages[index]),title:lesson.title,description:lesson.goal,
    meta:'Орбитальная почта · '+(index+1)+' из 6',view:'expedition',index,
  })),
  ...[0,1,3,4,5,6].map((i,n)=>({...featured[i],image:art([7,2,3,17,6,9][n])})),
]
