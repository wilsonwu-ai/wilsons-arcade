import {$} from '../src/shared.js'
import {LENGTH,MPH,heading,gates,warning,width} from './run.js'
import {road} from './route.js'
import {Vector3} from '../assets/vendor/three.module.min.js'

const map=$('#route').getContext('2d'),here=new Vector3(),p=new Vector3()
const timer=$('#timer strong'),remaining=$('#timer span'),counter=$('#score strong'),flags=$('#score span')
const speed=$('#speed strong'),advice=$('#advice'),event=$('#event')
let lastAdvice='',lastMap=-1,clearCredit
function drawMap(r){
  const a=heading(r.s)*.54,cs=Math.cos(a),sn=Math.sin(a)
  road(r.s,0,here)
  map.clearRect(0,0,320,360)
  function project(s,x=0){
    road(s,x,p).sub(here)
    const u=p.x*cs+p.z*sn,v=p.z*cs-p.x*sn
    return p.set(160+u*1.36,315+v*1.45,0)
  }
  map.lineCap='round';map.lineJoin='round';map.beginPath()
  for(let s=r.s-15;s<=Math.min(LENGTH,r.s+181);s+=2){
    project(s);map.lineTo(p.x,p.y)
  }
  map.strokeStyle='#111933cd';map.lineWidth=19;map.stroke()
  map.strokeStyle='#fff9e3';map.lineWidth=11;map.stroke()
  for(let i=r.gate;i<gates.length;i++){
    const [s,x]=gates[i]
    if(s>r.s+181)break
    project(s,x*2.6)
    map.beginPath();map.arc(p.x,p.y,10,0,Math.PI*2)
    map.fillStyle='#ff9e22';map.fill()
    map.strokeStyle='#361f12';map.lineWidth=3;map.stroke()
  }
  map.save();map.translate(160+r.x*1.6,315);map.rotate(heading(r.s)-a)
  map.beginPath();map.moveTo(0,-23);map.lineTo(14,14);map.lineTo(0,7);map.lineTo(-14,14);map.closePath()
  map.fillStyle='#41ffe7';map.fill();map.strokeStyle='#061630';map.lineWidth=4;map.stroke();map.restore()
}
function set(el,text){
  if(el.textContent!==text)el.textContent=text
}
export function feedback(text){
  clearTimeout(clearCredit)
  event.textContent=text
  clearCredit=setTimeout(()=>{event.textContent=''},950)
  event.classList.remove('flash')
  void event.offsetWidth
  event.classList.add('flash')
}
export function display(r,brakeKey){
  if(Math.abs(r.s-lastMap)>.65){drawMap(r);lastMap=r.s}
  const mph=Math.round(r.speed*MPH)
  set(timer,r.elapsed.toFixed(1))
  set(remaining,Math.ceil(LENGTH-r.s)+' m left')
  set(speed,String(mph))
  set(counter,Math.round(r.score).toLocaleString('en-US'))
  set(flags,r.hits+' / '+gates.length+' gates')
  if(r.elapsed===0){event.textContent='';lastAdvice=null}
  const turn=warning(r)
  const hot=!!turn&&r.speed*MPH>turn.limit
  let label=''
  const gate=gates[r.gate]
  if(turn&&(hot||turn.limit<=57)){
    const dir=turn.delta<0?'Left':'Right'
    label='<b>'+dir+' bend &nbsp; '+turn.limit+' mph</b>'+(hot?'Hold '+brakeKey+' to slow down':'On pace')
  }else if(gate&&gate[0]-r.s<70){
    const delta=gate[1]-r.x
    const hint=Math.abs(delta)<=width?'On target':delta>0?'Tap right  ›':'‹  Tap left'
    label=r.gate===0?'<b>Ride between the flags</b>'+hint:hint
  }else if(r.s>LENGTH-32)label='<b>Finish straight</b>'
  if(label!==lastAdvice){
    lastAdvice=label;advice.innerHTML=label
    advice.classList.toggle('hot',hot);speed.parentElement.classList.toggle('hot',hot)
  }
}
