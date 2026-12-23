import {flightCamera,gloves} from './pov.js'
import {landmarks} from './landmarks.js'
import * as THREE from '../assets/vendor/three.module.min.js'
import {atmosphere} from './sky.js'
import {createCity} from './city.js'
import {makeRider} from './rider.js'
import {LENGTH, clamp, gates, gateLine, newRunner, tick, bot} from './physics.js'

const PI = Math.PI, up = new THREE.Vector3(0,1,0)
const palette = [0x25fff4,0xff4654,0xc5ff2c,0xffb000,0x31eeff,0xff5ada,0xdbff28]
const ink = (color,props={}) => new THREE.MeshBasicMaterial({color,...props})
const glow = (color,opacity) => ink(color,{
  transparent:true, opacity, blending:THREE.AdditiveBlending, depthWrite:false
})
function mesh(parent,geometry,material) {
  const child = new THREE.Mesh(geometry,material)
  parent.add(child)
  return child
}

// A thick luminous core is visible edge-on, with a soft falloff all around it.
function ringTemplate() {
  const root = new THREE.Group()
  const r = gates[0].radius
  mesh(root,new THREE.TorusGeometry(r,.34,6,64),ink(0xffb300))
  mesh(root,new THREE.TorusGeometry(r,.16,6,64),ink(0xfffee5)).position.z=.32
  const halo = new THREE.RingGeometry(r-2,r+2,64,12)
  const colors = [], positions = halo.attributes.position
  for (let i=0;i<positions.count;i++) {
    const d=Math.abs(Math.hypot(positions.getX(i),positions.getY(i))-r)
    const value=(1-d/2)**3
    colors.push(value,value*.55,value*.03)
  }
  halo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  const light=glow(0xffffff,.86)
  light.vertexColors = true
  mesh(root,halo,light).position.z=.37
  const dash=new THREE.RingGeometry(r+1,r+1.23,20,1,0,1.04)
  const bright=ink(0xfff29c)
  const arrow = new THREE.Shape()
  arrow.moveTo(0,-.72); arrow.lineTo(1.25,.48); arrow.lineTo(0,.14); arrow.lineTo(-1.25,.48)
  const tick=new THREE.ShapeGeometry(arrow)
  for(let i=0;i<4;i++) {
    const a=i*PI*.5
    mesh(root,dash,bright).rotation.z=a
    const mark=mesh(root,tick,bright)
    mark.rotation.z=a
    mark.position.set(-Math.sin(a)*(r-.95),Math.cos(a)*(r-.95),.2)
  }
  return root
}

function course(scene) {
  const shape=ringTemplate()
  const rings=gates.map(g=>{
    const ring=shape.clone()
    ring.position.set(g.x,g.y,-g.d)
    scene.add(ring)
    return ring
  })
  // Comic brackets sit in the plane of the next gate. Cyan means the
  // horizontal line is good. Amber marks the side to steer toward.
  const aim=new THREE.Group()
  const chevron=new THREE.Shape()
  chevron.moveTo(0,0);chevron.lineTo(-3.1,2.6);chevron.lineTo(-2.3,0);chevron.lineTo(-3.1,-2.6)
  const marker=new THREE.ShapeGeometry(chevron)
  const arrows=[-1,1].map(side=>{
    const arrow=mesh(aim,marker,ink(0x28ffeb))
    arrow.rotation.z=side===1?PI:0
    return arrow
  })
  scene.add(aim)
  const finish=new THREE.Group()
  finish.position.z=-LENGTH
  scene.add(finish)
  const c=document.createElement('canvas')
  c.width=1024;c.height=160
  const ctx=c.getContext('2d')
  ctx.fillStyle='#0b143a'
  ctx.fillRect(0,0,1024,160)
  ctx.fillStyle='#ffec4d'
  for (let i=0;i<32;i++) for (let j=0;j<5;j++) {
    if ((i<8||i>=24) && (i+j)%2===0) ctx.fillRect(i*32,j*32,32,32)
  }
  ctx.fillStyle='#fff'
  ctx.textAlign='center'
  ctx.font='italic 900 126px Arial, sans-serif'
  ctx.fillText('FINISH',512,125)
  const map=new THREE.CanvasTexture(c)
  map.colorSpace=THREE.SRGBColorSpace
  mesh(finish,new THREE.PlaneGeometry(56,9),ink(0xffffff,{map})).position.y=63
  for (const x of [-28,28]) {
    mesh(finish,new THREE.BoxGeometry(.5,68,.5),ink(0xffee77)).position.set(x,34,0)
    mesh(finish,new THREE.BoxGeometry(1.7,68,1.7),glow(0xffc404,.32)).position.set(x,34,0)
  }
  return (p,limit,reduced)=>{
    const next=gates[p.next]
    aim.visible=!!next&&next.d<limit&&next.d-p.d>10
    if(aim.visible){
      const error=gateLine(p,next),level=Math.abs(error)<5
      aim.position.set(next.x,next.y,-next.d+.5)
      const pulse=reduced?0:.75*(1+Math.cos(p.time*7))
      arrows.forEach((arrow,i)=>{
        const side=i*2-1
        arrow.visible=level||side===-Math.sign(error)
        arrow.material.color.setHex(level?0x28ffeb:0xffc323)
        arrow.position.x=side*(11.8+(level?0:pulse))
      })
    }
    finish.visible = p.d>LENGTH-400
    for (let i=0;i<rings.length;i++) {
      const ring=rings[i], gap=gates[i].d-p.d
      ring.visible=gates[i].d<limit && gap>0 && gap<275
      if (ring.visible) ring.rotation.z=reduced?0:p.time*.6
    }
  }
}

// Twin speed ribbons stream from the boots. Their curved path follows velocity.
function ribbon(scene,color,feet) {
  const origins=[new THREE.Vector3(),new THREE.Vector3()]
  const geo=new THREE.BufferGeometry(), count=12
  const pos=new THREE.BufferAttribute(new Float32Array((count+1)*12),3)
  pos.setUsage(THREE.DynamicDrawUsage)
  const colors=[], indices=[]
  for(let i=0;i<=count;i++) for(let j=0;j<4;j++){
    const strength=(1-i/count)**1.3
    colors.push(strength,strength,strength)
    const k=i*4+j
    if(i<count && !(j%2)) indices.push(k,k+1,k+4,k+4,k+1,k+5)
  }
  geo.setIndex(indices)
  geo.setAttribute('position',pos)
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  const mat=glow(color,.85)
  mat.side=THREE.DoubleSide
  mat.vertexColors=true
  const cloth=mesh(scene,geo,mat)
  cloth.frustumCulled=false
  return (p,visible)=>{
    cloth.visible=visible
    if (!visible) return
    cloth.position.set(p.x,p.y,-p.d)
    for(let j=0;j<2;j++) {
      if(feet) feet[j].getWorldPosition(origins[j]).sub(cloth.position)
      else origins[j].set(j? .22:-.22,-.86,.25)
    }
    const len=p.id===0 ? 3.25 : 6
    for (let i=0;i<=count;i++) {
      const t=i/count, travel=t*len
      for(let j=0;j<4;j++) {
        const side=j<2?-1:1
        const start=origins[j>>1]
        const x=start.x+side*t*t*1.35-travel*p.vx/p.v
        const y=start.y-(p.vy/p.v)*travel*.75+.15*t*Math.sin(t*6+p.time*9)
        const width=.08*(1-t)*(p.boost>0 ? 1.6 : 1)
        pos.setXYZ(i*4+j,x+(j%2?width:-width),y,start.z+travel)
      }
    }
    pos.needsUpdate=true
  }
}

function racer(scene,id,suit=0,camera=null) {
  const model=makeRider(id,suit)
  scene.add(model.root)
  const hands=camera?gloves(camera,model):null
  const color=suit?0xff3054:palette[id]
  const beam=new THREE.Group()
  const geometry=new THREE.CylinderGeometry(1,1,1,6,1,true)
  mesh(beam,geometry,ink(id===0?0xeaffff:color)).scale.set(.043,1,.043)
  mesh(beam,geometry,glow(color,.42)).scale.set(.125,1,.125)
  scene.add(beam)
  const tail=ribbon(scene,color,model.feet)
  if (id===6) {
    const beacon=mesh(model.root,new THREE.OctahedronGeometry(.15),ink(color))
    beacon.position.y=1.95
    beacon.scale.set(1,1.75,1)
  }
  const from=new THREE.Vector3(), to=new THREE.Vector3(), dir=new THREE.Vector3()
  const pose={time:0,grip:0,dive:0,turn:0,roll:0}

  return (p,player,first=false,reach=0)=>{
    // Hide opponents that would pass directly between the chase camera and hero.
    const ahead=p && p.d-player.d
    const visible=!!p && ahead>-7 && ahead<260 &&
      (!id || ahead>1 || Math.hypot(p.x-player.x,p.y-player.y)>2.1)
    const pov=first&&id===0
    const socket=hands?.(visible&&pov,p,reach)
    model.root.visible=visible&&!pov
    beam.visible=visible && !!p.grip
    if (!visible) return tail(p,false)
    model.root.position.set(p.x,p.y,-p.d)
    pose.turn=clamp(p.vx/22,-1,1)
    pose.dive=clamp(-p.vy/45,-1,1)
    pose.time=p.time+id*.32
    pose.roll=p.roll
    pose.grip=p.grip
    model.pose(pose)
    tail(p,!pov&&!p.roll && p.time>0 && !p.stun)
    if (!p.grip) return
    const hand=pov?socket:model.hands?.[p.grip<0?0:1]
    if(hand) hand.getWorldPosition(from)
    else from.set(p.x+p.grip*.65,p.y+1.05,-p.d)
    to.set(p.ax,p.ay,-p.ad)
    dir.subVectors(to,from)
    beam.position.lerpVectors(from,to,.5)
    const thickness=pov?.24:1
    beam.scale.set(thickness,dir.length(),thickness)
    beam.quaternion.setFromUnitVectors(up,dir.normalize())
  }
}

// Screen-edge speed lines. Activating a gate sends a gold burst out of frame.
function streaks(camera) {
  const n=90
  const verts=new THREE.BufferAttribute(new Float32Array(n*9),3)
  verts.setUsage(THREE.DynamicDrawUsage)
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',verts)
  const mat=glow(0xaeefff,.66)
  mat.side=THREE.DoubleSide
  mat.depthTest=false
  mat.fog=false
  const rays=mesh(camera,geometry,mat)
  rays.frustumCulled=false
  rays.renderOrder=1000
  const lerp=new THREE.Color(0xffba1e)
  return (p,reduced)=>{
    rays.visible=!reduced
    if(reduced)return
    const flash=p.flash/.45
    const speed=clamp((Math.hypot(p.v,p.vy)-24)/55,.1,1)
    const count=Math.floor((.52*speed+.48*flash)*n)
    geometry.setDrawRange(0,count*3)
    mat.opacity=.28+flash*.72+speed*.3
    mat.color.setHex(0xacecff).lerp(lerp,flash)
    const h=Math.tan(camera.fov*PI/360)
    for(let i=0;i<count;i++){
      const t=(i*.694+p.time*(1.5+i%5*.34))%1
      const a=i*2.39996+Math.sin(i*23)
      const x=Math.cos(a)*h*camera.aspect, y=Math.sin(a)*h
      const q=.84+t*.72-.3*flash
      const size=.04+speed*(.05+.03*(i%6))
      const r=.001*(1+i%4)*(1+flash)
      verts.setXYZ(i*3,x*q,y*q,-1)
      verts.setXYZ(i*3+1,x*(q+size)-r*y,y*(q+size)+r*x,-1)
      verts.setXYZ(i*3+2,x*(q+size)+r*y,y*(q+size)-r*x,-1)
    }
    verts.needsUpdate=true
  }
}

function chase(camera) {
  let pitch=-.94, bank=0, shift=0
  return (p,dt,reduced)=>{
    const smooth=1-Math.exp(-dt*6)
    const launch=clamp(1-p.time/2.5,0,1)
    const angle=clamp(Math.atan2(p.vy,p.v)*.58,-.7,.27)
    if (p.time===0) { pitch=-.94; bank=0; shift=0 }
    pitch+=(angle*(1-launch)-.94*launch-pitch)*smooth
    bank+=(-p.vx*.005-bank)*smooth
    shift+=(p.vx*.048-shift)*smooth
    const speed=clamp((Math.hypot(p.v,p.vy)-40)/60,0,1)
    const distance=reduced?6.5:6.1+.7*launch+.45*speed
    const fov=(reduced?68:62+speed*12+5*p.flash)+(camera.aspect<1 ? 10 : 0)
    if (camera.fov!==fov) { camera.fov=fov; camera.updateProjectionMatrix() }
    camera.position.set(p.x-shift,p.y-distance*Math.sin(pitch),-p.d+distance*Math.cos(pitch))
    camera.rotation.set(pitch+.132,-shift*.12,reduced?0:bank,'YXZ')
  }
}

function snapshot({x,y,d,vx,vy,v,grip,ax,ay,ad,roll,rings,time,finished}) {
  return {x,y,d,vx,vy,v,grip,ax,ay,ad,roll,rings,time,finished}
}

// Treat network state as presentation only. It never alters local physics.
function validate(msg) {
  if (!msg || typeof msg!=='object') return null
  const clean=snapshot(msg)
  for(const key in clean) {
    if(key==='finished') continue
    if(!Number.isFinite(clean[key]) || Math.abs(clean[key])>3000) return null
  }
  if(clean.d<0 || clean.d>LENGTH || clean.time<0 || clean.v<1 || clean.v>160 ||
     Math.abs(clean.vx)>40 || Math.abs(clean.vy)>110 ||
     ![-1,0,1].includes(clean.grip) || Math.abs(clean.x)>32 || clean.y<0 || clean.y>250) return null
  clean.finished=clean.d===LENGTH
  return clean
}

// Advance the displayed copy between packets to avoid freezing on each network
// tick. Finish order always comes from the underlying snapshots.
function interpolate(previous,packet,time,dt) {
  if (!packet || packet.finished) return packet
  const next={...packet}
  const lead=clamp(time-packet.time,0,.12)
  const smooth=previous && Math.abs(packet.d-previous.d)<10 && dt>0
  const blend=1-Math.exp(-dt*27)
  for (const [key,speed] of [['x','vx'],['y','vy'],['d','v']]) {
    next[key]+=packet[speed]*lead
    if(smooth) {
      const predicted=previous[key]+previous[speed]*dt
      next[key]=predicted+(next[key]-predicted)*blend
    }
  }
  next.d=Math.min(next.d,LENGTH)
  return next
}

export function createRenderer(canvas) {
  return new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
}

export function createRace(canvas,renderer=createRenderer(canvas)) {
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(62,1,.1,1300)
  scene.add(camera)
  const sky=atmosphere(scene)
  const city=createCity(scene)
  const landmark=landmarks(scene,true)
  function setCity(code){
    city.setCity(code)
    landmark.select(code)
  }
  function setLight(mode) {
    sky.setLight(mode)
    city.setLight(mode)
  }
  const track=course(scene), follow=chase(camera), lines=streaks(camera)
  const eyes=flightCamera(camera)
  const racers=Array.from({length:7},(_,i)=>racer(scene,i,0,i?null:camera))
  const suits=[racers[0],racer(scene,0,1,camera),racer(scene,0,2,camera)]
  let runners, other, remainder, width=0, height=0
  const step=1/120
  function reset(suit=0) {
    width=0
    // Trails and beams live outside the rider hierarchy.
    for(const model of suits)model(null,null)
    racers[0]=suits[suit]
    runners=Array.from({length:6},(_,i)=>newRunner(i))
    follow(runners[0],0)
    other=null
    remainder=0
  }
  reset()

  function frame(dt=0,input={},remote=null) {
    const w=canvas.clientWidth||1, h=canvas.clientHeight||1
    if(w!==width || h!==height) {
      width=w; height=h
      const scale=Math.min(devicePixelRatio,1.8,Math.sqrt(2400000/(w*h)))
      renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
      camera.aspect=w/h
      camera.updateProjectionMatrix()
    }
    const p=runners[0]
    dt=clamp(dt,0,.12)
    if(!p.finished) remainder+=dt
    while(remainder>=step && !p.finished) {
      if(input.demo) bot(p,step)
      else tick(p,step,input.hold,clamp(input.steer||0,-1,1))
      if(!input.shift) for(let i=1;i<6;i++) bot(runners[i],step)
      remainder-=step
    }
    const packet=validate(remote)
    other=interpolate(other,packet,p.time,dt)
    // Put a rider flying the same line in a neighbouring slipstream. This is
    // purely visual. Race position and finish order use the actual snapshot.
    let guest=other
    if(other) {
      const gap=Math.hypot(p.x-other.x,p.y-other.y,p.d-other.d)
      if(gap<7) guest={...other,x:other.x+2.65*clamp((7-gap)/5,0,1)}
    }
    follow(p,dt,input.reduced)
    const reach=eyes(p,dt,input.first,input.reduced)
    sky.clock.value=p.time
    landmark.position(p.d)
    city.update(p.d,p.time)
    track(p,input.shift||LENGTH,input.reduced)
    lines(p,input.reduced)

    let place=1
    for(let i=0;i<7;i++) {
      const q=input.shift&&i>0?null:i===6 ? packet : runners[i]
      racers[i](i===6 ? guest : q,p,input.first,reach)
      if (q && i>0 && (q.finished ? !p.finished || q.time<p.time : q.d>p.d)) place++
    }
    renderer.render(scene,camera)
    return {runners,guest,next:p.next,distance:p.d,speed:Math.round(3.6*Math.hypot(p.v,p.vy,p.vx)),rings:p.rings,
      place,total:other?7:6,time:p.time,finished:p.finished,rider:snapshot(p),
      boost:p.boost,grip:p.grip,stunned:!!p.stun}
  }

  function dispose() {
    const assets=new Set()
    scene.traverse(obj=>{
      if(obj.geometry) assets.add(obj.geometry)
      for (const mat of [obj.material].flat()) if(mat) {
        assets.add(mat)
        if(mat.map) assets.add(mat.map)
      }
    })
    for (const asset of assets) asset.dispose()
    renderer.dispose()
  }
  return {reset,frame,dispose,setLight,setCity}
}
