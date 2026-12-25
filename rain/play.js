import {$,get,save,touch,icon,tool,toolbar,sound,airflow,panel,action,closePanel,room} from '../src/shared.js'
import {wallet} from '../src/union.js'
import {course,rider,computer,jump,move} from './race.js'
import {snapshot,accept,interpolate} from './duel.js'
import {display,flash,clock,points} from './display.js'
import {world} from './world.js'

const tracks=[course(0),course(1)],purse=wallet(get,save)
const dialog=$('dialog'),menu=$('#menu'),hud=$('#hud'),finish=$('#results')
const solo=$('#solo'),online=$('#online'),again=$('#again')
const pauseButton=tool($('.tools'),'pause','Pause',pause)
toolbar()
const pads=[...document.querySelectorAll('#pads button')]
const keys=new Set(),fingers=new Map()
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let draw,link,mode='loading',track=tracks[Number(get('rain.track',0))]||tracks[0]
let me,other,latest,kit=get('rain.kit','yes')==='yes',won=false
let live=false,guest=false,sent=0,ready=false,themReady=false,departed=false
let previous=0,startAt=0,count=0,frameAt=0,remaining=0
const rival=()=>live?'Friend':kit?'Wilson':'Kit'
const recordKey=()=> 'rain.best.'+tracks.indexOf(track)
const best=()=>Number(get(recordKey(),0))||0
function render(now=performance.now()){
  const t=mode==='menu'||mode==='results'?now/1000:me.elapsed
  draw(track,me,other,kit,mode,t,won)
}
function show(screen){
  menu.hidden=screen!=='menu'
  hud.hidden=screen!=='race'
  finish.hidden=screen!=='results'
  pauseButton.hidden=hud.hidden
}
function clear(){
  fingers.clear();keys.clear()
  pads.forEach(p=>p.classList.remove('pressed'))
  airflow(0)
}
function held(code){
  if(keys.has(code))return true
  for(const key of fingers.values())if(code===key)return true
  return false
}
function steering(){
  return Number(held('ArrowRight')||held('KeyD'))-Number(held('ArrowLeft')||held('KeyA'))
}
function pop(){
  if(mode==='running'&&jump(me,steering()))sound('burst')
}
function help(){
  const key=(title,keyboard,phone)=>'<div class="keys">'+title+'<b>'+(touch?phone:keyboard)+'</b></div>'
  panel('How to play',
    '<p>Cross the line first. Let gravity pull you downhill, pass cars on either side and slide into tight bends.</p>'+
    key('Steer','← → or A D','← →')+key('Tuck for speed','↑ or W','Hold Tuck')+
    key('Slide to slow down','Space or ↓','Hold Slide')+key('Ollie','J','Jump')+
    key('Kickflip / heelflip','← / → + J','Steer + Jump')+
    '<p>Land tricks within four seconds of each other to build a multiplier up to ×5. Stay inside the white lines to keep it.</p>'+
    '<small>Fast finishes and slides in bends earn extra points. Each landed trick earns a Union Buck, plus five for finishing and five for winning. In a friend race, the host chooses the road and takes the selected rider.</small>'+
    action('ok','Got it'),closePanel,{ok:closePanel})
}
function home(){
  link?.close()
  clear();closePanel()
  live=guest=won=false
  mode='menu';show('menu')
  me=Object.assign(rider(true),{x:1.2,lean:-.76,direction:-1,slide:1})
  other=rider()
  $('#course span').textContent=track.name+' · '+track.length/1000+' km'
  $('#rider span').textContent=kit?'Kit  /  21':'Wilson  /  8'
  $('#record').textContent=best()?'Best time  ·  '+clock(best()):''
  render()
}
function resetRace(){
  closePanel();clear()
  won=ready=themReady=departed=false
  me=rider(!guest)
  other=rider(guest)
  latest=rider(guest)
  sent=-1
  mode='waiting';show('race')
  document.activeElement.blur()
  display(track,me,other,rival())
  flash(live?'Get ready':'',0)
  render()
}
function countdown(){
  mode='countdown'
  count=-1
  startAt=performance.now()+(live?2900:1950)
}
function single(){
  live=guest=false
  resetRace()
  countdown()
}

function resume(){
  closePanel()
  previous=performance.now()
  if(mode==='paused'){
    mode=remaining?'countdown':'running'
    if(remaining)startAt=previous+remaining
  }
}
function pause(){
  if(!['running','countdown','waiting'].includes(mode)||dialog.open)return
  clear()
  if(live){
    panel('Live race','<p>The race keeps going while this menu is open.</p>'+action('resume','Return to race')+
      action('quit','Leave race',true),resume,{resume,quit:home})
  }else{
    remaining=mode==='countdown'?Math.max(1,startAt-performance.now()):0
    mode='paused'
    panel('Race paused','<p>'+track.name+' · '+clock(me.elapsed)+' · '+points(me.points)+' pts</p>'+
      action('resume','Resume')+action('retry','Restart',true)+action('menu','Main menu',true),
      resume,{resume,retry:single,menu:home})
  }
}
function results(){
  mode='results';clear();closePanel();show('results')
  const record=!best()||me.finish<best()
  if(record)save(recordKey(),me.finish)
  const tie=other.finish&&clock(me.finish)===clock(other.finish)
  won=!tie&&(!other.finish||me.finish<other.finish)
  const bucks=me.tricks+5+(won?5:0)
  purse.refresh();purse.earn(bucks)
  $('#results h2').textContent=tie?'Dead heat':won?'You win!':rival()+' wins'
  $('#summary').textContent=(record?'New best · ':'')+track.name+' · '+Math.round(me.top*3.6)+' km/h peak'
  $('.stats').innerHTML='<span><b>'+clock(me.finish)+'</b>Time</span><span><b>'+points(me.points)+'</b>Points</span><span><b>'+me.tricks+'</b>Tricks</span>'
  $('#prize').textContent='+'+points(me.bonus)+' speed bonus · +'+bucks+' Union Bucks'
  if(departed)live=false
  again.textContent=live?'Rematch':departed?'Race solo':'Race again'
  again.disabled=false
  again.onclick=live?rematch:single
  // Show the landing pose even when the finish line was crossed mid-jump.
  Object.assign(me,{jump:0,air:0,tuck:0,lean:0,slide:0,vx:0,landing:0})
  render()
  sound('finish')
}
function hostOffer(){
  resetRace()
  link.send({type:'course',index:tracks.indexOf(track),kit})
}
function rematch(){
  ready=true
  again.disabled=true;again.textContent='Waiting for friend…'
  link.send({type:'again'})
  if(themReady&&!guest)hostOffer()
}
function connected(joined){
  live=true;guest=joined
  if(!guest)hostOffer()
  else resetRace()
}
function receive(frame){
  if(!live||!frame)return
  if(frame.type==='again'){
    themReady=true
    if(ready&&!guest)hostOffer()
  }else if(frame.type==='course'&&guest&&(mode==='waiting'||ready)){
    if(![0,1].includes(frame.index)||typeof frame.kit!=='boolean')return
    track=tracks[frame.index];kit=!frame.kit
    resetRace()
    link.send({type:'ready'})
  }else if(frame.type==='ready'&&!guest&&mode==='waiting'){
    link.send({type:'go'})
    countdown()
  }else if(frame.type==='go'&&guest&&mode==='waiting'){
    countdown()
  }else if(frame.type==='ride'&&(mode==='running'||mode==='countdown')){
    accept(track,latest,frame)
  }
}
function dropped(){
  // Someone who finished first may leave before their opponent crosses.
  if(mode==='running'&&latest?.finish){
    departed=true
    return true
  }
  if(mode==='results'){
    live=false
    again.disabled=false;again.textContent='Race solo';again.onclick=single
    return true
  }
  home()
}

function advance(dt){
  const steer=steering(),brake=held('Space')||held('ArrowDown')||held('KeyS'),tuck=held('ArrowUp')||held('KeyW')
  const before=me.serial,n=Math.ceil(dt*120)
  for(let i=0;i<n;i++){
    if(!live)computer(track,other,dt/n)
    move(track,me,steer,brake,tuck,dt/n)
  }
  if(live){
    if(me.elapsed-sent>=.045||me.finish&&sent!==me.elapsed){
      sent=me.elapsed
      link.send(snapshot(me))
    }
    interpolate(other,latest,dt)
  }
  if(me.serial!==before){
    flash(me.notice);sound(me.stun?'bump':'coin')
  }
  display(track,me,other,rival())
  if(me.finish){
    if(!live||latest.finish||latest.elapsed>=me.finish)results()
    else if($('#call').textContent!=='Photo finish'){airflow(0);flash('Photo finish',0)}
  }else airflow(me.speed/34)
}

function tick(now){
  const dt=Math.max(0,Math.min(live ? .5 : .11,(now-previous)/1000))
  previous=now
  if(mode==='countdown'){
    const left=Math.max(0,Math.ceil((startAt-now)/1000))
    if(left!==count){
      count=left
      if(left){flash(String(left),0);sound('count')}
      else{mode='running';flash('Go!',630);sound('start')}
    }
  }
  if(mode==='running'){
    advance(dt)
    if(mode==='running')render(now)
  }else if((mode==='menu'||mode==='results')&&!dialog.open&&!motion.matches&&now-frameAt>50){
    render(now);frameAt=now
  }
  requestAnimationFrame(tick)
}
function controls(){
  const codes=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyJ','KeyA','KeyD','KeyW','KeyS'])
  hud.classList.toggle('touch',touch)
  $('.strip').hidden=touch
  $('#pads').hidden=!touch
  pads.forEach(pad=>{
    const code=pad.dataset.key
    if(code==='ArrowLeft'||code==='ArrowRight')pad.innerHTML=icon('back')
    pad.onpointerdown=e=>{
      if(mode!=='running'&&mode!=='countdown')return
      e.preventDefault()
      pad.setPointerCapture(e.pointerId);fingers.set(e.pointerId,code)
      pad.classList.add('pressed')
      if(code==='KeyJ')pop()
    }
    pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
      fingers.delete(e.pointerId)
      if(!held(code))pad.classList.remove('pressed')
    }
    pad.oncontextmenu=e=>e.preventDefault()
  })
  addEventListener('keydown',e=>{
    const k=e.code
    if(e.altKey||e.ctrlKey||e.metaKey)return
    if(dialog.open){
      if(k==='KeyP'&&mode==='paused'&&!e.repeat)resume()
      if(e.repeat&&k==='Space')e.preventDefault()
      return
    }
    if(mode==='menu'||mode==='results'){
      if(!e.repeat&&e.target===document.body&&k==='Enter')(mode==='menu'?solo:again).click()
      return
    }
    if((k==='Escape'||k==='KeyP')&&!e.repeat){e.preventDefault();pause();return}
    if(codes.has(k)){
      if(k==='Space'&&e.target.matches('button:focus-visible'))return
      e.preventDefault();keys.add(k)
      if(k==='KeyJ'&&!e.repeat)pop()
    }
  })
  addEventListener('keyup',e=>keys.delete(e.code))
  addEventListener('blur',()=>live?clear():pause())
  document.addEventListener('visibilitychange',()=>{if(document.hidden)live?clear():pause()})
  addEventListener('pagehide',()=>link.close())
  addEventListener('resize',()=>render())
}
pauseButton.hidden=true
$('.back').insertAdjacentHTML('afterbegin',icon('back'))
$('.help').insertAdjacentHTML('afterbegin',icon('help'))
$('.help').onclick=help
online.insertAdjacentHTML('afterbegin',icon('pair'))
for(const button of document.querySelectorAll('.options button')){
  button.insertAdjacentHTML('afterbegin',icon('back'))
  button.insertAdjacentHTML('beforeend',icon('back'))
}
try{
  draw=await world($('#view'))
  home()
  controls()
  link=room(connected,receive,dropped,'rain-rush-1-')
  $('#course').onclick=()=>{
    track=tracks[1-tracks.indexOf(track)]
    save('rain.track',tracks.indexOf(track));sound('tick');home()
  }
  $('#rider').onclick=()=>{
    kit=!kit;save('rain.kit',kit?'yes':'no');sound('tick');home()
  }
  $('#exit').onclick=home
  solo.innerHTML='Solo race <i class="arrows"></i>'
  solo.onclick=single
  online.onclick=link.lobby
  for(const b of [solo,online,$('#course'),$('#rider')])b.disabled=false
  requestAnimationFrame(tick)
}catch(error){
  console.error(error)
  solo.textContent='Unable to load'
  panel('Rain Rush','<p>Check your connection and WebGL 2 support, then reload the page.</p>'+
    action('reload','Reload')+action('exit','Arcade',true),null,{reload:()=>location.reload(),exit:()=>location.href='./'})
}
