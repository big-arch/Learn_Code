import type { PythonCheck } from './pythonCourse'

export interface ExpeditionLesson {
  id: string
  xp: number
  skill: string
  kind: string
  title: string
  theory: string
  example: string
  exampleOutput: string
  goal: string
  starter: string
  solution: string
  hints: string[]
  prediction?: { question: string; options: string[]; answer: number; explanation: string }
  checks: PythonCheck[]
}

// Rendered routes come from stdout. Rerun the same program with a different
// manifest so a hard-coded transcript cannot solve the routing exercises.
function alternateOutput(overrides: string, expected: string) {
  return `(lambda buf: (__rerun__({${overrides}, 'print': lambda *args, **kwargs: print(*args, file=buf, **kwargs)}), buf.getvalue().splitlines())[1] == ${expected})(__import__('io').StringIO())`
}
const loopCheck = { label: 'Перебирай список циклом for.', expression: 'any(isinstance(n, ast.For) for n in ast.walk(ast.parse(__source__)))' }
const ruleCheck = { label: 'Выбирай адрес по условию if.', expression: 'any(isinstance(n, (ast.If, ast.IfExp)) for n in ast.walk(ast.parse(__source__)))' }

export const expeditionLessons: ExpeditionLesson[] = [
  {
    id: 'orbit-v1-01', xp: 40, skill: 'Вывод', kind: 'Первая команда', title: 'Письмо на Луну',
    theory: 'Корабль читает адрес из вывода программы. Команда print выводит то, что стоит в скобках. Текст заключают в кавычки, но в сам адрес они не попадут.',
    example: 'print("Вега")', exampleOutput: 'Вега',
    goal: 'Отправь письмо на Луну. Замени адрес внутри кавычек на «Луна» и запусти код.',
    starter: 'print("Вега")', solution: 'print("Луна")',
    hints: ['Сохрани буквы print, скобки и обе кавычки.', 'Напиши Луна с большой буквы. Пробелы внутри кавычек тоже попадают в адрес.'],
    checks: [
      { label: 'Используй команду print.', expression: "any(isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == 'print' for n in ast.walk(ast.parse(__source__)))" },
      { label: 'Выведи только слово Луна на одной строке.', expression: "__output__.splitlines() == ['Луна']" },
    ],
  },
  {
    id: 'orbit-v1-02', xp: 50, skill: 'Переменные', kind: 'Отладка', title: 'Бирка с адресом',
    theory: 'Переменная даёт значению имя. Знак = связывает имя слева со значением справа. В print имя без кавычек подставляет сохранённый адрес.',
    example: 'port = "Луна"\nprint(port)', exampleOutput: 'Луна',
    goal: 'Адрес уже записан в port. Исправь вторую строку так, чтобы корабль летел на Марс и мог сменить курс при изменении port.',
    starter: 'port = "Марс"\nprint("port")', solution: 'port = "Марс"\nprint(port)',
    prediction: { question: 'Что напечатает print("port") до исправления?', options: ['Марс', 'port', 'Ничего'], answer: 1, explanation: 'Кавычки означают буквальный текст. Чтобы прочитать переменную, оставь только её имя.' },
    hints: ['Найди пару кавычек, из-за которой имя стало текстом.', 'Сравни последнюю строку с примером. Первая строка уже правильная.'],
    checks: [
      { label: 'Сохрани в port адрес Марс и выведи его.', expression: "port == 'Марс' and __output__.splitlines() == ['Марс']" },
      { label: 'При смене port на Луна корабль должен лететь на Луну.', expression: alternateOutput("'port': 'Луна'", "['Луна']") },
    ],
  },
  {
    id: 'orbit-v1-03', xp: 60, skill: 'Вычисления', kind: 'Расчёт', title: 'Погрузка на Вегу',
    theory: 'Числа пишут без кавычек. Знак * умножает их. В print можно передать целое выражение, и Python сначала вычислит ответ. В этом рейсе адрес уже выбран, кораблю нужно только количество посылок.',
    example: 'boxes = 2\nprint(boxes * 3)', exampleOutput: '6',
    goal: 'На Вегу отправляются 2 контейнера по 4 посылки. Выведи их общее количество, перемножив boxes и size.',
    starter: 'boxes = 2\nsize = 4\n# Выведи число посылок\n', solution: 'boxes = 2\nsize = 4\nprint(boxes * size)',
    hints: ['Для каждой из двух коробок нужно по четыре места. Умножь число коробок на их вместимость.', 'Внутри скобок print запиши выражение boxes * size.'],
    checks: [
      { label: 'Для двух контейнеров по четыре посылки выведи 8.', expression: "boxes == 2 and size == 4 and __output__.splitlines() == ['8']" },
      { label: 'Для 3 контейнеров по 5 посылок программа должна вывести 15.', expression: alternateOutput("'boxes': 3, 'size': 5", "['15']") },
      { label: 'Для одного контейнера из 6 посылок должно получиться 6.', expression: alternateOutput("'boxes': 1, 'size': 6", "['6']") },
    ],
  },
  {
    id: 'orbit-v1-04', xp: 70, skill: 'Условия', kind: 'Отладка', title: 'Ровно три килограмма',
    theory: 'После if пишут условие и двоеточие. Если условие верно, выполняется блок с отступом под ним. Иначе выполняется блок else. Знак < означает «меньше», а <= включает и саму границу.',
    example: 'mass = 1\nif mass < 2:\n    print("Луна")\nelse:\n    print("Марс")', exampleOutput: 'Луна',
    goal: 'На Луну берут посылки массой до 3 кг включительно, на Марс — всё, что тяжелее. Исправь сравнение для посылки массой 3 кг.',
    starter: 'mass = 3\nif mass < 3:\n    print("Луна")\nelse:\n    print("Марс")',
    solution: 'mass = 3\nif mass <= 3:\n    print("Луна")\nelse:\n    print("Марс")',
    prediction: { question: 'Куда попадут 3 кг при условии mass < 3?', options: ['На Луну', 'На Марс'], answer: 1, explanation: 'Тройка не меньше тройки. При таком сравнении Python выберет else и отправит груз на Марс.' },
    hints: ['Здесь достаточно изменить один знак сравнения. Обе команды print уже на месте.', 'Проверь, включает ли сравнение крайнее значение. Для этого есть оператор <=.'],
    checks: [
      ruleCheck,
      { label: 'Оставь mass равным 3. Такой груз идёт на Луну.', expression: "mass == 3 and __output__.splitlines() == ['Луна']" },
      { label: 'Лёгкая посылка в 2 кг тоже должна попасть на Луну.', expression: alternateOutput("'mass': 2", "['Луна']") },
      { label: 'При массе 4 кг адрес меняется на Марс.', expression: alternateOutput("'mass': 4", "['Марс']") },
    ],
  },
  {
    id: 'orbit-v1-05', xp: 80, skill: 'Цикл for', kind: 'Допиши код', title: 'Три рейса по списку',
    theory: 'Список хранит несколько значений в квадратных скобках. Цикл for берёт по одному значению слева направо. Команда с отступом под for выполняется для каждого адреса, даже если он уже встречался.',
    example: 'stops = ["Луна", "Марс"]\nfor port in stops:\n    print(port)', exampleOutput: 'Луна\nМарс',
    goal: 'Отправь по одной посылке на каждую станцию из stops. Напечатай адреса по порядку, каждый с новой строки, с помощью одного цикла for.',
    starter: 'stops = ["Марс", "Вега", "Луна"]\n# Перебери все адреса\n',
    solution: 'stops = ["Марс", "Вега", "Луна"]\nfor port in stops:\n    print(port)',
    hints: ['Начни с for port in stops: и нажми Enter.', 'Внутри цикла с отступом в четыре пробела напечатай текущее значение port без кавычек.'],
    checks: [
      loopCheck,
      { label: 'Выведи по порядку Марс, Вега, Луна на отдельных строках.', expression: "stops == ['Марс', 'Вега', 'Луна'] and __output__.splitlines() == stops" },
      { label: 'При смене списка на две Луны обе посылки должны дойти.', expression: alternateOutput("'stops': ['Луна', 'Луна']", "['Луна', 'Луна']") },
      { label: 'Пустой список не должен создавать рейсы.', expression: alternateOutput("'stops': []", '[]') },
    ],
  },
  {
    id: 'orbit-v1-06', xp: 100, skill: 'Сортировка', kind: 'Финальный рейс', title: 'Диспетчер орбиты',
    theory: 'Вложи условие в цикл. На каждом повторе mass получит новую массу, и Python заново выберет адрес. Внутри for нужен один отступ, а у команды внутри if или else уже два.',
    example: 'for n in [1, 4]:\n    if n > 2:\n        print("Тяжёлый")\n    else:\n        print("Лёгкий")', exampleOutput: 'Лёгкий\nТяжёлый',
    goal: 'Перебери список weights циклом for. Для каждой массы до 3 кг включительно печатай «Луна», для остальных — «Марс». Сохрани исходный порядок посылок.',
    starter: 'weights = [2, 6, 3, 5]\n# Для каждой посылки выбери адрес\n',
    solution: 'weights = [2, 6, 3, 5]\nfor mass in weights:\n    if mass <= 3:\n        print("Луна")\n    else:\n        print("Марс")',
    prediction: { question: 'Какая станция получит третью посылку из [2, 6, 3, 5]?', options: ['Луна', 'Марс', 'Вега'], answer: 0, explanation: 'Третья посылка весит ровно 3 кг. Она проходит по правилу «до трёх включительно».' },
    hints: ['Начни с for mass in weights: и вспомни проверку массы из четвёртого рейса.', 'Напиши if mass <= 3: и else: с одинаковым отступом. Под каждым из них добавь print с ещё одним отступом.'],
    checks: [
      loopCheck, ruleCheck,
      { label: 'Для [2, 6, 3, 5] нужны Луна, Марс, Луна, Марс.', expression: "weights == [2, 6, 3, 5] and __output__.splitlines() == ['Луна', 'Марс', 'Луна', 'Марс']" },
      { label: 'При смене партии на [8, 3, 1] нужны Марс, Луна, Луна.', expression: alternateOutput("'weights': [8, 3, 1]", "['Марс', 'Луна', 'Луна']") },
      { label: 'Для пустой партии вывод должен остаться пустым.', expression: alternateOutput("'weights': []", '[]') },
    ],
  },
]
