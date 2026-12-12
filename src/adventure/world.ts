export interface Position { x: number; z: number }
export interface WorldState { gate: boolean; bridge: boolean; residents?: readonly Position[] }
export const SPAWN: Position = { x: -9, z: 5 }
export const buildings = [
  { x: -10, z: -3, width: 3, depth: 2.6, color: '#eee0b4', roof: '#c77858', kind: 'home' },
  { x: -5.8, z: -4.7, width: 2.6, depth: 2.3, color: '#dfbf8e', roof: '#5e8a84', kind: 'workshop' },
  { x: 9, z: -4.1, width: 2.1, depth: 2.1, color: '#f2e7c7', roof: '#cf755c', kind: 'lighthouse' },
] as const
export const trees = [
  [-9.45, -5.83],[-4.36,-7.46],[-11.2,0.1],[-11.4,3.2],[-5.82,4.75],[-4.23,6.69],
  [-0.8,-5.8],[0.7,5.6],[6.6,5.2],[10.3,2.1],[7.42,-6.35],[5.85,-4.3],
] as const
export function canWalk(p: Position, state: WorldState): boolean {
  if (!Number.isFinite(p.x) || !Number.isFinite(p.z)) return false
  if ((p.x / 12.11) ** 2 + (p.z / 8.04) ** 2 > 1) return false
  // Keep shoulders clear of the railing and the brim of the explorer's hat out of the canopy.
  if (p.x > (state.bridge?1.52:1.8) && p.x < (state.bridge?5.52:5.2) && !(state.bridge && Math.abs(p.z) < 0.53)) return false
  if (Math.abs(p.x + 3) < 0.89 && !(state.gate && Math.abs(p.z) < 0.58)) return false
  if (Math.hypot(Math.abs(p.x+9)-.83,p.z-5.31)<.53)return false
  if (buildings.some(b => b.kind==='lighthouse' ? Math.hypot(p.x-b.x,p.z-b.z)<1.86 :
    Math.abs(p.x-b.x) < b.width/2+.93 && Math.abs(p.z-b.z) < b.depth/2+.93)) return false
  if (trees.some(([x,z]) => Math.hypot(p.x-x,p.z-z) < (z>2 ? 1.82 : 2.12))) return false
  if (state.residents?.some((npc,i)=>Math.hypot(p.x-npc.x,p.z-npc.z) < (i===0 ? 1.28 : 1.115))) return false
  return true
}
export function movePlayer(from: Position, dx: number, dz: number, state: WorldState): Position {
  const next = { ...from }
  // Sliding against obstacles keeps manual movement comfortable.
  // Subdivide long frames so a quick stride cannot tunnel through a post or a resident.
  if (!Number.isFinite(dx) || !Number.isFinite(dz)) return next
  const distance=Math.hypot(dx,dz)
  if(distance>30)return next
  const parts=Math.ceil(distance/.1)
  for(let i=0;i<parts;i++){
    if (canWalk({ x: next.x + dx/parts, z: next.z }, state)) next.x += dx/parts
    if (canWalk({ x: next.x, z: next.z + dz/parts }, state)) next.z += dz/parts
  }
  return next
}
export function findPath(from: Position, to: Position, state: WorldState): Position[] {
  const snap = (p: Position) => ({ x: Math.round(p.x*2)/2, z: Math.round(p.z*2)/2 })
  const rounded = snap(from), target = snap(to)
  const starts:Position[]=[]
  for(const dx of [-.5,0,.5])for(const dz of [-.5,0,.5])starts.push({x:rounded.x+dx,z:rounded.z+dz})
  const start=starts.filter(p=>canWalk(p,state)&&[.25,.5,.75].every(t=>canWalk({x:from.x+(p.x-from.x)*t,z:from.z+(p.z-from.z)*t},state))).sort((a,b)=>Math.hypot(a.x-from.x,a.z-from.z)-Math.hypot(b.x-from.x,b.z-from.z))[0]
  if (!start || !canWalk(target,state)) return []
  const key = (p: Position) => p.x+','+p.z
  const queue = [start], parents = new Map<string,Position|null>([[key(start),null]])
  for(let i=0;i<queue.length && i<2300;i++) {
    const p = queue[i]
    if(key(p)===key(target)) {
      const path: Position[] = []
      let node: Position|null = p
      while(node && parents.get(key(node)) !== null) { path.unshift(node); node=parents.get(key(node))??null }
      return Math.hypot(start.x-from.x,start.z-from.z)>.05?[start,...path]:path
    }
    for(const [dx,dz] of [[0.5,0],[-0.5,0],[0,0.5],[0,-0.5]]) {
      const next={x:p.x+dx,z:p.z+dz}
      if(!parents.has(key(next))&&canWalk(next,state)) { parents.set(key(next),p);queue.push(next) }
    }
  }
  return []
}
