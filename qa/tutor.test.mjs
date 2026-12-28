import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { loadPyodide } from '../public/python/314.0.7/pyodide.mjs'
import { answerQuestion } from '../src/views/iskra/tutor.ts'
import { classify, labels } from '../src/views/iskra/intent.ts'
import { topics } from '../src/views/iskra/tutorTopics.ts'
import course from '../src/data/python-course.json' with {type:'json'}

const {lessons}=course
const ask=(q,previous,completed=[])=>answerQuestion(q,lessons,completed,previous)
test('the main page, old client and browser icon identify the same robot',async()=>{
  const svg=name=>readFile(new URL('../public/'+name+'.svg',import.meta.url),'utf8')
  assert.equal(await svg('favicon'),await svg('iskra'))
})
test('all lesson responses stay paired with the course, examples and quizzes',()=>{
  assert.equal(topics.length,lessons.length)
  for(const [i,lesson] of lessons.entries()){
    const number=i+1
    const a=ask('урок № '+number)
    assert.equal(a.lesson,number)
    assert.equal(a.example,true)
    assert.equal(a.text,topics[i].explanation)
    assert.equal(ask('объясни проще',number).text,topics[i].simpler)
    assert.equal(ask('покажи пример',number).example,true)
    assert.equal(ask('проверь меня',number).quiz,true)
    assert.ok(lesson.quiz.options[lesson.quiz.correct]&&lesson.exampleOutput)
  }
  assert.equal(ask('урок 0').lesson,undefined)
  assert.equal(ask('урок 45').lesson,undefined)
})
test('curated language regression set, including different word forms and misspellings',()=>{
  const prompts=[
    'помоги напечатать hello world','зачем вообще перемнная','как возвести в степень','чем отличается int от str',
    'каким методом убрать пробелы по краям','хочу записать имя внутри f-строки','как сравнивают два числа','поясни конструкцию if else',
    'как повторить одно действие много раз','Рейндж остановится на последнем числе?','вообще ничего не понял про while','подскажи как пользоваться списками',
    'чем словари отличаются от списка','как удалить повторяющиеся значения','что такое генераторы списков в python','как написать свою первую функцию',
    'Почему не видна переменная внутри функции','хочу обрабатывать исключения через try','для чего импортируют библиотеки','нужно сохранить данные в файле',
    'что за формат JSON','создание объектов и классов','как писать тесты для функций','как собрать своего диспетчера экспедиции',
  ]
  const training=labels.flatMap(([,v])=>v.split('|'))
  for(const [i,prompt] of prompts.entries()){
    assert.ok(!training.includes(prompt.toLowerCase()))
    assert.equal(classify(prompt).intent,i+1,prompt)
    assert.equal(ask(prompt).lesson,i+1,prompt)
  }
  assert.equal(ask('Привет, Искра! Что такое функция?').lesson,16)
  assert.equal(ask('Чем отличаются for и while?').lesson,9)
  assert.equal(ask('что учить после 4 урока').lesson,5)
  assert.match(ask('Почему "2" + "2" равно 22?').text,/int\("2"\)/)
  assert.equal(ask('а можно проще?',9).lesson,9)
  assert.equal(ask('как оформить f-строку?').lesson,6)
  assert.equal(ask('Можешь объяснить, как выполняется умножение?').lesson,3)
  assert.equal(ask('range начинает с нуля?').lesson,10)
})
test('progress suggestions choose an actual gap, special cases keep progress untouched',()=>{
  const done=[lessons[0].id,lessons[2].id]
  assert.equal(ask('Что дальше?',undefined,done).lesson,2)
  assert.equal(ask('С чего начать?',undefined,done).lesson,1)
  assert.equal(ask('Что дальше?',undefined,lessons.map(l=>l.id)).link[0],'iskra')
  assert.deepEqual(done,[lessons[0].id,lessons[2].id])
  for(const [prompt,id] of Object.entries({'Хочу игру':'iskra','как перенести прогресс':'progress','где тихая бухта':'adventure','поиграем в полярис':'voyage','как сделать сайт':'web','хочу учить JS':'javascript','Какие курсы есть?':'courses'})){
    assert.equal(ask(prompt).link?.[0],id,prompt)
  }
})
test('practice requests lead to independent work without giving away the code',()=>{
  for(const [text,prev,lesson] of [['Дай задачу',undefined,undefined],['дай задание',9,9],['Хочу задачу на циклы',1,9],['дай упражнение на функции',undefined,16],['задание по уроку 24',undefined,24],['хочу сам написать код',4,4]]){
    const a=ask(text,prev)
    assert.equal(a.link?.[0],'iskra',text)
    assert.equal(a.challenge,lesson,text)
    assert.ok(!a.example&&!a.source&&!a.quiz)
  }
})
test('confusion about completed examples gets directions to the blank editor',()=>{
  for(const q of ['как пользоваться Искрой?', 'всё уже сделано','там мало и все сделанно уже','Где писать код?','Мало заданий']){
    const a=ask(q,4)
    assert.equal(a.link?.[0],'iskra')
    assert.match(a.text,/48 задач/)
    assert.match(a.text,/Запустить код/)
    assert.ok(!a.example&&!a.source&&!a.challenge)
  }
})
test('the assistant neither guesses an out-of-course answer nor includes the solution',()=>{
  for(const prompt of ['погода завтра','что такое жизнь','кто такой Пушкин','zzzzz','где находится Париж','машина','какой сегодня день','как я могу заработать деньги']){
    const a=ask(prompt)
    assert.ok(!a.lesson&&!a.link&&!a.source&&a.suggestions?.length,prompt)
  }
  for(const lesson of lessons){
    const answer=ask('урок '+(lessons.indexOf(lesson)+1))
    assert.ok(!answer.text.includes(lesson.solution))
  }
})
test('recognises real traces, fenced code, multi-line snippets and function names',()=>{
  assert.match(ask('Traceback (most recent call last):\n  File "test.py", line 5\nNameError: name x is not defined').text,/NameError, строка 5/)
  assert.match(ask("SyntaxError, строка 7: expected ':'").text,/двоеточи/)
  for(const e of ['IndexError','KeyError','TabError','ValueError','ZeroDivisionError','TypeError','EOFError','FileNotFoundError','AssertionError','AttributeError','ModuleNotFoundError','UnboundLocalError','RecursionError','IndentationError']){
    assert.ok(ask(e).text.startsWith(e),e)
  }
  assert.equal(ask('посмотри мой код\nif x\n    print(x)').source,'if x\n    print(x)')
  assert.equal(ask('\x60\x60\x60python\nx = 1\nprint(x)\n\x60\x60\x60').source,'x = 1\nprint(x)')
  assert.equal(ask('print()').lesson,1)
  assert.equal(ask('число = 4').source,'число = 4')
})
test('the production inspector reports line numbers but never runs pasted text',async()=>{
  const harness=await readFile(new URL('../src/workers/python-harness.py',import.meta.url),'utf8')
  const code=await readFile(new URL('../src/views/iskra/inspect.py',import.meta.url),'utf8')
  const py=await loadPyodide({indexURL:fileURLToPath(new URL('../public/python/314.0.7/',import.meta.url))})
  const probes=[
    ['x = 3\nif x > 0\n    print(x)',/Строка 2.*двоеточие/],
    ['if True:\nprint(1)',/Строка 2.*отступ/],
    ['print("Мира)',/кавычки/],['print("пример"',/скобки/],
    ['prnit("привет")',/имелось в виду print/],
    ['print("10" + 7)',/текст и число/],
    ['a = 5\nprint(a / 0)',/Строка 2.*ноль/],
    ['x = int("нет")',/целое число/],
    ['print("NO_OUTPUT")\nraise RuntimeError("must never run")',/^Синтаксис верный/],
    ['while True:\n    pass',/^Синтаксис верный/],
    ['x = "привет"\nprint(x)',/^Синтаксис верный/]
  ]
  for(const [source,expected] of probes){
    py.globals.set('__arena_request',JSON.stringify({code,checks:[],stdin:JSON.stringify(source)}))
    const result=JSON.parse(py.runPython(harness))
    assert.equal(result.error,'',source)
    assert.match(result.output,expected,source)
    assert.ok(!result.output.includes('NO_OUTPUT'))
  }
})
