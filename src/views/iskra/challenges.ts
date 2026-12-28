import { iskraItems, nextIskra } from '../../data/iskraRoute.ts'
import type { PythonResult } from '../../lib/pythonRunner'
import { radioTasks } from './radioTasks.ts'
import { windTasks } from './windTasks.ts'
import { robotTasks } from './robotTasks.ts'
import { test } from './rules.ts'

export const challenges=[...radioTasks,...windTasks,...robotTasks].map((task,index)=>{
  const output=test('Вывод совпадает с образцом',
    '__output__.removesuffix("\\n").removesuffix("\\r") == '+JSON.stringify(task.target),
    'Сравни вывод и цель. Важны буквы, пробелы и переносы строк.')
  return {
    ...iskraItems[index], ...task,
    rules:[output,...task.rules],
  }
})
export type Mission=typeof challenges[number]

export function solved(task:Mission,result:PythonResult){
  return !result.error&&result.tests.length===task.rules.length&&result.tests.every(c=>c.passed)
}
export function feedback(task:Mission,result:PythonResult){
  const first=result.tests.findIndex(c=>!c.passed)
  if(first===0){
    const output=result.output.replace(/\r?\n$/,'')
    if(!output)return 'В консоли пусто. Проверь, вызван ли print и попала ли программа в нужную ветку.'
    if(output.trim()===task.target)return 'Значение правильное. Убери лишние пробелы или пустые строки вокруг ответа.'
    if(output.toLowerCase()===task.target.toLowerCase())return 'Слова совпали. Проверь, где нужны заглавные буквы.'
    if(output.replace(/\s+/g,' ')===task.target.replace(/\s+/g,' '))return 'Сверь пробелы и переносы. Каждая строка в образце должна остаться отдельной строкой.'
    const actual=output.split('\n')
    const wanted=task.target.split('\n')
    if(actual.length!==wanted.length)return 'Строк в образце — '+wanted.length+', в ответе — '+actual.length+'. Сверь, сколько раз выполняется print.'
    if(task.lesson===1){
      const i=wanted.findIndex((line,n)=>line!==actual[n])
      const line=[...actual[i]]
      const pos=[...wanted[i]].findIndex((c,n)=>c!==line[n])
      return 'Команда print сработала. '+(wanted.length>1?'Проверь строку '+(i+1)+'. ':'')+
        (pos<0?'В конце есть лишний текст.':'Первое отличие на позиции '+(pos+1)+'. Сверь буквы и знаки препинания с образцом.')
    }
    return task.hints[0]
  }
  if(first>0)return task.rules[first].help
  return solved(task,result)?task.reward:'Запусти код ещё раз, чтобы закончить проверки.'
}

export function following(index:number,completed:readonly string[]){
  const another=nextIskra(index,completed)
  const pair=index%2===0?index+1:index-1
  const alternate=completed.includes(challenges[pair].id)?null:pair
  return {another,alternate:another===alternate?null:alternate}
}
