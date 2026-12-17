import {path,rotate,square,safe,choices,points} from './game.js'
export const colors=['Gold','Green','Red','Blue']
export const color=(g,s)=> (g.color+2*s)%4
const pos=([x,y])=>'left:'+((x+.5)*100/15)+'%;top:'+((y+.5)*100/15)+'%'
export function die(n){
 return '<span class="die d'+n+'">'+Array.from({length:9},(_,i)=>'<i class="'+([[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n-1].includes(i)?'dot':'')+'"></i>').join('')+'</span>'
}
export const pawn=c=>'<span class="pawn c'+c+'"><i></i></span>'
export function board(g,view,names){
 let html=''
 for(let q=0;q<4;q++){
  let side=(q/2+view)%2, c=(g.color+q+view*2)%4
  html+='<div class="base c'+c+'" style="'+pos(rotate([2.5,11.5],q))+'"><div>'+ '<i></i>'.repeat(4)+'</div>'+(Number.isInteger(side)?'<b>'+names[side]+' · '+points(g.p[side])+'</b>':'')+'</div>'
  for(let d=1;d<=5;d++)html+='<div class="cell lane c'+c+'" style="'+pos(rotate([7,14-d],q))+'">'+(d===1?'↑←↓→'[q]:'')+'</div>'
 }
 path.forEach((xy,i)=>{
  let c=(g.color+view*2+Math.floor(i/13)+(i%13===8?1:0))%4
  html+='<div class="cell c'+c+(i%13===0?' lane':'')+'" style="'+pos(xy)+'">'+(safe(i)?'★':'')+'</div>'
 })
 return html+'<div class="finish" style="transform:rotate('+(-90*(g.color+2*view))+'deg)"></div>'
}
export function tokens(g,v,can){
 let groups={},moves=choices(g)
 g.p.forEach((row,s)=>row.forEach((d,i)=>{
  let xy=d<0?rotate([1.5+2*(i%2),10.5+2*Math.floor(i/2)],s*2):square(s,d)
  xy=rotate(xy,2*v)
  ;(groups[xy]??=[]).push({xy,s,i})
 }))
 return Object.values(groups).map(list=>list.map(({xy,s,i},j)=>{
  let n=list.length,cols=Math.ceil(Math.sqrt(n)),scale=n===1?1:n<=4?.63:.45
  let dx=(j%cols-(cols-1)/2)*.49,dy=(Math.floor(j/cols)-(Math.ceil(n/cols)-1)/2)*.45
  let active=can&&g.turn===s&&moves.includes(i)
  return '<button aria-label="Move pawn '+(i+1)+'" data-s="'+s+'" id="p'+s+i+'" class="piece '+(active?'active':'')+'" '+(active?'data-action="move" data-i="'+i+'"':'disabled')+' style="'+pos([xy[0]+dx,xy[1]+dy])+';--scale:'+scale+'">'+pawn(color(g,s))+'</button>'
 }).join('')).join('')
}
