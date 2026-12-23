import {$,get,save,sound,icon,toolbar,panel,closePanel} from '../src/shared.js'
import {unions} from './unions.js'
import {cities,shifts,assigned,matchesCrew} from './jobs.js'

const lights=['day','sunset','night']
const cityKeys=Object.keys(cities)
const preset=new URLSearchParams(location.search)
const city=cityKeys.includes(preset.get('city'))?preset.get('city'):get('tether.city','toronto')
const light=lights.includes(preset.get('light'))?preset.get('light'):get('tether.light','day')
const suit=Number(get('tether.suit','2'))
export const config={
  city:cityKeys.includes(city)?city:'toronto',
  light:lights.includes(light)?light:'day',
  suit:[0,1,2].includes(suit)?suit:2
}

const glyph=path=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round">'+path+'</svg>'
const hallIcon=glyph('<path d="M2 9 12 3l10 6H2Zm1 12h18M6 12v6m6-6v6m6-6v6"/>')
const tradeIcons=[
  glyph('<circle cx="12" cy="12" r="10"/><path d="M12 12q-7-9 1-7l-1 7q9-7 7 1l-7-1q7 9-1 7l1-7q-9 7-7-1Z"/>'),
  glyph('<path d="M3 4h18v3h-7v10h7v3H3v-3h7V7H3Z"/>'),
  glyph('<path d="m2 12 10-9 10 9M5 12v9h14v-9M9 21v-6h6v6"/>'),
  glyph('<rect x="4" y="3" width="16" height="16" rx="3"/><path d="M4 12h16M8 15v1m8-1v1M7 19v2m10-2v2M4 7h16"/>')
]
const helmet=(visor,shell)=>`<svg viewBox="0 0 32 32" aria-hidden="true">
<path fill="#181733" d="M3 2l6 6 7-3 7 3 6-6-2 19-11 9L5 21z"/>
<path fill="${shell}" d="M6 12l5-5h10l5 5v7l-6 7h-8l-6-7z"/>
<path fill="#13142a" d="M5 11l11 3 11-3-2 9-9 8-9-8z"/>
<path fill="${visor}" d="M6 13l10 3 10-3-2 5-6 2-2 6-2-6-6-2Z"/></svg>`
export const keyForJob=(index,code=config.city)=>'shift.'+code+'.'+shifts[index].kind
export const score=i=>Number(get(keyForJob(i),0))
export const chosenCrew=()=>get('crew.'+config.city,'')
export function record(){
  const best=Number(get('best',0))
  $('.personal').textContent=best?'Best · '+best.toFixed(2)+' s':'2 km · Solo'
  $('#jobs span').textContent=shifts.filter((_,i)=>score(i)>0).length+' / '+shifts.length+' complete'
  const selected=chosenCrew()
  $('#hall').title=selected||'Meet the crews'
  $('#ride').hidden=!selected
  $('#ride').textContent=selected?'★ Riding for '+selected:''
}

function directory(){
  const entries=unions[config.city]
  panel('Union hall','<div class="directory"><input type="search" autofocus placeholder="Search by union, local or trade" aria-label="Search unions">'+
    '<output></output><div class="list"></div></div><small>Choose a group to ride for. These fictional jobs have no official affiliation. The directory includes regional unions and training programs.</small>',closePanel)
  const list=$('.directory .list'),input=$('.directory input')
  function draw(){
    const matches=entries.filter(row=>matchesCrew(row,input.value))
    $('.directory output').textContent=cities[config.city]+' · '+matches.length+' of '+entries.length+' groups'
    list.replaceChildren()
    if(!matches.length)list.textContent='No matches. Try a trade or local number.'
    for(const [name,work,sector] of matches){
      const b=document.createElement('button')
      const active=name===chosenCrew()
      b.setAttribute('aria-pressed',String(active))
      b.textContent=name
      const detail=document.createElement('small')
      detail.textContent=sector+' · '+work
      b.append(detail)
      b.onclick=()=>{
        save('crew.'+config.city,active?'':name)
        sound('tick');record();closePanel()
      }
      list.append(b)
    }
    list.scrollTop=0
  }
  input.oninput=draw
  draw()
}

export function setupLobby({choose,start,invite,help}){
  toolbar()
  $('.back').innerHTML=icon('back')+' Arcade'
  $('[data-suit="2"]').insertAdjacentHTML('afterbegin','<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="#ed2445" d="M4 15Q4 4 16 4t12 11c0 7-7 15-12 15S4 22 4 15"/><path fill="#d7dfef" d="M13 6 16 0 19 6Z"/><path style="stroke:#150e20;stroke-width:2" fill="white" d="M5 12 14 17Q10 27 5 12ZM27 12 18 17Q22 27 27 12Z"/></svg>')
  $('#inspect').insertAdjacentHTML('afterbegin',glyph('<circle cx="10" cy="10" r="7"/><path d="M16 16l6 6M7 10h6M10 7v6"/>'))
  $('#return').insertAdjacentHTML('afterbegin',icon('back'))
  $('[data-suit="0"]').insertAdjacentHTML('afterbegin',helmet('#10ffec','#6632ab'))
  $('#suits button:last-child').insertAdjacentHTML('afterbegin',helmet('#ff3059','#fff'))
  for(const id of ['jobs','solo'])$('#'+id).insertAdjacentHTML('beforeend',icon('back'))
  $('#online').insertAdjacentHTML('afterbegin',icon('pair'))
  $('.help').insertAdjacentHTML('afterbegin',icon('help'))
  $('#hall').insertAdjacentHTML('afterbegin',hallIcon)
  $('#tour').insertAdjacentHTML('afterbegin',icon('play'))
  const picks={cities:'city',lights:'light',suits:'suit'}
  function refresh(){
    for(const [id,key] of Object.entries(picks)){
      for(const b of document.querySelectorAll('#'+id+' button')){
        b.setAttribute('aria-pressed',String(b.dataset[key]===String(config[key])))
      }
    }
    $('#inspect').hidden=config.suit!==2
    record();choose()
  }
  for(const [id,key] of Object.entries(picks)){
    for(const b of document.querySelectorAll('#'+id+' button')){
      b.onclick=()=>{
        config[key]=key==='suit'?Number(b.dataset[key]):b.dataset[key]
        save('tether.'+key,config[key]);sound('tick');refresh()
      }
    }
  }
  function board(){
    const markup=shifts.map((job,i)=>{
      const stars=score(i)
      return '<button data-job="'+job.kind+'">'+tradeIcons[i]+'<span><b>'+job.title+'</b><small>'+job[config.city][0]+'</small></span><em>'+(stars?'★ '+stars+'/3':'→')+'</em></button>'
    }).join('')
    panel('Union jobs','<p>'+cities[config.city]+' · Choose a crew</p><div class="board">'+markup+'</div>',closePanel)
    document.querySelectorAll('.board button').forEach((b,i)=>{
      b.onclick=()=>brief(assigned(config.city,i))
    })
  }
  function brief(job){
    panel(job.title,'<p class="crew">'+job.crew+'</p><p>'+job.brief+' '+job.goal+'</p>'+
      '<small>Swing '+job.distance+' m to the crew. Each gold ring makes the drop zone wider. At the site, tap when the white line crosses the green zone.</small>'+
      '<button class="action" data-action="play">Swing to site</button><button class="action alt" data-action="direct">Start at site</button>',board,
      {play:()=>start(false,job),direct:()=>start(false,job,true)})
  }
  $('#jobs').onclick=board
  $('#solo').onclick=()=>start(false)
  $('#tour').onclick=()=>start(false,null,false,true)
  $('#online').onclick=invite
  $('#hall').onclick=directory
  $('#ride').onclick=directory
  $('.help').onclick=help
  addEventListener('keydown',e=>{
    if($('#home').hidden||$('dialog').open||e.altKey||e.metaKey||e.ctrlKey||e.repeat)return
    if(!$('#gear').hidden){
      if(e.key==='Escape')$('#return').click()
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        const views=[...document.querySelectorAll('#gear .picker button')]
        const i=views.findIndex(b=>b.getAttribute('aria-pressed')==='true')
        views[(i+(e.key==='ArrowLeft'?-1:1)+views.length)%views.length].click()
      }
      return
    }
    const id={KeyT:'lights',KeyV:'suits',KeyC:'cities'}[e.code]
    if(id){
      const b=$('#'+id+' [aria-pressed=true]')
      ;(b.nextElementSibling||b.parentNode.firstElementChild).click()
    }else if(e.key==='Enter'&&document.activeElement===document.body)board()
    else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault()
      const opts=Array.from(document.querySelectorAll('.launch button'))
      const n=opts.indexOf(document.activeElement)
      opts[n<0?opts.indexOf($('#jobs')):(n+(e.key==='ArrowDown'?1:-1)+opts.length)%opts.length].focus()
    }
  })
  refresh()
  return {board,brief}
}
