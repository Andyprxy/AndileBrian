// All board geometry uses the same 15 by 15 coordinates as the move engine.
import {path,rotate,safe} from './game.js'
const palette=[
 ['#ffec57','#ffc518','#eb8900','#8e4300'],
 ['#96fb53','#37d548','#02a541','#00542b'],
 ['#ff8a6c','#ff3648','#db1139','#84082f'],
 ['#60eaff','#199fff','#165cea','#102694']
]
const svg=(w,h,body)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" aria-hidden="true">'+body+'</svg>'
function gradient(name,colors,radial=false){
 const t=radial?'radialGradient':'linearGradient'
 const dir=radial?'cx="34%" cy="26%" r="78%"':'x1="20%" y1="0%" x2="65%" y2="100%"'
 return '<'+t+' id="'+name+'" '+dir+'>'+colors.map((c,i)=>'<stop offset="'+(i/(colors.length-1))+'" stop-color="'+c+'"/>').join('')+'</'+t+'>'
}
function circle(x,y,r,fill,stroke='none',sw=0){
 return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`
}
function rect(x,y,w,h,r,fill,stroke='none',sw=0){
 return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`
}
const shape='M50 126C44 112 5 80 5 49A45 45 0 0 1 95 49C95 80 56 112 50 126Z'
let serial=0
export function pin(c,id='pin'+ ++serial){
 const [light,main,mid,dark]=palette[c]
 return svg(100,134,`<defs>
 ${gradient(id+'rim',['#ffffff','#fffbf2','#bbbfd5','#fff'])}
 ${gradient(id+'bead',[light,main,mid,dark],true)}
 </defs>
 <path d="${shape}" fill="url(#${id}rim)" stroke="#241730" stroke-width="6" stroke-linejoin="round"/>
 <path d="M30 76Q50 90 70 76L50 111Z" fill="#84859e" opacity=".52"/>
 ${circle(50,49,34,'url(#'+id+'bead)','#18122b',5)}
 <g class="shine"><ellipse cx="40" cy="31" rx="17" ry="8" transform="rotate(-24 40 31)" fill="white" opacity=".66"/>
 ${circle(31,36,4,'white')}
 <path d="M35 72Q54 81 70 60" fill="none" stroke="${light}" stroke-width="3" opacity=".75" stroke-linecap="round"/></g>`)
}
const star='<path d="M0-35 10-11 36-11 15 6 22 32 0 17 -22 32 -15 6 -36-11 -10-11Z" stroke-linejoin="round" stroke-width="3"/>'
const crown='<path d="M-56-31 -24-7 0-46 24-7 56-31 42 23H-42ZM-42 31H42V42H-42Z" fill="url(#metal)" stroke="#a75c0c" stroke-width="3" stroke-linejoin="round"/>'
const cache=new Map()
export function surface(g,view,theme=0){
 const shift=(g.color+2*view)%4,key=shift+':'+theme
 if(cache.has(key))return cache.get(key)
 const tile=['#fffdf3','#423c71','#fff2fb'][theme],edge=['#bfae99','#746599','#d3a6c6'][theme]
 let art='<defs>'+gradient('metal',['#fff6a0','#ffbd30','#ffea70','#e18405'])+
 gradient('porcelain',[tile,theme===1?'#252043':theme===2?'#ffe1ec':'#fff2da'])+
 palette.map(([l,m,d,b],i)=>gradient('base'+i,[l,m,d],true)+gradient('lane'+i,[l,m])+gradient('well'+i,[d,m,l])+gradient('dot'+i,[l,m],true)).join('')+'</defs>'
 art+=rect(0,0,1500,1500,75,edge)
 const cell=(x,y,fill,mark='')=>rect(100*x+1.6,100*y+1.6,96.8,96.8,6,fill)+
 '<g transform="translate('+(100*x+50)+' '+(100*y+50)+')">'+mark+'</g>'
 for(let q=0;q<4;q++){
  const c=(shift+q)%4,[l,m,d,b]=palette[c],[x,y]=rotate([2.5,11.5],q).map(n=>100*n+50)
  art+='<g transform="translate('+x+' '+y+')">'+rect(-300,-300,600,600,43,'url(#base'+c+')',b,3)
  art+='<g opacity=".32">'+rect(-287,-287,574,574,36,'none','white',6)+'</g>'
  art+='<g opacity=".19">'+rect(-217,-217,434,434,105,b,'white',7)+'</g>'
  for(const i of [-100,100])for(const j of [-100,100]){
   art+=circle(i,j+5,71,b,'none')+circle(i,j,71,'url(#well'+c+')','#ffffff',4)+circle(i,j,56,'url(#dot'+c+')')
   art+='<g opacity=".53">'+circle(i-14,j-17,19,'white')+'</g>'
  }
  art+='</g>'
  for(let k=1;k<=5;k++){
   const [a,b]=rotate([7,14-k],q)
   art+=cell(a,b,'url(#lane'+c+')',k===1?'<path transform="rotate('+90*q+')" fill="white" d="M0-35 34 0H14V30H-14V0H-34Z"/>':'')
  }
  art+='<path transform="rotate('+90*q+' 750 750)" d="M600 900 750 750 900 900Z" fill="url(#base'+c+')" stroke="#fff5de" stroke-width="4"/>'
 }
 path.forEach(([x,y],i)=>{
  let c=(shift+Math.floor(i/13)+(i%13===8?1:0))%4
  let start=i%13===0
  art+=cell(x,y,start?'url(#lane'+c+')':'url(#porcelain)',safe(i)?'<g fill="'+(start?'#fff':palette[c][1])+'" stroke="'+palette[c][2]+'">'+star+'</g>':'')
 })
 art+=circle(750,750,78,'url(#metal)','#a35e09',4)+circle(750,750,67,'#132943','#fff4ae',4)+'<g transform="translate(750 750) scale(.88)">'+crown+'</g>'
 let result=svg(1500,1500,art)
 cache.set(key,result)
 return result
}
