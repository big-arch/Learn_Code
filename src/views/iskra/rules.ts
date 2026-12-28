import type { PythonCheck } from '../../data/pythonCourse'

export type Rule=PythonCheck & { help:string }
export type Challenge={
  title:string
  kind:'С нуля'|'Дополни'|'Исправь'
  goal:string
  starter:string
  stdin?:string
  target:string
  hints:[string,string,string]
  rules:Rule[]
  reward:string
}
export const test=(label:string,expression:string,help:string):Rule=>({label,expression,help})
export const uses=(node:string)=>'any(isinstance(n, ast.'+node+') for n in ast.walk(ast.parse(__source__)))'
export const call=(name:string,count?:number)=>'sum(isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "'+name+'" for n in ast.walk(ast.parse(__source__)))'+(count===undefined?' > 0':' == '+count)
// Only authored fixtures and expected values are part of these expressions.
export const again=(label:string,overrides:string,expected:string,help:string,stdin='')=>test(label,
  '__probe__('+overrides+', '+JSON.stringify(stdin)+')[1] == '+JSON.stringify(expected),help)

// Each requested case must occur inside a separate assert, including unary negatives.
export function assertsFor(name:string,values:number[]){
  return 'all(any({ast.unparse(n.args[0]) for n in ast.walk(s.test) if isinstance(n,ast.Call) and isinstance(n.func,ast.Name) and n.func.id=="'+name+'" and len(n.args)==1}=={arg} for s in ast.walk(ast.parse(__source__)) if isinstance(s,ast.Assert)) for arg in '+JSON.stringify(values.map(String))+')'
}
