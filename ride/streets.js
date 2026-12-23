// Local metres. Positive x is east, positive z south, heading is clockwise from north.
export const starts=[
  ['Flatiron',889,920,.51],
  ['Times Square',1220,-887,.5],
  ['Central Park',2264,-1683,.2],
  ['Wall Street',-901,4763,2.26],
  ['Harlem',4286,-6404,.51],
  ['Union Square',846,1624,.5],
  ['Hudson River',-1037,3439,.16]
]
export const drops=[
  {x:1033,z:658,site:'NoMad',crew:'IBEW Local 3',item:'Wire spools'},
  {x:1302,z:173,site:'Empire State',crew:'Ironworkers Local 40',item:'Steel plans'},
  {x:1032,z:23,site:'Herald Square',crew:'TWU Local 100',item:'Transit radios'},
  {x:1340,z:-539,site:'Bryant Park',crew:'SMART Local 28',item:'Duct fittings'},
  {x:1220,z:-887,site:'Times Square',crew:'Roofers Local 8',item:'Roof samples'}
]
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const bearing=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
export const delta=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
export const metres=m=>m<1000?Math.round(m)+' m':(m/1000).toFixed(2)+' km'

export function project(p,road){
  const {a,dx,dz,length}=road
  const along=clamp((p.x-a.x)*dx+(p.z-a.z)*dz,0,length)
  const x=a.x+dx*along,z=a.z+dz*along
  return {x,z,along,road,d:Math.hypot(x-p.x,z-p.z)}
}

export function network(data){
  const nodes=new Map(),grid=new Map(),cell=64
  function node(x,z){
    const k=x+','+z
    if(!nodes.has(k))nodes.set(k,{x,z,links:[]})
    return nodes.get(k)
  }
  const roads=data.roads.map(([x,z,u,v,w,name],i)=>{
    const a=node(x,z),b=node(u,v),length=distance(a,b)
    const road={a,b,length,w,name,dx:(u-x)/length,dz:(v-z)/length,i}
    a.links.push(road);b.links.push(road)
    for(let j=Math.floor((Math.min(x,u)-24)/cell);j<=Math.floor((Math.max(x,u)+24)/cell);j++){
      for(let k=Math.floor((Math.min(z,v)-24)/cell);k<=Math.floor((Math.max(z,v)+24)/cell);k++){
        const id=j+','+k
        if(!grid.has(id))grid.set(id,[])
        grid.get(id).push(road)
      }
    }
    return road
  })
  function nearest(p,global=false,ride=false){
    const list=global?roads:grid.get(Math.floor(p.x/cell)+','+Math.floor(p.z/cell))||[]
    let best=null,clearance=Infinity
    for(const road of list){
      const s=project(p,road)
      // A narrower cross street must never push a rider off the avenue.
      const outside=ride?Math.max(0,s.d-road.w/2-.65):0
      if(outside<clearance||(outside===clearance&&s.d<best.d)){
        best=s;clearance=outside
      }
    }
    return best
  }
  return {roads,nodes,nearest}
}

// Solve once per stop, looking backwards. Every wrong turn gets a new route for free.
export function directions(map,stop){
  const end=map.nodes.get(stop.x+','+stop.z)
  const cost=new Map([[end,0]]),next=new Map(),pending=new Set([end])
  while(pending.size){
    let a,min=Infinity
    for(const n of pending)if(cost.get(n)<min){min=cost.get(n);a=n}
    pending.delete(a)
    for(const road of a.links){
      const b=a===road.a?road.b:road.a
      const d=min+road.length
      if(d<(cost.get(b)??Infinity)){
        cost.set(b,d);next.set(b,a);pending.add(b)
      }
    }
  }
  return snap=>{
    const {a,b,length}=snap.road
    const da=cost.get(a)+snap.along,db=cost.get(b)+length-snap.along
    const points=[snap]
    for(let p=da<db?a:b;p;p=next.get(p))points.push(p)
    return {points,remaining:Math.min(da,db)}
  }
}

export function spawn(map,[,x,z,yaw]){
  const snap=map.nearest({x,z},true)
  return {x:snap.x,z:snap.z,yaw,snap,speed:0,steer:0,mileage:0,crank:0}
}

// Aim along the curb and a little inward. At a street end, take the
// straightest connected exit or turn back if the street actually ends.
function escapeHeading(r,snap){
  const {road,along}=snap
  const forward=Math.cos(bearing(road.a,road.b)-r.yaw)>=0
  const end=forward?road.b:road.a
  let target=end
  if((forward?road.length-along:along)<2){
    let best=-Infinity
    for(const link of end.links){
      const to=link.a===end?link.b:link.a
      const score=Math.cos(bearing(end,to)-r.yaw)-(link===road?3:0)
      if(score>best){best=score;target=to}
    }
  }
  const direction=bearing(snap,target)
  return bearing(r,{x:snap.x+12*Math.sin(direction),z:snap.z-12*Math.cos(direction)})
}

// Steering works at a standstill. With the bars released, follow gentle bends,
// preserving the rider's choice of direction at junctions.
export function step(map,rider,keys,dt){
  const r=rider,road=r.snap.road
  const turn=Number(!!keys.right)-Number(!!keys.left)
  r.steer+=(turn-r.steer)*(1-Math.exp(-dt*13))
  const effort=keys.brake?-12:keys.pedal?5.5:0
  r.speed=clamp(r.speed+(effort-.8-.026*r.speed**2)*dt,0,14)
  r.yaw+=r.steer*dt*(2.35-.047*r.speed)
  if(turn||keys.brake)r.recover=null
  if(r.recover!=null){
    const offset=delta(r.recover-r.yaw)
    r.yaw+=clamp(offset,-dt*3,dt*3)
    if(Math.abs(offset)<.03)r.recover=null
  }else if(!turn&&r.speed>0){
    const diff=delta(bearing(road.a,road.b)-r.yaw)
    const offset=Math.atan2(Math.sin(2*diff),Math.cos(2*diff))*.5
    if(Math.abs(offset)<.29)r.yaw+=offset*Math.min(1,dt*6)
  }
  const ds=r.speed*dt
  const p={x:r.x+Math.sin(r.yaw)*ds,z:r.z-Math.cos(r.yaw)*ds}
  let snap=map.nearest(p,false,true)
  const radius=snap.road.w/2+.65
  if(snap.d>radius){
    const scale=radius/snap.d
    p.x=snap.x+(p.x-snap.x)*scale;p.z=snap.z+(p.z-snap.z)*scale
    snap=project(p,snap.road)
    if(!turn&&!keys.brake&&ds>0&&r.recover==null)r.recover=escapeHeading(r,snap)
  }
  const moved=distance(r,p)
  r.mileage+=moved
  if(keys.pedal&&!keys.brake)r.crank+=moved*1.04
  r.x=p.x;r.z=p.z;r.snap=snap
}
