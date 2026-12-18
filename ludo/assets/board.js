import {pin,surface} from './art.js'
import {rotate,square,choices} from './game.js'
export const colors=['Gold','Green','Red','Blue']
export const color=(g,s)=> (g.color+2*s)%4
const pos=([x,y])=>'left:'+((x+.5)*100/15)+'%;top:'+((y+.5)*100/15)+'%'
export function die(n){
 return '<span class="die d'+n+'">'+Array.from({length:9},(_,i)=>'<i class="'+([[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n-1].includes(i)?'dot':'')+'"></i>').join('')+'</span>'
}
export const pawn=c=>'<span class="pawn c'+c+'">'+pin(c)+'</span>'
export function board(g,view,theme){
 return '<div class="surface">'+surface(g,view,theme)+'</div>'
}
export function tokens(g,v,can){
 let groups={},moves=choices(g)
 g.p.forEach((row,s)=>row.forEach((d,i)=>{
  let xy=d<0?rotate([1.5+2*(i%2),10.5+2*Math.floor(i/2)],s*2):square(s,d)
  xy=rotate(xy,2*v)
  ;(groups[xy]??=[]).push({xy,s,i})
 }))
 return Object.values(groups).map(list=>list.map(({xy,s,i},j)=>{
  let n=list.length,cols=Math.ceil(Math.sqrt(n)),scale=n===1?1:n<=4?.68:.49
  let dx=(j%cols-(cols-1)/2)*.49,dy=(Math.floor(j/cols)-(Math.ceil(n/cols)-1)/2)*.45
  let active=can&&g.turn===s&&moves.includes(i)
  return '<button aria-label="Move pawn '+(i+1)+'" data-s="'+s+'" id="p'+s+i+'" class="piece '+(g.p[s][i]<0?'docked ':'')+(active?'active':'')+'" '+(active?'data-action="move" data-i="'+i+'"':'disabled')+' style="'+pos([xy[0]+dx,xy[1]+dy])+';--scale:'+scale+'">'+pawn(color(g,s))+'</button>'
 }).join('')).join('')
}
