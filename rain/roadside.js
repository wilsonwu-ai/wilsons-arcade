import * as T from '../assets/vendor/three.module.min.js'
import {batch} from './scenery.js'

function print(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h
  draw(c.getContext('2d'))
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return new T.MeshBasicMaterial({map,side:T.DoubleSide})
}
export function roadside(scene,track){
  const post=batch(scene,new T.BoxGeometry()),v=new T.Vector3()
  const point=(s,x,y)=>{track.at(s,x,v);v.y+=y;return v}
  function block(s,x,y,w,h,d,color){
    post.put(point(s,x,y),w,h,d,color,track.heading(s),-Math.atan(track.grade(s)))
  }
  for(let s=5;s<track.length+60;s+=15){
    for(const side of [-1,1]){
      const x=side*6
      block(s,x,.42,.12,1.17,.14,0xf8f7ee)
      block(s,x,.82,.13,.22,.15,0x182441)
      block(s,x,.83,.14,.077,.16,side===1?0xff4a16:0xffca21)
    }
  }
  const panel=new T.PlaneGeometry(1.06,1.28)
  const markers=[1,-1].map(side=>print(128,160,g=>{
    g.fillStyle='#ffcd29';g.fillRect(0,0,128,160)
    g.translate(64,80);g.scale(side,1)
    g.strokeStyle='#101737';g.lineWidth=28
    g.beginPath();g.moveTo(-33,-72);g.lineTo(30,0);g.lineTo(-33,72);g.stroke()
  }))
  for(const b of track.bends){
    const side=Math.sign(b.delta)
    for(let s=b.s-5;s<b.end;s+=19){
      const x=-side*6.4
      block(s,x,.87,.1,2.3,.1,0x515877)
      const board=new T.Mesh(panel,markers[side>0?0:1])
      board.position.copy(point(s,x,1.64))
      board.rotation.y=-track.heading(s)+side*.12
      board.translateZ(.19)
      scene.add(board)
    }
    // The guard rail follows the outside of the turn.
    for(let s=b.s;s<=b.end;s+=3){
      const x=-side*5.84
      block(s,x,.36,.1,.89,.1,0x4d5d6e)
      block(s,x,.68,.12,.21,3.48,0xc5d0d5)
      block(s,x,.74,.151,.035,3.49,0xf3f7f4)
    }
  }
  // Ski gondolas over the high pass.
  const cable=[]
  for(let s=275;s<track.length;s+=570){
    const a=track.heading(s)
    for(const side of [-1,1]){
      block(s,side*15,8,1.1,30,1.1,0x364866)
      block(s,side*15,22,5,.68,1,0x163351)
    }
    for(let i=-15;i<15;i++){
      for(const x of [i,i+1]){
        const p=point(s,x,20+.009*x*x)
        cable.push(p.x,p.y,p.z)
      }
    }
    for(const x of [-9,3,12]){
      const y=20+.009*x*x
      block(s,x,y-1,.13,2,.15,0x222c41)
      block(s,x,y-2.9,2.54,2.16,2,0xee164d)
      block(s,x,y-2.75,2.58,1.15,2.05,0x263958)
      block(s,x,y-2.75,.11,1.16,2.07,0xef5074)
      block(s,x,y-1.82,2.68,.18,2.14,0xf7ebe4)
    }
  }
  const wires=new T.BufferGeometry()
  wires.setAttribute('position',new T.Float32BufferAttribute(cable,3))
  scene.add(new T.LineSegments(wires,new T.LineBasicMaterial({color:0x111729})))
  const finish=print(1024,128,g=>{
    g.fillStyle='#0b1537';g.fillRect(0,0,1024,128)
    g.fillStyle='#fff'
    for(let i=0;i<32;i++)for(let j=0;j<4;j++)if((i+j)%2&&(i<9||i>22))g.fillRect(i*32,j*32,32,32)
    g.font='italic 900 98px sans-serif';g.textAlign='center'
    g.fillText('FINISH',512,100)
  })
  const line=new T.Mesh(new T.PlaneGeometry(12,1.5),finish)
  line.position.copy(point(track.length,0,4.8))
  line.rotation.y=-track.heading(track.length);scene.add(line)
  for(const side of [-1,1]){
    block(track.length,side*5.95,2.48,.31,6.3,.32,0xf30467)
    block(track.length,side*5.95,4.8,.41,1.72,.45,0x09132e)
  }
  post.finish()
}

export function traffic(scene,track){
  const box=new T.BoxGeometry(),parts=new T.MeshPhongMaterial({shininess:65})
  const tire=new T.CylinderGeometry(1,1,1,16).rotateZ(Math.PI/2)
  const cars=track.traffic.map((car,i)=>{
    const root=new T.Group(),trim=batch(root,box,parts),wheels=batch(root,tire,parts)
    const paint=[0xf65737,0xfaf2da,0x2c80c3,0xfcb50c,0x9eb1cc][i%5]
    const add=(x,y,z,w,h,d,c,pitch=0)=>trim.put({x,y,z},w,h,d,c,0,pitch)
    add(0,.56,0,1.82,.54,4.1,paint)
    add(0,.84,.04,1.79,.12,3.91,paint)
    add(0,1.11,.25,1.63,.59,2.49,0x142c47)
    add(0,1.155,-1.19,1.63,.74,.15,0x32546e,.76)
    add(0,1.151,1.605,1.66,.7,.15,0x224262,.35)
    add(0,1.45,.24,1.74,.09,2.58,paint)
    add(0,1.47,1.52,1.76,.07,.28,paint)
    add(0,.34,2.04,1.85,.184,.13,0x242334)
    add(0,.61,2.067,.49,.208,.035,0xfff4c9)
    add(0,.65,2.091,.28,.03,.012,0x344363)
    add(0,.94,1.81,1.65,.2,.19,paint)
    for(const side of [-1,1]){
      add(side*.658,.726,2.07,.47,.19,.07,0x76052b)
      add(side*.658,.75,2.11,.41,.062,.02,0xff1424)
      add(side*.814,1.13,.33,.061,.66,.12,0x152334)
      add(side*.812,1.14,1.55,.11,.69,.12,paint,.35)
      add(side*.92,1,-.89,.24,.104,.19,paint)
      for(const z of [-1.29,1.27]){
        wheels.put({x:.844*side,y:.32,z},.218,.325,.325,0x111321)
        wheels.put({x:.862*side,y:.32,z},.229,.195,.195,0xbac3d1)
      }
    }
    trim.finish();wheels.finish()
    scene.add(root)
    return root
  })
  return (time,distance,results)=>{
    cars.forEach((obj,i)=>{
      const car=track.traffic[i],s=car.s+car.speed*time
      obj.visible=!results&&s>distance-18&&s<distance+265&&s<track.length+60
      if(!obj.visible)return
      track.at(s,car.x,obj.position)
      obj.rotation.set(-Math.atan(track.grade(s)),-track.heading(s),0,'YXZ')
    })
  }
}
