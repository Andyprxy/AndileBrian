import {relay} from './config.js'
// Minimal MQTT 3.1.1 transport. No retained publishes. The room key never leaves the clients.
const enc=new TextEncoder(),dec=new TextDecoder()
const field=s=>{let b=enc.encode(s);return [b.length>>8,b.length&255,...b]}
const random=n=>crypto.getRandomValues(new Uint8Array(n))
const hex=b=>Array.from(b,v=>v.toString(16).padStart(2,'0')).join('')
export const code=()=>hex(random(16))
function packet(type,head,body=[]){
 let n=head.length+body.length,h=[type]
 do{h.push(n%128+(n>=128?128:0));n=Math.floor(n/128)}while(n)
 let out=new Uint8Array(h.length+head.length+body.length)
 out.set(h);out.set(head,h.length);out.set(body,h.length+head.length)
 return out
}
export function connect(secret,receive,status){
 let ws,dead=false,ready=false,topic,key,timer,ping,buffer=new Uint8Array(),last
 const id=hex(random(8)), seen=new Set()
 async function incoming(data){
  try{
   let value=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12)},key,data.slice(12))))
   if(dead||value.id===id||seen.has(value.nonce)||Math.abs(Date.now()-value.at)>120000)return
   seen.add(value.nonce);if(seen.size>512)seen.delete(seen.values().next().value)
   receive(value.data)
  }catch{}
 }
 function read(b){
  last=Date.now()
  let a=new Uint8Array(buffer.length+b.length);a.set(buffer);a.set(b,buffer.length);buffer=a
  while(buffer.length>1){
   let i=1,n=0,m=1,c
   do{if(i===buffer.length)return;c=buffer[i++];n+=(c&127)*m;m*=128}while(c&128)
   if(n>200000)return ws.close()
   if(i+n>buffer.length)return
   let type=buffer[0]>>4,p=buffer.slice(i,i+n);buffer=buffer.slice(i+n)
   if(type===2&&p[1]===0)ws.send(packet(130,[0,1,...field(topic),0]))
   if(type===9&&p[2]===0){ready=true;status(true)}
   if(type===3&&dec.decode(p.slice(2,2+topic.length))===topic)incoming(p.slice(2+topic.length))
  }
 }
 function open(){
  if(dead)return
  buffer=new Uint8Array()
  ws=new WebSocket(relay,'mqtt');ws.binaryType='arraybuffer'
  timer=setTimeout(()=>ws.close(),12000)
  ws.onopen=()=>{
   last=Date.now()
   ws.send(packet(16,[...field('MQTT'),4,2,0,30,...field('lr'+id)]))
   ping=setInterval(()=>{if(Date.now()-last>35000)ws.close();else if(ws.readyState===1)ws.send(packet(192,[]))},12000)
  }
  ws.onmessage=e=>{read(new Uint8Array(e.data));if(ready)clearTimeout(timer)}
  ws.onclose=()=>{
   clearInterval(ping);clearTimeout(timer);ready=false
   if(!dead){status(false);timer=setTimeout(open,3000)}
  }
 }
 ;(async()=>{
  key=await crypto.subtle.importKey('raw',enc.encode(secret),'AES-GCM',false,['encrypt','decrypt'])
  topic='lr/v1/'+hex(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(secret))))
  open()
 })()
 return {close(){dead=true;clearTimeout(timer);clearInterval(ping);ws?.close()},
 async send(data){
  if(!ready)return
  let iv=random(12),payload=enc.encode(JSON.stringify({id,nonce:hex(iv),at:Date.now(),data}))
  let body=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,payload)
  if(!dead&&ready&&ws.readyState===1)ws.send(packet(48,[...field(topic),...iv],new Uint8Array(body)))
 }}
}
