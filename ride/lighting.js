import * as T from '../assets/vendor/three.module.min.js'
import {glassShader,roadShader} from '../src/reflections.js'

// The lamp stays attached to the bicycle while the rider looks around.
const beam=`
  varying vec3 block;
  uniform float dusk;
  uniform vec4 bike;
  float headlight(){
    vec2 offset=block.xz-bike.xy;
    float forward=dot(offset,bike.zw);
    float side=dot(offset,vec2(bike.w,-bike.z));
    vec2 cone=vec2(side,block.y-.44)/max(1.,forward*.32);
    return dusk*smoothstep(0.,3.,forward)*(1.-smoothstep(5.,30.,forward))
      *(1.-smoothstep(.18,1.2,length(cone)));
  }
`
const road=`
  float rough=(diffuseColor.b-.14)*5.;
  if(!underStreet)outgoingLight=wetRoad(outgoingLight,block,dusk,rough);
  outgoingLight+=vec3(.69,.83,1.)*diffuseColor.rgb*headlight()*1.8;
`
const windows=`
  vec2 cell=vMapUv*vec2(8.,4.);
  vec2 frame=abs(fract(cell)-.5);
  vec2 inside=1.-smoothstep(extent-.03,extent,frame);
  float mask=inside.x*inside.y;
  vec3 view=normalize(cameraPosition-block);
  vec3 wall=normalize(cross(dFdx(block),dFdy(block)));
  float fresnel=pow(1.-abs(dot(view,wall)),3.);
  vec3 skyline=glassView(block,wall,view,dusk);
  outgoingLight=mix(outgoingLight,skyline,mask*(.13+fresnel*.37)*glaze);
  // A row of workspaces shares a floor, with a separate light per window.
  float office=paneHash(floor(cell)+floor(block.xz*.02+.317));
  float band=paneHash(vec2(floor(block.y/3.4),5.));
  float lit=step(.78-.26*step(.84,band),office);
  vec3 warm=mix(vec3(.25,.49,.91),vec3(1.,.58,.24),step(.28,fract(office*71.)));
  float blinds=.48+.52*smoothstep(.03,.24,fract(cell.y));
  float rails=step(.017,frame.y)*step(.014,frame.x);
  outgoingLight+=dusk*mask*lit*warm*blinds*(.18+.82*rails)*(.12+diffuseColor.r*2.1);
`

// A soft pool and halo share one luminance texture, without one light per lamp.
function lightMap(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128
  const c=canvas.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [r,a] of [[0,1],[.07,.82],[.18,.48],[.4,.2],[.75,.035],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
  return new T.CanvasTexture(canvas)
}

export function lighting(materials,reflection){
  const dusk={value:0},bike={value:new T.Vector4()}
  function surface(name,effect,functions=''){
    const mat=materials[name]
    mat.customProgramCacheKey=()=>name
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,reflection.uniforms,{dusk,bike})
      shader.vertexShader='varying vec3 block;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\n block=(modelMatrix*vec4(position,1.)).xyz;')
      shader.fragmentShader=beam+functions+shader.fragmentShader.replace(
        '#include <opaque_fragment>',effect+'\n#include <opaque_fragment>')
    }
  }
  surface('street',road,roadShader)
  for(const [name,w,h,amount] of [['brick',.244,.32,.62],['stone',.26,.32,.6],['loft',.35,.35,.65],['glass',.46,.46,1.2]]){
    surface(name,windows,glassShader+'\nconst vec2 extent=vec2('+w+','+h+'); const float glaze='+amount+';\n')
  }
  surface('shop',`
    outgoingLight+=diffuseColor.rgb*dusk*1.08;
    outgoingLight+=vec3(.045,.019,.008)*dusk;
  `)
  surface('sign','outgoingLight+=diffuseColor.rgb*(.17+.76*dusk);')
  surface('solid',`
    outgoingLight+=diffuseColor.rgb*headlight()*1.45;
    if(diffuseColor.g>.78&&diffuseColor.r<.12)outgoingLight+=diffuseColor.rgb*dusk*2.;
  `)
  const map=lightMap()
  for(const kind of ['halo','pool']){
    const mat=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,side:T.DoubleSide,
      blending:T.AdditiveBlending,depthWrite:false,fog:false})
    mat.forceSinglePass=true
    mat.onBeforeCompile=shader=>{
      // Each halo is a camera-facing quad centered on the actual light.
      const sprite=kind==='halo'?'mvPosition.xy+=(uv-.5)*3.8; gl_Position=projectionMatrix*mvPosition;':''
      shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\n'+sprite+'\nvColor*=1.-smoothstep(48.,190.,-mvPosition.z);')
    }
    mat.customProgramCacheKey=()=>kind
    materials[kind]=mat
  }
  materials.lamp=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  return (r,light)=>{
    dusk.value=light==='night'?1:light==='sunset'?.52:0
    bike.value.set(r.x,r.z,Math.sin(r.yaw),-Math.cos(r.yaw))
    materials.halo.visible=materials.pool.visible=!!dusk.value
    materials.halo.opacity=dusk.value*.86
    materials.pool.opacity=dusk.value*.36
  }
}
