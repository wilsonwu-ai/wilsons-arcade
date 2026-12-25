import {$} from '../src/shared.js'
import {clamp} from './race.js'

export const points=n=>Math.round(n).toLocaleString('en-US')
export function clock(seconds){
  const ticks=Math.round(seconds*100)
  return Math.floor(ticks/6000)+':'+String(Math.floor(ticks/100)%60).padStart(2,'0')+'.'+String(ticks%100).padStart(2,'0')
}
const ctx=$('#map').getContext('2d')
const gap=$('#gap'),time=$('#time'),bar=$('#bar i'),left=$('#bar span')
const speed=$('#pace b'),score=$('#style b'),multiplier=$('#style span'),call=$('#call')
let clear
export function flash(text,delay=1000){
  clearTimeout(clear)
  call.textContent=text
  call.classList.remove('pop')
  void call.offsetWidth
  call.classList.add('pop')
  if(delay)clear=setTimeout(()=>{call.textContent=''},delay)
}

function map(track,a,b){
  const start=clamp(a.s-68,0,track.length-390)
  const first=track.at(start)
  let min=Infinity,max=-Infinity
  const path=[]
  for(let i=0;i<=390;i+=3){
    const p=track.at(start+i)
    min=Math.min(min,p.x);max=Math.max(max,p.x)
    path.push(p)
  }
  const scale=Math.min(.93,210/Math.max(1,max-min))
  const x=p=>135+(p.x-(max+min)*.5)*scale
  const y=p=>373+(p.z-first.z)*.91
  ctx.clearRect(0,0,270,400)
  ctx.lineJoin='round';ctx.lineCap='round'
  ctx.beginPath()
  for(const p of path)ctx.lineTo(x(p),y(p))
  ctx.strokeStyle='#071331';ctx.lineWidth=21;ctx.stroke()
  ctx.strokeStyle='#fffcf5';ctx.lineWidth=11;ctx.stroke()
  for(const r of [b,a]){
    if(r.s<start||r.s>start+390)continue
    const p=track.at(r.s,r.x*3.1)
    ctx.fillStyle=r===a?'#ffe316':'#ff387e'
    ctx.strokeStyle='#071331';ctx.lineWidth=4
    ctx.beginPath();ctx.arc(x(p),y(p),r===a?13:11,0,Math.PI*2);ctx.fill();ctx.stroke()
  }
}
function set(node,value){
  if(node.textContent!==value)node.textContent=value
}
export function display(track,a,b,name){
  const diff=Math.round(b.s-a.s)
  set(time,clock(a.finish||a.elapsed))
  set(gap,b.finish?name+' finished':Math.abs(diff)<2?'Side by side':name+' '+Math.abs(diff)+' m '+(diff<0?'behind':'ahead'))
  set(speed,String(Math.round(a.speed*3.6)))
  set(score,points(a.points))
  set(multiplier,a.combo>1?'×'+a.combo+' combo':'')
  bar.style.transform='scaleX('+a.s/track.length+')'
  set(left,Math.ceil(track.length-a.s)+' m left')
  map(track,a,b)
}
