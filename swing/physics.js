// Metres, seconds, +d along the course (-world Z). Use 120 Hz substeps.
export const LENGTH = 2000
export const clamp = (x, min, max) => Math.max(min, Math.min(max, x))
const gravity = 32, tau = Math.PI * 2
const lanes = [0, 11, 16, 3, -12, -8, 8, 15, -3, -15, -5, 10, 17, 2, -14, -6, 11, 15, -3]
export const gates = lanes.map((x,i)=>({x, y: i % 2 ? 39 : 35, d: (i+1)*100, radius: 10}))

export function newRunner(id = 0) {
  return {
    x:[0,-7,6,12,-14,19][id],y:178+Math.sin(id*5)*2,d:0, vx:0,vy:-18,v:32,grip:0,
    ax:0,ay:0,ad:0,roll:0,rings:0,time:0,finished:false,
    id, next:0, launch:0, boost:0, stun:0, flash:0, rest:0, flip:0, length:0,
    cruise:[52,48,47,46,44,43][id], side: id%2 ? -1 : 1
  }
}

function latch(p) {
  // Only towers, never the cross streets. A reel shortens late catches gradually.
  const at = Math.ceil((p.d+16-148)/200)*200+148
  const emergency = p.y<32 && p.vy<0 && at-p.d>116 && at-p.d<=167
  const tower = emergency ? at-100 : at
  if (tower < 148 || tower <= p.ad || tower-p.d>67 || p.y>68 || p.vy>3 && p.y>22) return
  p.grip = p.side
  p.side *= -1
  p.ax = p.grip * 32
  p.ay = 98 + 4*Math.sin(tower*.017)
  p.ad = tower
  p.length = Math.hypot(p.x-p.ax, p.y-p.ay, p.d-tower)
  p.launch = p.d
}

export const canBoost=p=>!!p.grip && p.vy>10 && p.vy<45

// Lateral steering decays at 6/s after letting go. Show where the rider
// will cross the next ring if they stop pushing sideways right now.
export function gateLine(p,gate){
  const remaining=Math.max(0,gate.d-p.d)/Math.max(1,p.v)
  const drift=p.vx*(1-Math.exp(-6*remaining))/6
  return gate.x-p.x-drift
}

function detach(p, auto) {
  if (!auto && canBoost(p)) {
    p.boost = Math.min(1.9,p.boost+.8)
    p.v += 5
  }
  p.flip = p.vy>10 ? .81 : 0
  p.rest = .34
  p.grip = 0
}

function swing(p, dt) {
  // Project each unconstrained position back onto the cable sphere. Remove
  // radial velocity while preserving both tangential velocity components.
  const x=p.x-p.ax, y=p.y-p.ay, d=p.d-p.ad
  const len=Math.hypot(x,y,d)
  const target=Math.hypot(x,p.ay-18)
  const retract=clamp((p.length-target)*5, 0, 25)
  p.length-=retract*dt
  if (len < p.length && p.vy > 0 && d>8) return detach(p,true)
  const ratio=p.length/len
  p.x=p.ax+x*ratio
  p.d=p.ad+d*ratio
  p.y=p.ay+y*ratio
  const projection=(p.vx*x+p.vy*y+p.v*d+retract*len)/(len*len)
  p.vx=clamp(p.vx-x*projection,-28,28)
  p.vy=clamp(p.vy-y*projection,-96,60)
  p.v=Math.max(32,p.v-d*projection)
  // Release on the rising arc when the ballistic trajectory meets the next tower.
  const flight=(p.ad+136-p.d)/p.v
  if (d>48 || p.d-p.launch>128 || p.y>75 || (d>14 && p.y+p.vy*flight-.5*gravity*flight*flight >= 57)) detach(p,true)
}

export function tick(p,dt,hold,steer) {
  if (p.finished) return
  p.time+=dt
  p.boost=Math.max(0,p.boost-dt)
  p.stun=Math.max(0,p.stun-dt)
  p.flash=Math.max(0,p.flash-dt)
  p.rest=Math.max(0,p.rest-dt)
  p.flip=Math.max(0,p.flip-dt)
  p.roll=p.flip ? tau*(1-p.flip/.81) : 0
  if (!hold && p.grip) detach(p,false)
  if (hold && !p.grip && !p.rest && !p.stun) latch(p)
  // Lateral thrust counters the inward tug of the cable while steering.
  const lateral=24*steer - p.x*.07
  p.vx+=(lateral-p.vx)*6*dt
  p.vy=Math.max(-96, p.vy - gravity*dt)
  const target=p.stun ? 20 : p.time<2 ? 38 : p.cruise+14*Math.min(1,p.boost)
  p.v+=(target-p.v)*dt*(p.grip ? .75 : 1.45)
  p.x+=p.vx*dt
  p.y+=p.vy*dt
  p.d+=p.v*dt
  if (p.grip) swing(p,dt)
  if (Math.abs(p.x)>26) {
    p.x=Math.sign(p.x)*25.95
    p.vx=-Math.sign(p.x)*7
    p.v=Math.max(16,p.v-2)
  }
  if (p.y<4) {
    // The emergency spring catches a missed swing, at the cost of speed.
    p.y=4
    p.vy=42
    p.v=Math.max(14,p.v*.56)
    p.stun=.8
    p.grip=0
  }
  const gate=gates[p.next]
  if (gate && p.d>=gate.d) {
    p.next++
    if (Math.hypot(gate.x-p.x,gate.y-p.y)<gate.radius+1) {
      p.rings++
      p.v+=6
      p.boost=1.75
      p.flash=.45
    }
  }
  if (p.d>=LENGTH) {
    p.time -= (p.d-LENGTH)/Math.max(p.v,1)
    p.d=LENGTH
    p.finished=true
  }
}

export function bot(p,dt) {
  const gate=gates[p.next]
  const target=(gate ? gate.x : 0) + 4*p.id*Math.sin(p.id*4+p.d*.011)
  const steer=clamp((target-p.x)*.065,-.85,.85)
  tick(p,dt,true,steer)
}
