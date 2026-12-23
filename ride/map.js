import {starts,metres,bearing,delta,distance} from './streets.js'

export function cartography(data,network){
  const land=new Path2D(),green=new Path2D(),blocks=new Map()
  function polygon(path,p){
    path.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)path.lineTo(p[i],p[i+1])
    path.closePath()
  }
  polygon(land,data.coast)
  for(const park of data.parks)polygon(green,park)
  for(const {a,b} of network.roads){
    const x=Math.floor(a.x/500)*500,z=Math.floor(a.z/500)*500,key=x+','+z
    if(!blocks.has(key))blocks.set(key,{x,z,path:new Path2D()})
    const path=blocks.get(key).path
    path.moveTo(a.x,a.z);path.lineTo(b.x,b.z)
  }
  return (canvas,rider,route,overview=false,coins=[])=>{
    const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
    const scale=overview?Math.min(w/6800,h/23200):w/410
    const angle=overview?.475:rider.yaw
    c.fillStyle='#162d4c';c.fillRect(0,0,w,h)
    c.save()
    c.translate(w/2,h/2);c.rotate(-angle);c.scale(scale,scale)
    c.translate(overview?-2850:-rider.x,overview?4060:-rider.z)
    const inverse=c.getTransform().inverse()
    c.fillStyle='#334869';c.fill(land)
    c.fillStyle='#327762';c.fill(green)
    c.strokeStyle=overview?'#7891a7':'#96aabd';c.lineWidth=overview?15:8
    for(const {x,z,path} of blocks.values()){
      if(overview||Math.hypot(x-rider.x,z-rider.z)<1200)c.stroke(path)
    }
    if(route){
      c.strokeStyle='#ffe225';c.lineWidth=overview?122:11;c.lineJoin='round'
      c.beginPath();c.moveTo(rider.x,rider.z)
      for(const p of route.points)c.lineTo(p.x,p.z)
      c.stroke()
      const end=route.points.at(-1)
      c.beginPath();c.arc(end.x,end.z,overview?195:15,0,Math.PI*2);c.fillStyle='#ffe225';c.fill()
    }
    if(!overview){
      c.lineWidth=3;c.strokeStyle='#381a0f';c.fillStyle='#ffd126'
      for(const {x,z,taken} of coins)if(!taken){
        c.beginPath();c.arc(x,z,7.5,0,Math.PI*2);c.fill();c.stroke()
      }
    }
    if(overview){
      c.save()
      c.font='bold 24px sans-serif';c.lineWidth=6;c.strokeStyle='#14253f'
      for(const [name,x,z] of starts){
        const point=c.getTransform().transformPoint({x,y:z})
        c.save();c.resetTransform()
        const left=['Times Square','Harlem','Hudson River'].includes(name)
        c.textAlign=left?'right':'left'
        const y=point.y+(name==='Union Square'?18:name==='Flatiron'?-3:0)
        c.fillStyle='#ffe21b';c.beginPath();c.arc(point.x,point.y,6,0,Math.PI*2);c.fill()
        const tx=point.x+(left?-25:25)
        c.strokeText(name,tx,y+7);c.fillStyle='white';c.fillText(name,tx,y+7)
        c.restore()
      }
      c.restore()
    }
    c.translate(rider.x,rider.z);c.rotate(rider.yaw)
    const k=overview?1/scale:1.6
    c.scale(k,k);c.fillStyle='#2afee8';c.strokeStyle='#101b31';c.lineWidth=3
    c.beginPath();c.moveTo(0,-17);c.lineTo(13,13);c.lineTo(0,8);c.lineTo(-13,13);c.closePath();c.stroke();c.fill()
    c.restore()
    return inverse
  }
}

export function cue(route,r){
  const {points,remaining}=route
  let n=1
  while(n<points.length-1&&distance(points[0],points[n])<9)n++
  const to=bearing(points[0],points[n])
  const offset=delta(to-r.yaw)
  if(Math.abs(offset)>2.3)return 'Turn around'
  if(Math.abs(offset)>.57)return offset>0?'Turn right':'Turn left'
  let d=distance(points[0],points[n])
  for(let i=n+1;i<points.length;i++){
    const diff=delta(bearing(points[i-1],points[i])-to)
    if(Math.abs(diff)>.67)return (diff>0?'Right':'Left')+(d>20?' in '+metres(d):' here')
    d+=distance(points[i-1],points[i])
  }
  return metres(remaining)+' ahead'
}
