import {$,get,save,touch,tool,toolbar,icon,panel,action,closePanel,sound,airflow} from '../src/shared.js'
import {wallet} from '../src/union.js'
import {step,newRun,MPH,gates} from './run.js'
import {display,feedback} from './display.js'
import {world} from './world.js'

const title=$('#title'),hud=$('#hud'),start=$('#start'),dialog=$('dialog')
const purse=wallet(get,save),keys=new Set(),fingers=new Map()
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const pads=[...document.querySelectorAll('#pads button')]
const brakeKey=touch?'Slide':'Space'
const pauseButton=tool($('.tools'),'pause','Pause',pause)
toolbar()
pauseButton.hidden=true
$('.back').insertAdjacentHTML('afterbegin',icon('back'))
$('.help').insertAdjacentHTML('afterbegin',icon('help'))
$('.help').onclick=help
hud.classList.toggle('touch',touch)
$('#keys').hidden=touch
$('#pads').hidden=!touch
let run=newRun(),mode='loading',draw,prev=0,fall=0
let best=Number(get('coast.best',0))||0
const points=n=>Math.round(n).toLocaleString('en-US')
const count=(n,unit)=>points(n)+' '+unit+(Math.round(n)===1?'':'s')
function held(code){
  if(keys.has(code))return true
  for(const active of fingers.values())if(active===code)return true
  return false
}
function reset(){
  keys.clear();fingers.clear()
  for(const pad of pads)pad.classList.remove('pressed')
  airflow(0)
}
function modal(...args){
  panel(...args)
  dialog.querySelector('h2').id='panel-title'
}
function help(){
  modal('How to play',
    '<p>Gravity gets Wilson rolling. Aim between the orange flags and stay inside the white lines.</p>'+
    '<div class="keys">Steer <b>'+(touch?'Tap ← or →':'← → &nbsp; or &nbsp; A D')+'</b></div>'+
    '<div class="keys">Slide to brake <b>'+(touch?'Hold Slide':'Space &nbsp; or &nbsp; ↓')+'</b></div>'+
    '<div class="keys">Tuck for speed <b>'+(touch?'Hold Tuck':'↑ &nbsp; or &nbsp; W')+'</b></div>'+
    '<div class="keys">Pause <b>'+(touch?'Tap Ⅱ':'Esc &nbsp; or &nbsp; P')+'</b></div>'+
    '<p>Slide before a bend to get below the posted speed. Release to roll. A fast slide in a turn earns style points.</p>'+
    '<small>Chain gates for up to 500 points and 5 Union Bucks each. A finish earns 5 more Bucks, plus a time bonus under two minutes.</small>'+
    action('ok','Got it'),closePanel,{ok:closePanel})
}
function menu(){
  closePanel();reset();mode='menu';run=newRun();fall=0
  title.hidden=false;hud.hidden=pauseButton.hidden=true
  $('#record').textContent=best?'Personal best  ·  '+points(best)+' pts':''
  draw(run,0,mode)
}
function play(){
  closePanel();reset()
  title.hidden=true;hud.hidden=pauseButton.hidden=false
  document.activeElement.blur()
  mode='running';prev=performance.now()
  display(run,brakeKey)
}
function begin(){
  run=newRun();fall=0
  play();sound('start')
}
function pause(){
  if(mode!=='running')return
  mode='paused';reset();purse.refresh()
  modal('Run paused','<p>'+count(run.hits,'gate')+' &nbsp; · &nbsp; '+count(run.score,'pt')+' &nbsp; · &nbsp; '+count(purse.balance,'Union Buck')+'</p>'+
    action('resume','Resume')+action('again','Restart',true)+action('menu','Main menu',true),
    play,{resume:play,again:begin,menu})
}
function results(){
  mode='results';reset()
  const record=run.finished&&Math.round(run.score)>best
  if(record){best=Math.round(run.score);save('coast.best',best)}
  const time=run.elapsed.toFixed(1)
  modal(run.finished?(record?'Personal best':'Finish'):'Wipeout',
    (run.crash?'<p>'+run.crash+'</p>':'')+
    '<div class="stats"><span><b>'+points(run.score)+'</b> points</span><span><b>'+run.hits+'/'+gates.length+'</b> gates</span><span><b>'+time+' s</b> time</span></div>'+
    '<p><em>+'+count(run.bucks,'Union Buck')+'</em> &nbsp; · &nbsp; '+purse.balance+' in wallet</p>'+
    '<small>Top speed '+Math.round(run.peak*MPH)+' mph &nbsp; · &nbsp; '+count(run.slideScore,'slide point')+'</small>'+
    action('again','Ride again')+action('menu','Main menu',true),menu,{again:begin,menu})
}
for(const pad of pads){
  const key=pad.dataset.key
  if(key==='ArrowLeft'||key==='ArrowRight')pad.innerHTML=icon('back')
  pad.onpointerdown=e=>{
    if(mode!=='running')return
    e.preventDefault();pad.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,key);pad.classList.add('pressed')
  }
  pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{
    fingers.delete(e.pointerId)
    if(!held(key))pad.classList.remove('pressed')
  }
  pad.oncontextmenu=e=>e.preventDefault()
}
const controls=new Set(['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'])
addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey)return
  const k=e.code
  if(e.repeat&&['Escape','KeyP','Enter'].includes(k))return
  if(dialog.open){
    if(k==='Space'&&e.repeat)e.preventDefault()
    if(mode==='paused'&&k==='KeyP'){e.preventDefault();play()}
    return
  }
  if(mode==='menu'&&!e.repeat&&['Enter','Space'].includes(k)&&e.target===document.body){
    e.preventDefault();begin();return
  }
  if(mode!=='running')return
  if(k==='Escape'||k==='KeyP'){e.preventDefault();pause();return}
  if(controls.has(k)){
    if(k==='Space'&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return
    e.preventDefault();keys.add(k)
  }
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
function advance(dt){
  const steer=Number(held('ArrowRight')||held('KeyD'))-Number(held('ArrowLeft')||held('KeyA'))
  const brake=held('Space')||held('ArrowDown')||held('KeyS')
  const tuck=held('ArrowUp')||held('KeyW')
  const gate=run.gate,before=run.bucks
  const n=Math.ceil(dt*120)
  for(let i=0;i<n;i++)step(run,steer,brake,tuck,dt/n)
  if(run.bucks>before){
    purse.refresh();purse.earn(run.bucks-before)
  }
  if(run.gate!==gate){
    feedback(run.chain?'+'+Math.min(5,run.chain)*100+'  ·  Gate '+run.hits:'Missed gate')
    if(run.chain)sound('coin')
  }
  airflow(run.speed/39)
  display(run,brakeKey)
  if(run.crash){
    sound('bump');mode='falling';reset();pauseButton.hidden=true
    $('#advice').textContent=''
  }
}
function tick(now){
  const dt=Math.max(0,Math.min(.1,(now-prev)/1000))
  prev=now
  if(mode==='running'){
    advance(dt)
    draw(run,run.elapsed,mode)
    if(run.finished)results()
  }else if(mode==='falling'){
    fall+=dt
    if(!motion.matches)draw(run,run.elapsed,mode,Math.min(1,fall/.76))
    if(fall>=(motion.matches ? .2 : 1.05))results()
  }else if(mode==='menu'&&!motion.matches&&!dialog.open&&now-lastMenuFrame>50){
    draw(run,now/1000,mode);lastMenuFrame=now
  }
  requestAnimationFrame(tick)
}
let lastMenuFrame=0
try{
  draw=world($('#view'))
  menu()
  start.innerHTML='Start run <i class="arrows"></i>';start.disabled=false;start.onclick=begin
  addEventListener('resize',()=>draw(run,run.elapsed,mode,Math.min(1,fall/.76)))
  requestAnimationFrame(tick)
}catch(error){
  console.error(error)
  start.textContent='Unable to load'
  modal('Coast Run','<p>Coast Run needs WebGL 2. Check hardware acceleration and reload to try again.</p>'+action('back','Arcade'),null,{back:()=>location.href='./'})
}
