import * as T from '../assets/vendor/three.module.min.js'
import {random} from '../coast/route.js'
import {noiseMap} from '../coast/sky.js'

export function panorama(scene,lake){
  const sky=new T.Mesh(new T.SphereGeometry(1550,52,28),new T.ShaderMaterial({
    uniforms:{lake:{value:lake}},side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 direction;
      void main(){
        direction=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
        gl_Position.z=gl_Position.w;
      }`,
    fragmentShader:`
      uniform sampler2D lake;
      varying vec3 direction;
      void main(){
        vec3 d=normalize(direction);
        float u=.5+atan(d.x,-d.z)/3.141593;
        float v=.35+asin(d.y)*.96;
        vec3 col=texture2D(lake,vec2(u,clamp(v,.002,.998))).rgb;
        col=mix(col,vec3(.006,.14,.53),smoothstep(.9,1.24,v));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.frustumCulled=false;sky.renderOrder=5
  scene.add(sky)
}

// Reusable instancing for road furniture, cabins and foliage.
export function batch(parent,geometry,material=new T.MeshLambertMaterial(),shadow=true){
  const rig=new T.Object3D(),matrices=[],colors=[]
  function put(p,w,h,d,hex,yaw=0,tilt=0){
    rig.position.copy(p)
    rig.rotation.set(tilt,-yaw,0,'YXZ')
    rig.scale.set(w,h,d)
    rig.updateMatrix()
    matrices.push(rig.matrix.clone())
    colors.push(new T.Color(hex))
  }
  function finish(){
    if(!matrices.length)return
    const group=new T.InstancedMesh(geometry,material,matrices.length)
    matrices.forEach((m,i)=>{group.setMatrixAt(i,m);group.setColorAt(i,colors[i])})
    group.castShadow=shadow;group.receiveShadow=true
    parent.add(group)
    return group
  }
  return {put,finish}
}

function pine(rand){
  const pos=[],col=[],ids=[]
  for(let tier=0;tier<9;tier++){
    const radius=.215*(1-.095*tier),y=.16+tier*.086,start=pos.length/3
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12+tier*.77
      const r=radius*(i%2 ? .72:1)*(.87+rand()*.22)
      pos.push(r*Math.cos(a),y+(i%2 ? .049:0)-rand()*.04,r*Math.sin(a))
      const f=.46+tier*.041+rand()*.15
      col.push(f*.72,f,f*.98)
      ids.push(start+(i+1)%24,start+i,start+24)
    }
    pos.push(0,y+.19-tier*.004,0)
    col.push(1.45,1.21,.82)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setIndex(ids);g.computeVertexNormals()
  return g
}

export function valley(scene,track){
  const rand=random(track.seed),v=new T.Vector3(),color=new T.Color()
  const rows=[-72,-46,-32,-24,-18,-14,-12,-10,-8,-7,-6,-5.56,5.56,6,7,8,10,12,14,18,24,32,46,72]
  const pos=[],col=[],idx=[]
  function ground(s,x){
    const p=track.at(s,x,v),w=Math.max(0,Math.abs(x)-5.56)
    const side=x<0?1:-1
    const ripple=Math.sin(p.x*.32+p.z*.26)*.14+Math.cos(p.z*.53+p.x)*.055
    // Far slopes run parallel to the valley. Extending the road normals
    // beyond a turn's radius would fold the ridge back on itself.
    if(Math.abs(x)>32){
      const near=track.at(s,Math.sign(x)*32)
      p.x=near.x+x-Math.sign(x)*32
      p.z=near.z
    }
    const bank=.32+.17*Math.sin(s*.033)+.09*Math.cos(s*.081)/(1+w*.05)
    p.y+=side*(Math.max(0,w-1)*bank+Math.pow(w,1.53)*.044)+Math.min(1,w)*ripple-.038
    return p
  }
  for(let s=-50;s<=track.length+110;s+=2){
    for(const x of rows){
      const p=ground(s,x)
      pos.push(p.x,p.y,p.z)
      const band=Math.sin(s*.156+x*.29)+Math.sin(s*.077-x*.65)
      const hue=Math.abs(x)<6.1?0xaca48c:band>.64?0x9acc43:band<-.74?0x57a642:0x89bf47
      color.set(hue).multiplyScalar(.71+rand()*.26)
      col.push(color.r,color.g,color.b)
      const k=pos.length/3-1,l=rows.length
      if(s>-50&&x!==rows[0])idx.push(k-l-1,k-l,k,k-l-1,k,k-1)
    }
  }
  const terrain=new T.BufferGeometry()
  terrain.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  terrain.setAttribute('color',new T.Float32BufferAttribute(col,3))
  terrain.setIndex(idx);terrain.computeVertexNormals()
  const grass=new T.MeshLambertMaterial({vertexColors:true})
  grass.userData.noise=noiseMap(256,170)
  grass.onBeforeCompile=shader=>{
    shader.uniforms.green={value:grass.userData.noise}
    shader.vertexShader='varying vec2 coord;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      coord=position.xz;
    `)
    shader.fragmentShader='uniform sampler2D green; varying vec2 coord;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb*=.58+.33*texture2D(green,coord*.004).r+.4*texture2D(green,coord*.062).r;
    `)
  }
  const hill=new T.Mesh(terrain,grass)
  hill.receiveShadow=true;hill.layers.set(2);scene.add(hill)
  const needle=pine(rand),leaves=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const log=new T.CylinderGeometry(.064,.15,1,6),rock=new T.DodecahedronGeometry(1,0)
  const shrubs=new T.MeshLambertMaterial({flatShading:true})
  const tuft=new T.ConeGeometry(.08,1,4)
  const tiles=[]
  for(let s=-40;s<track.length+95;s+=80){
    const tile=new T.Group()
    tiles.push({s,tile});scene.add(tile)
    const tops=batch(tile,needle,leaves),trunks=batch(tile,log)
    const bushes=batch(tile,rock,shrubs),blades=batch(tile,tuft,shrubs,false)
    for(let i=0;i<36;i++){
      const t=s+rand()*80,side=rand()<.39?1:-1
      if(side===1&&Math.cos(t*.031)>.13)continue
      const x=side*(8.5+rand()**1.35*24),size=4+rand()*10
      const p=ground(t,x)
      p.y-=.45
      tops.put(p,size,size,size,[0x0f734e,0x278c4f,0x508e36,0x358447][i%4],rand()*6)
      p.y+=size*.24
      trunks.put(p,size*.16,size*.63,size*.16,0x613929)
    }
    for(let i=0;i<86;i++){
      const t=s+rand()*80,x=(rand()<.5?-1:1)*(6.95+rand()*13)
      const scale=.3+rand()*1.5,stone=i%4===0
      const p=ground(t,x)
      bushes.put(p,scale,.87*scale,scale,stone?0x868b87:i%2?0x448837:0x66a527,rand()*5,rand())
    }
    for(let i=0;i<520;i++){
      const t=s+rand()*80,x=(rand()<.5?-1:1)*(6.2+rand()*4.5)
      const p=ground(t,x)
      p.y+=.1
      blades.put(p,.91,.15+rand()*.46,.91,i%3?0x57922e:0xdcdb68,t,rand()-.5)
    }
    for(const part of [tops,trunks,bushes,blades])part.finish()
  }
  return s=>{for(const o of tiles)o.tile.visible=o.s<s+380&&o.s+80>s-90}
}
