import {distance,starts} from './streets.js'

// Keep only the neighbourhood around Wilson active. Map jumps and pauses
// reuse the same collection so revisiting a block never pays twice in a ride.
export function buckTrail(map){
  const grid=new Map(),cell=100
  const key=(x,z)=>Math.floor(x/cell)+','+Math.floor(z/cell)
  function around(p,radius){
    const list=[]
    for(let x=p.x-radius;x<=p.x+radius+cell;x+=cell){
      for(let z=p.z-radius;z<=p.z+radius+cell;z+=cell){
        const group=grid.get(key(x,z))
        if(group)for(const coin of group)if(!coin.taken&&distance(coin,p)<=radius)list.push(coin)
      }
    }
    return list
  }
  function add(x,z){
    const id=key(x,z)
    if(!grid.has(id))grid.set(id,[])
    grid.get(id).push({x,z,taken:false})
  }
  for(const [,x,z,yaw] of starts){
    const s=map.nearest({x:x+15*Math.sin(yaw),z:z-15*Math.cos(yaw)})
    add(s.x,s.z)
  }
  for(const road of map.roads){
    const {a,dx,dz,length}=road
    if(length<30)continue
    const count=Math.max(1,Math.round(length/52))
    for(let i=0;i<count;i++){
      const s=(i+.5)*length/count,x=a.x+dx*s,z=a.z+dz*s
      if(!around({x,z},20).length)add(x,z)
    }
  }
  let nearby=[],center=null,picked=0
  return {
    get nearby(){return nearby},
    get picked(){return picked},
    reset(){
      for(const group of grid.values())for(const coin of group)coin.taken=false
      picked=0;center=null;nearby=[]
    },
    update(r,collect=true){
      if(!center||distance(center,r)>25){
        nearby=around(r,245);center={x:r.x,z:r.z}
      }
      if(!collect)return 0
      for(const coin of nearby){
        if(!coin.taken&&distance(coin,r)<4){
          coin.taken=true
          picked++
          return picked%5===0?6:1
        }
      }
      return 0
    }
  }
}
