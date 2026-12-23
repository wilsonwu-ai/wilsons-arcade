import {$,get,save,sound,airflow,tool,room,panel,action,closePanel,touch} from '../src/shared.js'
import {wallet,ringChain} from '../src/union.js'
import {LENGTH,gates,canBoost} from './physics.js'
import {createRace,createRenderer} from './game.js'
import {rooftop,profileAngle} from './roof.js'
import {jobStage} from './site.js'
import {cities,liftState,assigned,shifts} from './jobs.js'
import {setupLobby,config,chosenCrew,record,score,keyForJob} from './lobby.js'
import {tutorial,needsTutorial} from './tutorial.js'
import {courseMap} from './map.js'

const home=$('#home'),game=$('#game'),canvas=$('#street')
const strip=$('.strip'),callout=$('.callout'),meters=$('.meters'),progress=$('.progress span')
const bank=wallet(get,save),purse=$('#purse')
addEventListener('storage',e=>{if(e.key==='arcade.union')bank.refresh()})
let chain
const speed=$('.speed'),rings=$('.rings'),place=$('.position b'),total=$('.position span')
const work=$('#work'),dispatch=$('#dispatch'),skip=$('#skip'),align=$('.align')
const target=$('.target'),cursor=$('.track i'),feedback=$('.feedback')
const radar=courseMap($('#radar')),keys=new Set()
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let renderer,stage,race,site,playing=false,paused=false,online=false,remote=null,last=0,transmit=0
let countdown=0,notice=0,pointer=0,drag=0,origin=0,prev,waiting=false
let ready=false,otherReady=false,job=null,demo=false,atSite=false,crew=''
let detail=null,spin=0,previewAt=0,dx=0,dy=0,needsFrame=true
let clock,phase,step,dropping,misses,errors,bonus,canDrop
const format=t=>t.toFixed(2)+' s'
const set=(el,v)=>{if(el.textContent!==String(v))el.textContent=v}
const controls=touch?
  '<span>Hold to swing</span><span>Lift on rise</span><span>Drag to steer</span>':
  '<span>Hold <kbd>Space</kbd> to swing</span><span>Release on rise</span>'+
  '<span><kbd>A</kbd><kbd>D</kbd> or <kbd>←</kbd><kbd>→</kbd> Steer</span><span><kbd>Esc</kbd> Pause</span>'

function choose(){
  stage?.setCity(config.city)
  stage?.setLight(config.light)
  needsFrame=true
}
function clear(){
  airflow(0)
  keys.clear();drag=pointer=0
}
function show(text,duration){
  set(callout,text)
  notice=duration
  callout.classList.remove('pop')
  if(text){void callout.offsetWidth;callout.classList.add('pop')}
}
function guide(done){
  panel('Controls','<p>Hold Space or press the street to swing. Release to dive. Steer with A and D, the arrow keys or a sideways drag.</p>'+
    '<p>Union jobs · Swing to the crew, then tap or press Space when the white line enters the green zone. Get all three drops right on the first try for three stars.</p>'+
    '<p>Race · Beat five rivals over 2 km. Aim toward the amber arrow. Two cyan arrows mean you’re lined up horizontally. Release on the upswing to boost.</p><p>Consecutive rings earn 1, 2, 3, 4, then 5 Union Bucks each. Spend them in Union Ride NYC.</p>'+
    '<small>C changes cities in the menu. During a swing, C switches between first-person and chase cameras. T changes light and V switches suits. M toggles sound. Esc pauses solo play.</small>'+action('done','Got it'),done,{done})
}
function leave(){
  link.close()
  waiting=ready=otherReady=playing=paused=online=atSite=demo=false
  clear();job=remote=null;game.hidden=true;home.hidden=false
  closePanel();record();stage?.resize();needsFrame=true
}
function resume(){closePanel();paused=false;document.activeElement.blur();last=performance.now()}
function pause(){
  if(!playing)return
  if(waiting||demo){leave();return}
  clear();paused=!online
  panel(online?'Live race':'Paused',(online?'<p>The race continues while this menu is open.</p>':'')+
    action('go','Resume')+action('help','Controls',true)+(!online?action('retry','Restart',true):'')+action('leave',job?'Leave job':'Leave race',true),resume,
    {go:resume,help:()=>guide(pause),...(!online?{retry:()=>start(false,job,atSite)}:{}),leave})
}
function result(q){
  clear();playing=false
  const old=Number(get('best',0)),best=!old||q.time<old
  if(best)save('best',q.time)
  const rank=['','1st','2nd','3rd','4th','5th','6th','7th'][q.place]
  sound('finish')
  panel(q.place===1?'Victory!':rank+' place',
    '<p class="finish">'+format(q.time)+'　·　'+q.rings+' / '+gates.length+' rings</p>'+
    '<p>'+(best?'New personal best!':'Best time　'+format(old))+'</p>'+
    '<p>Longest streak · '+chain.best+' ring'+(chain.best===1?'':'s')+'<br>+'+chain.total+' Union Buck'+(chain.total===1?'':'s')+' · '+bank.balance+' in wallet</p>'+
    '<small>Tap your balance in Union Ride NYC to unlock bike colors.</small>'+
    (online?'<small>Your friend '+(remote?.finished?'finished in '+format(remote.time)+'.':'is still racing. Stay here to keep their connection open.')+'</small>':action('again','Race again'))+
    action('home','Main menu',!online),null,{...(!online?{again:()=>start(false)}:{}),home:leave})
}
function begin(){
  if(!ready||!otherReady)return
  waiting=false;countdown=2.99;last=performance.now()
  show('3',1);sound('count')
}
function start(live,assignment=null,direct=false,watch=false){
  waiting=false
  closePanel()
  document.activeElement.blur()
  home.hidden=true;game.hidden=false
  clear();remote=null;online=live
  playing=true;paused=false;transmit=0
  job=assignment;demo=watch;crew=chosenCrew();atSite=false
  chain=ringChain();purse.hidden=!!job||demo
  game.classList.toggle('on-job',!!job)
  dispatch.hidden=skip.hidden=!job
  viewButton.hidden=false;work.hidden=true;$('.racing').hidden=false
  if(job){
    set($('#dispatch b'),job.title)
    set($('#dispatch span'),job.crew)
  }
  set($('.radar b'),cities[config.city])
  set($('.crew-tag'),!job&&!demo&&crew?'Riding for '+crew:'')
  strip.innerHTML=demo?(touch?'Tap to leave demo':'Esc to leave demo'):controls
  if(online&&!touch)strip.lastElementChild.innerHTML='<kbd>Esc</kbd> Menu'
  try{
    if(!renderer)renderer=createRenderer(canvas)
    if(direct){arrive(0);return}
    race??=createRace(canvas,renderer)
    race.setCity(config.city)
    race.setLight(config.light)
    race.reset(config.suit)
    prev=race.frame(0,{first,reduced:reduced.matches,shift:job?.distance})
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
  }else if(job||demo){
    countdown=0;show(job?'Go!':'',.62)
  }else begin()
  last=performance.now()
}
function update(q){
  const limit=job?.distance||LENGTH
  set(place,q.place);set(total,q.total)
  progress.style.width=(100*q.distance/limit)+'%'
  set(meters,job?Math.ceil(Math.max(0,limit-q.distance))+' m to crew':Math.floor(q.distance)+' / '+LENGTH+' m')
  set(speed,q.speed+' km/h')
  set(rings,q.rings+' / '+gates.length)
  if(!purse.hidden){
    const boost=canBoost(q.rider)
    purse.classList.toggle('ready',boost)
    set(purse,boost?'Release!':'+'+chain.total+' Buck'+(chain.total===1?'':'s'))
  }
  radar(q,limit,job)
}

function arrive(ringsCollected){
  viewButton.hidden=true;clear();atSite=true;countdown=0
  dispatch.hidden=skip.hidden=$('.racing').hidden=true
  work.hidden=false
  site??=jobStage(renderer)
  site.open(job,config.suit,config.light)
  set($('.task b'),job.title)
  set($('.task span'),job.crew)
  $('.hint').innerHTML=touch?'Tap when the line is in green':'<kbd>Space</kbd> or click in green · <kbd>Esc</kbd> Pause'
  bonus=ringsCollected
  phase=step=clock=errors=misses=dropping=0
  align.disabled=false
  drawLift(0)
  last=performance.now()
}
function drop(){
  if(!playing||!atSite||paused||dropping||step===3)return
  if(canDrop){
    dropping=.78
    set(feedback,'On target!')
    sound('ring')
  }else{
    misses++;errors++
    phase=0
    sound('bump');drawLift(0)
  }
}
function finishJob(){
  playing=false
  const stars=Math.max(1,3-errors)
  save(keyForJob(job.index),Math.max(score(job.index),stars))
  const next=Array.from({length:shifts.length},(_,i)=>(job.index+1+i)%shifts.length).find(i=>!score(i))
  const outcome={hvac:'The air is flowing.',steel:'All three beams are in place.',roof:'The roof is covered.',transit:'The bus is back on its route.'}
  panel('Job complete','<p class="crew finish">'+'★'.repeat(stars)+'☆'.repeat(3-stars)+'　'+cities[job.city]+'</p>'+
    '<p>'+outcome[job.kind]+'</p><small>'+job.crew+'</small>'+
    (crew?'<p id="credit"></p>':'')+
    (next===undefined?'<p>All four jobs in this city are complete.</p>':action('next','Next job'))+
    action('again','Try again',true)+action('home','Main menu',true),leave,
    {again:()=>start(false,job,true),home:leave,...(next===undefined?{}:{next:()=>{leave();lobby.brief(assigned(config.city,next))}})})
  if(crew)set($('#credit'),'Riding for '+crew)
}
function drawLift(dt){
  clock+=dt;phase+=dt
  if(step===3){
    site.draw(clock,3)
    if(phase>=2.12)finishJob()
    return
  }
  if(dropping){
    dropping=Math.max(0,dropping-dt)
    site.draw(clock,step+1-dropping/.78)
    if(!dropping){
      phase=misses=0;step++;canDrop=false
      if(step===3){
        align.disabled=true
        set(feedback,'Job complete!')
        set($('.hint'),job.crew)
        sound('finish')
      }
    }
    return
  }
  const s=liftState(job,step,phase,misses,bonus)
  canDrop=s.hit
  cursor.style.left=(s.pos*100)+'%'
  target.style.left=((s.target-s.radius)*100)+'%'
  target.style.width=(s.radius*200)+'%'
  set(feedback,misses&&phase<.68?'Missed · Try again':'Place '+job.cargo+' '+(step+1)+' / 3')
  site.draw(clock,step)
}

function render(now){
  requestAnimationFrame(render)
  if(!home.hidden){
    if(stage&&(needsFrame||(!reduced.matches&&!$('dialog').open&&now-previewAt>=32))){
      previewAt=now;needsFrame=false
      if(detail!==null)spin+=(detail-spin)*(reduced.matches?1:.245)
      stage.draw(reduced.matches?0:now*.001,detail===null?config.suit:2,reduced.matches?0:dx,reduced.matches?0:dy,detail===null?null:spin)
    }
    return
  }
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
  if(atSite){drawLift(dt);return}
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
  const q=race.frame(countdown?0:dt,{first,reduced:reduced.matches,hold:held,steer:steer||drag,demo,shift:job?.distance},remote)
  if(job&&q.distance>=job.distance){arrive(q.rings);return}
  if(online&&(now-transmit>32||q.finished)){
    link.send(q.rider);transmit=now
  }
  if(!job&&!demo&&q.next!==prev.next){
    const pay=chain.cross(q.rings>prev.rings)
    if(pay)bank.earn(pay)
  }
  if(q.stunned&&!prev.stunned){
    sound('bump');show('Hold to swing!',.8)
  }else if(q.rings>prev.rings){
    sound('ring')
    show(job?'+1 assist':demo?'Boost!':chain.count>1?chain.count+' in a row!':'Boost! +1',.58)
  }
  else if(q.boost>prev.boost){sound('burst');show('Trick boost!',.48)}
  else if(q.grip&&!prev.grip)sound('burst')
  airflow(countdown||document.hidden?0:q.speed/328)
  update(q);prev=q
  if(q.finished){if(demo)leave();else result(q)}
}

try{
  renderer=createRenderer(canvas)
  stage=rooftop(renderer)
}catch(error){
  console.warn('Rooftop preview unavailable',error)
  document.body.classList.add('fallback')
}
const link=room(()=>start(true),packet=>{
  if(!online||!packet)return
  if(packet.ready===true){
    if(!otherReady){otherReady=true;begin()}
  }else if(Number.isFinite(packet.time)&&typeof packet.finished==='boolean'){
    remote=packet
    if(!playing&&packet.finished&&$('dialog small')){
      $('dialog small').textContent='Your friend finished in '+format(remote.time)+'.'
    }
  }
},leave)
// Only gate launches from the menu. Restarts and room handshakes go straight through.
function launch(live,assignment,direct,watch){
  if(live||direct||watch||!needsTutorial())return start(live,assignment,direct,watch)
  tutorial(()=>start(false,assignment),assignment?()=>lobby.brief(assignment):closePanel,
    assignment?'Swing to site':'Start race')
}
$('#tutorial').onclick=()=>tutorial(closePanel,closePanel)
const lobby=setupLobby({choose,start:launch,invite:()=>link.lobby(),help:()=>guide(closePanel)})
function inspect(view){
  const closed=view===null
  detail=view
  if(closed)spin=0
  home.classList.toggle('inspecting',!closed)
  $('#gear').hidden=closed
  for(const el of home.children)if(el.id!=='gear')el.inert=!closed
  for(const {id,angle,caption} of vestViews){
    $('#'+id).setAttribute('aria-pressed',String(view===angle))
    if(view===angle){
      set($('#gear p'),caption)
      $('#'+id).focus({preventScroll:true})
    }
  }
  if(closed)($('#inspect').hidden?$('#suits [aria-pressed=true]'):$('#inspect')).focus({preventScroll:true})
  needsFrame=true
}
const vestViews=[
  {id:'front',angle:0,caption:'A grey Local 30 fleece vest over a red webbed suit, with a spiked mask and studded cuffs.'},
  {id:'backside',angle:Math.PI,caption:'The embossed Local 30 seal frames the Toronto skyline with sheet metal and roofing tools.'},
  {id:'profile',angle:profileAngle,caption:'The spiked crest runs from the brow to the back of the webbed mask.'}
]
$('#inspect').onclick=()=>inspect(0)
for(const {id,angle} of vestViews){
  $('#'+id).onclick=()=>inspect(angle)
  if(stage&&location.hash==='#vest-'+id){
    spin=angle
    inspect(angle)
    history.replaceState(null,'',location.pathname+location.search)
  }
}
$('#return').onclick=()=>inspect(null)
addEventListener('load',()=>{needsFrame=true})
let first=get('tether.camera','first')==='first'
const viewButton=document.createElement('button')
viewButton.className='tool camera'
function labelView(){
  viewButton.textContent=first?'POV':'Chase'
  viewButton.title=first?'Switch to chase camera (C)':'Switch to first person (C)'
  viewButton.setAttribute('aria-label',viewButton.title)
}
viewButton.onclick=()=>{
  first=!first;labelView();save('tether.camera',first?'first':'chase')
  viewButton.blur();sound('tick')
}
labelView()
$('.hud-tools').append(viewButton)
tool($('.hud-tools'),'pause','Pause or leave',pause)
skip.onclick=()=>arrive(prev.rings)
align.onclick=drop
canvas.onpointerdown=e=>{
  if(pointer||!playing||paused||$('dialog').open)return
  if(demo){leave();return}
  if(atSite){drop();return}
  e.preventDefault();pointer=e.pointerId;origin=e.clientX
  canvas.setPointerCapture(pointer)
}
canvas.onpointermove=e=>{
  if(pointer&&e.pointerId===pointer)drag=Math.max(-1,Math.min(1,(e.clientX-origin)/(Math.min(innerWidth,750)*.19)))
}
canvas.onlostpointercapture=e=>{if(e.pointerId===pointer)pointer=drag=0}
canvas.oncontextmenu=e=>e.preventDefault()
home.onpointermove=e=>{
  dx=e.clientX/innerWidth-.5;dy=e.clientY/innerHeight-.5
}
// A button focused by showModal can take over a held gameplay key. Swallow
// both halves of Space on results, including keyup after the last auto-repeat.
// Tab, fresh Enter, pointer clicks and assistive button activation stay native.
function guardResult(e){
  if(!$('dialog[open] .finish'))return
  if(e.code==='Space'||e.key===' '||(e.key==='Enter'&&e.repeat))e.preventDefault()
}
addEventListener('keydown',guardResult,true)
addEventListener('keyup',guardResult,true)
addEventListener('keydown',e=>{
  if(!playing||$('dialog').open||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();if(!e.repeat)pause();return}
  if(!atSite&&e.code==='KeyC'&&!e.repeat){viewButton.click();return}
  if(atSite&&e.code==='Space'){e.preventDefault();if(!e.repeat)drop();return}
  if(['ArrowLeft','ArrowRight','KeyA','KeyD','Space'].includes(e.code)){
    e.preventDefault();keys.add(e.code)
  }
})
addEventListener('resize',()=>{needsFrame=true})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{clear();if(!online&&playing&&!$('dialog').open)pause()})
addEventListener('pagehide',()=>link.close())
requestAnimationFrame(render)
