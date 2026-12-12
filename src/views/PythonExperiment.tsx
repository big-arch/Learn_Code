import { useEffect, useRef, useState } from 'react'
import { Play, RotateCcw, Square } from 'lucide-react'
import type { PythonLesson } from '../data/pythonCourse'
import { PythonRunner } from '../lib/pythonRunner'
import type { PythonResult } from '../lib/pythonRunner'

// Each variation answers the corresponding question in python-reading.json.
// Derive it from the visible example so unchanged lines cannot drift apart.
const variations: Record<string, (source: string) => string> = {
  '01': s => s + '\nprint("Готов к работе")',
  '02': s => s.replace('print(captain)', 'captain = "Лея"\nprint(captain)'),
  '03': s => s.replace('3 * 7', '2 * (7 + 3)'),
  '04': () => 'value = "7"\nprint(int(value) + 10)\nprint(value + "10")',
  '05': s => s.replace('марс', 'красная планета'),
  '06': s => s.replace('{level}', '{level + 1}') + '\nprint(level)',
  '07': s => s.replace('80', '30'),
  '08': s => s.replace('-5', '0'),
  '09': s => s.replace('["Луна", "Марс"]', '[]'),
  '10': () => 'for number in range(1, 4):\n    total = 0\n    total += number\nprint(total)',
  // Show the effect of a missing decrement with an explicit, visible guard.
  '11': () => 'count = 2\nsteps = 0\nwhile count > 0:\n    print(count)\n    steps += 1\n    if steps == 3:\n        break',
  '12': s => s.replace('items[1]', 'items[2]'),
  '13': s => s.replace('-= 10', '= 100'),
  '14': s => s.replace('["A", "B", "A"]', '[1, 1, 2, 3, 3]'),
  '15': s => s.replace(' if x > 0', ''),
  '16': s => s.replace('return number * 2', 'print(number * 2)'),
  '17': s => s.replace('boost(5), boost(5, 3)', 'boost(4, factor=5)'),
  '18': s => s.replace('нет числа', '12'),
  '19': s => s + '\nprint(type(math.sqrt(81)).__name__)',
  '20': s => s.replace('with open("note.txt", encoding', 'with open("note.txt", "w", encoding="utf-8") as file:\n    file.write("Новая запись")\nwith open("note.txt", encoding'),
  '21': s => s + '\nprint(type(text).__name__)',
  '22': s => s.replace('print(ray.name)', 'spark = Robot("Искра")\nprint(ray.name, spark.name)'),
  '23': s => s.replace('== 6', '== 7, "Ожидали 7"'),
  '24': s => s.replace('print(tasks[0]["title"])', 'tasks[0]["done"] = True\nprint(tasks[0])'),
}

export function PythonExperiment({ lesson }: { lesson: PythonLesson }) {
  const [result, setResult] = useState<PythonResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const worker = useRef<PythonRunner | null>(null)
  const id = lesson.id.slice(-2)
  const changed = busy || Boolean(result)
  const source = changed ? variations[id](lesson.example) : lesson.example
  const originalLines = lesson.example.split('\n')

  useEffect(() => () => {
    const current = worker.current
    worker.current = null
    current?.stop()
  }, [])

  function reset() {
    const current = worker.current
    worker.current = null
    current?.stop()
    setBusy(false)
    setError('')
    setResult(null)
  }

  async function compare() {
    if (worker.current) return
    const runner = new PythonRunner()
    worker.current = runner
    setBusy(true)
    setError('')
    try {
      const actual = await runner.run(variations[id](lesson.example), [], lesson.stdin, () => {})
      if (worker.current === runner) setResult(actual)
    } catch (reason) {
      if (worker.current === runner) setError((reason as Error).message)
    } finally {
      if (worker.current === runner) {
        worker.current = null
        setBusy(false)
      }
    }
  }

  return <section className="py-experiment" aria-label="Эксперимент с кодом">
    <header>
      <span><span className="py-signal" aria-hidden="true"><i/><i/><i/></span>{changed ? 'Изменённый код' : 'Пример кода'}</span>
      <span>Python</span>
    </header>
    <pre className="py-source"><code>{source.split('\n').map((line, i) =>
      <span key={i} className={changed && !originalLines.includes(line) ? 'py-line-changed' : undefined}>
        <span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
        <span className={line.startsWith('#') ? 'py-comment' : undefined}>{line || ' '}</span>
      </span>)}</code></pre>
    <div className="py-output" aria-live="polite">
      <strong>{busy ? 'Запускаем Python…' : result?.error ? 'Что обнаружил Python' : 'Вывод'}</strong>
      {!busy && <pre key={changed ? 'variation' : 'original'}>{result ? result.error || result.output.trimEnd() || 'Нет вывода' : lesson.exampleOutput}</pre>}
    </div>
    <div className="py-probe book-experiment">
      <p>{lesson.reading.experiment}</p>
      {id === '11' && <p className="py-guard">Чтобы цикл не завис, в опыте мы остановим его командой break после трёх повторов.</p>}
      <button className="py-run" type="button" onClick={changed ? reset : () => void compare()}>
        {busy ? <Square size={15}/> : result ? <RotateCcw size={16}/> : <Play size={15} fill="currentColor"/>}
        {busy ? 'Остановить опыт' : result ? 'Вернуть исходный код' : 'Изменить и запустить'}
      </button>
      {error && <p role="alert">{error}</p>}
      <details key={result ? 'explained' : 'prediction'} open={Boolean(result)}>
        <summary>{result ? 'Почему так получилось' : 'Проверить своё объяснение'}</summary>
        <p>{lesson.reading.answer}</p>
      </details>
    </div>
  </section>
}
