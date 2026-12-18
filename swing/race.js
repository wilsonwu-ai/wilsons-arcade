import {$,get,save,sound,icon,tool,toolbar,menu,room,panel,action,closePanel,touch} from '../src/shared.js'
import {LENGTH,gates} from './physics.js'
import {createRace} from './game.js'

const home=$('#home'),game=$('#game'),canvas=$('#street')
const strip=$('.strip'),callout=$('.callout'),meters=$('.meters'),progress=$('.progress span')
const speed=$('.speed'),rings=$('.rings'),place=$('.position b'),total=$('.position span')
const keys=new Set()
let race,playing=false,paused=false,online=false,remote=null,last=0,transmit=0
let countdown=0,notice=0,pointer=0,drag=0,origin=0,prev,waiting=false
let ready=false,otherReady=false
const format=t=>t.toFixed(2)+' s'
const set=(el,v)=>{if(el.textContent!==String(v))el.textContent=v}
const helper=touch?'Hold to swing · Drag to steer · Release to dive':'Hold Space to swing　·　← → Steer　·　Release to dive'
function record(){
  const best=Number(get('best',0))
  $('.personal').textContent=best?'Personal best　'+format(best):'2 km  /  Rooftop race'
}
function clear(){
  keys.clear();drag=pointer=0
}
function show(text,duration){
  set(callout,text)
  notice=duration
  callout.classList.remove('pop')
  if(text){void callout.offsetWidth;callout.classList.add('pop')}
}
function guide(done){
  panel('How to race','<p>Race 2 km across the city. Beat five rivals and your own best time.</p>'+
    '<p>Hold Space or press anywhere on the track to catch a line and chain swings. Release to dive.</p>'+
    '<p>Steer with A and D, the arrow keys, or a sideways drag. Fly through gold rings to boost.</p>'+
    '<small>Release on the upswing for a speed bonus. Hold again to catch the next tower.</small>'+action('done','Got it'),done,{done})
}
function leave(){
  link.close()
  waiting=ready=otherReady=playing=paused=online=false
  clear();remote=null;game.hidden=true;home.hidden=false
  closePanel();record()
}
function resume(){closePanel();paused=false;document.activeElement.blur();last=performance.now()}
function pause(){
  if(!playing)return
  if(waiting){leave();return}
  clear();paused=!online
  panel(online?'Live race':'Paused',(online?'<p>The race continues while this menu is open.</p>':'')+
    action('go','Resume')+action('help','Controls',true)+(!online?action('retry','Restart',true):'')+action('leave','Leave race',true),resume,
    {go:resume,help:()=>guide(pause),...(!online?{retry:()=>start(false)}:{}),leave})
}
function result(q){
  playing=false
  const old=Number(get('best',0)),best=!old||q.time<old
  if(best)save('best',q.time)
  const rank=['','1st','2nd','3rd','4th','5th','6th','7th'][q.place]
  sound('finish')
  panel(q.place===1?'Victory!':rank+' place',
    '<p>'+format(q.time)+'　·　'+q.rings+' / '+gates.length+' rings</p>'+
    '<p>'+(best?'New personal best!':'Best time　'+format(old))+'</p>'+
    (online?'<small>Your friend '+(remote?.finished?'finished in '+format(remote.time)+'.':'is still racing. Stay here to keep their connection open.')+'</small>':action('again','Race again'))+
    action('home','Main menu',!online),null,{...(!online?{again:()=>start(false)}:{}),home:leave})
}
function begin(){
  if(!ready||!otherReady)return
  waiting=false;countdown=2.99;last=performance.now()
  show('3',1);sound('count')
}
function start(live){
  waiting=false
  closePanel()
  document.activeElement.blur()
  home.hidden=true;game.hidden=false
  clear();remote=null;online=live
  playing=true;paused=false;transmit=0
  strip.textContent=helper
  try{
    race??=createRace(canvas)
    race.reset()
    prev=race.frame(0)
  }catch(err){
    console.error(err)
    leave()
    panel('3D unavailable','<p>Neon Tether needs WebGL 2. Enable graphics acceleration or try another browser.</p>'+action('home','Back'),leave,{home:leave})
    return
  }
  update(prev)
  ready=true;otherReady=!online
  if(online){
    waiting=true;link.send({ready:true})
    show('Get ready',15)
  }else begin()
  last=performance.now()
}
function update(q){
  set(place,q.place);set(total,q.total)
  progress.style.width=(100*q.distance/LENGTH)+'%'
  set(meters,Math.floor(q.distance)+' / '+LENGTH+' m')
  set(speed,q.speed+' km/h')
  set(rings,q.rings+' / '+gates.length)
}
function render(now){
  requestAnimationFrame(render)
  if(!playing||paused)return
  if(waiting){
    if(now-last>15000){
      leave()
      panel('Room timed out','<p>The second racer did not load. Try a new room.</p>'+action('done','OK'),closePanel,{done:closePanel})
    }
    return
  }
  const dt=Math.min(.10,Math.max(0,(now-last)/1000))
  last=now
  if(notice>0&&(notice-=dt)<=0)show('',0)
  if(countdown>0){
    const sec=Math.ceil(countdown)
    countdown=Math.max(0,countdown-dt)
    if(Math.ceil(countdown)!==sec){
      show(countdown?Math.ceil(countdown):'Go!',.95)
      sound(countdown?'count':'start')
    }
  }
  const held=pointer!==0||keys.has('Space')
  const steer=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))
  const q=race.frame(countdown?0:dt,{hold:held,steer:steer||drag},remote)
  if(online&&(now-transmit>32||q.finished)){
    link.send(q.rider);transmit=now
  }
  if(q.stunned&&!prev.stunned){
    sound('bump');show('Hold to swing!',.8)
  }else if(q.rings>prev.rings){sound('ring');show('Boost!',.38)}
  else if(q.boost>prev.boost){sound('burst');show('Trick boost!',.48)}
  else if(q.grip&&!prev.grip)sound('burst')
  set(strip,q.time<5?helper:q.time<9?'Fly through rings to boost':q.stunned?'Keep holding to catch a new line':'')
  update(q);prev=q
  if(q.finished)result(q)
}
toolbar();menu();record()
tool($('.hud-tools'),'pause','Race menu',pause)
$('.help').innerHTML=icon('help')+' How to play'
$('.help').onclick=()=>guide(closePanel)
$('#solo').onclick=()=>start(false)
$('#online').onclick=()=>link.lobby()
const link=room(()=>start(true),packet=>{
  if(!online||!packet)return
  if(packet.ready===true){
    if(!otherReady){otherReady=true;begin()}
  }else if(Number.isFinite(packet.time)&&typeof packet.finished==='boolean'){
    remote=packet
    if(!playing&&packet.finished&&$('dialog small')){
      $('dialog small').textContent='Your friend finished in '+format(packet.time)+'.'
    }
  }
},leave)
canvas.onpointerdown=e=>{
  if(pointer)return
  e.preventDefault();pointer=e.pointerId;origin=e.clientX
  canvas.setPointerCapture(pointer)
}
canvas.onpointermove=e=>{
  if(e.pointerId===pointer)drag=Math.max(-1,Math.min(1,(e.clientX-origin)/(Math.min(innerWidth,750)*.19)))
}
canvas.onlostpointercapture=e=>{if(e.pointerId===pointer)pointer=drag=0}
canvas.oncontextmenu=e=>e.preventDefault()
addEventListener('keydown',e=>{
  if(!playing||$('dialog').open||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();if(!e.repeat)pause();return}
  if(['ArrowLeft','ArrowRight','KeyA','KeyD','Space'].includes(e.code)){
    e.preventDefault();keys.add(e.code)
  }
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{clear();if(!online&&playing&&!$('dialog').open)pause()})
addEventListener('pagehide',()=>link.close())
requestAnimationFrame(render)
