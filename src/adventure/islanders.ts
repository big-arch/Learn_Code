import * as THREE from 'three'
import type { modelKit } from './harbor'

const outfits = [
  {coat:'#e63857',hair:'#7b3730',trim:'#fff0be',hat:'#ffbc44',skin:'#ffbb83'},
  {coat:'#1c866f',hair:'#543238',trim:'#fed150',hat:'#48a04b',skin:'#bc734e'},
  {coat:'#ed782a',hair:'#582f28',trim:'#ffdb86',hat:'#ffae21',skin:'#da8956'},
  {coat:'#944be2',hair:'#34224d',trim:'#ffa1d3',hat:'#7048cc',skin:'#ffcf9e'},
  {coat:'#126fe6',hair:'#382437',trim:'#fff1c4',hat:'#ffb617',skin:'#ffb681'},
]
export function islander(scene:THREE.Scene, batch:ReturnType<typeof modelKit>, index:number) {
  const {coat,hair,trim,hat,skin} = outfits[index]
  const explorer=index===4, longHair=index===0||index===3
  const group=new THREE.Group(),body=new THREE.Group()
  scene.add(group);group.add(body)
  const {add,bake}=batch(body)
  add('ball',coat,0,.747,0,.332,.422,.293)
  add('post',trim,0,.963,0,.278,.101,.264)
  add('ball',trim,.039,.868,.278,.088,.104,.048)
  if(longHair)add('taper',coat,0,.61,0,.374,.3,.33)
  if(explorer){
    add('box','#be5e22',0,.784,-.289,.52,.531,.244)
    add('box','#f1942d',0,.938,-.368,.546,.233,.182)
    add('box','#ffcf43',0,.801,-.446,.092,.108,.052)
  }
  // Rounded head, blush, catchlights, fringe and distinct accessories for every quest giver.
  add('ball',skin,0,1.346,.04,.434,.429,.394)
  add('ball',hair,0,1.48,-.093,.466,.441,.401)
  add('ball','#562b2f',0,1.231,.424,.067,.023,.013)
  add('ball','#ffa15f',0,1.298,.434,.043,.034,.04)
  for(const side of [-1,1]){
    add('ball',coat,side*.32,.796,0,.137,.212,.138,0,0,side*.23)
    add('ball',skin,side*.378,.594,.052,.107,.124,.109)
    add('ball',skin,side*.417,1.345,.036,.078,.103,.066)
    add('ball','#20243f',side*.163,1.384,.404,.052,.087,.039)
    add('ball','#fffcf4',side*.15,1.416,.442,.018,.022,.013)
    add('ball','#ff8371',side*.258,1.295,.35,.074,.044,.021,0,side*.58)
    add('ball',hair,side*.342,1.603,.243,.144,.236,.127,0,0,side*.46)
    if(longHair){
      add('ball',hair,side*.395,1.208,-.181,.176,.386,.205)
      add('ball',trim,side*.395,1.027,-.118,.131,.125,.132)
    }
  }
  if(index===3) {
    add('ball',hat,0,1.813,-.07,.481,.334,.447)
    add('post',trim,0,1.741,-.053,.516,.123,.473)
    add('ball','#fffdec',0,2.134,-.078,.118,.117,.115)
  }else{
    add('ball',hat,0,1.745,-.01,.459,.304,.437)
    if(index===0||explorer){
      add('post',hat,0,1.718,.015,.621,.064,.58)
      add('post',explorer?'#df4825':coat,0,1.807,-.004,.469,.128,.452)
      add('ball',trim,.239,1.825,.382,.084,.084,.093)
    }else{
      add('ball',hat,0,1.718,.31,.47,.052,.305)
      add('box',trim,0,1.855,.381,.17,.146,.065)
    }
  }
  bake()
  const legs=[-1,1].map(side=>{
    const leg=new THREE.Group();leg.position.set(side*.15,.55,0)
    group.add(leg)
    const detail=batch(leg)
    detail.add('post','#243752',0,-.232,0,.119,.426,.119)
    detail.add('ball','#6e3427',0,-.427,.052,.142,.139,.21)
    detail.add('ball',trim,0,-.5,.062,.147,.064,.211)
    detail.bake()
    return leg
  })
  return {group,body,legs}
}
export function companion(scene:THREE.Scene,batch:ReturnType<typeof modelKit>){
  const sprite=new THREE.Group();scene.add(sprite)
  const {add,bake}=batch(sprite)
  add('ball','#f97613',0,.51,0,.238,.285,.207)
  add('ball','#ffbb1e',0,.879,0,.371,.311,.305)
  add('ball','#112d4c',0,.881,.138,.333,.228,.223)
  for(const side of [-1,1]){
    add('ball','#69ffff',side*.115,.889,.343,.034,.064,.037)
    add('ball','#fff2ad',side*.365,.876,.026,.062,.137,.114)
    add('ball','#ffc632',side*.271,.562,0,.077,.124,.093)
  }
  add('post','#244266',0,1.254,0,.027,.186,.027)
  add('ball','#ff5933',0,1.349,0,.074,.074,.074)
  add('ball','#71ffff',0,.27,0,.112,.11,.112)
  bake()
  return sprite
}
