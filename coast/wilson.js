import * as T from '../assets/vendor/three.module.min.js'

const blue=0x1456dd, cobalt=0x0839a5, navy=0x111d35, ink=0x111520, gold=0xffbf0e
const ivory=0xfff8df, skin=0xc07955, denim=0x263250, seam=0x1b263e
const vec=(...v)=>new T.Vector3(...v)
const up=vec(0,1,0), mix=T.MathUtils.lerp

// Stitch a set of elliptical cross-sections. The seam runs up the front,
// so that the back can carry the jersey print without splitting it.
function loft(rings,n=16,folds=0){
  const points=[],uv=[],indices=[],colors=[],color=new T.Color()
  for(let i=0;i<rings.length;i++){
    const [y,rx,rz,c,z=0,x=0]=rings[i]
    color.set(c)
    for(let j=0;j<=n;j++){
      const a=(j/n-.5)*2*Math.PI
      const crease=folds*Math.sin(a*5+i*.73)*Math.cos(a*2-i*.55)
      const radius=1+crease,shade=1+2.8*crease
      points.push(x+radius*rx*Math.sin(a),y,z+radius*rz*Math.cos(a))
      colors.push(color.r*shade,color.g*shade,color.b*shade)
      uv.push(j/n,(y-rings[0][0])/(rings.at(-1)[0]-rings[0][0]))
      if(i&&j){
        const k=i*(n+1)+j
        indices.push(k-n-2,k-n-1,k, k-n-2,k,k-1)
      }
    }
  }
  const g=new T.BufferGeometry()
  for(const [name,values,size] of [['position',points,3],['color',colors,3],['uv',uv,2]]){
    g.setAttribute(name,new T.Float32BufferAttribute(values,size))
  }
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

function jersey(kit){
  const c=document.createElement('canvas')
  c.width=1024;c.height=512
  const p=c.getContext('2d')
  p.fillStyle=kit?'#e50557':'#1157dd';p.fillRect(0,0,1024,512)
  for(const x of [256,768]){
    p.fillStyle=kit?'#990038':'#092d86';p.fillRect(x-46,0,92,512)
    p.fillStyle=kit?'#ffd3e3':'#ffd12a';p.fillRect(x-28,0,56,512)
    p.fillStyle='#fff9da';p.fillRect(x-5,0,10,512)
  }
  p.fillStyle=kit?'#93093a':'#0b2778';p.fillRect(0,468,1024,44)
  p.fillStyle=kit?'#fff8ef':'#ffcd20';p.fillRect(0,466,1024,20)
  p.fillRect(0,453,1024,5)
  p.textAlign='center'
  p.lineJoin='round'
  function print(text,size,y,width){
    p.font='1000 '+size+'px Arial, sans-serif'
    p.strokeStyle=kit?'#740335':'#062265';p.lineWidth=size/11;p.strokeText(text,512,y+3,width)
    p.strokeStyle=p.fillStyle='#fffcf4';p.lineWidth=size/33
    p.strokeText(text,512,y,width);p.fillText(text,512,y,width)
  }
  print(kit?'KIT':'WILSON',72,134,278)
  print(kit?'21':'8',325,405,kit?283:198)
  p.fillStyle='#06194320'
  for(let y=0;y<c.height;y+=6)p.fillRect(0,y,c.width,1)
  const tex=new T.CanvasTexture(c)
  tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace
  return new T.MeshStandardMaterial({map:tex,vertexColors:true,emissiveMap:tex,
    emissive:0xffffff,emissiveIntensity:.26,roughness:.92})
}

// Static details for each moving part share one vertex-coloured mesh.
function build(parent,material){
  const p=[],normal=[],rgb=[],indices=[],transform=new T.Matrix4(),nmat=new T.Matrix3()
  function add(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    const {position,normal:n,color}=g.attributes
    const v=vec(),base=p.length/3,tint=new T.Color(c)
    transform.makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z)
    nmat.getNormalMatrix(transform)
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(transform)
      p.push(v.x,v.y,v.z)
      v.fromBufferAttribute(n,i).applyMatrix3(nmat)
      normal.push(v.x,v.y,v.z)
      if(color)rgb.push(color.getX(i),color.getY(i),color.getZ(i))
      else rgb.push(tint.r,tint.g,tint.b)
    }
    for(const index of g.index.array)indices.push(base+index)
  }
  function oval(x,y,z,w,h,d,c,rx=0,ry=0,rz=0){
    add(new T.SphereGeometry(1,16,10).scale(w,h,d),c,x,y,z,rx,ry,rz)
  }
  function box(x,y,z,w,h,d,c,rx,ry,rz){
    add(new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz)
  }
  function finish(){
    const g=new T.BufferGeometry()
    for(const [k,a] of [['position',p],['normal',normal],['color',rgb]])g.setAttribute(k,new T.Float32BufferAttribute(a,3))
    g.setIndex(indices)
    const mesh=new T.Mesh(g,material)
    mesh.castShadow=true;parent.add(mesh);return mesh
  }
  return {add,oval,box,finish}
}

function longboard(parent,paint){
  const b=build(parent,paint)
  // Maple veneer, raised kicktails, recessed wheels and grip tape.
  const deck=[]
  for(const [z,w,y] of [[-.525,0,34],[-.514,57,33],[-.48,91,25],[-.41,95,12],[-.37,83,5],
    [-.32,112,1],[-.24,125,0],[0,119,0],[.24,125,0],[.32,112,1],[.37,83,5],
    [.41,95,12],[.48,91,25],[.514,57,33],[.525,0,34]]){
    deck.push([z,w/1000,.011,0xd99254,.106+y/1000])
  }
  // A quarter turn makes the profile's length axis the board's forward axis.
  b.add(loft(deck,24),0,0,0,0,-Math.PI/2)
  b.add(loft(deck.map(([z,w,,c,y])=>[z,w*.98,.005,ink,y+.009]),20),0,0,0,0,-Math.PI/2)
  for(const s of [-1,1]){
    const z=s*.375
    b.box(0,.087,z,.062,.018,.09,ink)
    b.box(0,.064,z,.055,.035,.038,0xb1b4ad)
    b.box(0,.045,z,.218,.022,.029,0xb1b4ad)
    for(const side of [-1,1]){
      const rings=[[-.035,0,ink],[-.035,.034,0xde370f],[-.03,.043,0xff5523],
        [-.024,.045,0xff5210],[.025,.045,0xfe4c15],[.033,.04,0xff7020],
        [.034,.027,0xf83c14],[.033,.022,0x952211],[.033,.018,ink],
        [.034,.011,ink],[.037,.009,0xc6c8bf],[.037,0,0xc6c8bf]]
      b.add(loft(rings.map(([h,r,c])=>[h,r,r,c]),22),0,side*.119,.045,z,0,0,-side*Math.PI/2)
      for(const p of [-1,1])b.oval(side*.024,.126+p*.004,z+p*s*.022,.005,.003,.005,0xa6a7ac)
    }
    b.box(0,.118,s*.094,.18,.007,.021,gold)
    b.box(0,.148,s*.492,.127,.006,.012,gold,-s*.23)
  }
  return b.finish()
}

function sneaker(body,cloth){
  const b=build(body,cloth)
  b.add(loft([[-.084,.011,.022,ink,-.055],[-.083,.057,.148,0x392b2b,-.055],
    [-.078,.061,.152,ivory,-.055],[-.056,.062,.153,ivory,-.055],[-.053,.061,.151,0xb87828,-.055],
    [-.04,.06,.15,gold,-.055],[-.024,.057,.14,gold,-.047],[0,.052,.103,gold,-.018],
    [.024,.055,.077,navy,.006],[.043,.053,.07,navy,.009],[.046,0,0,ink]],20))
  for(const s of [-1,1]){
    b.oval(.051*s,-.029,-.047,.009,.012,.065,ivory,.18)
  }
  for(let i=0;i<4;i++)b.box(0,.009-i*.009,-.087-i*.014,.066,.008,.007,ivory,.5)
  b.box(0,-.03,.09,.04,.028,.008,navy,.16)
  return b.finish()
}

function helmet(parent,paint){
  const b=build(parent,paint)
  b.oval(0,-.018,-.01,.102,.131,.115,skin)
  b.oval(0,-.006,.033,.111,.107,.112,ink)
  for(const s of [-1,1]){
    b.oval(s*.101,-.039,-.001,.022,.031,.021,skin)
    b.box(s*.086,-.072,-.051,.013,.127,.018,ink,.51,0,-s*.23)
  }
  b.oval(0,-.024,-.073,.112,.046,.08,navy)
  b.oval(0,-.018,-.084,.108,.037,.074,0x1d4983)
  b.oval(0,.037,0,.139,.123,.16,ink)
  b.oval(0,.052,0,.14,.122,.162,blue)
  b.oval(0,.052,0,.059,.128,.169,gold)
  for(const s of [-1,1]){
    b.oval(s*.081,.139,.025,.015,.014,.063,navy,.1,0,-s*.6)
    b.oval(s*.075,.077,.127,.026,.012,.01,navy,0,s*.55,-s*.14)
    b.oval(s*.124,.043,.027,.018,.019,.043,ivory)
  }
  b.box(0,-.006,.141,.067,.024,.009,navy,.4)
  return b.finish()
}

function glove(parent,cloth,side){
  const b=build(parent,cloth)
  b.oval(0,0,-.025,.053,.037,.073,navy)
  // Palm puck, wrist strap and individual fingertips.
  b.oval(0,-.029,-.033,.046,.014,.046,gold)
  b.oval(0,-.037,-.033,.04,.011,.04,ink)
  b.oval(0,.031,-.024,.039,.01,.041,cobalt)
  b.oval(0,.038,-.024,.024,.005,.016,gold)
  b.oval(-side*.048,0,-.044,.017,.023,.048,ink,0,side*.57)
  for(let f=0;f<4;f++){
    b.oval((f-1.5)*.023,-.002,-.099,.013,.021,.043-Math.abs(f-1.33)*.008,ink)
  }
  return b.finish()
}

// Each limb has two fixed-length links. Reject the pole's component along
// the reach direction to determine the plane of flexion at each frame.
const axis=vec(),pole=vec(),bend=vec()
function align(part,a,b,length){
  axis.subVectors(b,a)
  part.position.copy(a)
  part.scale.y=axis.length()/length
  part.quaternion.setFromUnitVectors(up,axis.normalize())
}
function solve(a,b,first,second,length,px,py,pz){
  axis.subVectors(b,a)
  const extension=axis.length()*.5
  axis.normalize()
  pole.set(px,py,pz)
  pole.addScaledVector(axis,-axis.dot(pole)).normalize()
  bend.lerpVectors(a,b,.5).addScaledVector(pole,Math.sqrt(Math.max(0,length*length-extension*extension)))
  align(first,a,bend,length)
  align(second,bend,b,length)
}

function smoothSpin(flight){
  const t=Math.min(1,Math.max(0,(flight-.09)/.78))
  return t*t*(3-2*t)
}

export function skater(kit=false){
  const root=new T.Group(),body=new T.Group()
  root.add(body)
  const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.84})
  const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.16})
  const board=longboard(root,paint)
  const head=helmet(body,paint)
  function part(rings,material=cloth,slices=16){
    const m=new T.Mesh(loft(rings,slices,.037),material)
    m.castShadow=true;body.add(m);return m
  }
  const hips=part([[-.111,.01,.01,seam],[-.083,.125,.115,seam,.017],
    [-.05,.17,.15,denim,.023],[.028,.192,.151,denim,.021],[.096,.172,.125,seam],
    [.128,.136,.112,navy],[.13,0,0,navy]])
  const jerseyMesh=part([[.025,0,0,0xe3e6fc],[.036,.204,.177,0xefecf6,.023],
    [.06,.213,.173,0xffffff,.021],[.075,.209,.171,0xb2c1dd,.018],
    [.089,.193,.152,0x8395ae,.016],[.121,.199,.158,0xffffff,.015],
    [.17,.182,.14,0xd2e1fc,.008],[.205,.179,.137,0xffffff,.006],
    [.28,.192,.136,0xfcfcff],[.36,.215,.142,0xffffff,-.003],
    [.468,.239,.141,0xffffff,-.008],[.504,.232,.125,0xffffff,-.014],
    [.537,.191,.106,0xffffff,-.019],[.566,.102,.09,0xffffff,-.025],
    [.569,0,0,0xffffff,-.025]],jersey(kit),32)
  const neck=part([[0,.084,.082,navy],[.03,.085,.086,gold],[.043,.078,.08,gold],
    [.044,.073,.079,skin],[.18,.071,.065,skin]])
  const sides=[]
  for(const s of [-1,1]){
    const thigh=part([[-.085,0,0,seam],[-.037,.097,.1,denim],[.045,.113,.115,denim],
      [.14,.112,.109,denim],[.29,.087,.09,denim],[.345,.085,.081,seam],
      [.361,.089,.083,denim],[.399,.081,.079,denim],[.44,.078,.074,seam],
      [.476,.062,.06,denim],[.495,0,0,denim]])
    const shin=part([[-.055,0,0,denim],[-.029,.065,.068,denim],[.007,.082,.079,denim],
      [.038,.08,.076,seam],[.059,.081,.078,denim],[.111,.077,.081,denim],
      [.207,.071,.073,denim],[.313,.058,.058,denim],[.333,.064,.066,seam],
      [.351,.065,.064,denim],[.375,.059,.06,navy],[.378,.047,.048,ivory],
      [.395,.046,.047,ivory],[.398,.046,.047,cobalt],[.413,.046,.047,cobalt],
      [.416,.046,.047,gold],[.437,.044,.045,ivory]])
    const sleeve=part([[-.085,0,0,blue],[-.061,.065,.064,blue],[0,.091,.093,blue],
      [.094,.086,.089,blue],[.126,.09,.088,cobalt],[.138,.089,.089,blue],
      [.154,.09,.091,blue],[.156,.091,.091,ivory],[.165,.091,.091,ivory],
      [.166,.091,.091,gold],[.191,.092,.093,gold],[.192,.092,.093,cobalt],
      [.206,.092,.093,cobalt],[.209,.061,.065,skin],[.265,.052,.056,skin],
      [.312,.047,.052,skin],[.346,0,0,skin]])
    const arm=part([[-.041,0,0,skin],[-.027,.042,.044,skin],[.016,.053,.055,skin],
      [.062,.057,.058,skin],[.161,.047,.048,skin],[.221,.037,.039,skin],
      [.223,.043,.043,ink],[.246,.044,.044,ink],[.25,.044,.044,gold],
      [.261,.044,.044,gold],[.265,.042,.042,navy],[.308,.043,.045,navy]])
    sides.push({s,shoe:sneaker(body,cloth),hand:glove(body,cloth,s),thigh,shin,sleeve,arm})
  }

  let tail
  if(kit){
    // Change the stitched mesh colours once, leaving the same articulated rig.
    const dyes=[[blue,0xf7005c],[cobalt,0x99023d],[gold,ivory],[0xd99254,0xe90568],
      ...[0xde370f,0xff5523,0xff5210,0xfe4c15,0xff7020,0xf83c14].map(c=>[c,0x25ebe5])]
      .map(pair=>pair.map(c=>new T.Color(c)))
    const tint=new T.Color()
    root.traverse(mesh=>{
      if(!mesh.isMesh)return
      const rgb=mesh.geometry.attributes.color
      for(let i=0;i<rgb.count;i++){
        tint.fromBufferAttribute(rgb,i)
        for(const [a,b] of dyes){
          const f=tint.b/a.b
          if(f>.78&&f<1.22&&Math.abs(tint.r-a.r*f)+Math.abs(tint.g-a.g*f)<.004){
            rgb.setXYZ(i,b.r*f,b.g*f,b.b*f)
            break
          }
        }
      }
    })
    tail=new T.Group()
    tail.position.set(0,-.018,.114)
    head.add(tail)
    const hair=build(tail,cloth)
    hair.oval(0,0,.042,.048,.046,.03,0xeb1163)
    for(let i=-2;i<=2;i++){
      hair.oval(i*.024,-.05,.196,.042,.053,.168,i%2?0x260f28:0x441837,.32,i*.12)
      hair.oval(i*.031,-.114,.39,.033,.026,.134,0x32102b,.09,i*.08)
    }
    hair.finish()
  }

  const project=new T.Matrix4(),deckRotation=new T.Quaternion(),ankle=vec(),hip=vec(),shoulder=vec(),wrist=vec(),center=vec(),headPos=vec()
  function pose(lean=0,slide=0,tuck=0,time=0,crash=0,flight=0,flip=0,cheer=0){
    const spring=Math.sin(Math.PI*flight)
    const side=lean<0||Object.is(lean,-0)?-1:1, tumble=crash*crash*(3-2*crash)
    const drop=Math.sin(Math.PI*tumble)
    lean*=1-tumble;slide*=1-tumble
    const turn=lean*(1-slide)+side*slide
    const sway=Math.sin(time*3.3)*(1-tumble),load=Math.abs(turn)
    const duck=tuck*(1-slide)*(1-tumble)
    const h=.823-.144*duck-.074*load-.292*slide+.009*sway-.12*spring+.15*cheer
    const pitch=.538+.531*duck+.124*load-.19*slide-.48*cheer
    const roll=-turn*(.465+.468*slide)-.05*side*tumble
    const yaw=(-.305+.137*duck+.12*turn)*(1-tumble)
    center.set(-.047+.205*turn+.179*side*slide,h,.102-.139*duck-.097*slide)
    board.rotation.set(0,-.169*lean-.876*side*slide,.052*lean,'YXZ')
    deckRotation.copy(board.quaternion)
    board.rotation.y+=side*crash*3
    board.position.set(-side*tumble*1.44,.007*Math.abs(lean)+.19*drop,-.7*tumble)
    if(flight){
      // Spin around the deck surface, not the wheel contact point.
      const pivot=vec(0,.11,0)
      board.rotation.z+=2*Math.PI*flip*smoothSpin(flight)
      board.rotation.x+=.32*Math.sin(flight*2*Math.PI)
      board.position.y+=.11
      board.position.sub(pivot.applyQuaternion(board.quaternion))
    }
    hips.position.copy(center)
    hips.rotation.set(-.2,(-.885+.385*slide)*(1-tumble),roll*.32,'ZXY')
    jerseyMesh.position.copy(center)
    jerseyMesh.rotation.set(-pitch,yaw,roll,'ZXY')
    const q=jerseyMesh.quaternion
    neck.position.set(0,.521,-.026).applyQuaternion(q).add(center)
    headPos.set(0,.644,-.084).applyQuaternion(q).add(center)
    headPos.x+=.09*side*tumble
    align(neck,neck.position,headPos,.133)
    head.position.copy(headPos)
    head.position.y+=.019
    head.rotation.set(-.114-.144*duck,-.093-.435*lean,roll*.43,'ZXY')
    if(tail)tail.rotation.set(-.27+.13*Math.sin(time*13),-.8*lean+.21*Math.sin(time*7),0)
    for(const {s,shoe,hand,thigh,shin,sleeve,arm} of sides){
      ankle.set(-.043,.207,.259*s).applyQuaternion(deckRotation)
      ankle.y+=.007*Math.abs(lean)+spring*(.25-s*.035)
      ankle.x+=(s*.069-.008)*tumble
      ankle.z+=(.172-.12*s)*tumble
      shoe.position.copy(ankle)
      shoe.rotation.set(.52*tumble,(s>0?-1.39:-.57)*(1-tumble),.22*s*tumble,'YXZ')
      shoe.quaternion.premultiply(deckRotation)
      hip.set(s*.091,.004,0).applyQuaternion(hips.quaternion).add(center)
      solve(hip,ankle,thigh,shin,.432,
        mix(mix(s>0?.99:.25,.22*side,slide),.115*side,tumble),.08*slide,s>0?-.54-.46*slide:-1)

      shoulder.set(s*(.201-.038*tumble),.473,-.012).applyQuaternion(q).add(center)
      const inside=Math.max(0,s*turn)
      // Arms float wide in a carve and fold back over the hips in a tuck.
      wrist.set(shoulder.x+s*(.188+.249*load),
        shoulder.y-.51+.317*load-.18*inside,shoulder.z+.17+.24*load)
      wrist.x=mix(wrist.x,center.x+s*.077,duck)
      wrist.y=mix(wrist.y,h+.259+.028*s,duck)
      wrist.z=mix(wrist.z,center.z+.15,duck)
      const press=s===side?slide:0
      const reach=slide-press
      wrist.x=mix(wrist.x,shoulder.x+s*(press ? .34 : .519),slide)
      wrist.y=mix(wrist.y,.049,press)
      wrist.y=mix(wrist.y,shoulder.y+.16,reach)
      wrist.z=mix(wrist.z,shoulder.z+(press ? .066 : .281),slide)
      wrist.x=mix(wrist.x,center.x+s*.128,tumble)
      wrist.y=mix(wrist.y,h+.41+.14*s*side,tumble)
      wrist.z=mix(wrist.z,center.z-.692,tumble)
      if(spring||cheer){
        wrist.x=mix(wrist.x,shoulder.x+s*(cheer ? .29 : .54),spring+cheer)
        wrist.y=mix(wrist.y,shoulder.y+(cheer ? .54 : .12),spring+cheer)
        wrist.z=mix(wrist.z,shoulder.z+.025,spring+cheer)
      }
      // Reserve a little elbow flexion at full reach, even in a transition.
      const span=shoulder.distanceTo(wrist)
      if(span>.618)wrist.lerp(shoulder,1-.618/span)
      solve(shoulder,wrist,sleeve,arm,.31,s*(.42+duck)*(1-tumble),.12+.41*duck,1-.97*press)
      hand.position.copy(wrist)
      hand.rotation.set(-.77*(1-slide)*(1-duck),-s*(.63+.48*slide-1.35*duck),-.39*s*(1-slide))
    }
    // Rotate around the pelvis during a wipeout. The deck skids clear.
    body.rotation.set(-Math.PI*2*tumble,side*(drop*1.1-.05*tumble),-side*1.448*tumble,'ZXY')
    body.position.copy(center).applyQuaternion(body.quaternion).negate().add(center)
    body.position.x+=side*tumble*.46
    body.position.y+=(.31-h)*tumble+.316*drop
    if(crash>0){
      // Project the articulated silhouette onto the road normal and let the
      // lowest point touch down. This work only runs during the tumble.
      let floor=Infinity
      body.updateMatrix()
      for(const mesh of body.children){
        mesh.updateMatrix()
        const m=project.multiplyMatrices(body.matrix,mesh.matrix).elements
        const p=mesh.geometry.attributes.position.array
        for(let i=0;i<p.length;i+=3){
          floor=Math.min(floor,p[i]*m[1]+p[i+1]*m[5]+p[i+2]*m[9]+m[13])
        }
      }
      body.position.y-=mix(Math.min(0,floor),floor,tumble)
    }
  }
  pose()
  return {root,board,pose}
}
