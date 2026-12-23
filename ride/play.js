import {$,get,save,icon,tool,toolbar,sound,airflow,panel,action,closePanel,touch} from '../src/shared.js'
import {network,spawn,step,directions,starts,drops,distance,bearing,metres} from './streets.js'
import {cartography,cue} from './map.js'
import {world} from './world.js'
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
function clear(){
  airflow(0)
  for(const k in keys)keys[k]=false
  for(const b of buttons)b.classList.remove('held')
}
function announce(text){
  clearTimeout(timer);notice.textContent=text
  timer=setTimeout(()=>{notice.textContent=''},2300)
}
function help(done){
  panel('How to ride','<p>Use W or ↑ to pedal, S or ↓ to brake and A/D or ←/→ to steer. On touchscreens, hold Pedal and use the arrows. Turn while stopped or drag the scene to look around.</p>'+
    '<p>Press V to change views or B to ring the bell. Open the map to move anywhere in free ride. Press R to return to the street center.</p>'+
    '<p>On a union run, follow the yellow route through five drop points. The clock starts on your first pedal.</p>'+
    '<small>Street layout and buildings adapted from NYC Open Data. Arcade routes and crews’ assignments are fictional.</small>'+action('ok','Got it'),done,{ok:done})
}
function resume(){
  closePanel();clear();document.activeElement.blur();last=performance.now()
}
function title(){
  resume();playing=false;hud.hidden=true;home.hidden=false
  guide=route=null;r=spawn(map,start);dirty=true;announce('')
  $('#spawn b').textContent=start[0]
}
function recenter(){
  const {road,x,z}=r.snap
  const yaw=bearing(road.a,road.b)
  r=Object.assign(spawn(map,['',x,z,Math.cos(r.yaw-yaw)<0?yaw+Math.PI:yaw]),{mileage:r.mileage})
  resume()
}
function pause(){
  if(!playing)return
  clear()
  panel('Ride paused',action('go','Resume')+action('map','Manhattan map',true)+action('center','Recenter',true)+action('help','Controls',true)+action('home','End ride',true),resume,
    {go:resume,map:chart,center:recenter,help:()=>help(pause),home:title})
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
    if(playing){r=spawn(map,start);resume();announce(start[0])}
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
  if(index===drops.length){
    sound('finish');clear()
    if(!best()||elapsed<best())save('ride.best',elapsed)
    panel('Shift complete','<p>All five crews supplied. Wilson rode '+metres(r.mileage)+' in '+time(elapsed)+'.</p><p>Best time · '+time(best())+'</p>'+
      action('again','Ride again')+action('home','Main menu',true),title,{again:()=>begin(true),home:title})
    return
  }
  sound('ring');announce(stop.item+' delivered to '+stop.crew)
  guide=directions(map,drops[index])
}
function begin(run){
  resume();home.hidden=true;hud.hidden=false;playing=true
  r=spawn(map,run?starts[0]:start);index=elapsed=nextRead=0
  guide=run?directions(map,drops[0]):null
  route=guide?.(r.snap)
  $('#delivery').hidden=!run
  sound('start');update()
}
function briefing(){
  panel('Union run','<p>Ride from Flatiron to Times Square. Follow the yellow line and pass through each gold marker.</p><ol id="route">'+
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
  draw(mini,r,route)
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
  if(!playing){
    if(e.code==='Enter'&&document.activeElement===document.body)begin(false)
    return
  }
  if(bindings[e.code]){keys[bindings[e.code]]=true;e.preventDefault()}
  if(e.repeat)return
  if(e.code==='Escape'||e.code==='KeyP')pause()
  if(e.code==='KeyB')$('#bell').click()
  if(e.code==='KeyV')$('#view').click()
  if(e.code==='KeyR')recenter()
})
addEventListener('keyup',e=>{if(bindings[e.code])keys[bindings[e.code]]=false})
addEventListener('blur',()=>{clear();if(playing&&!dialog.open)pause()})
addEventListener('resize',()=>{dirty=true})
for(const b of buttons){
  b.oncontextmenu=e=>e.preventDefault()
  b.onpointerdown=e=>{
    e.preventDefault();b.setPointerCapture(e.pointerId);keys[b.dataset.hold]=true;b.classList.add('held')
  }
  b.onlostpointercapture=()=>{keys[b.dataset.hold]=false;b.classList.remove('held')}
}
let nextRead=0
function frame(now){
  requestAnimationFrame(frame)
  if(dialog.open)return
  if(!playing){
    if(dirty)render(r,'title',null,0,true)
    dirty=false;return
  }
  let remaining=Math.max(0,Math.min(.12,(now-last)*.001));last=now
  while(remaining>0){
    const dt=Math.min(1/120,remaining)
    if(keys.pedal||elapsed)elapsed+=dt
    step(map,r,keys,dt);remaining-=dt
  }
  if(guide&&distance(r,drops[index])<13){
    deliver()
    if(dialog.open)return
    nextRead=0
  }
  if(now>=nextRead){update();nextRead=now+90}
  render(r,view,guide?drops[index]:null,now*.001,reduce.matches)
}
try{
  const [data]=await Promise.all([fetch(new URL('./manhattan.json',import.meta.url)).then(r=>r.json()),ready])
  map=network(data);draw=cartography(data,map);render=world(canvas,data,map)
  title();render(r,'title',null,0,true);dirty=false
  $('#load').hidden=true;$('#modes').hidden=false
  requestAnimationFrame(frame)
}catch(error){
  console.error(error)
  $('#load').innerHTML='Couldn’t load Manhattan. Check your connection and WebGL 2 support. <button>Retry</button>'
  $('#load button').onclick=()=>location.reload()
}
