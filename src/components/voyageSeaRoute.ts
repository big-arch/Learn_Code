// In map coordinates x points east and z points south. At this elevation
// each ten-unit row projects to exactly half of the orthographic viewport.
export const home=(i:number)=>({x:(i%3-1)*6,z:Math.floor(i/3)*10-4.35})
const channel=3
const berth=1.63
const south=3.39

export type Position={x:number;z:number}
export const mooring=(index:number):Position=>({x:home(index).x+berth,z:home(index).z+south})

// Always sail along the two horizontal lanes, crossing between them only
// through a strait. Rerouting midway finishes the current crossing first.
export function passage(from: Position, to: number) {
  const end=mooring(to)
  if (from.z===end.z || (from.z!==mooring(0).z && from.z!==mooring(3).z))
    return [{x:from.x,z:end.z},end]
  const cost=(x:number)=>Math.abs(from.x-x)+Math.abs(end.x-x)
  const x=cost(-channel)<cost(channel)?-channel:channel
  return [{x,z:from.z},{x,z:end.z},end]
}
