import {clamp} from './physics.js'

export function chase(camera) {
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
