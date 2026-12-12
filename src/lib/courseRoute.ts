import { getLessons } from '../data/lessons'
import { pythonLessons } from '../data/pythonCourse'
import type { Course } from '../types'

// The Python course and the two Python arena introductions have different IDs.
export function routeFor(course:Course, completed:string[]){
  const steps=course.id==='python'
    ?pythonLessons.map(l=>({id:l.id,title:l.title,summary:l.story,xp:l.xp,chapter:l.chapter}))
    :getLessons(course).map(l=>({id:l.id,title:l.title,summary:l.objective,xp:l.xp,chapter:0}))
  const done=steps.filter(l=>completed.includes(l.id)).length
  const nextIndex=Math.max(0,steps.findIndex(s=>!completed.includes(s.id)))
  return {steps,done,complete:done===steps.length,next:steps[nextIndex],nextIndex}
}
