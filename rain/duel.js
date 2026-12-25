// Both browsers simulate their own rider and compare elapsed finish times.
// Accept only numeric motion fields. UI, records and rewards stay local.
const limits={s:[0,2000],x:[-6,6],speed:[0,31],vx:[-16,16],lean:[-1,1],tuck:[0,1],
  slide:[0,1],direction:[-1,1],air:[0,1],duration:[0,1],jump:[0,1.4],flip:[-1,1],
  landing:[0,1],finish:[0,600],elapsed:[0,600]}
export function snapshot(r){
  const frame={type:'ride'}
  for(const key in limits)frame[key]=r[key]
  return frame
}
export function accept(track,r,frame){
  for(const key in limits){
    const [min,max]=limits[key],value=frame[key]
    if(!Number.isFinite(value)||value<min||value>max)return false
  }
  if(frame.s<r.s||frame.s>track.length||frame.elapsed<r.elapsed||frame.air>frame.duration)return false
  if((frame.s===track.length)!==!!frame.finish||frame.finish>frame.elapsed)return false
  for(const key in limits)r[key]=frame[key]
  return true
}
export function interpolate(display,latest,dt){
  const x=display.x,s=display.s,lean=display.lean
  Object.assign(display,latest)
  const blend=1-Math.exp(-dt*26)
  display.x=x+(latest.x-x)*blend
  display.lean=lean+(latest.lean-lean)*blend
  display.s=s+(latest.s-s)*blend
}
