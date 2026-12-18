import {$,get,save,sound,icon,tool,toolbar,menu,room,panel,action,closePanel,touch} from './shared.js'
import {Match} from './sim.js'
import {createPitch} from './pitch.js'

const game=$('#game'),home=$('#home'),hud=$('.hud-tools'),strip=$('.strip'),pad=$('.pad')
const pitch=createPitch($('#pitch'))
const options={night:get('night')==='true',wide:get('wide')==='true',local:false,team:0}
let difficulty=get('level','normal')
const buttons=['pass','shoot','lob','through','burst','swap']
const bindings=[
  ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyS','KeyD','KeyA','KeyW','Space','KeyC'],
  ['KeyA','KeyD','KeyW','KeyS','KeyF','KeyG','KeyH','KeyT','ShiftLeft','KeyQ'],
  ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyK','KeyL','KeyJ','KeyI','Enter','KeyO']
]
const held=new Set(),taps=new Set()
const stick=$('.stick'),nub=$('.stick i'),pos={x:0,y:0}
let match,mode,paused=false,guest=false,online=false,clock=0,acc=0,last=0,lastSent=0
let notice=0,remote={},queue=[],pending=[],controller=0
const dt=1/120
const scores=document.querySelectorAll('.score b')
const timer=$('time'),callout=$('.callout')
function setText(el,str){if(el.textContent!==String(str))el.textContent=str}
function show(text,length=.83){
  callout.textContent=text;notice=length
  callout.classList.remove('pop')
  if(text){void callout.offsetWidth;callout.classList.add('pop')}
}
function resetStick(){
  controller=0;pos.x=pos.y=0;nub.style.transform=''
}
function clearInputs(){
  held.clear();taps.clear();resetStick()
  document.querySelectorAll('.pads button').forEach(b=>b.classList.remove('held'))
}
function read(index){
  const keys=bindings[index],down=i=>held.has(keys[i])||taps.has(keys[i])
  const a={x:Number(down(1))-Number(down(0)),y:Number(down(3))-Number(down(2))}
  if(index===0&&(pos.x||pos.y)){a.x=pos.x;a.y=pos.y}
  buttons.forEach((k,i)=>a[k]=down(i+4))
  return a
}
function cleanInput(msg){
  const a={x:0,y:0}
  for(const k of ['x','y'])if(Number.isFinite(msg[k]))a[k]=Math.min(1,Math.max(-1,msg[k]))
  for(const k of buttons)a[k]=msg[k]===true
  return a
}

toolbar()
tool($('.tools'),'settings','Match settings',()=>settings(closePanel))
menu()
const pauseBtn=tool(hud,'pause','Pause match',pause)
$('.help').innerHTML=icon('help')+' How to play'
$('.help').onclick=()=>guide(closePanel)
$('#solo').onclick=()=>start('cpu')
$('#practice').onclick=()=>start('practice')
$('#local').onclick=()=>guide(closePanel,true)
$('#online').onclick=()=>network.lobby()
const network=room(join=>start('online',join),receive,()=>leave())
if(touch)document.body.classList.add('touch')

function guide(back,local=false){
  const rows=local?[
    ['Local 2P','Bolts','Blaze'],['Move','W A S D','Arrows'],['Pass / Press','F','K'],['Shoot','G','L'],
    ['Lob','H','J'],['Through','T','I'],['Dash','L Shift','Enter'],['Swap','Q','O']
  ]:[['Move','Arrows'],['Pass / Press','S'],['Shoot','D'],['Lob','A'],['Through','W'],['Dash','Space'],['Swap','C']]
  panel(local?'Local 2P':'How to play',
    '<p>'+(local?'Share a keyboard. Bolts attack right and Blaze attack left.':guest?'You play for Blaze. Attack left. Hold Pass to press and get the ball back.':'Wilson starts with the ball. Attack right. Score three first or lead after 90 seconds. Ties go to golden goal.')+'</p>'+
    (touch&&!local?'<p>Use the stick to move. Aim your passes and shots by steering. Tap Swap to change defenders.</p>':rows.map(row=>'<div class="keys">'+row.map(s=>'<span>'+s+'</span>').join('')+'</div>').join(''))+
    '<p>Hold Shoot to charge, then release. For a bicycle kick, lob to a teammate and hold Shoot while the ball is in the air.</p>'+
    '<small>Hold Pass to chase and tackle. Dash uses energy. '+(local?'Both players need a keyboard.':'V changes the view. N changes the lights.')+'</small>'+
    action('done',local&&!match?'Kick off':'Got it'),back,{done:local&&!match?()=>start('local'):back})
}
function settings(back){
  const choice=(label,id,items,value)=>'<label>'+label+'<select id="'+id+'">'+items.map(([v,t])=>'<option value="'+v+'" '+(value===v?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'
  panel('Match settings',
    (match?'':choice('CPU difficulty','level',[['easy','Easy'],['normal','Normal'],['hard','Hard']],difficulty))+
    choice('Lighting','lighting',[['false','Day'],['true','Night']],String(options.night))+
    choice('Camera','camera',[['false','Action'],['true','Wide']],String(options.wide))+
    action('done','Done'),back,{done:back})
  if($('#level'))$('#level').onchange=e=>save('level',difficulty=e.target.value)
  $('#lighting').onchange=e=>save('night',options.night=e.target.value==='true')
  $('#camera').onchange=e=>save('wide',options.wide=e.target.value==='true')
}
function start(kind,second=false){
  closePanel()
  document.activeElement.blur()
  mode=kind;online=kind==='online';guest=second;paused=false
  options.team=+guest;options.local=kind==='local'
  match=new Match(online?'local':kind,difficulty)
  match.events.length=0
  pitch.reset();clearInputs()
  acc=lastSent=0;clock=online?2.9:kind==='practice'?0:1.85
  pending=[];remote={};queue=[]
  game.hidden=false;home.hidden=true
  pad.hidden=!touch||options.local
  strip.hidden=!pad.hidden
  pauseBtn.title=online?'Match menu':'Pause match'
  pauseBtn.setAttribute('aria-label',pauseBtn.title)
  strip.innerHTML=options.local?
    '<span>Bolts　<kbd>WASD</kbd> Move　<kbd>F</kbd> Pass　<kbd>G</kbd> Shoot</span><span>Blaze　<kbd>Arrows</kbd> Move　<kbd>K</kbd> Pass　<kbd>L</kbd> Shoot</span>':
    '<span><kbd>Arrows</kbd> Move</span><span><kbd>S</kbd> Pass / Press</span><span><kbd>D</kbd> Shoot</span><span><kbd>A</kbd> Lob</span><span><kbd>W</kbd> Through</span><span><kbd>Space</kbd> Dash</span><span><kbd>C</kbd> Swap</span>'
  show(clock?(guest?'Blaze · Attack left':'Bolts · Attack right'):'Free practice',1.05)
  sound('start')
  last=performance.now()
}
function leave(){
  network.close();clearInputs();closePanel()
  game.hidden=true;home.hidden=false;match=null;online=guest=paused=false
}
function resume(){paused=false;closePanel();document.activeElement.blur();last=performance.now()}
function pause(){
  if(!match||match.phase==='over')return
  paused=!online
  clearInputs()
  panel(online?'Live match':'Paused',(online?'<p>Play continues while the menu is open.</p>':'')+
    action('play','Resume')+action('controls','Controls',true)+action('options','Settings',true)+
    (!online?action('again','Restart',true):'')+action('quit','Leave match',true),resume,
    {play:resume,controls:()=>guide(pause,options.local),options:()=>settings(pause),...(!online?{again:()=>start(mode)}:{}),quit:leave})
}
function results(){
  const win=match.score[0]>match.score[1]?0:1
  const title=options.local?(win?'Blaze win':'Bolts win'):win===options.team?'Victory!':'Defeat'
  const line='Bolts &nbsp; '+match.score[0]+' &nbsp;–&nbsp; '+match.score[1]+' &nbsp; Blaze'
  panel(title,'<p>'+line+'</p>'+(!online?action('again','Rematch'):'')+action('quit','Main menu',!online),null,
    {...(!online?{again:()=>start(mode)}:{}),quit:leave})
  clearInputs()
}
function effects(events){
  for(const e of events){
    pitch.effect(e);sound(e.type)
    if(e.type==='goal')show((e.team?'Blaze':'Bolts')+' score!',1.55)
    if(e.type==='sudden')show('Golden goal',1.35)
    if(e.type==='bike')show('Bicycle kick!',.55)
  }
}
function scoreboard(){
  const n=Math.ceil(match.time)
  setText(scores[0],match.score[0]);setText(scores[1],match.score[1])
  setText(timer,mode==='practice'?'∞':match.sudden?'GOLD':Math.floor(n/60)+':'+String(n%60).padStart(2,'0'))
  if(!pad.hidden){
    const owner=match.players[match.ball.owner]
    setText($('[data-key=pass]'),owner&&owner.team!==options.team?'Press':'Pass')
  }
}

// The host alone runs the simulation. The guest receives bounded state updates.
// Keep button edges even if a tap begins and ends between two network frames.
const playerKeys='x y vx vy kick burst bike stun charge energy face'.split(' ')
const ballKeys='x y z vx vy vz owner last'.split(' ')
const pick=(obj,keys)=>keys.map(k=>obj[k])
function snapshot(){
  const m=match
  network.send({p:m.players.map(p=>pick(p,playerKeys)),b:pick(m.ball,ballKeys),power:m.ball.power,
    a:m.active,s:m.score,t:m.time,o:m.sudden,g:m.scorer,z:m.goalTimer,f:m.phase,c:clock,e:pending})
  pending=[]
}
function receive(d){
  if(!match||!online||!d||typeof d!=='object')return
  if(!guest){
    if(queue.length<10)queue.push(cleanInput(d))
    return
  }
  const safe=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<10000)
  if(!Array.isArray(d.p)||d.p.length!==8||!d.p.every(a=>safe(a,playerKeys.length))||
      !safe(d.b,ballKeys.length)||!safe(d.a,2)||!safe(d.s,2)||!safe([d.t,d.g,d.z,d.c],4)||
      ![0,1,2].includes(d.a[0])||![4,5,6].includes(d.a[1])||!['play','goal','over'].includes(d.f))return
  const prev=match.phase
  match.players.forEach((p,i)=>playerKeys.forEach((k,j)=>p[k]=d.p[i][j]))
  ballKeys.forEach((k,j)=>match.ball[k]=d.b[j]);match.ball.power=!!d.power
  Object.assign(match,{active:d.a,score:d.s,time:d.t,sudden:!!d.o,scorer:d.g,goalTimer:d.z,phase:d.f})
  clock=d.c
  if(Array.isArray(d.e))effects(d.e.slice(0,12).filter(e=>e&&typeof e.type==='string'&&safe([e.x,e.y,e.team],3)))
  if(prev!=='over'&&d.f==='over')results()
}
let oldInput=''
function loop(now){
  requestAnimationFrame(loop)
  const delta=Math.min(.085,Math.max(0,(now-last)*.001));last=now
  if(!match)return
  if(paused){pitch.draw(match,0,options);return}
  if(notice>0&&(notice-=delta)<=0)show('',0)
  if(clock>0){
    const before=clock
    if(!guest)clock=Math.max(0,clock-delta)
    if(before>1&&clock<=1){sound('count');show('Ready?',.9)}
    if(!clock){show('Kick off!',.62);sound('start')}
  }else if(match.phase!=='over'){
    const p1=read(options.local?1:0)
    if(guest){
      const str=JSON.stringify(p1)
      if(now-lastSent>70||str!==oldInput){network.send(p1);oldInput=str;lastSent=now}
      taps.clear()
    }else{
      acc+=delta
      const p2=options.local?read(2):null
      while(acc>=dt){
        if(queue.length)remote=queue.shift()
        match.step(dt,[p1,p2||remote]);acc-=dt;taps.clear()
      }
      effects(match.events)
      if(online)pending.push(...match.events)
      match.events.length=0
      if(match.phase==='over')results()
    }
  }
  if(online&&!guest&&now-lastSent>=32){snapshot();lastSent=now}
  pitch.draw(match,delta,options)
  scoreboard()
}
requestAnimationFrame(loop)
addEventListener('keydown',e=>{
  if(!match||$('dialog').open||e.ctrlKey||e.metaKey||e.altKey)return
  if(!e.repeat){
    if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();pause();return}
    if(e.code==='KeyN')save('night',options.night=!options.night)
    if(e.code==='KeyV')save('wide',options.wide=!options.wide)
    if(e.code==='KeyR'&&mode==='practice'){start(mode);return}
  }
  if(bindings.some(keys=>keys.includes(e.code))){
    e.preventDefault()
    if(!held.has(e.code)){held.add(e.code);taps.add(e.code)}
  }
})
addEventListener('keyup',e=>held.delete(e.code))
addEventListener('blur',()=>{clearInputs();if(match&&!online&&!$('dialog').open)pause()})
addEventListener('pagehide',()=>network.close())
function drag(e){
  if(controller!==e.pointerId)return
  const r=stick.getBoundingClientRect(),dx=e.clientX-r.x-r.width/2,dy=e.clientY-r.y-r.height/2
  const radius=.33*r.width,n=Math.hypot(dx,dy)
  pos.x=n<6?0:dx/Math.max(radius,n);pos.y=n<6?0:dy/Math.max(radius,n)
  nub.style.transform='translate('+pos.x*radius+'px,'+pos.y*radius+'px)'
}
stick.onpointerdown=e=>{controller=e.pointerId;stick.setPointerCapture(controller);drag(e)}
stick.onpointermove=drag
stick.onlostpointercapture=resetStick
document.querySelectorAll('.pads button').forEach(b=>{
  const key=bindings[0][buttons.indexOf(b.dataset.key)+4]
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held.add(key);taps.add(key);b.classList.add('held')}
  b.onlostpointercapture=()=>{held.delete(key);b.classList.remove('held')}
})
