// Original, compressed skyline silhouettes. Combine the static parts once so a
// lit observation deck or a span of bridge cables costs just one draw call.
import * as T from '../assets/vendor/three.module.min.js'

export function landmarks(scene,racing=false){
  const cities={}
  const yAxis=new T.Vector3(0,1,0)
  const stone=0xb4bac7,white=0xe9e1d4,slate=0x41506b,red=0xf94c55,glass=0x547597,gold=0xffce79
  let vertices,colors,normals
  function add(geo,color,x,y,z,rot){
    if(rot)geo.applyQuaternion(rot)
    geo.translate(x,y,z)
    if(geo.index)geo=geo.toNonIndexed()
    const c=new T.Color(color)
    for(let j=0;j<geo.attributes.position.count;j++)colors.push(c.r,c.g,c.b)
    vertices.push(...geo.attributes.position.array)
    normals.push(...geo.attributes.normal.array)
  }
  const box=(x,y,z,w,h,d,c)=>add(new T.BoxGeometry(w,h,d),c,x,y,z)
  const cone=(y,b,t,h,c,x=0,z=0)=>add(new T.CylinderGeometry(t,b,h,32),c,x,y+h/2,z)
  function pole(a,b,w,c){
    const p=new T.Vector3(...a),q=new T.Vector3(...b)
    const delta=q.clone().sub(p)
    add(new T.CylinderGeometry(w,w,delta.length(),6),c,...p.lerp(q,.5).toArray(),new T.Quaternion().setFromUnitVectors(yAxis,delta.normalize()))
  }
  function toronto(){
    // Three buttresses converge under the CN Tower's two observation levels.
    cone(-62,3.55,1.82,69,stone)
    for(let i=0;i<3;i++){
      const s=Math.sin(i*2.094),c=Math.cos(i*2.094)
      pole([s*4,-60,c*4],[s*1.1,6,c*1.1],1.09,white)
    }
    cone(4,2.1,5.75,2.6,white)
    cone(6.57,5.75,5.85,1.53,slate)
    cone(8.1,6.02,6.02,.49,red)
    cone(8.59,5.8,5.45,1.64,glass)
    cone(10.23,5.48,4.91,1.15,white)
    cone(11.38,4.9,2.22,1.29,slate)
    cone(12.67,1.72,1.31,10.1,white)
    cone(22.77,1.3,2.18,.99,stone)
    cone(23.76,2.18,2.18,1.67,slate)
    cone(25.43,2.3,1.5,1.18,white)
    cone(26.61,1.36,.91,4.53,stone)
    for(let i=0;i<7;i++)cone(31.14+i*1.52,.88-i*.10,.79-i*.10,1.52,i%2?white:red)
    cone(41.76,.19,.075,2.8,slate)
    // The panelled white dome next to the tower.
    cone(-54,20,20,20,slate,-25,0)
    const dome=new T.SphereGeometry(20.1,48,16,0,Math.PI*2,0,Math.PI*.5)
    dome.scale(1,.52,1)
    add(dome,white,-25,-34,0)
    for(let i=-2;i<=2;i++){
      const r=Math.sqrt(400-i*i*36)
      const arc=new T.TorusGeometry(r,.32,6,24,Math.PI)
      arc.scale(1,.52,1)
      add(arc,stone,-25,-33.8,i*6)
    }
  }
  function nyc(){
    let y=-56
    for(const [w,h] of [[29,22],[24,13],[19,28],[16,7],[13,4],[10,3],[6,3]]){
      box(0,y+h/2,0,w,h,w*.76,stone)
      for(let j=1;j<w-1;j+=1.3)box(j-w*.5,y+h/2,w*.38+.03,.74,h-.68,.12,slate)
      for(let j=1;j<h;j+=1.3)box(0,y+j,w*.38+.12,w,.2,.15,stone)
      box(0,y+h,0,w+.25,.4,w*.76+.3,gold)
      y+=h
    }
    cone(y,3.1,1.65,6,white)
    cone(y+6,1.8,1.8,4,glass)
    cone(y+10,1.4,.3,8,white)
    cone(y+18,.29,.1,3,red)
    for(const i of [-1,1]){
      box(i*23,-29,-8,15,42,16,glass)
      for(let j=0;j<21;j++)box(i*23,-49+j*2,-8,15.3,.55,16.3,slate)
      cone(-8,2.8,3.7,6,slate,i*23,-8)
      cone(-2,3.8,0,2.4,stone,i*23,-8)
    }
  }
  function boston(){
    // The Back Bay tower and the cable-stayed Charles River crossing.
    box(0,-17,0,21,76,14,glass)
    for(let j=0;j<53;j++)box(0,-54+1.4*j,0,21.3,.36,14.3,slate)
    for(let j=-5;j<=5;j++)box(j*2,-17,0,.34,76,14.5,stone)
    box(0,22,0,21,4,14,slate);box(0,24,0,21,.3,14,white)
    box(0,25,0,13,2,9,stone)
    cone(26,.64,.13,17,stone)
    for(const x of [-6,5,7])cone(26,.29,.08,6,white,x)
    for(const x of [-35,19]){
      for(const s of [-1,1]){
        pole([x,-39,14+s*4],[x,-9,14],.84,white)
        for(let j=0;j<12;j++)pole([x,-8-j*.75,14],[x+s*(4+1.82*j),-28,14],.10,white)
      }
      cone(-10,1,.15,6,white,x,14)
    }
    box(-9,-29,14,110,2,8,slate)
    box(-9,-27.9,14,110,.3,8,gold)
  }
  const material=new T.MeshLambertMaterial({fog:false,emissive:0x101124})
  // Blend foundations into the same street haze as the distant city blocks.
  if(racing)material.onBeforeCompile=shader=>{
    shader.uniforms.mist={value:scene.fog.color}
    shader.vertexShader='varying float elevation;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n elevation=position.y;')
    shader.fragmentShader='uniform vec3 mist; varying float elevation;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=mix(mist,outgoingLight,.8*smoothstep(-29.,20.,elevation));\n#include <opaque_fragment>')
  }
  const group=new T.Group()
  scene.add(group)
  function select(city){
    if(!cities[city]){
      vertices=[];colors=[];normals=[]
      ;({toronto,nyc,boston})[city]()
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
      material.vertexColors=true
      const shape=new T.Mesh(geo,material)
      shape.rotation.y=.24
      cities[city]=shape
      group.add(shape)
      vertices=colors=normals=null
    }
    for(const k in cities)cities[k].visible=k===city
  }
  function position(distance=0,aspect=1.78){
    if(racing){
      group.position.set(0,111,-distance-620)
      group.scale.setScalar(3.4)
    }else{
      const portrait=aspect<=.9
      group.scale.setScalar(portrait?.74:1)
      group.position.set(portrait?-27:-Math.min(74,aspect*25),portrait?-38:-9,-177)
    }
  }
  select('toronto')
  position()
  return {select,position}
}
