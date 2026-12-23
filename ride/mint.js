import * as T from '../assets/vendor/three.module.min.js'

// Raised rim, dark stamp and reeded edge stay readable even in street shadows.
function stamp(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const c=canvas.getContext('2d')
  c.translate(128,128)
  function disc(r,fill){
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=fill;c.fill()
  }
  const sheen=c.createLinearGradient(-60,-100,60,100)
  sheen.addColorStop(0,'#fff6af');sheen.addColorStop(.55,'#ffcd0d');sheen.addColorStop(1,'#f49502')
  disc(129,'#743405');disc(124,sheen);disc(104,'#af5103');disc(98,sheen)
  for(let i=0;i<40;i++){
    c.rotate(Math.PI/20)
    c.fillStyle='#fffa96';c.fillRect(-3,108,6,10)
  }
  c.textAlign='center';c.font='1000 162px sans-serif'
  c.fillStyle='#fff792';c.fillText('$',0,62)
  c.fillStyle='#572913';c.fillText('$',0,56)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  return map
}

export function mint(scene){
  const max=128,pose=new T.Object3D()
  const part=(geometry,options)=>{
    const mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(options),max)
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh)
    return mesh
  }
  const face=part(new T.CircleGeometry(.68,40).translate(0,0,.09),{map:stamp()})
  const rim=part(new T.CylinderGeometry(.68,.68,.18,40,1,true).rotateX(Math.PI/2),{color:0xd57a03})
  const shade=part(new T.CircleGeometry(.73,24).rotateX(-Math.PI/2),{color:0x281701,transparent:true,opacity:.42})
  return (r,coins,t,reduced)=>{
    let count=0
    for(const {x,z,taken} of coins){
      const u=x-r.x,v=z-r.z
      if(taken||u*u+v*v>140*140||count===max)continue
      const wave=reduced?0:Math.sin(t*3+x)
      pose.position.set(x,1.34+wave*.09,z)
      pose.rotation.y=Math.atan2(-u,-v)+(reduced?0:.52*Math.sin(t*2+z))
      pose.updateMatrix()
      face.setMatrixAt(count,pose.matrix);rim.setMatrixAt(count,pose.matrix)
      pose.position.y=.096
      pose.updateMatrix();shade.setMatrixAt(count++,pose.matrix)
    }
    for(const mesh of [face,rim,shade]){
      mesh.count=count;mesh.instanceMatrix.needsUpdate=true
    }
  }
}
