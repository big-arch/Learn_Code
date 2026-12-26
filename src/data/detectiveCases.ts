import type { PythonCheck } from './pythonCourse'

export interface Investigation {
  title: string
  location: string
  skill: string
  image: string
  briefing: string
  input: string
  samples: number[]
  start: number
  expected: (n: number) => string
  source: string
  clue: string
  hint: string
  conclusion: string
  extra?: PythonCheck
}

export const investigations: Investigation[] = [
  {
    title: 'Сигналы маяка', location: 'Тихая бухта', skill: 'Арифметика', image: 'atlas/island',
    briefing: 'На каждую лодку маяк должен дать две вспышки. Мира заметила, что иногда число вспышек сбивается.',
    input: 'Лодок у причала', samples: [1, 2, 3, 4, 5, 6], start: 2,
    expected: n => String(n * 2),
    source: `boats = int(input())
flashes = boats + 2
print(flashes)`,
    clue: 'Для двух лодок ответ случайно верный. Проверь одну или три.',
    hint: 'Сейчас к числу лодок прибавляют два. Каким действием можно взять по две вспышки на каждую лодку?',
    conclusion: 'Знак * умножает число лодок на два. При двух лодках сложение тоже давало четыре, поэтому одного теста было мало.',
  },
  {
    title: 'Купол обсерватории', location: 'Обсерватория', skill: 'Условия', image: 'workshop/power',
    briefing: 'Если видно хотя бы пять звёзд, купол должен открыться. Телескоп иногда пропускает начало наблюдений.',
    input: 'Звёзд в поле зрения', samples: [0, 3, 4, 5, 6, 7], start: 6,
    expected: n => n >= 5 ? 'Открыт' : 'Закрыт',
    source: `stars = int(input())
if stars > 5:
    print("Открыт")
else:
    print("Закрыт")`,
    clue: 'На границе особенно легко ошибиться. Сравни пять звёзд с четырьмя и шестью.',
    hint: '«Хотя бы» включает и само число пять. Проверь знак сравнения после if.',
    conclusion: 'Сравнение >= учитывает порог. Для проверки таких условий полезно брать значение на границе и по одному с каждой стороны.',
  },
  {
    title: 'Последний оборот', location: 'Ветряные мельницы', skill: 'Цикл for', image: 'workshop/speed',
    briefing: 'За первый оборот мельница получает одну единицу энергии, за второй ещё две, за третий ещё три. Счётчик должен показать сумму.',
    input: 'Полных оборотов', samples: [0, 1, 2, 3, 4, 5], start: 0,
    expected: n => String(n * (n + 1) / 2),
    source: `turns = int(input())
energy = 0
for i in range(1, turns):
    energy += i
print(energy)`,
    clue: 'Начни с одного оборота. Даже один пропущенный шаг уже будет заметен.',
    hint: 'Правая граница range не входит в цикл. Для оборотов 1, 2, 3 остановка должна стоять на 4.',
    conclusion: 'Теперь цикл доходит до последнего оборота. Для трёх оборотов range(1, 4) даёт 1, 2 и 3, всего шесть единиц.',
  },
  {
    title: 'Двойной груз', location: 'Гавань', skill: 'Множества', image: 'atlas/post',
    briefing: 'Сканер читает метки A, B, A, C, B по порядку. Если ящик попал в кадр повторно, его нужно засчитать только один раз.',
    input: 'Считано меток с начала', samples: [0, 1, 2, 3, 4, 5], start: 2,
    expected: n => String(new Set(['A', 'B', 'A', 'C', 'B'].slice(0, n)).size),
    source: `count = int(input())
tags = ["A", "B", "A", "C", "B"]
seen = tags[:count]
print(len(seen))`,
    clue: 'Когда в списке впервые встречается второй ящик с той же меткой?',
    hint: 'Срез tags[:count] берёт первые count записей. Преврати срез в множество с помощью set, затем посчитай его длину.',
    conclusion: 'В множестве каждая метка встречается один раз. Список A, B, A содержит три записи, но только два разных ящика.',
  },
  {
    title: 'Батарея Искры', location: 'Завод роботов', skill: 'Параметры функций', image: 'atlas/robot',
    briefing: 'Быстрая зарядка добавляет 25 единиц. Обычная добавляет 15. Заряд не может превышать 100. Проверь быстрый режим и сохрани оба режима функции charge.',
    input: 'Заряд до подключения', samples: [0, 25, 50, 75, 90, 100], start: 90,
    expected: n => String(Math.min(100, n + 25)),
    source: `def charge(level, step=15):
    return min(100, level + 15)

level = int(input())
print(charge(level, 25))`,
    clue: 'При почти полной батарее оба режима дают 100. Попробуй разряженную.',
    hint: 'В вызове вторым аргументом приходит 25. Проверь, использует ли функция значение параметра step внутри return.',
    conclusion: 'Теперь charge использует переданный шаг. Без второго аргумента берётся 15, а min ограничивает заряд сотней.',
    extra: { label: 'charge(10) → 25, charge(10, 5) → 15', expression: 'charge(10) == 25 and charge(10, 5) == 15 and charge(98) == 100' },
  },
  {
    title: 'Общий бак', location: 'Космодром', skill: 'Объекты и классы', image: 'atlas/orbit',
    briefing: 'У двух ракет по 10 единиц топлива. Стартует первая. Выведи остатки обеих через пробел. Сохрани класс Rocket и метод launch.',
    input: 'Расход первой ракеты', samples: [0, 1, 3, 5, 9, 10], start: 0,
    expected: n => `${10 - n} 10`,
    source: `class Rocket:
    fuel = 10

    def launch(self, cost):
        Rocket.fuel -= cost

one = Rocket()
two = Rocket()
one.launch(int(input()))
print(one.fuel, two.fuel)`,
    clue: 'Запусти первую ракету с расходом больше нуля. Что случилось с запасом второй?',
    hint: 'Rocket.fuel принадлежит классу. Обращение через self внутри метода меняет запас конкретной ракеты.',
    conclusion: 'У каждой ракеты свой расход. Если изменить топливо только у первой, запас второй останется прежним. Тест с двумя объектами это подтверждает.',
    extra: {
      label: 'Две ракеты расходуют топливо независимо',
      expression: '(lambda a,b: (a.launch(3), b.launch(2), a.launch(1), a.fuel, b.fuel)[-2:] == (6, 8))(Rocket(), Rocket())',
    },
  },
]

// Same harness as the course. Each alternate input runs with fresh globals.
// The selected probe uses the real stdin/stdout of the first execution.
export function detectiveChecks(task: Investigation, selected: number): PythonCheck[] {
  const checks = task.samples.map(n => {
    const expected = task.expected(n)
    const comparison = ' == [' + JSON.stringify(expected) + ']'
    return {
      label: `${n} → ${expected}`,
      expression: n === selected ? '__output__.splitlines()' + comparison :
        `(lambda buf: (__rerun__({'input': iter(['${n}']).__next__, 'print': lambda *args, **kwargs: print(*args, file=buf, **kwargs)}), buf.getvalue().splitlines())[1]${comparison})(__import__('io').StringIO())`,
    }
  })
  return task.extra ? [...checks, task.extra] : checks
}
