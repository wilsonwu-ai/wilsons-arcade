import {$,get,save,icon,tool,toolbar,sound,airflow,panel,action,closePanel,touch} from '../src/shared.js'
import {network,spawn,step,directions,starts,drops,distance,bearing,metres} from './streets.js'
import {cartography,cue} from './map.js'
import {world} from './world.js'
import {wallet,kits} from '../src/union.js'
import {buckTrail} from './bucks.js'
import {ready} from './paint.js'

const dialog=$('dialog'),home=$('#start'),hud=$('#hud'),canvas=$('#world'),keys={}
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
const buttons=[...document.querySelectorAll('[data-hold]')]
const mini=$('#map canvas'),notice=$('output')
const time=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
const best=()=>Number(get('ride.best',0))
let render,map,draw,r,start=starts[0],view=get('ride.view','bike'),playing=false
let index=0,route,guide,last,elapsed=0,timer,dirty=true
document.body.classList.toggle('touch',touch)
$('.back').innerHTML=icon('back')+' Arcade'
toolbar()
tool($('#start .tools'),'help','How to ride',()=>help(closePanel))
tool($('#hud .tools'),'pause','Pause',pause)
$('#spawn').insertAdjacentHTML('afterbegin',icon('network'))
const modes=['day','sunset','night']
const glyphs={
  day:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
  sunset:'<path d="M2 16h20M5 20h14M7 16a5 5 0 0 1 10 0M12 4v3M4 8l2 2m12 0 2-2"/>',
  night:'<path d="M21 14a9 9 0 1 1-11-11 8.5 8.5 0 0 0 11 11Z"/>'
}
const preset=new URLSearchParams(location.search).get('light')
let light=modes.includes(preset)?preset:get('ride.light','day')
function setLight(next){
  light=modes.includes(next)?next:'day'
  const button=$('#light')
  button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">'+glyphs[light]+'</svg>'
  button.title='Change time of day (T) · '+light
  button.setAttribute('aria-label',button.title)
  for(const b of document.querySelectorAll('#daylight button'))b.setAttribute('aria-pressed',String(b.dataset.light===light))
  dirty=true
}
function changeLight(next){
  setLight(next);save('ride.light',light);sound('tick')
  document.activeElement.blur()
}
setLight(light)
$('#light').onclick=()=>changeLight(modes[(modes.indexOf(light)+1)%modes.length])
for(const b of document.querySelectorAll('#daylight button'))b.onclick=()=>changeLight(b.dataset.light)
const bank=wallet(get,save),cruise=$('#cruise'),gain=$('#gain')
let trail,earned=0,bonusUntil=0,clock=0
const fingers=new Map(),keyboard=new Set()
function autoPedal(on){
  cruise.setAttribute('aria-pressed',String(on))
  cruise.querySelector('span').textContent=on?'Cruise on':'Cruise'
}
function readInput(){
  const held=new Set([...fingers.values(),...[...keyboard].map(code=>bindings[code])])
  for(const b of buttons){
    const k=b.dataset.hold
    keys[k]=held.has(k)
    b.classList.toggle('held',keys[k])
  }
  if(keys.brake)autoPedal(false)
}
cruise.onclick=()=>{
  autoPedal(!keys.brake&&cruise.getAttribute('aria-pressed')!=='true')
  sound('tick');cruise.blur()
}
function walletDisplay(){
  $('#balance').textContent=bank.balance
  $('#plural').hidden=bank.balance===1
  const progress=trail.picked%5
  $('#stamps').querySelectorAll('i').forEach((bar,i)=>bar.classList.toggle('lit',i<progress))
  $('#wallet').setAttribute('aria-label','Bike shop, '+bank.balance+' Union Buck'+(bank.balance===1?'':'s')+', '+progress+' of 5 toward bonus')
}
function award(amount,label){
  earned+=amount;bank.earn(amount);walletDisplay()
  gain.textContent='+'+amount+(label?' · '+label:' Union Buck')
  bonusUntil=clock+1.35
  if(!reduce.matches)gain.animate([
    {transform:'translateY(7px) scale(.94)',opacity:0},
    {transform:'translateY(-2px) scale(1.045)',opacity:1,offset:.63},
    {transform:'none',opacity:1}
  ],{duration:260,easing:'ease-out'})
}
function shop(){
  clear()
  panel('Bike shop','<p><b>'+bank.balance+' Union Buck'+(bank.balance===1?'':'s')+'</b> · '+earned+' earned this ride</p>'+
    '<p>Ride through gold coins. Every fifth pickup adds 5 extra Bucks. Deliveries pay 10 each.</p>'+
    '<div id="kits"></div><small>Colors apply to Wilson’s bike and gear. Your Bucks also carry over from Neon Tether, Coast Run and Rain Rush in this browser.</small>'+
    action('go','Back to ride'),resume,{go:resume})
  for(const {id,name,price,paint} of kits){
    const b=document.createElement('button'),equipped=bank.kit===id,owned=bank.owns(id)
    b.setAttribute('aria-pressed',String(equipped))
    b.disabled=equipped||(!owned&&price>bank.balance)
    b.innerHTML='<i style="--paint:'+paint+'"></i>'+name+'<span>'+(equipped?'Equipped':owned?'Equip':price+' Bucks')+'</span>'
    b.onclick=()=>{
      if(!bank.equip(id))return
      r.paint=bank.paint;walletDisplay();sound('ring')
      render(r,view,guide?drops[index]:null,clock,reduce.matches,trail.nearby,light)
      shop()
    }
    $('#kits').append(b)
  }
}
$('#wallet').onclick=shop
addEventListener('storage',e=>{
  if(e.key!=='arcade.union')return
  bank.refresh()
  if(r){r.paint=bank.paint;walletDisplay();dirty=true}
})
function clear(){
  fingers.clear();keyboard.clear()
  airflow(0)
  for(const k in keys)keys[k]=false
  for(const b of buttons)b.classList.remove('held')
}
function announce(text){
  clearTimeout(timer);notice.textContent=text
  timer=setTimeout(()=>{notice.textContent=''},2300)
}
function help(done){
  panel('How to ride','<p>Use W or ↑ to pedal, S or ↓ to brake and A/D or ←/→ to steer. Hold Pedal and steer with the arrows, or tap Cruise (C) for hands-free pedaling. Brake to cancel cruise. Drag the scene to look around.</p>'+
    '<p>Follow the gold dots on your map to collect Union Bucks. Tap your balance to unlock gear.</p><p>Press V to change views, T for day, sunset or night, and B to ring the bell. Open the map to move anywhere in free ride. Press R to return to the street center.</p>'+
    '<p>On a union run, follow the yellow route through five drop points. The clock starts on your first pedal.</p>'+
    '<small>Street layout and buildings adapted from NYC Open Data. Arcade routes and crews’ assignments are fictional.</small>'+action('ok','Got it'),done,{ok:done})
}
function resume(){
  closePanel();clear();document.activeElement.blur();last=performance.now()
}
function title(){
  autoPedal(false)
  resume();playing=false;hud.hidden=true;home.hidden=false
  guide=route=null;r=spawn(map,start);r.paint=bank.paint;dirty=true;announce('')
  $('#spawn b').textContent=start[0]
}
function recenter(){
  const {road,x,z}=r.snap
  const yaw=bearing(road.a,road.b)
  r=Object.assign(spawn(map,['',x,z,Math.cos(r.yaw-yaw)<0?yaw+Math.PI:yaw]),{mileage:r.mileage,paint:bank.paint})
  autoPedal(false);resume()
}
function pause(){
  if(!playing)return
  clear()
  panel('Ride paused',action('go','Resume')+action('shop','Bike shop',true)+action('map','Manhattan map',true)+action('center','Recenter',true)+action('help','Controls',true)+action('home','End ride',true),resume,
    {go:resume,shop,map:chart,center:recenter,help:()=>help(pause),home:title})
}
function chart(){
  clear()
  const done=playing?resume:closePanel
  panel('Manhattan','<canvas id="chart" width="780" height="760" aria-label="Map of Manhattan"></canvas>'+
    (guide?'<p>Follow the yellow line to '+drops[index].site+'.</p>'+action('go','Resume'):
    '<p>Tap a street or choose a starting point.</p><div id="stops"></div>'),done,guide?{go:resume}:{})
  const chart=$('#chart')
  chart.width=chart.clientWidth*2;chart.height=chart.clientHeight*2
  const inverse=draw(chart,r,route,true)
  if(guide){chart.style.cursor='default';return}
  function pick(point){
    start=point
    if(playing){r=spawn(map,start);r.paint=bank.paint;autoPedal(false);resume();announce(start[0])}
    else title()
  }
  for(const point of starts){
    const b=document.createElement('button');b.textContent=point[0];b.onclick=()=>pick(point);$('#stops').append(b)
  }
  chart.onclick=e=>{
    const {x,y:z}=inverse.transformPoint({x:e.offsetX*2,y:e.offsetY*2})
    const s=map.nearest({x,z},true)
    pick([s.road.name,s.x,s.z,bearing(s.road.a,s.road.b)])
  }
}
function deliver(){
  const stop=drops[index++]
  award(10,stop.crew)
  if(index===drops.length){
    sound('finish');clear()
    if(!best()||elapsed<best())save('ride.best',elapsed)
    panel('Shift complete','<p>All five crews supplied. Wilson rode '+metres(r.mileage)+' in '+time(elapsed)+'.</p><p>+'+earned+' Union Bucks · '+trail.picked+' coins</p><p>Best time · '+time(best())+'</p>'+
      action('again','Ride again')+action('home','Main menu',true),title,{again:()=>begin(true),home:title})
    return
  }
  sound('ring');announce(stop.item+' delivered to '+stop.crew)
  guide=directions(map,drops[index])
}
function begin(run){
  resume();home.hidden=true;hud.hidden=false;playing=true
  r=spawn(map,run?starts[0]:start);index=elapsed=nextRead=0
  r.paint=bank.paint;earned=bonusUntil=clock=0;gain.textContent=''
  autoPedal(false);trail.reset();trail.update(r,false);walletDisplay()
  guide=run?directions(map,drops[0]):null
  route=guide?.(r.snap)
  $('#delivery').hidden=!run
  sound('start');update()
}
function briefing(){
  panel('Union run','<p>Ride from Flatiron to Times Square. Pass through each delivery marker on the yellow route for 10 Union Bucks. Grab gold coins along the way.</p><ol id="route">'+
    drops.map(d=>'<li>'+d.item+' · '+d.crew+'</li>').join('')+'</ol>'+
    (best()?'<p>Best time · '+time(best())+'</p>':'')+action('go','Start deliveries'),closePanel,{go:()=>begin(true)})
}
function update(){
  airflow(r.speed/18)
  $('#location h2').textContent=r.snap.road.name
  $('#reading').textContent=(guide?time(elapsed):Math.round(r.speed*2.237)+' mph')+'  ·  '+metres(r.mileage)
  if(guide){
    route=guide(r.snap)
    const stop=drops[index]
    $('#delivery b').textContent=cue(route,r)+'  ·  '+stop.site
    $('#delivery span').textContent=(index+1)+' / 5  ·  '+stop.crew
  }
  draw(mini,r,route,false,trail.nearby)
}
$('#free').onclick=()=>begin(false)
$('#run').onclick=briefing
$('#map').onclick=$('#spawn').onclick=chart
$('#bell').onclick=()=>sound('bell')
$('#view').onclick=()=>{
  view=view==='bike'?'chase':'bike';save('ride.view',view)
  sound('tick');document.activeElement.blur()
}
const bindings={KeyW:'pedal',ArrowUp:'pedal',KeyS:'brake',ArrowDown:'brake',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'}
addEventListener('keydown',e=>{
  if(dialog.open||e.metaKey||e.ctrlKey||e.altKey||!render)return
  if(e.code==='KeyT'&&!e.repeat)$('#light').click()
  if(!playing){
    if(e.code==='Enter'&&document.activeElement===document.body)begin(false)
    return
  }
  if(bindings[e.code]){
    e.preventDefault()
    if(!keyboard.has(e.code)){keyboard.add(e.code);readInput()}
  }
  if(e.repeat)return
  if(e.code==='Escape'||e.code==='KeyP'){
    // Don't let this same Escape keydown dismiss the newly opened dialog.
    e.preventDefault();pause();return
  }
  if(e.code==='KeyC')cruise.click()
  if(e.code==='KeyB')$('#bell').click()
  if(e.code==='KeyV')$('#view').click()
  if(e.code==='KeyR')recenter()
})
addEventListener('keyup',e=>{if(keyboard.delete(e.code))readInput()})
addEventListener('blur',()=>{clear();if(playing&&!dialog.open)pause()})
addEventListener('resize',()=>{dirty=true})
for(const b of buttons){
  b.oncontextmenu=e=>e.preventDefault()
  b.onpointerdown=e=>{
    e.preventDefault();b.setPointerCapture(e.pointerId);fingers.set(e.pointerId,b.dataset.hold);readInput()
  }
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{if(fingers.delete(e.pointerId))readInput()}
}
let nextRead=0
function frame(now){
  requestAnimationFrame(frame)
  if(dialog.open)return
  if(!playing){
    if(dirty)render(r,'title',null,0,true,[],light)
    dirty=false;return
  }
  let remaining=Math.max(0,Math.min(.12,(now-last)*.001));last=now
  const input={...keys,pedal:!keys.brake&&(keys.pedal||cruise.getAttribute('aria-pressed')==='true')}
  clock+=remaining
  if(bonusUntil&&clock>=bonusUntil){gain.textContent='';bonusUntil=0}
  while(remaining>0){
    const dt=Math.min(1/120,remaining)
    if(input.pedal||elapsed)elapsed+=dt
    step(map,r,input,dt);remaining-=dt
  }
  const amount=trail.update(r,r.speed>0)
  if(amount){
    award(amount,amount===6?'Five-coin bonus':'')
    sound(amount===6?'ring':'coin')
  }
  if(guide&&distance(r,drops[index])<13){
    deliver()
    if(dialog.open)return
    nextRead=0
  }
  if(now>=nextRead){update();nextRead=now+90}
  render(r,view,guide?drops[index]:null,clock,reduce.matches,trail.nearby,light)
}
try{
  const [data]=await Promise.all([fetch(new URL('./manhattan.json',import.meta.url)).then(r=>r.json()),ready])
  map=network(data);trail=buckTrail(map);draw=cartography(data,map);render=world(canvas,data,map)
  title();render(r,'title',null,0,true,[],light);dirty=false
  $('#load').hidden=true;$('#modes').hidden=false
  requestAnimationFrame(frame)
}catch(error){
  console.error(error)
  $('#load').innerHTML='Couldn’t load Manhattan. Check your connection and WebGL 2 support. <button>Retry</button>'
  $('#load button').onclick=()=>location.reload()
}
