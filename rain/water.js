import * as T from '../assets/vendor/three.module.min.js'
import {noiseMap} from '../coast/sky.js'
import {roadTexture} from '../coast/land.js'

// A second camera sees the actual riders, traffic, sky and trees in the
// sloping road. The plane follows the grade under the player's wheels.
export function water(scene,track,mobile){
  const mirror=new T.PerspectiveCamera(),normal=new T.Vector3(),eye=new T.Vector3()
  const target=new T.WebGLRenderTarget(1,1,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const project=new T.Matrix4(),origin=new T.Vector3(),look=new T.Vector3()
  const wet=new T.MeshPhongMaterial({map:roadTexture(),shininess:45,specular:0x32394b})
  const uniforms={reflection:{value:target.texture},projection:{value:project},grain:{value:noiseMap(256,204)}}
  wet.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    shader.vertexShader='uniform mat4 projection; varying vec4 mirrored; varying vec2 lane;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      mirrored=projection*vec4(position,1.);
      lane=vec2((uv.x-.5)*11.2,uv.y*22.);
    `)
    shader.fragmentShader='uniform sampler2D reflection,grain; varying vec4 mirrored; varying vec2 lane;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float x=lane.x,s=lane.y;
      float water=.56+.45*sin(s*.076+.5)+.34*cos(s*.152+x*.66)+.21*sin(s*.034-x*1.41);
      float fleck=texture2D(grain,lane*.013).r-.5;
      float ripple=texture2D(grain,lane*vec2(.036,.096)).r-.5;
      float pool=smoothstep(.27,.69,water+.32*fleck+.13*ripple);
      vec2 st=mirrored.xy/mirrored.w*.5+.5;
      st+=vec2(ripple*.003,(ripple+.4*fleck)*(.008+.022*(1.-pool)));
      vec3 view=textureLod(reflection,st,.24+(1.-pool)*2.5).rgb;
      float paint=max(1.-smoothstep(.23,.31,abs(x)),smoothstep(5.24,5.33,abs(x)));
      float fade=1.-smoothstep(18.,94.,vViewPosition.z);
      vec3 asphalt=outgoingLight*mix(vec3(.56,.68,.94),vec3(1.26,1.13,.97),paint);
      outgoingLight=mix(asphalt,view,(.13+.73*pool)*fade*(1.-.58*paint));
      #include <opaque_fragment>
    `)
  }
  const pos=[],uv=[],indices=[]
  for(let s=-30;s<=track.length+100;s++){
    for(const x of [-5.6,5.6]){
      const p=track.at(s,x)
      pos.push(p.x,p.y,p.z)
      uv.push(x<0?0:1,s/22)
    }
    const k=pos.length/3-1
    if(s>-30)indices.push(k-3,k-2,k,k-3,k,k-1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const pavement=new T.Mesh(geo,wet)
  pavement.receiveShadow=true
  scene.add(pavement)
  return {
    dispose(){target.dispose();uniforms.grain.value.dispose()},
    capture(renderer,world,camera,s){
      const a=track.heading(s),g=track.grade(s)
      track.at(s,0,origin)
      normal.set(g*Math.sin(a),1,-g*Math.cos(a)).normalize()
      eye.subVectors(camera.position,origin).reflect(normal)
      mirror.position.copy(origin).add(eye)
      mirror.up.set(0,-1,0).applyQuaternion(camera.quaternion).reflect(normal)
      camera.getWorldDirection(look).reflect(normal).add(mirror.position)
      mirror.lookAt(look)
      const {aspect,fov}=camera
      const h=Math.round(Math.sqrt((mobile?155000:355000)/aspect))
      target.setSize(Math.round(h*aspect),h)
      mirror.fov=fov+2;mirror.aspect=aspect;mirror.far=camera.far
      mirror.updateProjectionMatrix()
      mirror.updateMatrixWorld()
      project.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
      const previous=renderer.getRenderTarget()
      pavement.visible=false
      renderer.shadowMap.autoUpdate=false
      try{
        renderer.setRenderTarget(target)
        renderer.render(world,mirror)
      }finally{
        renderer.setRenderTarget(previous)
        renderer.shadowMap.autoUpdate=true
        pavement.visible=true
      }
    }
  }
}

// Independent ballistic drops, widening and fading behind each wheel.
export function spray(root,side){
  const pos=[],colors=[]
  for(let i=0;i<76;i++){
    pos.push(0,0,0,0,0,0)
    const c=i%3===0?[.45,.87,1]:[1,1,1]
    colors.push(...c,...c)
  }
  const geo=new T.BufferGeometry(),data=new T.Float32BufferAttribute(pos,3)
  geo.setAttribute('position',data)
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const material=new T.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})
  const drops=new T.LineSegments(geo,material)
  drops.frustumCulled=false
  root.add(drops)
  return (time,power,slide)=>{
    drops.visible=power>.05
    if(!drops.visible)return
    material.opacity=.75*power
    for(let i=0;i<76;i++){
      const age=(time*(3+i%4*.5)+i*.618)%1
      const angle=.25+1.8*((i*97%39)/39)
      const height=power*(.14+(i*71%33)/56)
      for(let j=0;j<2;j++){
        const t=Math.min(1,age+.046*j)
        data.setXYZ(i*2+j,side*(.13+t*(.13+angle*.25+slide*.7)),.04+height*4*t*(1-t),.25+t*(.4+angle))
      }
    }
    data.needsUpdate=true
  }
}
