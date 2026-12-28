import { investigations } from '../../data/detectiveCases'
import recordings from './traces.json'

// Each frame is the state after one real Python step. qa/simulator.test.mjs
// verifies every frame against Pyodide, including the final line of a loop.
type Step = [line:number, locals:[string,string][], output:string]
export type Run = { value:number; goal:string; answer:string; ok:boolean; steps:Step[] }

export const cards=recordings.map((choices,id)=>{
  const task=investigations[id]
  const target=choices[0].part
  return {
    title:task.title, topic:task.skill, first:task.start, location:task.location,
    conclusion:task.conclusion, image:task.image,
    problem:task.source.split('\n').findIndex(row=>row.includes(target))+1,
    variants:choices.map(({part,traces})=>({
      part, code:task.source.replace(target,part),
      samples:task.samples.map((value,i):Run=>{
        const steps=traces[i] as Step[]
        const answer=steps[steps.length-1][2], goal=task.expected(value)
        return {value,steps,answer,goal,ok:answer===goal}
      })
    }))
  }
})
