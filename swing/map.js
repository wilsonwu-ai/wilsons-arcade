// Moving course map in metres. The two curb lines follow the 64 m street.
import {gates,gateLine} from './physics.js'
export function courseMap(canvas){
  const ctx=canvas.getContext('2d')
  ctx.scale(2,2)
  function rect(x,y,w,h,col){
    ctx.fillStyle=col;ctx.fillRect(x,y,w,h)
  }
  function dot(x,y,r,col){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=col;ctx.fill()
  }
  return function draw(q,limit,job){
    const p=q.rider
    rect(0,0,150,150,'#08182fef')
    for(let i=-1;i<4;i++){
      const y=91+(p.d%100)*.65-i*65
      for(const x of [2,30,97,125]){
        rect(x,y,23,16,'#3b546b');rect(x,y+19,23,24,'#314962')
        rect(x,y,23,1,'#668297');rect(x,y+19,23,1,'#668297')
      }
    }
    rect(54,0,42,150,'#25405d')
    const x=75+p.x*.65
    ctx.beginPath();ctx.moveTo(x,95);ctx.lineTo(x-40,4);ctx.lineTo(x+40,4)
    ctx.fillStyle='#39e5e62e';ctx.fill()
    const next=gates[q.next]
    if(next&&next.d<limit){
      const dx=gateLine(p,next)
      ctx.beginPath();ctx.moveTo(x,95)
      ctx.lineTo(75+next.x*.65,95-(next.d-p.d)*.65)
      ctx.strokeStyle=Math.abs(dx)<5?'#52ffee':'#ffbf24';ctx.lineWidth=2
      ctx.setLineDash([4,3]);ctx.stroke();ctx.setLineDash([])
    }
    for(const gate of gates){
      if(gate.d<=p.d||gate.d>p.d+160||gate.d>=limit)continue
      const y=95-(gate.d-p.d)*.65
      dot(75+gate.x*.65,y,6,'#ffda63');dot(75+gate.x*.65,y,3,'#1c2842')
    }
    rect(54,95-(limit-p.d)*.65,42,4,'#fcfcff')
    if(!job)for(let i=1;i<q.runners.length;i++){
      const runner=q.runners[i]
      dot(75+runner.x*.65,95-(runner.d-p.d)*.65,2.6,'#ff839d')
    }
    if(q.guest)dot(75+q.guest.x*.65,95-(q.guest.d-p.d)*.65,3.4,'#bcff52')
    ctx.beginPath();ctx.moveTo(x,84);ctx.lineTo(x-7,104);ctx.lineTo(x,100);ctx.lineTo(x+7,104);ctx.closePath()
    ctx.fillStyle='#58ffe7';ctx.lineWidth=2;ctx.strokeStyle='#0b1029';ctx.stroke();ctx.fill()
  }
}
