// Coordinates are metres down the road and metres right of the centreline.
// Courses share the same equations of motion, including the computer rider.
export const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
export const edge=5.35
export const routes=[
  {name:'Alpine Pass',length:2000,seed:829,turns:[
    [55,92,.83],[197,96,-1.04],[370,77,.85],[480,88,-.91],
    [678,110,1.17],[837,84,-.93],[960,80,.79],[1137,112,-1.18],
    [1301,86,.99],[1440,70,-.72],[1590,100,1.07],[1795,107,-.96]
  ]},
  {name:'Pine Sprint',length:1000,seed:156,turns:[
    [38,87,-.84],[200,83,.9],[345,107,-1.09],[527,87,.94],[653,72,-.75],[794,104,1.13]
  ]}
]
export function course(index){
  const {name,seed,length,turns}=routes[index]
  let angle=index ? .34:-.35
  const bends=turns.map(([s,span,delta])=>{
    const a=angle
    angle+=delta
    return {s,end:s+span,span,delta,a}
  })
  function heading(s){
    for(const b of bends){
      if(s<b.s)return b.a
      if(s<b.end){
        const t=(s-b.s)/b.span
        return b.a+b.delta*t*t*(3-2*t)
      }
    }
    return angle
  }
  const grade=s=>.112+.026*Math.cos((s+seed)/51)+.017*Math.sin(s/25)
  // Integrate the tangent once. Drawing, steering and the map share this path.
  const centers=[{x:0,y:length*.112+30,z:0}]
  for(let s=-60;s<length+160;s++){
    const a=heading(s+.5),p=centers.at(-1)
    centers.push({x:p.x+Math.sin(a),y:p.y-grade(s+.5),z:p.z-Math.cos(a)})
  }
  function at(s,x=0,out={}){
    const n=clamp(s+60,0,centers.length-1.001),i=Math.floor(n),t=n-i
    const a=heading(s),p=centers[i],q=centers[i+1]
    out.x=p.x+(q.x-p.x)*t+x*Math.cos(a)
    out.y=p.y+(q.y-p.y)*t
    out.z=p.z+(q.z-p.z)*t+x*Math.sin(a)
    return out
  }
  const traffic=[]
  // Cars travel downhill. Equal speeds keep the passing lanes clear.
  for(let i=0,s=118;s<length-130;i++,s+=127+(i*43%71)){
    traffic.push({s,x:[1.55,-2.45,.4,2.8,-1.05][(i+index)%5],speed:8.4})
  }
  return {name,seed,length,bends,heading,at,grade,traffic}
}

export function rider(right=false){
  return {s:0,speed:7,x:right?1.4:-1.4,vx:0,lean:0,tuck:0,slide:0,direction:1,
    elapsed:0,top:7,air:0,duration:0,jump:0,flip:0,landing:0,lock:0,stun:0,
    points:0,tricks:0,combo:0,chain:0,bonus:0,finish:0,notice:'',serial:0}
}
export function wetness(s,x){
  return clamp(.56+.45*Math.sin(s*.076+.5)+.34*Math.cos(s*.152+x*.66)+.21*Math.sin(s*.034-x*1.41),0,1)
}
function notify(r,text){
  r.notice=text
  r.serial++
}
function impact(r,side,car){
  if(r.stun>0)return
  r.combo=r.chain=0
  r.speed*=car ? .47:.54
  r.stun=car ? 1.05 : .68
  r.vx=side*4
  notify(r,car?'Clipped a car':'Off the line')
}
export function jump(r,steer){
  if(r.finish||r.lock>0||r.stun>0||r.air>0)return false
  // Set the trick at takeoff. Feet catch the board before it touches down.
  r.flip=steer||0
  r.duration=clamp(.57+r.speed*.012,.62,.94)
  r.air=r.duration
  r.lock=r.duration+.45
  return true
}

export function move(track,r,steer,slide,tuck,dt){
  if(r.finish)return
  const b=track.bends.find(b=>r.s>=b.s&&r.s<b.end)
  const u=b?(r.s-b.s)/b.span:0
  const curve=b?6*u*(1-u)*b.delta/b.span:0
  const load=curve*r.speed*r.speed
  r.elapsed+=dt
  r.stun=Math.max(0,r.stun-dt)
  r.lock=Math.max(0,r.lock-dt)
  r.landing=Math.max(0,r.landing-dt*4.6)
  r.chain=Math.max(0,r.chain-dt)
  if(!r.chain)r.combo=0
  if(r.air>0){
    r.air=Math.max(0,r.air-dt)
    r.jump=5.55*r.air*(r.duration-r.air)
    if(!r.air){
      r.landing=1
      if(!r.stun&&Math.abs(r.x)<edge-.18){
        r.combo=Math.min(r.combo+1,5)
        r.chain=4
        r.tricks++
        const name=r.flip>0?'Heelflip':r.flip<0?'Kickflip':'Ollie'
        const gain=(r.flip?250:100)*r.combo
        r.points+=gain
        notify(r,name+'  +'+gain)
      }
    }
  }
  const braking=slide&&!r.air&&!r.stun
  if(braking&&r.slide<.2)r.direction=Math.sign(steer||curve||r.lean||1)
  r.slide+=((braking?1:0)-r.slide)*dt*10
  r.tuck+=((tuck&&!braking&&!r.stun&&!r.air?1:0)-r.tuck)*dt*6
  const drive=1.75+track.grade(r.s)*12+2.16*r.tuck
  const drag=.0065*r.speed*r.speed+8.1*r.slide
  r.speed=clamp(r.speed+dt*(r.air?-.4:drive-drag),7,29.6)
  r.top=Math.max(r.top,r.speed)
  // At speed, carve into the bend or scrub speed to hold a tighter line.
  const slip=Math.sign(load)*Math.max(0,Math.abs(load)-4.9)*.67*(1-.8*r.slide)
  const grip=r.air?1.65:7-.9*wetness(r.s,r.x)
  r.vx+=(steer*7.8-slip-r.vx)*dt*grip
  r.x+=r.vx*dt
  r.lean+=(clamp(load*.075+steer*.71,-1,1)-r.lean)*dt*5.6
  r.s+=r.speed*dt
  if(Math.abs(r.x)>edge){
    const sign=Math.sign(r.x)
    r.x=sign*edge
    impact(r,-sign,false)
  }
  for(const car of track.traffic){
    const d=car.s+car.speed*r.elapsed-r.s
    if(Math.abs(d)<2.32&&Math.abs(car.x-r.x)<1.26){
      const side=Math.sign(r.x-car.x)||1
      r.x=car.x+side*1.27
      impact(r,side,true)
    }
  }
  if(!r.stun&&!r.air){
    r.points+=dt*r.speed*(.6+(r.slide>.5&&Math.abs(curve)>.005?3:0))
  }
  if(r.s>=track.length){
    r.finish=r.elapsed-(r.s-track.length)/r.speed
    r.s=track.length
    r.bonus=Math.round(Math.max(0,track.length*.056-r.finish)*65)
    r.points=Math.round(r.points)+r.bonus
  }
}

export function computer(track,r,dt){
  const bend=track.bends.find(b=>b.end>r.s&&b.s<r.s+20)
  const target=bend?Math.sign(bend.delta)*1.9:Math.sin(r.s*.032)*1.8
  let line=target
  for(const car of track.traffic){
    const d=car.s+car.speed*r.elapsed-r.s
    if(d>-6&&d<38)line=car.x>0?-2.35:2.35
  }
  const steer=clamp((line-r.x-r.vx*.17)*.53,-1,1)
  const speed=bend?25.4+1.05*Math.cos(r.s*.046):28.8
  if(!bend&&r.speed>23&&r.s%152<1)jump(r,Math.sign(steer))
  move(track,r,steer,r.speed>speed+1.5,r.speed<speed,dt)
}
