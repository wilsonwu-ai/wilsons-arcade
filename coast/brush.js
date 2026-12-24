import * as T from '../assets/vendor/three.module.min.js'

const TAU=2*Math.PI, vec=(x,y,z)=>new T.Vector3(x,y,z)
const OATS=0,SAGE=1,CYPRESS=2,BROOM=3

// Paint four cutouts once. Keep the stalks continuous and vary the density of
// the leaf clusters so the silhouettes survive mipmapping against the sky.
function foliageMap(rand){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const c=canvas.getContext('2d')
  function dot(x,y,w,h,angle,color){
    c.fillStyle=color
    c.beginPath();c.ellipse(x,y,w,h,angle,0,TAU);c.fill()
  }
  function stalk(x,y,u,v,bend,width,color){
    c.strokeStyle=color;c.lineWidth=width
    c.beginPath();c.moveTo(x,y)
    c.quadraticCurveTo(x+bend,y+(v-y)*.7,u,v);c.stroke()
  }
  function grain(sparse){
    const straw=['#a87738','#d3a64e','#eab662','#ffe2a1','#faeaaf']
    for(let i=0;i<(sparse?80:470);i++){
      const x=256+(rand()-.5)*(sparse?105:315)
      const lean=(x-256)*.52+(rand()-.43)*105
      const u=x+lean,h=(110+rand()*300)*(1-Math.abs(lean)*.003)
      const v=500-h,seed=sparse||rand()<.17
      const shade=c.createLinearGradient(0,490,0,v)
      shade.addColorStop(0,'#544122')
      shade.addColorStop(.65,straw[Math.floor(rand()*3)])
      shade.addColorStop(1,straw[Math.floor(rand()*4)+1])
      stalk(x,500,u,v,lean*.19,seed?2.8:3+rand()*4,shade)
      if(seed){
        for(let k=0;k<7;k++){
          dot(u+lean*k*.028+(k%2?3:-3),v-k*6,2.5,7,
            Math.atan2(lean,h*.62)+(k%2?.23:-.23),straw[2+Math.floor(rand()*3)])
        }
      }
    }
  }
  function foliage(tree){
    const tones=tree?['#24271a','#383d24','#515532','#6a6b36','#8e8744','#ac9b4d']:
      ['#433d21','#565637','#75764c','#969668','#b4ae79','#d9bf79']
    for(let i=-5;i<(tree?78:65);i++){
      const a=rand()*TAU,r=Math.sqrt(rand())
      // Fine stems fork off five woody boughs, leaving light between them.
      const branch=i<0?i+5:Math.floor(rand()*5)
      const bx=116+branch*70,by=(tree?302:335)-Math.sin(branch*.78)*58
      if(i<0){
        stalk(251,481,bx,by,(bx-251)*rand(),tree?6:4,'#463724')
        continue
      }
      const x=bx+Math.cos(a)*r*65,y=by+Math.sin(a)*r*(tree?94:138)-36
      stalk(bx,by,x,y,(x-bx)*.5,tree?2:1.8,'#463724')
      for(let j=0;j<(tree?9:5);j++){
        const u=x+(rand()-.5)*48,v=y+(rand()-.5)*55
        const light=Math.min(3,Math.floor(rand()*1.5+(500-v)*.004))
        dot(u,v,tree?22:13,tree?16:19,a*.18,tones[Math.max(0,light-1)])
        for(let k=0;k<22;k++){
          dot(u+(rand()-.5)*56,v+(rand()-.64)*43,2+rand()*3,4+rand()*9,
            Math.cos(a)+rand()-.5,tones[light+Math.floor(rand()*2.15)])
        }
      }
    }
  }
  for(const tile of [OATS,SAGE,CYPRESS,BROOM]){
    c.save()
    c.translate(tile%2*512,Math.floor(tile/2)*512)
    c.beginPath();c.rect(10,10,492,492);c.clip()
    if(tile===OATS||tile===BROOM)grain(tile===BROOM)
    else foliage(tile===CYPRESS)
    c.restore()
  }
  // The solid swatch is used by the branches, sharing the canopy draw call.
  c.fillStyle='#fff';c.fillRect(0,0,36,36)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

// Batch intersecting foliage planes and tapered branches by stretch of road.
function patch(rand){
  const positions=[],normals=[],colors=[],uv=[],indices=[]
  function spray(tile,p,w,h,yaw,tint,shear=0){
    const x=Math.cos(yaw)*w*.5,z=Math.sin(yaw)*w*.5
    const a=positions.length/3,u=(tile%2*512+8)/1024,v=1-(Math.floor(tile/2)*512+504)/1024
    const du=496/1024,flip=rand()<.5
    for(const level of [0,1])for(const side of [-1,1]){
      positions.push(p.x+side*x+level*shear,p.y+level*h,p.z+side*z)
      normals.push(side*.32-.32,level?.92:.65,-.48)
      const light=level?1.15:.33
      colors.push(tint.r*light,tint.g*light,tint.b*light)
      uv.push(u+(flip===(side>0)?du:0),v+(tile===OATS?448/1024:du)*level)
    }
    indices.push(a,a+1,a+2,a+2,a+1,a+3)
  }
  const bark=new T.Color(0x67503a)
  function limb(base,end,r,tip,sides=5){
    const axis=end.clone().sub(base).normalize()
    const side=vec(0,0,1).cross(axis).normalize(),up=axis.clone().cross(side)
    const start=positions.length/3
    for(let i=0;i<sides;i++){
      const t=TAU*i/sides,n=side.clone().multiplyScalar(Math.cos(t)).addScaledVector(up,Math.sin(t))
      const value=.55+rand()*.7
      for(const p of [base,end]){
        const q=p.clone().addScaledVector(n,p===base?r:tip).addScaledVector(axis,p===base?-r*.4:tip*.4)
        positions.push(q.x,q.y,q.z);normals.push(n.x,n.y,n.z)
        colors.push(bark.r*value,bark.g*value,bark.b*value)
        uv.push(.017,.983)
      }
      const a=start+i*2,b=start+(i+1)%sides*2
      indices.push(a,b,a+1,a+1,b,b+1)
    }
  }
  function tree(p,h){
    const wind=h*(.03+rand()*.29)
    let joint=p.clone();joint.y-=h*.12
    for(let i=0;i<6;i++){
      const f=(i+1)/6
      const top=p.clone().add(vec(wind*f*f+(rand()-.5)*.07*h,h*f*.88,(rand()-.5)*.08*h))
      limb(joint,top,h*(.038-.005*i),h*(.033-.005*i),8)
      joint=top
      if(!i)continue
      // Wind-swept forks support overlapping, flattened masses of needles.
      const angle=i*2.4+rand()
      for(let k=0;k<2;k++){
        const a=angle+k*Math.PI
        const radius=h*(.2+rand()*.26)*(1.35-f*.7)
        const end=top.clone().add(vec(radius*Math.cos(a)+wind*.42,h*(.06+rand()*.17),radius*Math.sin(a)))
        const fork=top.clone().lerp(end,.35+rand()*.32)
        fork.y-=(rand()-.2)*h*.14;fork.z+=(rand()-.5)*h*.1
        limb(top,fork,.017*h,.012*h);limb(fork,end,.012*h,.007*h)
        for(let j=0;j<3;j++){
          const b=a+j*2-2
          const tip=end.clone().add(vec(Math.cos(b)*h*.14,(rand()-.3)*h*.14,Math.sin(b)*h*.14))
          limb(end,tip,.008*h,.002*h,4)
          tip.y-=h*.035
          const tone=new T.Color(0xfff9e1).multiplyScalar((.47+rand()*.67)*(.73+f*.42))
          const w=h*(.3+rand()*.22),height=h*(.19+rand()*.18)
          for(let m=0;m<2;m++)spray(CYPRESS,tip,w,height,b+m*1.57,tone,wind*.18)
        }
      }
    }
  }
  function mesh(material){
    const geo=new T.BufferGeometry()
    for(const [key,values] of Object.entries({position:positions,normal:normals,color:colors,uv})){
      geo.setAttribute(key,new T.Float32BufferAttribute(values,key==='uv'?2:3))
    }
    geo.setIndex(indices)
    geo.computeBoundingSphere()
    const object=new T.Mesh(geo,material)
    object.receiveShadow=true
    return object
  }
  return {spray,tree,mesh}
}

export function vegetation(scene,sample,length){
  let seed=35842
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const material=new T.MeshLambertMaterial({
    map:foliageMap(rand),side:T.DoubleSide,vertexColors:true,alphaTest:.21,alphaToCoverage:true
  })
  // A tuft receives the same skylight from either side of the card.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;')
  }
  const chunks=[],span=80
  for(let start=0;start<length;start+=span){
    const end=Math.min(start+span,length),grass=patch(rand),wood=patch(rand)
    for(const side of [-1,1]){
      for(let s=start;s<end;s+=.16+rand()*.23){
        const bank=side>0?1:.82
        const density=.7+.23*Math.sin(s*.15)+.13*Math.sin(s*.8+side)
        if(rand()>density+.13)continue
        const x=6.18+rand()**1.3*3.85*bank,p=sample(s,x*side)
        const h=(.32+rand()*.56)*density+.13,w=h*(1.18+rand()*.9),yaw=rand()*Math.PI
        const tone=new T.Color(rand()<.23?0xc3c97c:0xfff1c8).multiplyScalar(.65+rand()*.65)
        p.y-=h*.22
        grass.spray(OATS,p,w,h,yaw,tone)
        grass.spray(OATS,p,w*.85,h*.92,yaw+1.57,tone)
        if(rand()<.41)grass.spray(BROOM,p,w*.72,h*1.45,yaw+.7,tone)
      }
      for(let s=start;s<end;s+=.9+rand()*2.5){
        const p=sample(s,side*(7.65+rand()*(side>0?7:2.8)))
        const h=.6+rand()**2*1.52,w=h*(1.25+rand()*.65)
        const tone=new T.Color(rand()<.5?0xd3e8de:0xffda90).multiplyScalar(.6+rand()*.52)
        p.y-=h*.16+.15
        for(let i=0;i<3;i++)wood.spray(SAGE,p,w,h,i*1.05+rand()*.3,tone)
      }
      for(let s=start+rand()*20;s<end;s+=18+rand()*29){
        if(s<50||(side<0&&rand()<.79))continue
        const x=side>0?10+rand()*6:-9.7
        const h=side>0?4.8+rand()*5:4.3+rand()*2
        wood.tree(sample(s,x),h)
        if(side>0&&rand()<.4&&s+6<length)wood.tree(sample(s+5,x+1.2),h*.77)
      }
    }
    const near=grass.mesh(material),far=wood.mesh(material)
    far.castShadow=true
    scene.add(near,far);chunks.push({start,end,near,far})
  }
  return distance=>{
    for(const c of chunks){
      c.near.visible=c.end>distance-15&&c.start<distance+135
      c.far.visible=c.end>distance-35&&c.start<distance+480
    }
  }
}
