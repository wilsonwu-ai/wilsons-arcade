import * as T from '../assets/vendor/three.module.min.js'
import {LENGTH,EDGE} from './run.js'
import {ground,road,random} from './route.js'
import {noiseMap} from './sky.js'

function surface(scene,material,points,colors,uv,indices,shadow=true){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,material)
  mesh.receiveShadow=shadow
  scene.add(mesh)
  return mesh
}
function stitch(indices,k,w){
  indices.push(k-w-1,k-w,k,k-w-1,k,k-1)
}
export function roadTexture(){
  const c=document.createElement('canvas'),rand=random(65)
  c.width=1024;c.height=2048
  const g=c.getContext('2d')
  g.fillStyle='#646066';g.fillRect(0,0,1024,2048)
  for(const x of [0,170,373,670,853,1024]){
    const strip=g.createLinearGradient(x-77,0,x+77,0)
    strip.addColorStop(0,'#1f181600')
    strip.addColorStop(.52,'#1f18163b')
    strip.addColorStop(1,'#1f181600')
    g.fillStyle=strip;g.fillRect(x-77,0,154,2048)
  }
  // Worn paint, bitumen seams, isolated patches and aggregate.
  for(const x of [15,498,526,1009]){
    g.fillStyle=x<100||x>900?'#e5dfcd':'#edb646'
    g.fillRect(x-7,0,14,2048)
    for(let i=0;i<1700;i++){
      g.fillStyle='rgba(60,50,47,'+(rand()*.64)+')'
      g.fillRect(x+(rand()>.5?1:-1)*(rand()*8),rand()*2048,rand()*3,rand()*8)
    }
  }
  for(let i=0;i<47;i++){
    let x=rand()*1024,y=rand()*2048,dx=rand()*14-7
    g.beginPath();g.moveTo(x,y)
    for(let j=0,n=rand()*64;j<n;j++){
      x+=dx+rand()*10-5;y+=rand()*8;dx+=rand()*3-1.5
      g.lineTo(x,y)
    }
    g.strokeStyle='#281e1a48';g.lineWidth=rand()*2+.6;g.stroke()
  }
  const img=g.getImageData(0,0,c.width,c.height),a=img.data
  for(let i=0;i<a.length;i+=4){
    const n=(rand()+rand()-1)*41+(rand()>.97?rand()*55-25:0)
    a[i]+=n;a[i+1]+=n;a[i+2]+=n
  }
  g.putImageData(img,0,0)
  const t=new T.CanvasTexture(c)
  t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.colorSpace=T.SRGBColorSpace
  return t
}
function highway(scene){
  const map=roadTexture()
  const mat=new T.MeshPhongMaterial({map,specular:0x48433b,shininess:17,bumpMap:map,bumpScale:.004})
  const pos=[],uv=[],idx=[]
  for(let i=-40;i<=LENGTH+90;i++){
    for(const x of [-EDGE,EDGE]){
      const p=road(i,x)
      pos.push(p.x,p.y,p.z)
      uv.push(x<0?0:1,i/22)
    }
    if(i>-40)stitch(idx,pos.length/3-1,2)
  }
  surface(scene,mat,pos,null,uv,idx)
}

// Coherent stone and scrub striations across cliff faces, gravel and rock piles.
function sandstone(){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const noise=noiseMap(256,453)
  mat.onBeforeCompile=shader=>{
    shader.uniforms.grain={value:noise}
    shader.vertexShader='varying vec3 location3;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`
      #include <worldpos_vertex>
      location3=position;
      #ifdef USE_INSTANCING
        location3=(instanceMatrix*vec4(location3,1.)).xyz;
      #endif
    `)
    shader.fragmentShader='uniform sampler2D grain; varying vec3 location3;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 q=vec2(location3.z+.32*location3.x, location3.y*1.9+.61*location3.x+.3*location3.z);
      float r=texture2D(grain,q*.0038).r;
      float j=texture2D(grain,q*.016+vec2(r*.008)).r;
      float n=texture2D(grain,q*.115).r;
      float g=texture2D(grain,q*.37).r;
      float crack=smoothstep(.72,.85,j+.15*n);
      diffuseColor.rgb*=.28+r*.55+j*.41+n*.32+g*.19-crack*.26;
    `)
  }
  return mat
}

function cliffs(scene,stone){
  const rand=random(334),pos=[],idx=[],col=[],paint=new T.Color()
  const xs=[-130,-75,-48,-36,-29,-23,-19,-17,-15,-13,-11,-10,-9,-8,-7,-6,-5.48,
    5.48,6,7,8,9,10,11,12,13,14,15,16,18,20,23,26,29,33,40,60,90,145,230,370,550]
  const stride=xs.length
  for(let s=-45;s<=LENGTH+100;s++){
    for(const x of xs){
      const p=ground(s,x)
      if(Math.abs(x)>29){
        // Keep the distant hills from folding over each other in hairpins.
        const q=ground(s,Math.sign(x)*29),d=Math.abs(x)-29
        const mix=Math.min(1,d/100)
        p.x=q.x+d*Math.sign(x)
        p.z=q.z*(1-mix)-(s*.91+70)*mix
        if(x>0){
          p.y=q.y*(1-mix)+(road(s).y+14)*mix+Math.sqrt(d)*3.1+
            (Math.cos(s*.024+x*.04)*16+Math.cos(s*.0063)*26+Math.cos(s*.064)*9+rand()*5)*mix
        }
      }
      p.y=Math.max(.01,p.y)
      if(x<0&&p.y<=.02){
        p.x=ground(s,-29).x-Math.min(-x-29,road(s).y*.52)
      }
      pos.push(p.x,p.y,p.z)
      const patch=Math.sin(p.x*.15+p.z*.19)+Math.cos(p.z*.07)*.8+rand()*.76
      const hex=Math.abs(x)<6.6?0xa48e78:x>15&&patch<.04?0x645f39:
        x>45?0x8b774f:x<-14?0x775b45:patch>.6?0xcb9e66:0x927750
      paint.set(hex).multiplyScalar((.68+rand()*.37)*(x>35?.81:1))
      col.push(paint.r,paint.g,paint.b)
      if(s>-45&&x!==xs[0])stitch(idx,pos.length/3-1,stride)
    }
  }
  surface(scene,stone,pos,col,null,idx)
}
function outcrops(scene,stone){
  const rand=random(114),rock=new T.DodecahedronGeometry(1,1)
  const v=rock.getAttribute('position'),shades=[]
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
    const n=1+.15*Math.sin(x*34+y*9+z*7)+.09*Math.cos(y*25+z*14)
    v.setXYZ(i,x*n+y*.17,Math.min(.85,y)*n,z*n)
    const b=.72+y*.26;shades.push(b,b,b)
  }
  rock.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  rock.computeVertexNormals()
  const rig=new T.Object3D(),color=new T.Color()
  for(let seg=0;seg<LENGTH+80;seg+=90){
    const count=160,rocks=new T.InstancedMesh(rock,stone,count)
    for(let i=0;i<count;i++){
      const s=seg+rand()*90-20
      const big=i<27
      const size=big?1.1+rand()*4.2:.025+rand()**3*.64
      const x=big?8+size*1.14+rand()*5:(rand()<.5?-1:1)*(5.9+size*1.5+rand()*4.1)
      rig.position.copy(ground(s,x))
      rig.rotation.set(rand()*.84,rand()*6.3,rand()*.66-.4)
      rig.scale.set(size,(big?.75+rand()*1.35:.33+rand()*.52)*size,size*(.6+rand()*.7))
      rig.updateMatrix()
      rocks.setMatrixAt(i,rig.matrix)
      rocks.setColorAt(i,color.set([0xbba285,0x86705a,0x9f866d,0xd8b792][i%4]))
    }
    rocks.receiveShadow=rocks.castShadow=true
    scene.add(rocks)
  }
  // Sea stacks taper towards a flat waterline. A distant headland curves
  // around the final bay so the player sees open water even at the finish.
  const reef=new T.DodecahedronGeometry(1,2)
  const rv=reef.getAttribute('position'),rgb=[]
  for(let i=0;i<rv.count;i++){
    const x=rv.getX(i),y=rv.getY(i),z=rv.getZ(i)
    const n=1+.09*Math.sin(x*14+y*6+z*4)+.05*Math.sin(x*18+z*31)
    rv.setXYZ(i,x*(1-y*.34),Math.max(0,y*n),z*(1-y*.32))
    const light=.55+(y>.6?.28:0)+.17*n
    rgb.push(light,light,light)
  }
  reef.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  reef.computeVertexNormals()
  const stacks=new T.InstancedMesh(reef,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),76)
  for(let i=0;i<stacks.count;i++){
    const size=6+rand()*21,far=i<32
    rig.position.set(far?-400+i*38:-146-rand()*245,0,far?-2480+rand()*190:-rand()*1780)
    rig.rotation.set(0,rand()*6.3,0)
    rig.scale.set(far?205:size,far?(92+rand()*82)*(i+7)/22:size*.71,far?195:size*1.35)
    rig.updateMatrix()
    stacks.setMatrixAt(i,rig.matrix)
    stacks.setColorAt(i,color.set(far?0x625142:0x6a5b4e))
  }
  // Fade the silhouettes towards a cooler blue than the near-road dust.
  stacks.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
      float mist=1.-exp(-vFogDepth*.00122);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.755,.74,.715),mist);
    `)
  }
  scene.add(stacks)
}
export function landscape(scene){
  highway(scene)
  const stone=sandstone()
  cliffs(scene,stone)
  outcrops(scene,stone)
}
