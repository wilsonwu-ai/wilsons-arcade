import {openLink} from './link.js'
export const $=s=>document.querySelector(s)
export const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
export const get=(k,f)=>{try{return localStorage.getItem('arcade.'+k)??f}catch{return f}}
export function save(k,v){try{localStorage.setItem('arcade.'+k,v)}catch{}}
let on=get('sound','on')==='on',audio
const unlock=()=>{
  if(!on||!window.AudioContext)return
  audio??=new AudioContext()
  if(audio.state==='suspended')audio.resume().catch(()=>{})
}
addEventListener('pointerdown',unlock)
addEventListener('keydown',unlock)
function tone(freq,to,dur=.1,volume=.055,wave='sine',delay=0){
  if(!audio||!on||audio.state!=='running')return
  const t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain()
  o.type=wave;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(to,t+dur*.85)
  g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(volume,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+dur)
  o.connect(g).connect(audio.destination);o.start(t);o.stop(t+dur+.01)
}
export function sound(name){
  if(!on)return
  switch(name){
    case 'tick':tone(560,735,.08,.038);break
    case 'start':case 'ring':tone(660,880,.18,.11);tone(990,1320,.25,.07,'sine',.06);break
    case 'goal':case 'finish':[392,494,587,784,988,1175].forEach((n,i)=>tone(n,n*1.01,.47,.13,'triangle',i*.092));break
    case 'bike':case 'shot':tone(184,34,.27,.25,'triangle');tone(345,82,.15,.12);break
    case 'pass':case 'through':case 'lob':case 'post':case 'save':case 'tackle':tone(154,52,.18,.2,'triangle');break
    case 'burst':tone(156,725,.27,.065,'triangle');break
    case 'bump':tone(107,31,.31,.1,'sawtooth');break
    case 'count':tone(390,392,.23,.08);break
  }
}
const paths={
 volume:'<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
 full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 shrink:'<path d="M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6"/>',
 back:'<path d="m11 5-7 7 7 7M4 12h16"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',
 pause:'<path stroke-width="5" stroke-linecap="butt" d="M8 4v16m8-16v16"/>',
 settings:'<path d="M4 7h4m4 0h8M4 17h9m4 0h3"/><circle cx="10" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/>',
 help:'<circle cx="12" cy="12" r="9.4"/><path d="M9.3 9a2.9 2.9 0 1 1 4.5 2.45Q12 12.4 12 13.9M12 17h.01"/>',
 play:'<path fill="currentColor" d="M6 4v16l14-8z"/>',
 pair:'<circle cx="8" cy="8" r="3.5"/><path d="M2 20v-1a6 6 0 1 1 12 0v1M15 5a3.5 3.5 0 0 1 0 7m2 2a6 6 0 0 1 5 6"/>',
 network:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M3 12h18"/>',
 cone:'<path d="M2 20h20M5 20 11 4h2l6 16M9 10h6M7 15h10"/>',
 retry:'<path d="M4 12a8 8 0 1 0 2-5L4 9M3 4v6h6"/>'
}
export const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>'
export function tool(target,k,label,callback){
  const b=document.createElement('button')
  function update(key,text){b.innerHTML=icon(key);b.title=text;b.setAttribute('aria-label',text)}
  update(k,label);b.className='tool';b.onclick=()=>callback(update)
  target.append(b)
  return b
}
export function toolbar(el=$('.tools')){
  const volume=tool(el,on?'volume':'mute',on?'Mute sound':'Enable sound',update=>{
    on=!on;save('sound',on?'on':'off');unlock();sound('tick')
    update(on?'volume':'mute',on?'Mute sound':'Enable sound')
  })
  if(document.fullscreenEnabled){
    const full=tool(el,'full','Full screen',async()=>{
      try{
        if(document.fullscreenElement)await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
      }catch{}
    })
    document.addEventListener('fullscreenchange',()=>{
      full.innerHTML=icon(document.fullscreenElement?'shrink':'full')
      full.title=document.fullscreenElement?'Exit full screen':'Full screen'
      full.setAttribute('aria-label',full.title)
    })
  }
  addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&e.target.tagName!=='INPUT')volume.click()})
}
export function menu(){
  const buttons=[...document.querySelectorAll('.menu-btn')]
  function select(i){
    if(!buttons[i].classList.contains('active'))sound('tick')
    buttons.forEach((b,j)=>b.classList.toggle('active',j===i))
  }
  buttons.forEach((b,i)=>{
    b.onpointerenter=()=>select(i)
    b.onfocus=()=>select(i)
    b.innerHTML=icon(b.dataset.icon)+'<span>'+b.textContent+'</span><i class="arrows"></i>'
  })
  addEventListener('keydown',e=>{
    if($('#home').hidden||modal.open||e.altKey||e.metaKey||e.ctrlKey)return
    const i=buttons.findIndex(b=>b.classList.contains('active'))
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      e.preventDefault()
      buttons[(i+buttons.length+(e.key==='ArrowDown'?1:-1))%buttons.length].focus()
    }else if(e.key==='Enter'&&document.activeElement===document.body){
      e.preventDefault();buttons[i].click()
    }
  })
  $('.back').innerHTML=icon('back')+' Arcade'
}
const modal=$('dialog')
let back
export function closePanel(){
  back=null
  modal.close()
}
export function panel(title,body,exit,actions={}){
  back=exit
  modal.innerHTML='<h2>'+title+'</h2>'+(exit?'<button class="close tool" aria-label="Close">'+icon('close')+'</button>':'')+body
  if(exit)modal.querySelector('.close').onclick=exit
  for(const [key,fn] of Object.entries(actions))modal.querySelector('[data-action="'+key+'"]').onclick=fn
  modal.oncancel=e=>{e.preventDefault();back?.()}
  if(!modal.open)modal.showModal()
  modal.querySelector('[autofocus],.action')?.focus({preventScroll:true})
}
export const action=(name,label,secondary=false)=>'<button class="action'+(secondary?' alt':'')+'" data-action="'+name+'">'+label+'</button>'
export function room(start,receive,drop){
  let link=null
  function close(){link?.close();link=null}
  function cancel(){close();closePanel()}
  function lobby(){
    close()
    panel('Play a friend','<p>Start a private room or enter a friend’s eight-character code.</p>'+
      action('host','Create room')+'<form><input aria-label="Room code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ROOM CODE" maxlength="8" required minlength="8"><button class="action">Join</button></form>'+
      '<small>Direct peer connection via PeerJS. Share your code only with a friend.</small>',cancel,{host:()=>connect('')})
    modal.querySelector('form').onsubmit=e=>{
      e.preventDefault();connect(modal.querySelector('input').value.trim().toUpperCase())
    }
  }
  function connect(code){
    panel('Connecting','<p>Opening a direct connection…</p>',lobby)
    link=openLink(code,{
      ready(id){
        panel('Room ready','<p>Send this code to a friend. Keep this tab open.</p><b class="code">'+id+'</b>'+action('copy','Copy invite link')+'<small>Waiting for the second player…</small>',cancel,{
          async copy(){
            const invite=new URL(location.pathname,location.origin)
            invite.hash=id
            const b=$('[data-action=copy]')
            try{await navigator.clipboard.writeText(invite.href);b.textContent='Link copied'}catch{b.textContent='Share the code above'}
          }
        })
      },
      connected(){closePanel();start(!!code)},
      data:receive,
      error(message){
        close();drop()
        panel('Room closed','<p></p>'+action('again','Try again')+action('home','Main menu',true),cancel,{again:lobby,home:cancel})
        modal.querySelector('p').textContent=message
      }
    })
  }
  const id=location.hash.slice(1)
  if(/^[A-HJ-NP-Z2-9]{8}$/.test(id)){
    history.replaceState(null,'',location.pathname)
    panel('Join a friend','<p>Join room '+id+' using a direct peer connection?</p>'+action('join','Join game'),cancel,{join:()=>connect(id)})
  }
  return {lobby,close,send:msg=>link?.send(msg)}
}
