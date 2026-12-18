import {$,icon,panel,closePanel,sound,get,save} from './shared.js'
import {kits,drawKit,setVisitors} from './kits.js'

const teams=['Bolts','Rivets']
const visitingTrades=['Electrical workers','Sheet metal workers','Structural ironworkers','MTA bus and subway crews']
const trades=['Electrical workers','Sheet metal workers','Structural ironworkers','Toronto civic workers',
  'Sheet Metal Workers & Roofers','TTC operators and maintenance crews','Sheet metal and HVAC production','Structural ironworkers']

function shirt(id,back=false,size=172){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  canvas.setAttribute('aria-hidden','true')
  const c=canvas.getContext('2d')
  c.scale(size/400,size/400)
  drawKit(c,id,back)
  return canvas
}

export function setupKits(){
  setVisitors(get('cup.visitors')==='true')
  const b=$('#kits')
  const swatches=document.createElement('i')
  swatches.className='samples'
  swatches.append(shirt(0),shirt(4,true))
  b.querySelector('svg').replaceWith(swatches)
  b.onclick=()=>locker(closePanel)
}

export function locker(back){
  panel('Union kits',`
    <div class="locker">
      <div class="kit-stage">
        <button class="kit-prev" aria-label="Previous kit">${icon('back')}</button>
        <button class="kit-model" aria-label="Turn jersey over"></button>
        <button class="kit-next" aria-label="Next kit">${icon('back')}</button>
        <div class="kit-side" role="group" aria-label="View">
          <button>Front</button><button>Back</button>
        </div>
      </div>
      <div class="kit-info">
        <div class="kit-detail" aria-live="polite">
          <div class="kit-player"></div><h3></h3><div class="kit-trade"></div>
          <div class="kit-credit"></div>
        </div>
        <div class="kit-lineup">
          <div class="kit-options" role="group" aria-label="Bolts uniforms">
            <strong>Bolts</strong>
            <button>Home</button><button>New York</button>
          </div>
        </div>
      </div>
    </div>`,back)
  const model=$('.kit-model'),lineup=$('.kit-lineup')
  const sides=[...document.querySelectorAll('.kit-side button')]
  const choices=[]
  let selected=4,reverse=false
  for(const [i,team] of teams.entries()){
    const row=document.createElement('div')
    row.className='kit-team'
    if(i){
      const title=document.createElement('strong')
      title.textContent=team
      row.append(title)
    }
    for(let j=0;j<4;j++){
      const id=i*4+j,kit=kits[id]
      const pick=document.createElement('button')
      const name=document.createElement('span')
      name.textContent=kit.player==='GK'?'Keeper':kit.player
      pick.append(name)
      pick.onclick=()=>select(id)
      row.append(pick)
      choices.push(pick)
    }
    lineup.append(row)
  }

  const options=[...document.querySelectorAll('.kit-options button')]
  function lineupArt(){
    const active=kits[0].visiting?1:0
    options.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===active)))
    choices.forEach((pick,id)=>{
      const kit=kits[id]
      pick.title=kit.player+' · '+kit.name
      pick.setAttribute('aria-label',pick.title)
      pick.replaceChildren(shirt(id),pick.lastElementChild)
    })
  }
  options.forEach((b,i)=>b.onclick=()=>{
    if(b.getAttribute('aria-pressed')==='true')return
    setVisitors(i===1);save('cup.visitors',i===1)
    labels.length=0;lastId=lastOther=-1
    $('.samples').replaceChildren(shirt(0),shirt(4,true))
    lineupArt()
    select(selected%4)
  })
  lineupArt()

  function flip(side){
    reverse=side
    model.classList.toggle('reverse',side)
    model.setAttribute('aria-label',kits[selected].name+' • Show '+(reverse?'front':'back'))
    sides.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===+side)))
  }
  function select(id){
    selected=(id+kits.length)%kits.length
    const kit=kits[selected],parade=selected===4
    model.replaceChildren(shirt(selected,false,960),shirt(selected,true,960))
    flip(reverse)
    choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)))
    $('.kit-player').textContent=teams[selected>>2]+'   /   '+(kit.player==='GK'?'Keeper':kit.player)+' #'+kit.number
    $('.kit-detail h3').textContent=parade?'Local 30':kit.name
    $('.kit-trade').textContent=(kit.visiting?visitingTrades:trades)[selected]
    $('.kit-credit').textContent=parade?'Union Made Apparel · Toronto Labour Day 2026':
      (selected===6?'South Central Ontario':kit.city)+' · Unofficial arcade concept'
    $('.kit-stage').style.setProperty('--shirt',kit.colors[0])
    sound('tick')
  }
  sides.forEach((button,i)=>button.onclick=()=>flip(i===1))
  model.onclick=()=>flip(!reverse)
  $('.kit-prev').onclick=()=>select(selected-1)
  $('.kit-next').onclick=()=>select(selected+1)
  $('.locker').onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||!e.key.startsWith('Arrow'))return
    e.preventDefault()
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      select(selected+(e.key==='ArrowLeft'?-1:1))
      choices[selected].focus({preventScroll:true})
    }else flip(e.key==='ArrowDown')
  }
  select(selected)
  choices[selected].focus({preventScroll:true})
}

// Redraw only when control passes to another player.
const roster=$('.roster'),labels=[]
let lastId=-1,lastOther=-1
function label(id){
  if(labels[id])return labels[id]
  const kit=kits[id],row=document.createElement('div')
  const text=document.createElement('span')
  text.textContent=kit.player+' #'+kit.number
  const local=document.createElement('strong')
  local.textContent=id===4?'Local 30':kit.name
  text.append(local)
  row.append(shirt(id,false,108),text)
  row.dataset.team=String(id>>2)
  labels[id]=row
  return row
}
export function showRoster(active,team,local){
  const id=active[team],other=local?active[1-team]:-1
  if(id===lastId&&other===lastOther)return
  lastId=id;lastOther=other
  roster.replaceChildren(label(id))
  if(other>=0)roster.append(label(other))
}
