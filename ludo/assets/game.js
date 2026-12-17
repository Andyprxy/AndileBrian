// Clockwise route, with the yellow start in the lower left.
export const path=[]
export function rotate([x,y],n){
 while(n-->0) [x,y]=[14-y,x]
 return [x,y]
}
for(let q=0;q<4;q++)
 for(let cell of [[6,13],[6,12],[6,11],[6,10],[6,9],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8],[0,7],[0,6]])
  path.push(rotate(cell,q))
export const safe=i=>[0,8].includes(i%13)
export const square=(side,d)=>d<51?path[(d+26*side)%52]:rotate([7,64-d],2*side)
export const points=row=>row.reduce((s,d)=>s+d+1+(d===56?10:0),0)
export const rules=[
 'Roll a six to launch. Bring all four pawns home with an exact roll.',
 'All pawns start out. After five minutes, the highest score wins. Each step earns a point, home adds 10 and a capture resets that pawn’s points.',
 'All pawns start out. Bring one pawn home first to win.',
 'Classic rules with one wild six each. Use the lightning button before rolling to choose a six.'
]
export const modes=['Classic','5 Minutes','Quick','Power']
export function start(mode,color,kind,host){
 return {id:crypto.randomUUID(),mode,color,kind,host,p:[[0,0,0,0],[0,0,0,0]].map(a=>a.fill([1,2].includes(mode)?0:-1)),turn:0,die:0,last:[1,1],kills:[0,0],power:[true,true],six:0,seq:0,end:mode===1?Date.now()+302700:0,win:null}
}
export function choices(g){
 return g.p[g.turn].flatMap((d,i)=>g.die&&(d<0?g.die===6:d+g.die<=56)?[i]:[])
}
function pass(g,extra){
 g.die=0
 if(!extra){g.turn=1-g.turn;g.six=0}
}
export function play(g,action,i,roll=()=>1+Math.floor(Math.random()*6)){
 if(g.win!==null)return
 let s=g.turn,row=g.p[s],other=g.p[1-s],event={s,action,i}
 if(g.end&&Date.now()>=g.end){
  let diff=points(g.p[0])-points(g.p[1])
  g.win=diff===0?2:diff>0?0:1
  event.action='time'
 }else if(action==='roll'||action==='power'){
  if(g.die)return
  if(action==='power'){
   if(g.mode!==3||!g.power[s])return
   g.power[s]=false
  }
  let n=event.n=g.last[s]=g.die=action==='power'?6:roll()
  g.six=n===6?g.six+1:0
  if(g.six===3||!choices(g).length){
   event.skip=g.six===3?'Three sixes · turn lost':'No moves'
   pass(g,n===6&&g.six<3)
  }
 }else if(action==='move'&&choices(g).includes(i)){
  event.from=row[i]
  let d=event.to=row[i]=row[i]<0?0:row[i]+g.die
  event.hit=[]
  if(d<51&&!safe(d))other.forEach((v,j)=>{
   if(v>=0&&v<51&&(v+26)%52===d){other[j]=-1;event.hit.push(j);g.kills[s]++}
  })
  if(d===56&&(g.mode===2||row.every(v=>v===56)))g.win=s
  pass(g,g.die===6||event.hit.length||d===56)
 }else if(action==='resign')g.win=1-i
 else return
 g.seq++
 g.event=event
 return true
}
export function bot(g){
 let score=i=>{
  let d=g.p[1][i],n=d<0?0:d+g.die
  return n===56?500:n<51&&!safe(n)&&g.p[0].includes((n+26)%52)?300:d<0?160:safe(n)?90:n+Math.random()
 }
 return choices(g).sort((a,b)=>score(b)-score(a))[0]
}
