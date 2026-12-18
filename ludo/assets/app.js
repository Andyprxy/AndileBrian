import {start,play,bot,modes,rules,points} from './game.js'
import {die,pawn,color,board,tokens,colors} from './board.js'
import {fx,unlock,settings} from './audio.js'
import {connect,code} from './link.js'
const $=s=>document.querySelector(s),app=$('#app'),modal=$('#modal')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;')
const sleep=t=>new Promise(r=>setTimeout(r,t))
const read=(key,f)=>JSON.parse(localStorage.getItem('royale.'+key)||'null')??f
function save(key,x){try{localStorage.setItem('royale.'+key,JSON.stringify(x))}catch{notice('Storage full · changes may not persist')}}
const people=read('players',['Andile','Erthy'].map((name,i)=>({name,flag:'🇿🇦',pic:'',sound:true,music:false,vibrate:true,fast:false,theme:0,style:0,dots:0,stamp:0})))
let log=read('log',[]),room=read('room',''),me=0,page='select',kind='local',mode=0,shade=0,g,view=0,busy=false,epoch=0,toastTimer,chat=[],botTimer
let wire,connected=false,lastSeen=0,offer=null,invite=null,pending=null,partner=false,accepted='',lastPing=0
const inviteURL=()=>location.origin+location.pathname+'#pair='+room+'-'+(1-me)
let join=location.hash.match(/^#pair=([a-f0-9]{32})-([01])$/)
if(location.pathname.endsWith('/index.html'))history.replaceState(null,'','./'+location.hash)
const names=()=>people.map(p=>esc(p.name))
const opponent=()=>kind==='bot'?'Nova':names()[1-me]
const order=()=>[names()[g.host],g.kind==='bot'?'Nova':names()[1-g.host]]
const key=()=>'match'+me
const glyph={
 expand:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
 gear:'<path d="M9 4l1-2h4l1 2 2 1 2 .1 2 3.5-1 1.8v3.2l1 1.8-2 3.5-2 .1-2 1-1 2h-4l-1-2-2-1-2-.1-2-3.5 1-1.8v-3.2L3 8.6l2-3.5L7 5Z"/><circle cx="12" cy="12" r="3.3"/>',
 leave:'<path d="M20 12H4m7-7-7 7 7 7"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3Zm13-1q4 4 0 8m3-11q6 7 0 14"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3Zm13 0 6 6m0-6-6 6"/>',
 chat:'<path d="M21 11a9 8 0 0 1-9 8l-7 2 1-4a9 8 0 1 1 15-6Z"/><path d="M8 11h.1m4 0h.1m4 0h.1"/>',
 rank:'<path d="M7 3h10v6a5 5 0 0 1-10 0ZM7 5H3q0 7 5 7m9-7h4q0 7-5 7m-4 3v5m-5 1h10"/>',
 help:'<path d="M8 8a4 4 0 1 1 6 3.5q-2 1-2 3M12 19h.1"/>'
}
const symbol=k=>'<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyph[k]+'</svg>'
const icon={gear:'⚙',back:'‹',rank:'♛',exit:'⇄',chat:'•••',help:'?',sound:'♫',close:'×'}
function btn(a,t,c='',i=''){return '<button class="'+c+'" data-action="'+a+'" data-i="'+i+'">'+t+'</button>'}
function round(a,label){return '<button class="round" aria-label="'+label+'" data-action="'+a+'">'+(glyph[a]?symbol(a):icon[a])+'</button>'}
function notice(t){let el=$('#toast');el.textContent=t;el.className='up';clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.className='',2400)}
function popup(title,html){modal.innerHTML=round('close','Close')+'<h2>'+title+'</h2>'+html;if(!modal.open)modal.showModal()}
const crown='<svg class="crown" viewBox="0 0 100 72"><path d="M8 16L32 34 50 5 69 34 92 16 81 61Q52 50 19 61Z" fill="#ffbb08" stroke="#ffe976" stroke-width="5"/><path d="M20 67Q50 56 80 67" fill="none" stroke="#ffba1a" stroke-width="7"/><path fill="#ff4230" d="M50 25l8 12-8 10-8-10Z"/><g fill="#ffdf45"><circle cx="8" cy="15" r="7"/><circle cx="50" cy="7" r="7"/><circle cx="92" cy="15" r="7"/></g></svg>'
function avatar(i){
 if(i===2)return '<span class="face robot">🤖</span>'
 let p=people[i]
 return '<span class="face">'+(!i?crown:'')+'<span class="portrait '+(p.pic?'custom':i?'her':'him')+'">'+(p.pic?'<img src="'+esc(p.pic)+'" alt="">':'')+'</span></span>'
}
const logo='<div class="logo" aria-label="Ludo Royale">'+crown+'<div><b>L</b><b>U</b><b>D</b><b>O</b></div><small>✦ &nbsp; R O Y A L E &nbsp; ✦</small></div>'
function stats(i,duel=false){
 let games=log.filter(x=>x.kind!=='bot'||!duel&&x.host===i),wins=games.filter(x=>x.win===i)
 let streak=0,best=0,kills=0,lost=0
 for(let x of games){streak=x.win===i?streak+1:0;best=Math.max(streak,best);kills+=x.kills[+(i!==x.host)];lost+=x.kills[+(i===x.host)]}
 return [games.length,wins.length,games.length?Math.round(100*wins.length/games.length)+'%':'—',kills,lost,streak,best,...modes.map((_,m)=>wins.filter(x=>x.mode===m).length)]
}
function header(){
 let a=stats(me)
 return '<header>'+btn('gear',avatar(me),'profile')+'<div><strong>'+names()[me]+' '+esc(people[me].flag)+'</strong><div class="stats"><span>⚄ '+a[0]+'</span><span>🏆 '+a[1]+'</span><span>★ '+a[2]+'</span></div></div>'+round('rank','Scoreboard')+round('gear','Settings')+'</header>'
}
function select(){
 document.body.className=''
 page='select';wire?.close();wire=null;connected=partner=false;lastSeen=0;settings({sound:true})
 app.innerHTML='<section class="center entrance">'+logo+'<h2>Who’s playing?</h2><div class="players">'+people.map((p,i)=>btn('enter',avatar(i)+'<strong>'+names()[i]+'</strong><span>' +esc(p.flag)+'</span>','tile',i)).join('')+'</div><p>'+(join?'Invite for '+names()[+join[2]]+' · choose your profile to join':'Select your player to begin')+'</p></section>'
}
function home(){
 document.body.className=''
 page='home';epoch++;clearTimeout(botTimer);busy=false;pending=offer=null;g=null
 let old=read(key(),null)
 app.innerHTML=header()+'<section class="center lobby">'+logo+
 (old?btn('resume','▶ &nbsp; Resume '+modes[old.mode],'green wide'):'')+
 '<div class="menu">'+btn('setup','<div class="duo">'+avatar(me)+'<em>VS</em>'+avatar(1-me)+'</div><strong>Play online</strong><small id="presence"></small>','tile hero','online')+
 btn('setup','<div class="art">'+pawn(2)+pawn(3)+'</div>Pass & play','tile','local')+
 btn('setup','<div class="art">🤖</div>Computer','tile','bot')+'</div></section><footer>'+btn('exit','⇄ &nbsp; Switch player')+btn('rank','♛ &nbsp; Scoreboard')+'</footer>'
 presence()
}
function setup(){
 page='setup'
 app.innerHTML=header()+'<section class="center setup"><h2>'+({local:'Pass & play',bot:'Computer',online:'Private match'})[kind]+'</h2><h4>Game mode</h4><div class="grid">'+modes.map((m,i)=>btn('mode',['⚄','◷','»','ϟ'][i]+' &nbsp;'+m,mode===i?'chosen':'',i)).join('')+'</div><p>'+rules[mode]+'</p><h4>Your colour</h4><div class="grid four">'+colors.map((c,i)=>btn('shade',pawn(i)+'<small>'+c+'</small>',shade===i?'chosen':'',i)).join('')+'</div><p>'+opponent()+' plays '+colors[(shade+2)%4]+'</p>'+btn('go',kind==='online'?'Invite '+opponent():'Play','green wide')+'</section><footer>'+btn('back','‹ &nbsp; Back')+btn('help','? &nbsp; Rules')+'</footer>'
}
function rankings(){
 let a=stats(0,true),b=stats(1,true),s=stats(me)
 popup('Scoreboard','<p>'+names()[me]+' · all games including practice</p><div class="summary">'+['Played','Won','Win rate','Captures','Lost pawns','Streak','Best streak'].map((t,i)=>'<span>'+t+' <b>'+s[i]+'</b></span>').join('')+'</div><h3>Head to head</h3><table><tr><th>'+names()[0]+'</th><th>VS</th><th>'+names()[1]+'</th></tr>'+['Played','Won','Win rate','Captures','Lost pawns','Streak','Best streak',...modes.map(m=>m+' wins')].map((t,i)=>'<tr><td>'+a[i]+'</td><td>'+t+'</td><td>'+b[i]+'</td></tr>').join('')+'</table><h3>Recent matches</h3>'+log.filter(x=>x.kind!=='bot'||x.host===me).slice(-20).reverse().map(x=>'<p>'+new Date(x.date).toLocaleDateString()+' · '+modes[x.mode]+' · '+(x.win===2?'Draw':(x.kind==='bot'&&x.host!==x.win?'Nova':names()[x.win])+' won')+'</p>').join('')+(log.length?'':'<p>No matches yet</p>'))
}
async function pinHash(pin,salt){
 let key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits'])
 let hash=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:160000,hash:'SHA-256'},key,256)
 return Array.from(new Uint8Array(hash)).join('.')
}
function gear(){
 let p=people[me]
 popup('Settings','<form id="prefs">'+avatar(me)+'<label>Browser PIN<input name="pin" type="password" autocomplete="new-password" inputmode="numeric" pattern="[0-9]{4}" placeholder="4 digits · optional"></label><label>Remove PIN<input name="remove" type="checkbox"></label><label>Photo<input type="file" accept="image/*" id="photo"></label><label>Use original portrait<input type="checkbox" name="reset"></label><label>Name<input name="name" maxlength="14" required value="'+esc(p.name)+'"></label><label>Flag<select name="flag">'+['🇿🇦','🇱🇸','🇸🇿','🇿🇼','🇧🇼','🇲🇿','🇳🇦','🇳🇬','🇿🇲','🇰🇪','🇺🇸','🇬🇧','🇮🇳','❤️','🏳️'].map(f=>'<option '+(p.flag===f?'selected':'')+'>'+f+'</option>').join('')+'</select></label>'+
 ['sound','music','vibrate','fast'].map((k,i)=>'<label>'+['Sound effects','Music','Vibration','Fast moves'][i]+'<input name="'+k+'" type="checkbox" '+(p[k]?'checked':'')+'></label>').join('')+
 ['theme','style','dots'].map((k,i)=>'<label>'+['Board','Pawns','Die dots'][i]+'<select name="'+k+'">'+[['Sunshine','Midnight','Berry'],['Crystal','Satin'],['Red','Black','Blue']][i].map((t,j)=>'<option value="'+j+'" '+(p[k]===j?'selected':'')+'>'+t+'</option>').join('')+'</select></label>').join('')+'<button class="green wide">Save</button></form>'+btn('test','♫ Test sounds')+(room&&page==='home'?btn('forget','Unpair browser'):''))
 $('#prefs').onsubmit=async e=>{
  e.preventDefault()
  let f=new FormData(e.target),file=$('#photo').files[0]
  if(f.has('remove'))save('pin'+me,null)
  else if(f.get('pin')){
   let salt=code()
   save('pin'+me,{salt,hash:await pinHash(f.get('pin'),salt)})
  }
  if(file)try{
   let img=await createImageBitmap(file),c=document.createElement('canvas'),d=Math.min(img.width,img.height)
   c.width=c.height=144;c.getContext('2d').drawImage(img,(img.width-d)/2,(img.height-d)/2,d,d,0,0,144,144)
   p.pic=c.toDataURL('image/jpeg',.78)
  }catch{return notice('Try a JPG or PNG photo')}
  if(f.has('reset'))p.pic=''
  for(let k of ['sound','music','vibrate','fast'])p[k]=f.has(k)
  for(let k of ['theme','style','dots'])p[k]=+f.get(k)
  p.name=f.get('name').trim()||p.name;p.flag=f.get('flag');p.stamp=Date.now()
  save('players',people);settings(p);sync();modal.close();redraw();fx('ping')
 }
}
function send(data){wire?.send({...data,who:me})}
function sync(){
 if(connected)send({type:'sync',people,log:log.filter(x=>x.kind!=='bot').slice(-150)})
}
function merge(rows){
 let ids=new Set(log.map(x=>x.id))
 log=log.concat(rows.filter(x=>!ids.has(x.id))).sort((a,b)=>a.date-b.date)
 save('log',log)
}
// Accept only expected room data before rendering it in this site's origin.
function valid(m){
 const num=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max
 const row=(r,n,check)=>Array.isArray(r)&&r.length===n&&r.every(check)
 if(!m||m.who!==1-me)return false
 if(m.type==='sync')return row(m.people,2,p=>typeof p.name==='string'&&p.name.length<=32&&typeof p.flag==='string'&&p.flag.length<18&&
   (!p.pic||/^data:image\/jpeg;base64,[a-zA-Z0-9+\/=]+$/.test(p.pic))&&num(p.theme,2)&&num(p.style,1)&&num(p.dots,2)&&Number.isFinite(p.stamp))&&
   Array.isArray(m.log)&&m.log.every(x=>num(x.mode,3)&&num(x.win,2)&&num(x.host,1)&&row(x.kills,2,Number.isSafeInteger)&&typeof x.id==='string')
 if(m.type==='offer')return num(m.mode,3)&&num(m.color,3)&&typeof m.id==='string'
 if(m.type==='state'||m.type==='new'){
  let r=m.game
  return r&&r.kind==='online'&&r.host===1-me&&num(r.mode,3)&&num(r.color,3)&&num(r.turn,1)&&num(r.die,6)&&
    (r.win===null||num(r.win,2))&&row(r.kills,2,Number.isSafeInteger)&&row(r.last,2,x=>num(x,6)&&x>0)&&
    row(r.p,2,a=>row(a,4,d=>d===-1||num(d,56)))&&Number.isSafeInteger(r.seq)&&Number.isSafeInteger(r.end)&&
    (!r.event||num(r.event.s,1)&&(!r.event.n||num(r.event.n,6))&&(r.event.action!=='move'||num(r.event.i,3)&&num(r.event.to,56)&&Number.isInteger(r.event.from)&&r.event.from>=-1))
 }
 return true
}
function link(){
 wire?.close();connected=partner=false;lastSeen=0
 if(!room)return
 wire=connect(room,m=>{
  if(!valid(m))return
  let fresh=!partner
  lastSeen=Date.now();partner=true;if(fresh&&page==='game'&&!busy)draw()
  if(fresh){sync();beat();presence()}
  if(m.type==='sync'){
   m.people.forEach((p,i)=>{if(p.stamp>people[i].stamp){people[i]=p;settings(people[me])}})
   save('players',people);merge(m.log);if(page==='home'&&!modal.open)home()
  }
  if(m.type==='offer'&&page==='home'&&!modal.open&&accepted!==m.id){
   invite=m;fx('ping')
   popup('Match invite','<p>'+names()[1-me]+' wants to play '+modes[m.mode]+'. You play '+colors[(m.color+2)%4]+'.</p><p>'+rules[m.mode]+'</p>'+btn('accept','Accept','green wide')+btn('decline','Decline'))
  }
  if(m.type==='decline'&&offer?.id===m.id){home();notice('Invite declined')}
  if(m.type==='accept'&&offer?.id===m.id){
   let id=offer.id;offer=null
   let match=start(mode,shade,'online',me);match.id=id;begin(match);broadcast()
  }
  if(m.type==='state'&&m.game.host!==me){
   let r=m.game
   if(r.id===accepted&&page==='waiting'){accepted='';begin(r);return}
   if(g&&g.id===r.id&&page==='vs'&&r.seq>g.seq){g=r;persist();return}
   if(g&&g.id===r.id&&page==='game'&&r.seq>g.seq){
    pending=null;let next=r.seq===g.seq+1;g=r;persist()
    if(next&&!busy)animate()
    else if(!busy)finishFrame()
   }
  }
  if(m.type==='input'&&['roll','power','move','resign'].includes(m.action)&&page==='game'&&g?.host===me&&g.kind==='online'&&g.id===m.id&&g.seq===m.seq&&!busy&&(g.turn===1||m.action==='resign')){
   act(m.action,m.action==='resign'?1:m.i)
  }
  if(m.type==='chat'&&typeof m.text==='string'&&g&&g.id===m.id){chat.push([1-me,m.text]);fx('ping');if($('#chat'))messages();else notice(names()[1-me]+': '+m.text)}
  if(m.type==='paused'&&g&&g.id===m.id)notice('Partner left · save and resume later')
  if(m.type==='again'&&page==='result'&&g.id===m.id){
   popup('Rematch?',btn('replay','Play again','green wide','yes')+btn('back','Home'))
  }
  if(m.type==='restart'&&page==='result'&&m.id===g.id&&g.host===me)restart()
  if(m.type==='new'&&page==='result'&&m.id===g.id&&g.host!==me)begin(m.game)
 },ok=>{connected=ok;if(!ok){lastSeen=0;partner=false;if(page==='game'&&!busy)draw();if(page==='waiting')notice('Relay unavailable · retrying…')}presence();if(ok)beat()})
}
function broadcast(){send({type:'state',game:g})}
function beat(){
 if(!connected)return
 send(offer|| (accepted&&page==='waiting'?{type:'accept',id:accepted}:{type:'hello'}))
 if(g?.kind==='online'&&g.host===me&&['game','result','vs'].includes(page))broadcast()
 if(pending)send(pending)
}
function presence(){
 partner=connected&&Date.now()-lastSeen<10500
 let t=partner?names()[1-me]+' online':!room?'Private room · Invite '+names()[1-me]:connected?'Waiting for '+names()[1-me]:'Connecting…'
 for(let el of document.querySelectorAll('#presence'))el.innerHTML=t
}
function waiting(){
 page='waiting'
 app.innerHTML=header()+'<section class="center"><div class="duo">'+avatar(me)+'<em>VS</em>'+avatar(1-me)+'</div><h2 id="presence"></h2><p>'+modes[mode]+' · '+(offer?'Share this private invite once. Keep this screen open until your partner accepts.':'Waiting for host to start…')+'</p>'+(offer?'<input readonly aria-label="Private link" value="'+esc(inviteURL())+'">'+btn('share','Share invite','green wide')+btn('copy','Copy link'):'')+'<small>Keep the link private. Anyone with it can join and see shared profiles and scores.</small>'+btn('back','Cancel')+'</section>'
 presence();beat()
}
function challenge(){
 if(!room){room=code();save('room',room);link()}
 offer={type:'offer',mode,color:shade,id:crypto.randomUUID()};waiting()
}
function persist(){if(g&&g.win===null)save(key(),g)}
async function begin(match,resume=false){
 modal.close();g=match;kind=g.kind;mode=g.mode;shade=g.color;view=+(me!==g.host);chat=[];busy=true;pending=null;let mark=++epoch
 persist()
 if(!resume){
  page='vs';fx('vs')
  app.innerHTML='<section class="duel c'+color(g,view)+'" style="--enemy:var(--c'+color(g,1-view)+')"><b>'+modes[mode]+'</b>'+[1-view,view].map(s=>'<div>'+avatar(kind==='bot'&&s?2:s?1-g.host:g.host)+'<strong>'+order()[s]+'</strong></div>').join('<em>VS</em>')+'</section>'
  await sleep(2600)
 }
 if(mark!==epoch)return
 page='game';fx('ping');finishFrame();beat()
}
function can(){return !busy&&(kind==='local'||g.turn===view)&&(kind!=='online'||partner)&&!pending}
async function fullscreen(){
 try{
  if(document.fullscreenElement){await document.exitFullscreen();return}
  if(!document.documentElement.requestFullscreen){
   notice('Use Add to Home Screen for full screen')
   return
  }
  await document.documentElement.requestFullscreen()
  try{await screen.orientation.lock('portrait')}catch{}
 }catch{notice('Try Add to Home Screen for full screen')}
}
function player(s){
 let active=g.turn===s,id=kind==='bot'&&s?2:s?1-g.host:g.host
 let ready=active&&can()&&!g.die
 let dice='<button aria-label="Roll for '+order()[s]+'" data-action="roll" data-i="'+s+'" class="dice'+(active?' current':'')+(ready?' ready':'')+'" '+(ready?'':'disabled')+'>'+die(g.last[s])+'</button>'
 const finished=g.p[s].filter(d=>d===56).length
 return `<div class="bar ${s===view?'bottom':'top'} c${color(g,s)} ${active?'playing':''}">
   <div class="identity">${avatar(id)}<div class="details">
    <strong>${order()[s]}</strong>
    <small>${points(g.p[s])} pts <span>·</span> ${g.kills[s]} taken</small>
    <div class="progress" aria-label="${finished} home">${g.p[s].map(d=>'<i class="'+(d===56?'done':'')+'"></i>').join('')}</div>
   </div></div>${dice}</div>`
}
function draw(){
 document.body.className='match'
 let p=people[me],active=can()
 let line=kind==='online'&&!partner?'Waiting for partner…':pending?'Sending…':
   (kind==='local'||g.turn!==view?order()[g.turn]+' · ':'')+
   (kind!=='local'&&g.turn!==view?'Thinking…':g.die?'Tap a pin':'Roll the die')
 app.innerHTML=`<section class="game theme${p.theme} style${p.style} dots${p.dots}">
 <nav>${round('leave','Leave match')}<div class="wordmark">${crown}LUDO <span>ROYALE</span></div>${round('expand','Toggle full screen')}</nav>
 ${player(1-view)}
 <div class="board">${board(g,view,p.theme)}<div id="tokens">${tokens(g,view,active)}</div></div>
 ${player(view)}
 <div class="prompt"><strong id="turn" role="status">${line}</strong></div>
 <footer>${round(kind==='online'?'chat':'help',kind==='online'?'Chat':'Rules')}
 ${mode===3&&active&&!g.die&&g.power[g.turn]?btn('power','ϟ 6','power'):round(p.sound?'sound':'mute','Toggle effects')}
 <div class="mode"><small>${kind==='online'?'Online':kind==='bot'?'Computer':'Pass & play'}</small><b id="clock">${modes[mode]}</b></div>
 ${round('gear','Settings')}</footer></section>`
 tickClock()
}
function finishFrame(){
 busy=false
 if(g.win!==null)return result()
 draw();clearTimeout(botTimer)
 if(kind==='bot'&&g.turn===1)botTimer=setTimeout(()=>{if(page==='game'&&!busy&&g.turn===1)g.die?act('move',bot(g)):act(mode===3&&g.power[1]?'power':'roll')},650)
}
function act(action,i){
 if(busy||page!=='game'||pending)return
 if(kind==='online'&&view===1){
  pending={type:'input',action,i,id:g.id,seq:g.seq};send(pending);draw();return
 }
 if(!play(g,action,i))return
 persist();if(kind==='online')broadcast();animate()
}
async function animate(){
 let mark=epoch,e=g.event
 busy=true
 let line=$('#turn')
 if(line)line.textContent=order()[e.s]+(e.n?' · Rolling…':e.action==='move'?' · Moving…':'')
 if(e.n){
  fx('roll')
  let el=$('.dice[data-i="'+e.s+'"]')
  el.classList.remove('ready');el.classList.add('rolling')
  for(let i=0;i<8;i++){el.innerHTML=die(1+Math.floor(Math.random()*6));await sleep(68)}
  el.innerHTML=die(e.n);el.classList.remove('rolling')
  if(e.n===6)fx('six')
  if(e.skip)notice(e.skip)
  await sleep(180)
 }else if(e.action==='move'){
  let temp=structuredClone(g),speed=people[me].fast?63:128
  for(let j of e.hit)temp.p[1-e.s][j]=(e.to+26)%52
  let stage=$('#tokens')
  function step(){
   let box=document.createElement('div');box.innerHTML=tokens(temp,view,false)
   for(let child of box.children){let a=stage.querySelector('#'+child.id);a.classList.remove('active');a.classList.toggle('docked',child.classList.contains('docked'));a.style.cssText=child.style.cssText+';transition-duration:'+speed+'ms'}
  }
  let piece=$('#p'+e.s+e.i);piece.style.zIndex=9
  for(let d=e.from+1;d<=e.to;d++){
   if(mark!==epoch)return
   temp.p[e.s][e.i]=d;step();fx('step')
   piece.firstChild.animate([{translate:'0 0'},{translate:'0 -40%'},{translate:'0 0'}],{duration:speed})
   await sleep(speed)
  }
  if(e.hit.length){
   fx('hit');if(people[me].vibrate)navigator.vibrate?.(90)
   piece.classList.add('flash');speed=470;temp.p=g.p;step()
   e.hit.forEach(j=>$('#p'+(1-e.s)+j).animate([{translate:'0 0'},{translate:'0 -35px',rotate:'180deg'},{translate:'0 0',rotate:'360deg'}],{duration:470}))
   await sleep(500)
  }else if(e.to===56)fx('home')
 }
 if(mark===epoch)finishFrame()
}
function result(){
 document.body.className=''
 page='result';modal.close();save(key(),null)
 let winner=g.win===2?2:g.win?1-g.host:g.host
 merge([{id:g.id,win:winner,kills:g.kills,mode,kind,host:g.host,date:Date.now()}])
 fx(g.win===2?'ping':kind==='local'||g.win===view?'win':'loss')
 app.innerHTML='<section class="center result">'+Array.from({length:40},(_,i)=>'<i style="left:'+Math.random()*100+'%;background:var(--c'+i%4+');animation-delay:'+Math.random()*2+'s"></i>').join('')+(g.win===2?'':avatar(kind==='bot'&&g.win===1?2:winner))+'<h2>'+(g.win===2?'Draw!':order()[g.win]+' wins!')+'</h2><p>'+modes[mode]+' · '+g.p.map((r,s)=>order()[s]+' '+points(r)).join(' – ')+'</p>'+btn('replay','Rematch','green wide')+btn('rank','Scoreboard')+btn('back','Home')+'</section>'
}
function restart(){
 let old=g.id,match=start(mode,shade,kind,me)
 if(kind==='online')send({type:'new',id:old,game:match})
 begin(match)
}
let ticked
function tickClock(){
 if(!g?.end||page!=='game')return
 let t=Math.max(0,Math.ceil((g.end-Date.now())/1000))
 if($('#clock'))$('#clock').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
 if(t<=5&&t!==ticked){fx('tick');ticked=t}
 if(!t&&!busy&&!view)act('time')
}
setInterval(()=>{
 if(room&&wire){
  let was=partner;presence()
  if(was!==partner&&page==='game'&&!busy)draw()
  if(Date.now()-lastPing>2500){beat();lastPing=Date.now()}
 }
 tickClock()
},300)
function messages(){
 $('#chat').innerHTML=chat.slice(-40).map(([i,t])=>'<p><b>'+names()[i]+'</b> '+esc(t)+'</p>').join('')
 $('#chat').scrollTop=$('#chat').scrollHeight
}
function say(t){
 if(!t.trim())return
 chat.push([me,t]);send({type:'chat',id:g.id,text:t});messages()
}
function redraw(){
 if(page==='setup')setup()
 if(page==='home')home()
 if(page==='waiting')waiting()
 if(page==='game'&&!busy)draw()
}
document.addEventListener('pointerdown',unlock)
document.addEventListener('click',async e=>{
 let b=e.target.closest('[data-action]')
 if(!b)return
 unlock()
 let a=b.dataset.action,i=+b.dataset.i
 if(!['roll','move','power'].includes(a))fx('tap')
 switch(a){
 case 'enter':
  if(join&&i!==+join[2])return notice('Choose the invited profile')
  let lock=read('pin'+i,null)
  if(lock){
   let pin=prompt('Enter your 4-digit profile PIN')
   if(!pin||await pinHash(pin,lock.salt)!==lock.hash)return notice('Profile locked')
  }
  me=i
  if(join){room=join[1];save('room',room);join=null;history.replaceState(null,'','./')}
  settings(people[me]);home();link();break
 case 'exit':select();break
 case 'rank':rankings();break
 case 'gear':gear();break
 case 'test':if(!people[me].sound){b.textContent='Enable effects and save first';break}fx('roll');setTimeout(()=>fx('step'),750);setTimeout(()=>fx('hit'),1100);break
 case 'forget':wire?.close();wire=null;room='';save('room','');modal.close();home();break
 case 'close':modal.close();break
 case 'back':if(page==='game'&&kind==='online')send({type:'paused',id:g.id});modal.close();accepted='';home();break
 case 'setup':kind=b.dataset.i;setup();break
 case 'mode':mode=i;setup();break
 case 'shade':shade=i;setup();break
 case 'go':
  if(read(key(),null)&&!confirm('Replace your saved match?'))return
  kind==='online'?challenge():begin(start(mode,shade,kind,me));break
 case 'resume':begin(read(key(),null),true);break
 case 'help':popup('How to play','<p>'+rules[mode]+'</p><p>Tap the glowing die, then a bouncing pin. Move clockwise. Stars are safe. Landing on a rival elsewhere sends all their pawns on that square back to base.</p><p>Roll again on a six, capture or finish. Three consecutive sixes end your turn. Use an exact roll to reach the centre. Scores count steps plus ten per finished pawn.</p>');break
 case 'accept':
  if(read(key(),null)&&!confirm('Replace your saved match?'))return
  modal.close();accepted=invite.id;mode=invite.mode;waiting();break
 case 'decline':send({type:'decline',id:invite.id});modal.close();break
 case 'share':
 case 'copy':
  try{
   if(a==='share'&&navigator.share)await navigator.share({title:'Ludo Royale',url:inviteURL()})
   else{await navigator.clipboard.writeText(inviteURL());notice('Invite copied')}
  }catch{$('input[readonly]')?.select()}
  break
 case 'move':if(can()&&+b.dataset.s===g.turn)act(a,i);break
 case 'roll':if(can()&&i===g.turn&&!g.die)act(a);break
 case 'power':if(can())act(a);break
 case 'leave':
  if(!busy)popup('Leave match?',btn('back','Save & exit','wide')+btn('resign','Resign match','wide')+btn('close','Keep playing'))
  break
 case 'resign':modal.close();act('resign',kind==='local'?g.turn:view);break
 case 'expand':await fullscreen();break
 case 'mute':
 case 'sound':
  let p=people[me];p.sound=!p.sound;p.stamp=Date.now();settings(p);save('players',people);notice(p.sound?'Effects on':'Effects off');fx('ping');if(!busy)draw();break
 case 'replay':
  modal.close()
  if(kind!=='online')restart()
  else if(b.dataset.i==='yes'){
   if(view)send({type:'restart',id:g.id});else restart()
  }else{send({type:'again',id:g.id});notice('Rematch requested')}
  break
 case 'chat':
  popup('Match chat','<div id="chat"></div><div>'+['😂','❤️','😭','🔥'].map(t=>btn('emoji',t,'',t)).join('')+'</div><form id="talk"><input maxlength="140" placeholder="Message" required><button>Send</button></form>')
  messages();$('#talk').onsubmit=e=>{e.preventDefault();say($('#talk input').value);e.target.reset()};break
 case 'emoji':say(b.dataset.i);break
 }
})
select()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
