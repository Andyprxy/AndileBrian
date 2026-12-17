let ctx,clip,music,enabled=true
const bytes=fetch('./assets/fahhh.mp3').then(r=>r.arrayBuffer())
export function unlock(){
 if(!ctx){
  ctx=new AudioContext()
  bytes.then(b=>ctx.decodeAudioData(b)).then(b=>clip=b)
 }
 if(ctx.state!=='running')ctx.resume()
}
function tone(f,to,d,v,t=0,w='sine'){
 if(!ctx)return
 const o=ctx.createOscillator(),g=ctx.createGain(),a=ctx.currentTime+t
 o.type=w;o.frequency.setValueAtTime(f,a);o.frequency.exponentialRampToValueAtTime(to,a+d)
 g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(v,a+.006);g.gain.exponentialRampToValueAtTime(.0001,a+d)
 o.connect(g).connect(ctx.destination);o.start(a);o.stop(a+d+.01)
}
export function settings(p){
 enabled=p.sound
 clearInterval(music)
 if(p.music){let i=0;music=setInterval(()=>{let n=[262,330,392,494,440,392,330,294][i++%8];tone(n,n,1,.026)},520)}
}
export function fx(k){
 if(!enabled||!ctx)return
 if(k==='hit'&&clip){let a=ctx.createBufferSource();a.buffer=clip;a.connect(ctx.destination);a.start();return}
 if(k==='roll'){
  for(let i=0;i<13;i++){
   let t=.028*i+.0012*i*i
   tone(450+Math.random()*570,130,.065,.21,t,'triangle')
   tone(2400+Math.random()*700,720,.024,.055,t,'square')
  }
  tone(290,65,.23,.28,.55)
 }else if(k==='vs'){
  tone(90,1500,.72,.11,0,'sawtooth');tone(220,32,1.2,.45,.58)
  ;[196,294,392,494].forEach(n=>tone(n,n,1.5,.12,.62,'triangle'))
 }else if(k==='step'){tone(690,280,.104,.18);tone(180,80,.09,.1)}
 else if(k==='tap')tone(880,460,.075,.08)
 else ( {win:[523,659,784,1046,784,1046,1318],loss:[392,330,262,196],home:[660,880,1320],six:[523,784,1046],tick:[980],ping:[784,988]}[k]||[330]).forEach((n,i)=>tone(n,n,.38,.14,.105*i,'triangle'))
}
