import { investigations } from '../data/detectiveCases.ts'

const key = 'code-arena-detective-solved-v1'
const valid = (index: number) => Number.isInteger(index) && index >= 0 && index < investigations.length

export function solvedCases(): number[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(data) ? [...new Set<number>(data.filter(valid))] : []
  } catch { return [] }
}

// No profile, XP or source code goes into this device-local record.
export function saveSolvedCase(index: number) {
  if (!valid(index)) return false
  try {
    const solved = new Set(solvedCases())
    solved.add(index)
    localStorage.setItem(key, JSON.stringify([...solved]))
    return true
  } catch { return false }
}
