// The playable objects remain real flex/grid children. Only their artwork moves,
// so measuring a solution never depends on an animation's current frame.
export function Boat({index}:{index:number}){
  const red=['#ff6956','#64e1b4','#ffbd32'][index]
  return <svg viewBox="0 0 100 113" aria-hidden="true">
    <ellipse cx="50" cy="99" rx="46" ry="10" fill="#094d67" opacity=".4"/>
    <path d="M1 98Q14 104 31 101M62 104Q84 109 98 98" fill="none" stroke="#a9fffc" strokeWidth="2.7" strokeLinecap="round"/>
    <path stroke="#583631" strokeWidth="5" d="M48 5V90"/>
    <path fill="#fff8da" d="M45 16Q19 37 9 76Q25 67 45 71Z"/>
    <path fill="#e2d8bb" d="M45 16L45 71Q25 67 9 76Q36 60 45 16Z"/>
    <path fill={red} d="M52 25Q72 60 92 75Q69 69 52 73Z"/>
    <path fill={red} d="M47 5L18 12L47 17Z"/>
    <path fill="#ffffff" d="M52 46L52 53L75 64L68 56Z"/>
    <path fill="#572e34" d="M5 81H97Q82 104 65 104H28Q10 101 5 81Z"/>
    <path fill="#ed9e55" d="M7 81H95Q87 96 67 98H31Q14 96 7 81Z"/>
    <rect x="3" y="78" width="94" height="6" rx="3" fill="#ffe4a1"/>
    <path fill="#be6339" d="M19 89H84L74 94H25Z"/>
    <circle fill="#112e49" cx="50" cy="90" r="16" stroke="#fff6cd" strokeWidth="2"/>
    <text x="50" y="97" textAnchor="middle" fill="white" fontSize="20" fontWeight="800">{index+1}</text>
  </svg>
}
export function Harbor(){
  return <svg className="lab-horizon" viewBox="0 0 700 174" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="lab-sky" x2="0" y2="1"><stop stopColor="#546bc2"/><stop offset=".68" stopColor="#ffa58d"/><stop offset="1" stopColor="#ffe089"/></linearGradient>
      <linearGradient id="lab-far" x2=".3" y2="1"><stop stopColor="#805889"/><stop offset="1" stopColor="#323966"/></linearGradient>
    </defs>
    <rect width="700" height="174" fill="url(#lab-sky)"/>
    <circle cx="438" cy="123" r="74" fill="#ffd889" opacity=".22"/><circle cx="438" cy="123" r="48" fill="#fff5bd"/>
    <path fill="#ffe6d9" opacity=".67" d="M0 35Q27 31 32 44Q74 35 78 56Q107 47 122 63H0ZM526 47Q544 33 570 38Q597 5 632 40Q658 31 682 47Z"/>
    <path fill="#b5698a" d="M0 108L80 80L176 129L226 96L280 129L302 122L391 165L531 109L580 87L654 124L700 86V174H0Z"/>
    <path fill="url(#lab-far)" d="M0 81L121 143Q215 128 282 154L327 165L393 174H0ZM700 74L605 127L559 121L470 174H700Z"/>
    <path fill="#153c52" d="M0 123L57 104L145 125L217 154L303 174H0ZM700 128Q627 107 574 159L504 174H700Z"/>
    {[[58,127,1],[90,127,.7],[178,150,.94],[201,159,.54],[643,153,.87],[613,153,.56],[664,153,1.5]].map(([x,y,s])=>
      <g key={x} transform={'translate('+x+' '+y+') scale('+s+')'}><rect x="-2" y="-20" width="4" height="25" fill="#392842"/><path d="M0-65L-13-34H-9L-20-10H19L9-34H14Z" fill="#133448"/></g>)}
    <g transform="translate(136 54)">
      <path d="M-13 25H12L22 85H-21Z" fill="#fff7d1"/>
      <path d="M-14 38H14L17 54H-17ZM-18 69H19L22 85H-21Z" fill="#eb6950"/>
      <path fill="#412f4b" opacity=".26" d="M-13 25H-2V85H-21Z"/>
      <rect x="-19" y="17" width="38" height="8" rx="2" fill="#293750"/>
      <rect x="-12" width="24" height="17" rx="2" fill="#fff2b5" stroke="#323457" strokeWidth="4"/>
      <path fill="#bf4744" d="M0-15L-18 0H18Z"/>
      <path fill="#fff2bf" opacity=".42" d="M10 8L153-21V29L10 12Z"/>
    </g>
    <path fill="none" stroke="#293750" strokeWidth="3" strokeLinecap="round" d="M280 53Q290 50 296 59Q301 51 309 52M317 74Q323 70 328 77Q335 69 342 72"/>
  </svg>
}

export function Sprout({kind='mint'}:{kind?:string}){
  const flower=kind!=='mint'
  return <svg viewBox="0 0 110 135" aria-hidden="true">
    <path d="M56 136Q45 100 55 65T51 10" stroke="#245f40" strokeWidth="5" fill="none"/>
    {Array.from({length:flower?2:3},(_,i)=>[-1,1].map(sign=>
      <g key={i+'-'+sign} transform={'translate('+(sign===1?53:51)+' '+(128-i*39+(sign===1?1:-8))+') scale('+sign+' 1) rotate('+(i*7)+')'}>
        <path d="M0 0Q0-46 48-40Q45 3 0 0Z" fill={i===1?'#52b763':'#70be4a'} stroke="#24633d" strokeWidth="2.8"/>
        <path d="M1-1Q8-43 46-39Q21-23 1-1" fill={i===1?'#9bdf78':'#bce970'}/>
        <path d="M-1 1Q13-16 34-32M15-16L16-28M21-20L32-20" stroke="#397c3c" strokeWidth="2.2" fill="none"/>
      </g>
    ))}
    {kind==='sunflower'&&<g transform="translate(54 45)">
      {Array.from({length:14},(_,i)=><ellipse key={i} rx="8" ry="20" cy="-24" fill={i%2?'#ffc124':'#ffe469'} stroke="#e98f18" strokeWidth="1" transform={'rotate('+i*360/14+')'}/>)}
      <circle r="20" fill="#965129" stroke="#753926" strokeWidth="4"/>
      {[-1,0,1].map(i=>[-1,0,1].map(j=><circle key={i+'-'+j} cx={i*9} cy={j*9} r="2.6" fill="#5f311e"/>))}
    </g>}
    {kind==='lavender'&&[-1,0,1].map(i=><g key={i} transform={'translate(54 110) rotate('+i*22+')'}>
      <path stroke="#2d653d" strokeWidth="4" d="M0 0V-91"/>
      {Array.from({length:6},(_,j)=><g key={j} transform={'translate(0 '+(-49-j*10)+')'}><ellipse rx="6" ry="10" cx="-5" fill={j%2?'#6e4eb5':'#9264cb'} transform="rotate(-30)"/><ellipse rx="6" ry="10" cx="5" fill={j%2?'#ad85eb':'#dfb7fd'} transform="rotate(30)"/></g>)}
    </g>)}
  </svg>
}
