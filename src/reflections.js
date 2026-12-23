import * as T from '../assets/vendor/three.module.min.js'

// Only scenery on layer 1 is visible in the pavement. A single small texture
// supplies all the reflective surfaces in a frame, including turnoffs.
export function pavementReflection(height){
  const target=new T.WebGLRenderTarget(1,1,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const mirror=new T.PerspectiveCamera()
  mirror.layers.set(1)
  const uniforms={
    streetImage:{value:null},streetProject:{value:new T.Matrix4()},underStreet:{value:false}
  }
  function capture(renderer,scene,camera){
    const {aspect,quaternion:q,position:p}=camera
    const h=Math.round(Math.sqrt(128000/aspect))
    target.setSize(Math.round(h*aspect),h)
    mirror.position.set(p.x,2*height-p.y,p.z)
    // Flip world Y and camera Y, preserving handedness even during a bank.
    mirror.quaternion.set(-q.x,q.y,-q.z,q.w)
    mirror.fov=camera.fov;mirror.aspect=aspect;mirror.far=360
    mirror.updateProjectionMatrix()
    mirror.updateMatrixWorld()
    uniforms.streetProject.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    const previous=renderer.getRenderTarget(),background=scene.background
    const shadows=renderer.shadowMap.autoUpdate
    renderer.shadowMap.autoUpdate=false
    scene.background=scene.fog.color
    uniforms.streetImage.value=null
    uniforms.underStreet.value=true
    try{
      renderer.setRenderTarget(target)
      renderer.render(scene,mirror)
    }finally{
      renderer.setRenderTarget(previous)
      renderer.shadowMap.autoUpdate=shadows
      scene.background=background
      uniforms.underStreet.value=false
      uniforms.streetImage.value=target.texture
    }
  }
  return {uniforms,capture,dispose:()=>target.dispose()}
}

// Project each point into the reflected camera. Fine aggregate breaks up
// the reflection while larger bands of tar scatter highlights vertically.
export const roadShader=`
  uniform sampler2D streetImage;
  uniform mat4 streetProject;
  uniform bool underStreet;
  vec3 wetRoad(vec3 base,vec3 world,float dusk,float grain){
    vec4 projected=streetProject*vec4(world,1.);
    vec2 uv=projected.xy/projected.w*.5+.5;
    vec3 eye=normalize(cameraPosition-world);
    float fresnel=pow(1.-abs(eye.y),2.);
    float ripple=.5*sin(world.x*2.8+sin(world.z*2.))+.5*sin(world.z*4.4+world.x);
    uv.y+=ripple*.004+clamp(grain,-.5,.5)*.057;
    uv.x+=.002*ripple;
    float blur=.55+abs(ripple)*.85;
    vec2 smudge=vec2(0.,.008+.009*abs(grain));
    vec3 reflected=textureLod(streetImage,uv,blur).rgb*.52
       +.24*(textureLod(streetImage,uv+smudge,blur+1.).rgb+textureLod(streetImage,uv-smudge,blur+1.).rgb);
    float polish=(.19+.54*fresnel)*(.24+.76*dusk);
    return mix(base,reflected,polish*(.78+.17*ripple))
      +max(reflected-.14,0.)*dusk*.24;
  }
`

// Approximate a distant skyline on vertical glass. Parallax is anchored in
// world space, so reflections slide independently of the window frames.
export const glassShader=`
  float paneHash(vec2 p){
    vec3 k=fract(p.xyx*vec3(.1031,.1030,.0973));
    k+=dot(k,k.yzx+33.33);
    return fract((k.x+k.y)*k.z);
  }
  vec3 glassView(vec3 pos,vec3 normal,vec3 view,float dusk){
    vec3 ray=reflect(-view,normal);
    vec3 hit=pos+ray*(54./max(.24,abs(dot(normal,ray))));
    float u=dot(hit.xz,vec2(normal.z,-normal.x));
    float tower=floor(u/24.);
    float height=22.+125.*paneHash(vec2(tower,1.));
    vec3 sky=mix(vec3(.39,.61,.89),vec3(.032,.052,.13),dusk);
    vec3 wall=mix(vec3(.045,.086,.14),vec3(.009,.014,.036),dusk);
    vec2 grid=vec2(u/2.7,hit.y/3.5);
    float lit=paneHash(floor(grid));
    vec2 pane=smoothstep(vec2(.28),vec2(.38),abs(fract(grid)-.5));
    float window=(1.-pane.x)*(1.-pane.y)*(1.-smoothstep(.25,1.,fwidth(grid.x)));
    wall+=window*(.04+step(.75,lit)*dusk)*mix(vec3(.15,.33,.71),vec3(1.,.56,.16),lit);
    return mix(wall,sky,smoothstep(height-2.,height+2.,hit.y));
  }
`
