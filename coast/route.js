import * as T from '../assets/vendor/three.module.min.js'
import {LENGTH,grade,heading,clamp} from './run.js'

export const sunDir=new T.Vector3(-.52,.225,-.83).normalize()
export function random(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}

// Integrate the unit tangent at metre intervals so scoring, the geometry,
// rider and HUD all use one coordinate system. Sea level is y = 0.
const points=[new T.Vector3(0,191,0)]
for(let i=-70;i<LENGTH+140;i++){
  const a=heading(i+.5)
  points.push(points.at(-1).clone().add(new T.Vector3(Math.sin(a),-grade(i+.5),-Math.cos(a))))
}
export function road(s,x=0,p=new T.Vector3()){
  const d=clamp(s+70,0,points.length-1.001),i=Math.floor(d),a=heading(s)
  p.lerpVectors(points[i],points[i+1],d-i)
  p.x+=Math.cos(a)*x
  p.z+=Math.sin(a)*x
  return p
}
export function ground(s,x){
  const p=road(s,x),u=Math.max(0,Math.abs(x)-5.54)
  const v=Math.sin(p.x*.58+p.z*.24)*.23+Math.sin(p.x*1.8+p.z*1.31)*.085
  p.y+=Math.min(u/2,1)*v-.05
  if(x<0)p.y-=Math.max(0,u-2.1)**1.3*(.36+.14*Math.cos(s*.044))
  else p.y+=Math.max(0,u-1.5)**1.18*(.5+.34*Math.cos(s*.032)+.16*Math.sin(s*.09))
  return p
}
