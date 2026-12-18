import * as T from '../assets/vendor/three.module.min.js'
import {atmosphere} from './sky.js'
import {skyline} from './skyline.js'
import {landmarks} from './landmarks.js'
import {makeWorksite} from './worksite.js'

// The panorama stays resident while small work scenes are swapped out.
export function jobStage(renderer){
  const scene=new T.Scene()
  const cam=new T.PerspectiveCamera(39,1,.08,1750)
  const sky=atmosphere(scene,true)
  const {key}=sky
  key.position.set(6.6,8,-3.2)
  key.castShadow=true
  key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{left:-6,right:6,top:5,bottom:-5,near:.25,far:15})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias=-.0003
  key.shadow.normalBias=.014
  const landmark=landmarks(scene)
  skyline(scene,sky)
  let site,w,h
  function open(job,suit,mode){
    site?.dispose()
    sky.setLight(mode)
    landmark.select(job.city)
    site=makeWorksite(scene,job.kind,job.city,suit)
    w=h=0
  }
  function draw(t,progress){
    const {clientWidth:width,clientHeight:height}=renderer.domElement
    if(width!==w||height!==h){
      w=width;h=height
      const scale=Math.min(devicePixelRatio,2,Math.sqrt(2250000/(w*h)))
      renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
      cam.aspect=w/h
      const zoom=Math.max(1,1.36/cam.aspect)
      cam.fov=2*Math.atan(Math.tan(39*Math.PI/360)*zoom)*180/Math.PI
      cam.position.set(3,3.3,9)
      cam.lookAt(0,1,0)
      cam.updateProjectionMatrix()
    }
    site.update(t,progress)
    sky.clock.value=t
    renderer.render(scene,cam)
  }
  return {open,draw}
}
