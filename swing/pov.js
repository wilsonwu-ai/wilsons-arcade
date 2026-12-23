import * as T from '../assets/vendor/three.module.min.js'
import {clamp} from './physics.js'

// Look along the flight path, keeping the horizon stable through a body flip.
// The gaze leads the body into the swing as the tether takes the load.
export function flightCamera(camera){
  let pitch=0,yaw=0,roll=0,reach=0,fov=80,lastGrip=0,impact=0
  return (p,dt,first,reduce)=>{
    const speed=Math.hypot(p.v,p.vx,p.vy)
    const dive=Math.atan2(p.vy,p.v)
    const turn=Math.atan2(p.vx,p.v)
    const load=p.grip?Math.min(1,speed**2/(32*p.length)):0
    if(p.grip!==lastGrip)impact=p.grip?.075:-.042
    lastGrip=p.grip
    const settle=1-Math.exp(-dt*6.8)
    const launch=Math.max(0,1-p.time/2.3)
    const pitchTarget=clamp(.66*dive-.47*launch+.12*load,-1.06,.47)
    const targetFov=77+clamp((speed-41)*.23,0,10)+(camera.aspect<1?13:0)
    if(p.time===0){
      pitch=pitchTarget;yaw=roll=reach=impact=0;fov=targetFov
    }
    pitch+=(pitchTarget-pitch)*settle
    yaw+=(-.61*turn-.08*p.grip-yaw)*settle
    roll+=(-.38*turn-.105*p.grip*load-roll)*settle
    reach+=(p.grip-reach)*(1-Math.exp(-dt*15))
    impact*=Math.exp(-dt*10)
    fov+=(targetFov-fov)*settle
    if(first){
      camera.fov=reduce?80:fov
      camera.updateProjectionMatrix()
      camera.position.set(p.x+.16*reach,p.y+.82-.15*load,-p.d-.19)
      camera.rotation.set(pitch+(reduce?0:impact),yaw,reduce?0:roll,'YXZ')
    }
    return reach
  }
}

// Use the active courier's actual sleeve, glove and cuff meshes. The hand
// socket is also the line origin, so the tether never floats above the fist.
export function gloves(camera,model){
  const down=new T.Vector3(0,-1,0),direction=new T.Vector3()
  const pair=model.hands.map((hand,i)=>{
    const arm=hand.parent.clone()
    const socket=arm.children[hand.parent.children.indexOf(hand)]
    arm.visible=false
    camera.add(arm)
    return {arm,socket,s:i?1:-1}
  })
  return (visible,p,reach)=>{
    for(const {arm,s} of pair){
      arm.visible=visible
      if(!visible)continue
      const lift=Math.max(0,s*reach)
      const flutter=Math.sin(p.time*5.7+s)*.017
      const width=Math.min(1.12,camera.aspect**.74)
      const depth=camera.aspect<.85?.16:0
      arm.position.set(.49*s*width,-.485+.36*lift+flutter,-.18-depth)
      direction.set(-s*(.27+.08*lift)*width,.29+.46*lift+flutter,-1).normalize()
      arm.quaternion.setFromUnitVectors(down,direction)
      arm.rotateY(s*(.8-.71*lift))
    }
    return pair[p?.grip>0?1:0].socket
  }
}
