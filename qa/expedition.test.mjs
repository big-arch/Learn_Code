import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { loadPyodide } from '../public/python/314.0.7/pyodide.mjs'
import { expeditionLessons } from '../src/data/expedition.ts'

const harness = await readFile(new URL('../src/workers/python-harness.py', import.meta.url), 'utf8')
const runtime = await loadPyodide({ indexURL: fileURLToPath(new URL('../public/python/314.0.7/', import.meta.url)) })
function run(lesson, code) {
  runtime.globals.set('__arena_request', JSON.stringify({ code, checks: lesson.checks, stdin: '' }))
  return JSON.parse(runtime.runPython(harness))
}
const passed = result => !result.error && result.tests.length > 0 && result.tests.every(t => t.passed)

for (const lesson of expeditionLessons) {
  test(lesson.id + ' teaches by example and requires a working change', () => {
    const example = run(lesson, lesson.example)
    assert.equal(example.error, '')
    assert.equal(example.output.trim(), lesson.exampleOutput)
    assert.equal(passed(run(lesson, lesson.starter)), false)
    const success = run(lesson, lesson.solution)
    assert.ok(passed(success), JSON.stringify(success.tests))
    assert.equal(success.trace.at(-1).output, success.output)
  })
}

test('other manifests reject hard-coded output even with a decoy loop, formula or branch', () => {
  const fixed = [
    'port = "Марс"\nprint("Марс")',
    'boxes = 2\nsize = 4\nprint(8)',
    'mass = 3\nif True:\n    print("Луна")',
    'stops = ["Марс", "Вега", "Луна"]\nfor port in ["Марс", "Вега", "Луна"]:\n    print(port)',
    'weights = [2, 6, 3, 5]\nfor port in ["Луна", "Марс", "Луна", "Марс"]:\n    if port:\n        print(port)',
  ]
  for (const [i, code] of fixed.entries()) assert.equal(passed(run(expeditionLessons[i+1], code)), false)
})
test('alternate valid logic and variable names pass with all routes visible in the trace', () => {
  const result = run(expeditionLessons[5], 'weights = [2, 6, 3, 5]\nfor weight in weights:\n    print("Марс" if weight > 3 else "Луна")')
  assert.ok(passed(result))
  assert.deepEqual(result.trace.filter(step => step.line === 3).map(step => step.output.trim().split('\n').at(-1)), ['Луна','Марс','Луна','Марс'])
})
