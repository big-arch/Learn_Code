import { classify } from './intent.ts'
import { topics } from './tutorTopics.ts'
import type { PythonLesson } from '../../data/pythonCourse'

export type Destination='iskra'|'adventure'|'voyage'|'progress'|'web'|'javascript'|'courses'
export interface TutorAnswer {
  text:string
  lesson?:number // one-based, also used for follow-ups
  example?:boolean
  quiz?:boolean
  link?:[Destination,string]
  suggestions?:string[]
  source?:string
  challenge?:number
}
type Lesson=Pick<PythonLesson,'title'|'id'>

const errorHints:Record<string,[number,string]>={
  SyntaxError:[18,'Python не смог прочитать команду. Начни с указанной строки и строки перед ней. Проверь парные кавычки, скобки и двоеточие после условия или цикла.'],
  IndentationError:[8,'Проверь левый край строки. После if, for или def начни блок с отступа в четыре пробела. Соседние команды одного блока должны быть выровнены.'],
  TabError:[8,'В отступах смешаны табуляция и пробелы. Замени табуляцию на пробелы и выровняй строки каждого блока.'],
  NameError:[2,'Python не нашёл такое имя. Сверь заглавные буквы и опечатки, проверь, присвоено ли значение до этой строки. Если хотел вывести текст, поставь кавычки.'],
  UnboundLocalError:[17,'Локальная переменная прочитана до присваивания. Проверь, что внутри функции она получает значение на каждом пути до чтения.'],
  TypeError:[4,'Операция получила неподходящий тип. Проверь type() у каждого значения. Если прибавляешь число к результату input(), сначала преврати введённый текст в число.'],
  ValueError:[4,'Значение имеет неподходящий формат. Например, int("7") работает, а int("7.5") вызывает ошибку. Проверь данные до преобразования.'],
  IndexError:[12,'Такого индекса нет. Для списка из трёх элементов положительные индексы и ноль дают позиции 0, 1 и 2. Проверь длину списка и случай, когда он пуст.'],
  KeyError:[13,'В словаре нет указанного ключа. Сверь написание или проверь key in data перед обращением к data[key].'],
  ZeroDivisionError:[3,'Делитель оказался равен нулю. До деления проверь условие divisor != 0 и продумай, что показывать при нуле.'],
  AttributeError:[22,'У объекта нет такого атрибута или метода. Проверь имя и тип объекта. Например, append() есть у списка, а у строки его нет.'],
  ModuleNotFoundError:[19,'Python не нашёл модуль. Сверь его имя после import. В браузерном курсе доступны не все внешние библиотеки.'],
  FileNotFoundError:[20,'Файл по этому пути не найден. В учебной среде временный файл нужно создать в том же запуске, в котором ты его читаешь.'],
  EOFError:[4,'Для следующего input() не хватило данных. В уроке заполни поле ввода, по одной строке на каждый вызов input().'],
  AssertionError:[23,'Условие проверки оказалось ложным. Сравни результат с ожидаемым и повтори проверку отдельно на одном наборе данных.'],
  RecursionError:[16,'Вызовы функции ушли слишком глубоко. Проверь, есть ли условие остановки и приближается ли к нему каждый следующий вызов.'],
  JSONDecodeError:[21,'Проверь формат JSON. Запиши имена полей в двойных кавычках и проверь скобки. Если нужно обработать испорченные данные, перехвати исключение при чтении.'],
}

function traceback(question:string):TutorAnswer|undefined{
  const name=Object.keys(errorHints).find(key=>question.toLowerCase().includes(key.toLowerCase()))
  if(!name)return
  const [lesson,advice]=errorHints[name]
  const line=Array.from(question.matchAll(/(?:строка|строке|line)\s+(\d+)/gi)).at(-1)?.[1]
  let text=advice
  if(name==='TypeError'&&/missing .*required .*argument/.test(question)){
    return {text:'При вызове функции не хватило аргумента. Сравни вызов с заголовком def. Если параметр необязательный, задай ему значение по умолчанию.',lesson:17}
  }
  if(name==='SyntaxError'){
    if(question.includes("expected ':'"))text='В конце заголовка блока не хватает двоеточия. Поставь его после условия, цикла или объявления функции.'
    else if(/unterminated string/.test(question))text='Строка началась с кавычки и не закончилась. Закрой её такой же кавычкой перед концом строки.'
    else if(/never closed/.test(question))text='У открывающей скобки не нашлось пары. Найди её и закрой скобкой того же вида.'
  }
  return {text:name+(line?', строка '+line:'')+'. '+text,lesson,suggestions:['Покажи пример','Проверь меня']}
}

function snippet(text:string){
  const fence=text.match(/\x60{3}(?:python|py)?[ \t]*\r?\n?([\s\S]*?)\x60{3}/i)
  if(fence)return fence[1].trimEnd()
  // Treat a pasted program as data. It is never passed to the lesson runner as code.
  const first=text.search(/^[ \t]*(?:[\p{L}_][\p{L}\d_]*\s*(?:\(|=(?!=))|(?:if|for|while|class|def|from|import|with|try|except|return|print)\b[ :])/mu)
  if(first>=0)return text.slice(first)
  return undefined
}

export function answerQuestion(raw:string,lessons:readonly Lesson[],completed:readonly string[],previous?:number):TutorAnswer{
  const question=raw.trim()
  const normalized=question.toLowerCase().replaceAll('ё','е')
  const q=normalized.replace(/^(?:привет(?!\s+мир)|здравствуй(?:те)?|добрый (?:день|вечер)|доброе утро|искра)[,\s!.:]+(?:искра[,\s!.:]+)?/,'').trim()||normalized
  const explain=(lesson:number):TutorAnswer=>({text:topics[lesson-1].explanation,lesson,example:true})
  const beginner=['С чего начать?','Объясни цикл','Найди ошибку']
  const error=traceback(question)
  if(error)return error
  const source=snippet(raw.trimEnd())
  if(source&&!/^(?:[a-z_]\w*\(\)|if\s+else|for\s+и\s+while|print\s+и\s+return)[?!. ]*$/i.test(question)){
    return {text:'Проверю синтаксис и подскажу, на какую строку посмотреть. Сам фрагмент не запущу.',source}
  }
  const practice=q.match(/^(?:(?:а|я|мне|дай|еще|давай|предложи|хочу|можно|придумай|новую|новое|другое|другую|следующую|следующее|решить|решать|попробовать|сам|сама|самому|самой|напиши|покажи)\s+)*(?:задач[ауи]|задани[ея]|практик[ау]|упражнени[ея]|писать код самому|написать (?:свой )?код)(?:[?!., ]|$)/)
  if(/все (?:уже )?(?:сделан{1,2}о|готово|пройдено|решено)|мало (?:задач|заданий)|где (?:самому )?писать код|как (?:играть|пользоваться искрой)|не ?понятно (?:по искре|что делать)/.test(q)){
    return {text:'Открой «Писать код». Там 48 задач. Выбери тему, напиши свой вариант и нажми «Запустить код». Если застрянешь, открой подсказку. В «Разборах» можно потренироваться на трёх программах с ошибкой.',link:['iskra','Открыть задачи']}
  }
  if(practice||/хочу сам(?:а)? (?:написать|писать)/.test(q)){
    const subject=q.slice(practice?.[0].length??q.length).replace(/^(?:на|про|по|для)\s+/,'').trim()
    const explicit=Number(subject.match(/^(?:урок[ау]? )?(\d+)[?!. ]*$/)?.[1])
    const topic=explicit>=1&&explicit<=lessons.length?explicit:subject?classify(subject).intent:previous
    const challenge=typeof topic==='number'?topic:undefined
    const focus=challenge?'Попробуй написать код по теме «'+lessons[challenge-1].title+'».':'У меня 48 задач по Python. Открой редактор и напиши первый вариант сам.'
    return {text:focus+' Я проверю результат и подскажу следующий шаг. Можно сразу выбрать вариант посложнее.',challenge,link:['iskra','Открыть задачу']}
  }
  const after=q.match(/после\s+(?:урока\s+)?(\d+)(?:-?го)?(?:\s+урока)?/)?.[1]
  if(after&&Number(after)>0&&Number(after)<topics.length)return explain(Number(after)+1)
  const number=q.match(/(?:урок(?:а|е|у)?|заняти[ея])\s*(?:№|номер)?\s*(\d+)/)?.[1]??q.match(/(\d+)(?:-?(?:й|го|м))?\s+урок/)?.[1]
  if(number)return Number(number)>0&&Number(number)<=lessons.length?explain(Number(number)):{text:'В курсе Python '+lessons.length+' урока. Укажи номер от 1 до '+lessons.length+' или назови тему.',suggestions:beginner}
  if(previous&&topics[previous-1]){
    if(/^(?:а )?(?:можно |объясни |скажи |давай )?(?:еще |чуть )?(?:проще|попроще|простыми словами|не понял[а]?|непонятно|не понимаю)(?:[.?! ]*)$/.test(q)){
      return {lesson:previous,text:topics[previous-1].simpler,suggestions:['Покажи пример','Проверь меня']}
    }
    if(/^(?:а |дай |можно |покажи |давай )*(?:пример|код|пример кода|на примере)[?!. ]*$/.test(q))return explain(previous)
    if(/^(?:проверь меня|мини.?тест|задай вопрос|давай тест)[?!. ]*$/.test(q)){
      return {lesson:previous,text:'Проверь себя по этой теме. На прогресс в курсе это не повлияет.',quiz:true}
    }
    if(/^(?:а )?(дальше|следующ(?:ая тема|ий урок))[?!. ]*$/.test(q)&&previous<topics.length)return explain(previous+1)
  }
  if(/^(?:что такое |зачем нужен |что за язык |объясни (?:мне )?)?(python|питон|пайтон)(?: это)?[?!. ]*$/.test(q)){
    return {text:'Python — язык программирования. С его помощью пишут игры, обрабатывают данные и автоматизируют задачи. Начни с программы, которая выводит сообщение.',lesson:1,example:true}
  }
  if(/\bfor\b/i.test(q)&&/\bwhile\b/i.test(q))return {text:'for удобен, когда есть набор элементов. while повторяет действие, пока условие истинно. Список планет можно обойти через for, а расходовать заряд до нуля через while.',lesson:9,example:true,suggestions:['Покажи while','Проверь меня']}
  if(/\bprint\b/.test(q)&&/\breturn\b/.test(q))return explain(16)
  if(/(?:^|\s)(?:ии|нейросеть|chatgpt)(?:\s|[?!.,]|$)/.test(q))return {text:'Я Искра. Локальная модель распознаёт тему вопроса. Я подбираю готовые объяснения из курса, могу проверить синтаксис и запустить пример. Свободного чата с большой языковой моделью здесь нет.',suggestions:beginner}
  if(/склеива|вместо суммы|(?:2\D{1,12}2\D{1,16}22)/.test(q))return {text:'В кавычках «2» хранится как текст. Поэтому "2" + "2" даёт "22". Для сложения используй int("2") + int("2"). Получится 4. Проверь, не пришли ли твои числа через input().',lesson:4,example:true}
  if(/рекурси/.test(q))return {text:'При рекурсии функция вызывает саму себя для более простой задачи. Например, при обратном отсчёте каждый вызов уменьшает число на 1. При нуле обязательно остановись. Сначала разберём обычный вызов функции.',lesson:16,example:true}
  if(/впервые|первый раз на сайте/.test(q))return {text:'Добро пожаловать! Давай отправим первое сообщение. Запусти пример, а затем в первом уроке замени сообщение своим.',lesson:1,example:true}
  if(/отступ|индентаци/.test(q))return {lesson:8,example:true,text:'В Python отступ показывает, какие строки входят в блок. После if с двоеточием сдвинь строки его блока на четыре пробела вправо. Следующий else выровняй с if.'}
  if(/алгоритм/.test(q))return {lesson:1,example:true,text:'Алгоритм — это последовательность шагов для решения задачи. Например, чтобы передать сигнал, подготовь сообщение, а потом выведи его через print().'}
  if(/^(?:что такое )?программирование[?!. ]*$/.test(q))return {lesson:1,example:true,text:'Программировать значит записывать инструкции для компьютера. Попробуй дать ему одну команду на языке Python и увидишь результат внизу.'}
  if(/^(?:напиши |покажи |дай )?(?:пример(?: кода)?|программу|первую программу)[?!. ]*$/.test(q))return explain(1)
  if(/^(?:большое )?(?:спасибо|благодарю|получилось|понял[а]?)[?!. ]*$/.test(q))return {text:'Рада помочь! Хочешь закрепить тему?',lesson:previous,suggestions:previous?['Проверь меня','Что дальше?']:['Подбери урок','Хочу игру']}
  if(/==|!=|>=|<=/.test(q))return explain(7)
  if(/\/{2}|остаток от деления|%/.test(q))return {text:'В Python / даёт результат деления, // округляет частное вниз, а % возвращает остаток. Например, 7 / 2 даёт 3.5, 7 // 2 даёт 3, а 7 % 2 даёт 1.',lesson:3}
  if(/(?:^|\s)(?:c#|csharp|си шарп|go|golang|го)(?:$|[ .!?])/.test(q))return {text:'Здесь можно попробовать команды движения в игровой задаче. Выбери нужный язык в каталоге курсов.',link:['courses','Выбрать язык']}
  const {intent,alternatives}=classify(q)
  if(typeof intent==='number')return explain(intent)
  switch(intent){
    case 'catalog':return {text:'В каталоге шесть языков. Если только начинаешь, советую Python. Для первого сайта попробуй HTML и CSS.',link:['courses','К каталогу курсов']}
    case 'start':return {lesson:1,text:'Предлагаю разбудить робота сообщением. Для вывода текста в Python есть команда print. Попробуй написать её сам или сначала открой урок.',suggestions:['Покажи пример','Проверь меня']}
    case 'more':{
      const count=lessons.filter(l=>completed.includes(l.id)).length
      const index=lessons.findIndex(l=>!completed.includes(l.id))
      if(index<0)return {text:'Все '+count+' урока Python пройдены. Закрепи темы в 48 самостоятельных задачах или попробуй три разбора ошибок.',link:['iskra','Открыть задачи с Искрой']}
      if(!count)return {text:'Предлагаю начать с первого урока. Покажу, как отправить сообщение экипажу одной командой.',lesson:1,example:true}
      return {text:'Пройдено '+count+' из '+lessons.length+' уроков Python. Следующий шаг — «'+lessons[index].title+'». '+topics[index].simpler,lesson:index+1}
    }
    case 'hello':return {text:'Привет! Я Искра. Объясню тему Python, помогу найти ошибку или предложу задание. Можно вставить текст ошибки прямо сюда.',suggestions:beginner}
    case 'debug':return {text:'Вставь сюда сообщение об ошибке или несколько строк Python. Сохрани отступы. На компьютере новую строку добавит Shift + Enter. Можно начать с примера.',suggestions:['NameError','TypeError','if x > 3\n    print(x)']}
    case 'games':return {text:'Помоги мне вывести экспедицию к космодрому. В 48 задачах ты пишешь и исправляешь код. Если нужна разминка, выбери «Разборы».',link:['iskra','К задачам на Python']}
    case 'island':return {text:'В Тихой бухте подойди к Мире и начни разговор. Передай ей привет через print(). После этого посмотри, какое поручение открылось.',link:['adventure','Отправиться на остров']}
    case 'voyage':return {text:'На «Полярисе» шесть островов и 24 миссии. За каждую программу на Python на карте загорается огонёк. Прогресс общий с курсом.',link:['voyage','К карте «Поляриса»']}
    case 'web':return {text:'HTML задаёт структуру страницы, CSS управляет её видом. В практикуме собери почтовую станцию и сразу увидишь, как меняется страница.',link:['web','Открыть HTML и CSS']}
    case 'js':return {text:'В JavaScript можно задавать действия командами. В игре собери из них маршрут робота и посмотри, как он идёт к кристаллу.',link:['javascript','Пройти маршрут на JavaScript']}
    case 'sync':return {text:'Открой «Аккаунт» или «Войти» в шапке и выбери тот же способ подключения, что на первом компьютере. Не отправляй мне свой код синхронизации.',link:['progress','Посмотреть прогресс']}
    default:{
      const options=alternatives.flatMap(item=>typeof item.id==='number'?['Урок '+item.id+' · '+lessons[item.id-1].title]:[])
      return options.length===2?{text:'Хочу уточнить, о какой теме речь. Выбери одну или задай вопрос подробнее.',suggestions:options}:
        {text:'Пока не удалось подобрать точный ответ. Я помогаю с уроками Python и играми КодАрены. Назови команду, вставь ошибку или выбери тему.',suggestions:['Что такое переменная?','Как работает for?','Хочу игру']}
    }
  }
}
