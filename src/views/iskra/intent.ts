import { topics } from './tutorTopics.ts'

const directions = {
  hello:'привет|здравствуй|добрый день|здравствуйте|привет искра|кто ты|как тебя зовут|что ты умеешь|задать вопрос|помоги|добрый вечер',
  start:'с чего начать|с нуля|я новичок|начало обучения|научи программировать|как писать код|как научиться программированию|первый урок|новичку|хочу изучить python|никогда не программировал|как начать учить|хочу выучить python|начать изучать код',
  catalog:'курсы|какие есть курсы|каталог|другие языки|выбрать язык|какие языки программирования|где уроки|программа курса',
  more:'что дальше|куда дальше|продолжить курс|на чем я остановился|мои успехи|сколько уроков прошел|что учить после|следующий урок|мой прогресс|подбери урок|какой курс выбрать|посоветуй урок|что пройти дальше',
  debug:'ошибка|ошибки|найти ошибку|разобрать ошибку|почему не работает код|не запускается|помоги с кодом|проверить программу|найди баг|проверь код|разбери код|как исправить ошибку|неверный ответ|отладка',
  games:'игра|игры|поиграть|хочу игру|во что поиграть|задачи с искрой|тренажер|порешать задачи|головоломки|мини игры|хочу практику',
  island:'остров|приключение|тихая бухта|как поговорить с мирой|первый разговор|мира|задание миры|квест миры|бродилка|жители острова',
  voyage:'полярис|курс на полярис|корабль|плавание|карта островов|путешествие|архипелаг|сигнал sos',
  web:'html|css|сверстать страницу|верстка|стили|сайт|создать сайт|создавать сайты|сделать страницу|флексбокс|flexbox|веб',
  js:'javascript|джаваскрипт|js|учить js|учить javascript|яваскрипт|управление роботом|путь к кристаллу',
  sync:'синхронизация|перенести прогресс|аккаунт|войти в профиль|другой компьютер|на другом пк|на двух устройствах|сохранить прогресс|сменить устройство|зарегистрироваться',
}

export type Intent = number | keyof typeof directions
export const labels: [Intent,string][] = [
  ...topics.map(({questions},i):[Intent,string]=>[i+1,questions]),
  ...Object.entries(directions) as [keyof typeof directions,string][],
]

const neutral=new Set(('а и в во не на у о об с к по от из для это что как чем мне бы я такое такие где зачем почему можно можешь пожалуйста покажи расскажи объясни объяснить расскажите обьясни обясни объясните про работает работают работать выполняется делает делают сделать делать создать нужно нужен нужна напиши пример примеры простыми словами помоги понять хочу подскажи языке программирования python питон питоне питона пайтон пайтоне питону').split(' '))
function features(text:string){
  const normal=text.toLowerCase().replaceAll('ё','е').replace(/(^|[^a-zа-я])(?:f|ф|эф)[-‑ ]?(?:строк[а-я]*|strings?)/g,'$1fstring')
  const tokens=normal.match(/[a-zа-я_0-9]+/g)??[]
  const active=tokens.filter(t=>!neutral.has(t))
  const vector=new Map<string,number>()
  for(const token of (active.length?active:tokens)){
    if(token.length<2&&!['f','ф'].includes(token))continue
    // An exact Python identifier is a stronger cue than a word of prose.
    vector.set('='+token,/^[a-z_]+$/.test(token)?2.55:1.6)
    // Character features keep inflections and misspellings close even when
    // the entire word was never seen. Short API names need exact matches.
    if(token.length<4)continue
    const word='^'+token+'$'
    for(let i=0;i<word.length-2;i++)vector.set(word.slice(i,i+3),1)
  }
  return vector
}

type Vector=Map<string,number>
type Neighbour={id:Intent;vector:Vector}
function fit(){
  const train:Neighbour[]=[]
  const df=new Map<string,number>()
  for(const [id,phrases] of labels)for(const phrase of phrases.split('|')){
    const vector=features(phrase)
    for(const feature of vector.keys())df.set(feature,(df.get(feature)??0)+1)
    train.push({id,vector})
  }
  // Fit document frequencies only on the labelled corpus. Normalise the
  // query the same way, retaining unknown features to penalise weak matches.
  function normalise(vector:Vector){
    let squared=0
    for(const [feature,weight] of vector){
      const frequency=df.get(feature)
      const value=weight*(frequency?1+Math.log((train.length+1)/(1+frequency)):4)
      vector.set(feature,value)
      squared+=value*value
    }
    const length=Math.sqrt(squared)||1
    for(const [f,w] of vector)vector.set(f,w/length)
    return vector
  }
  for(const row of train)normalise(row.vector)
  return (question:string)=>{
    const query=normalise(features(question.slice(0,480)))
    const matches=new Map<Intent,number[]>()
    for(const {id,vector} of train){
      let cosine=0
      for(const [key,weight] of vector)cosine+=weight*(query.get(key)??0)
      if(cosine<=0)continue
      const distances=matches.get(id)??[]
      distances.push(cosine)
      matches.set(id,distances)
    }
    // Score by the three nearest neighbours of each class. Scores are
    // relative support, not probabilities. Don't guess between close topics.
    return Array.from(matches,([id,distances])=>{
      const [best,second=0,third=0]=distances.sort((a,b)=>b-a)
      return {id,score:best+.14*second+.06*third}
    }).sort((a,b)=>b.score-a.score)
  }
}

let model:ReturnType<typeof fit>|undefined
export function classify(question:string){
  model??=fit()
  const ranking=model(question)
  const [first,second]=ranking
  const confident=first&&first.score>=.42&&(!second||first.score-second.score>=.046||first.score>=.89)
  return {intent:confident?first.id:null,alternatives:ranking.filter(r=>r.score>=.26).slice(0,2)}
}
