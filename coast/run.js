// Distances are metres along the road. Positive headings and offsets turn right.
export const LENGTH=1600, EDGE=5.5, MPH=2.236936
export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
export const smooth=t=>t*t*(3-2*t)
const headings=[
  [-80,-.22],[0,-.22],[82,.32],[144,.32],[225,-.52],[278,-.52],
  [370,.54],[453,.54],[533,-.56],[640,-.56],[722,.45],[813,.45],
  [886,-.65],[984,-.65],[1070,.61],[1150,.61],[1250,-.35],[1310,-.35],
  [1405,.5],[1452,.5],[1540,-.29],[1740,-.29]
]
export const turns=headings.flatMap(([s,yaw],i)=>{
  const next=headings[i+1]
  if(!next||next[1]===yaw)return []
  const [end,finish]=next,delta=finish-yaw
  const limit=Math.round(MPH*Math.sqrt(7.4*(end-s)/Math.abs(delta)))
  return [{s,end,delta,limit,yaw}]
})
export function heading(s){
  for(const turn of turns){
    if(s>=turn.s&&s<turn.end){
      return turn.yaw+turn.delta*smooth((s-turn.s)/(turn.end-turn.s))
    }
  }
  for(let i=headings.length-1;i>=0;i--)if(s>=headings[i][0])return headings[i][1]
  return headings[0][1]
}
export const grade=s=>.099+.026*Math.sin(s/66)+.024*Math.cos(s/31)
export const gates=[ [66,2.1],[186,-2.3],[319,2.4],[425,.9],[498,-2.4],[608,-2],
  [687,2.4],[779,1.7],[851,-2.4],[950,-1.3],[1028,2.5],[1115,-.8],
  [1202,-2.3],[1281,-1.7],[1358,2.4],[1501,-2.4],[1564,1.7] ]
export const width=1.72
export const warning=run=>turns.find(t=>t.end>run.s&&t.s-run.s<=Math.max(65,run.speed*3.6)&&t.limit<=64)
export function newRun(){
  return {s:0,x:.3,vx:0,speed:15.8,peak:15.8,elapsed:0,sliding:0,lean:0,tuck:0,
    gate:0,hits:0,chain:0,bucks:0,slideScore:0,score:0,crash:'',finished:false}
}
// The trucks follow the centreline. Steering chooses a line across the bend.
// Enter too quickly and the sideways load pushes the board off that line.
export function step(r,steer,brake,tuck,dt){
  if(r.crash||r.finished)return
  r.elapsed+=dt
  r.tuck+=((tuck&&!brake?1:0)-r.tuck)*dt*7
  r.sliding+=((brake?1:0)-r.sliding)*dt*9
  const accel=1.5+grade(r.s)*11+.95*r.tuck-r.speed**2*.0031-10.6*r.sliding
  r.speed=clamp(r.speed+accel*dt,9,35)
  r.peak=Math.max(r.peak,r.speed)
  const t=turns.find(b=>b.s<=r.s&&r.s<b.end)
  let load=0,slip=0
  if(t){
    const f=(r.s-t.s)/(t.end-t.s)
    load=Math.sign(t.delta)*4*f*(1-f)
    slip=load*Math.max(0,r.speed*MPH-t.limit)*.64
  }
  r.vx+=(steer*5.7-slip-r.vx)*Math.min(1,dt*6)
  r.x+=r.vx*dt
  r.lean+=(clamp(load*.73+steer*.69,-1,1)-r.lean)*dt*6.4
  r.s=Math.min(LENGTH,r.s+r.speed*dt)
  if(Math.abs(r.x)>EDGE){
    r.crash=Math.abs(slip)>1?'Slide earlier to slow down for the bend.':'Stay inside the white lines.'
    return
  }
  if(r.sliding>.5&&r.speed>13&&Math.abs(load)>.25){
    const points=r.speed*dt*2.5
    r.slideScore+=points
    r.score+=points
  }
  if(r.gate<gates.length&&r.s>=gates[r.gate][0]){
    const hit=Math.abs(r.x-gates[r.gate++][1])<=width
    if(hit){
      ++r.hits
      r.bucks+=Math.min(++r.chain,5)
      r.score+=100*Math.min(5,r.chain)
    }else r.chain=0
  }
  if(r.s===LENGTH){
    r.finished=true
    r.score+=Math.max(0,Math.round(120-r.elapsed)*20)
    r.bucks+=5
  }
}
