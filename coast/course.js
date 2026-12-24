import * as T from '../assets/vendor/three.module.min.js'
import {heading,gates,turns,width,LENGTH} from './run.js'
import {road,ground} from './route.js'

function decal(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h
  paint(c.getContext('2d'))
  const map=new T.CanvasTexture(c)
  map.anisotropy=4;map.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({map,side:T.DoubleSide})
}
function checks(ctx,x,y,size,w,h){
  for(let i=0;i<w;i++)for(let j=0;j<h;j++){
    ctx.fillStyle=(i+j)%2?'#191f33':'#fffbe8'
    ctx.fillRect(x+i*size,y+j*size,size,size)
  }
}
export function course(scene){
  const box=new T.BoxGeometry(),parts=[],rig=new T.Object3D()
  function block(p,w,h,d,yaw,hex){
    rig.position.copy(p);rig.rotation.set(0,-yaw,0)
    rig.scale.set(w,h,d)
    rig.updateMatrix()
    parts.push([rig.matrix.clone(),hex])
  }
  const signs=[1,-1].map(side=>decal(128,160,g=>{
    g.fillStyle='#f9b121';g.fillRect(0,0,128,160)
    g.translate(64,80);g.scale(side,1)
    g.strokeStyle='#1e2128';g.lineWidth=32
    g.beginPath();g.moveTo(-30,-70);g.lineTo(33,0);g.lineTo(-30,70);g.stroke()
  }))
  const board=new T.PlaneGeometry(.9,1.12),up=new T.Vector3(0,1,0)
  for(const turn of turns){
    const side=Math.sign(turn.delta)
    for(let s=turn.s+6;s<turn.end;s+=21){
      const p=ground(s,-side*6.38)
      block(p.clone().addScaledVector(up,.86),.093,1.98,.085,heading(s),0x78634e)
      const sign=new T.Mesh(board,signs[side>0?0:1])
      sign.position.copy(p).addScaledVector(up,1.63)
      sign.rotation.y=-heading(s)+side*.12
      sign.translateZ(.09)
      scene.add(sign)
    }
  }
  const wires=[],last=[]
  for(let s=8;s<LENGTH+60;s+=52){
    const p=ground(s,7.72),a=heading(s)
    block(p.clone().addScaledVector(up,4.1),.204,9.6,.204,a,0x694635)
    block(p.clone().addScaledVector(up,8.2),3.52,.17,.16,a,0x654337)
    for(let j=0;j<3;j++){
      const q=p.clone().addScaledVector(up,8.43)
      q.x+=(j-1)*1.46*Math.cos(a);q.z+=(j-1)*1.46*Math.sin(a)
      block(q,.12,.33,.12,a,0x252832)
      if(last[j]){
        for(let k=0;k<12;k++)for(const t of [k/12,(k+1)/12]){
          const v=q.clone().lerp(last[j],t)
          wires.push(v.x,v.y-3.4*t*(1-t),v.z)
        }
      }
      last[j]=q
    }
  }
  const wireGeo=new T.BufferGeometry()
  wireGeo.setAttribute('position',new T.Float32BufferAttribute(wires,3))
  scene.add(new T.LineSegments(wireGeo,new T.LineBasicMaterial({color:0x211f25,transparent:true,opacity:.63})))
  for(let s=11;s<LENGTH;s+=16){
    const p=ground(s,-6.09)
    block(p.clone().addScaledVector(up,.41),.13,.98,.1,heading(s),0xf6ebd1)
    block(p.clone().addScaledVector(up,.73),.139,.235,.117,heading(s),0x3d3231)
    block(p.clone().addScaledVector(up,.76),.144,.089,.119,heading(s),0xffbf37)
  }
  const banner=decal(128,512,g=>{
    g.fillStyle='#ff7115';g.fillRect(0,0,128,512)
    g.fillStyle='#ffdb58';g.fillRect(0,0,14,512)
    checks(g,0,0,32,4,3)
    g.translate(64,291);g.rotate(-Math.PI/2)
    g.fillStyle='#141c35';g.font='italic 900 84px sans-serif';g.textAlign='center';g.textBaseline='middle'
    g.fillText('WU / 8',0,5)
  })
  const flag=new T.PlaneGeometry(.47,1.94)
  for(const [s,x] of gates){
    const a=heading(s)
    for(const side of [-1,1]){
      const pos=road(s,x+side*width)
      block(pos.clone().addScaledVector(up,1.18),.055,2.36,.055,a,0x1c273c)
      const cloth=new T.Mesh(flag,banner)
      cloth.rotation.y=-a
      cloth.position.copy(road(s,x+side*(width+.24))).addScaledVector(up,1.39)
      cloth.castShadow=true
      scene.add(cloth)
    }
  }
  const finish=decal(1024,128,g=>{
    checks(g,0,0,32,32,4);g.fillStyle='#101d38';g.fillRect(285,0,454,128)
    g.fillStyle='white';g.font='italic 900 97px sans-serif';g.textAlign='center'
    g.fillText('FINISH',512,98)
  })
  const end=new T.Mesh(new T.PlaneGeometry(12,1.5),finish)
  end.position.copy(road(LENGTH)).addScaledVector(up,4.3)
  end.rotation.y=-heading(LENGTH)
  scene.add(end)
  for(const side of [-1,1])block(road(LENGTH,side*5.92).addScaledVector(up,2.45),.17,5.3,.17,heading(LENGTH),0x111924)
  const blocks=new T.InstancedMesh(box,new T.MeshLambertMaterial(),parts.length)
  parts.forEach(([matrix,hex],i)=>{
    blocks.setMatrixAt(i,matrix)
    blocks.setColorAt(i,new T.Color(hex))
  })
  blocks.castShadow=blocks.receiveShadow=true
  scene.add(blocks)
}
