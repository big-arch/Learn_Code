// A lesson, its worked example and a player's independent attempts are different records.
export const skillNames = [
  'Вывод', 'Переменные', 'Арифметика', 'Ввод чисел',
  'Строки', 'F-строки', 'Логика', 'Условия',
  'Цикл for', 'range', 'Цикл while', 'Списки',
  'Словари', 'Множества', 'Генераторы списков', 'Функции',
  'Параметры', 'Исключения', 'Модули', 'Файлы',
  'JSON', 'Классы', 'Тесты', 'Итоговая программа',
] as const

export const iskraItems = skillNames.flatMap((skill,i)=>[false,true].map(extra=>({
  id:'iskra-v1-'+String(i+1).padStart(2,'0')+(extra?'-b':''),
  xp:extra?30:20, skill, lesson:i+1, extra,
})))
export function countIskra(completed:readonly string[]){
  return iskraItems.filter(({id})=>completed.includes(id)).length
}
export function suggestIskra(completed:readonly string[],drafts:Record<string,string>,lesson?:number) {
  const open=(i:number)=>!completed.includes(iskraItems[i].id)
  const pair=lesson!==undefined?(lesson-1)*2:-1
  if(iskraItems[pair])return open(pair)?pair:pair+1
  const inProgress=iskraItems.findIndex(({id},i)=>open(i)&&!!drafts[id]?.trim())
  if(inProgress>=0)return inProgress
  const basic=iskraItems.findIndex((item,i)=>!item.extra&&open(i))
  if(basic>=0)return basic
  return Math.max(0,iskraItems.findIndex((_,i)=>open(i)))
}
export function nextIskra(index:number,completed:readonly string[]){
  const options=iskraItems.map((_,i)=>(index+i+1)%iskraItems.length).filter(i=>i!==index&&!completed.includes(iskraItems[i].id))
  // When the whole track is finished, start the other one with its easiest open topic.
  return options.find(i=>i%2===index%2)??options.sort((a,b)=>a-b)[0]??null
}
