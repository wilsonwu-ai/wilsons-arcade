import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from '../assets/vendor/three.module.min.js'
import {pavementReflection} from '../src/reflections.js'

test('the reflection stays registered with the pavement as the camera turns and banks',()=>{
  const height=.038,pass=pavementReflection(height)
  const camera=new PerspectiveCamera(71,1,.12,1500)
  const scene={background:null,fog:{color:0x212143}}
  let current=null
  const renderer={
    shadowMap:{autoUpdate:true},
    getRenderTarget:()=>current,
    setRenderTarget:target=>{current=target},
    render(scene,mirror){
      assert.ok(current.width*current.height<130000)
      assert.equal(pass.uniforms.streetImage.value,null)
      assert.equal(mirror.layers.mask,2)
      assert.equal(mirror.position.y,2*height-camera.position.y)
      const point=new Vector3(7,height,-10)
      const original=point.clone().project(camera)
      const reflected=point.applyMatrix4(pass.uniforms.streetProject.value)
      assert.ok(Math.abs(original.x-reflected.x)<1e-6)
      assert.ok(Math.abs(original.y+reflected.y)<1e-6)
    }
  }
  for(const aspect of [390/844,16/9]){
    camera.aspect=aspect
    camera.updateProjectionMatrix()
    for(const pitch of [-.6,.15]){
      camera.position.set(3,5,7)
      camera.rotation.set(pitch,-.4,.27,'YXZ')
      camera.updateMatrixWorld()
      pass.capture(renderer,scene,camera)
      assert.ok(pass.uniforms.streetImage.value.isTexture)
      assert.equal(pass.uniforms.underStreet.value,false)
      assert.equal(renderer.shadowMap.autoUpdate,true)
      assert.equal(scene.background,null)
      assert.equal(current,null)
    }
  }
  pass.dispose()
})
