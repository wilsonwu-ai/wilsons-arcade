import {$,get,save,panel,action,touch} from '../src/shared.js'

const storageKey='tether.tutorial'
let seen=get(storageKey)==='done'
export const needsTutorial=()=>!seen

// Practice on a small diagram. No race, job timer or best time runs here.
export function tutorial(done,cancel,launchLabel='Back to menu'){
  const lessons=[
    ['Catch a line',touch?'Touch and hold the diagram to swing. Keep holding as you fall.':'Hold Space or press and hold the diagram. Keep holding as you fall.'],
    ['Release on the rise',touch?'Lift your finger as you swing up for a boost. Hold again to catch the next line.':'Release Space or the mouse on the upswing for a boost. Hold again to catch a new line.'],
    ['Aim for gold',touch?'Hold and drag sideways to line up with the gold ring. Fly through its centre for a boost.':'Steer with A / D or ← / →. Fly through the gold ring for a boost.']
  ]
  let step=0,timer,holding=null,origin=0,x=0
  const events=new AbortController()
  function exit(complete){
    clearTimeout(timer)
    events.abort()
    if(complete){seen=true;save(storageKey,'done');done()}
    else cancel()
  }
  panel('Swing tutorial',`
    <div class="lesson" aria-live="polite">
      <div class="lesson-title"><span></span><strong></strong></div>
      <p></p>
      <div class="practice">
        <svg viewBox="0 0 320 124" aria-hidden="true">
          <g class="arc">
            <path d="M37.4 42.8 A160 160 0 0 0 282.6 42.8" stroke="#fff7" stroke-dasharray="4 6" fill="none" stroke-width="2"/>
            <path d="M196 96 A160 160 0 0 0 254 69" fill="none" stroke="#52ffdb" stroke-width="8" stroke-linecap="round"/>
            <g class="line"><path d="M160 -60V100" stroke="#54f9ed" stroke-width="3"/>
            <circle cx="160" cy="100" r="10" fill="#fff" stroke="#10142a" stroke-width="3"/></g>
          </g>
          <g class="aim">
            <path d="M25 63H295" stroke="#fff7" stroke-dasharray="4 6" stroke-width="2"/>
            <circle cx="240" cy="63" r="35" fill="#ffda6917" stroke="#ffda69" stroke-width="6"/>
            <path class="pilot" d="M150 74l10-24 10 24-10-5Z" fill="#fff" stroke="#080c22" stroke-width="2"/>
          </g>
        </svg>
        <span></span>
      </div>
    </div>
    <div class="lesson-actions">${action('advance','Next')}${action('skipTutorial','Skip tutorial',true)}</div>`,
    ()=>exit(false),{advance:()=>step===2?exit(true):show(step+1),skipTutorial:()=>exit(true)})
  const pad=$('.practice'),hint=$('.practice span'),next=$('[data-action=advance]')
  function show(i){
    clearTimeout(timer)
    step=i
    $('.lesson-title span').textContent=(i+1)+' / 3'
    $('.lesson-title strong').textContent=lessons[i][0]
    $('.lesson p').textContent=lessons[i][1]
    pad.dataset.step=i
    hint.textContent=[touch?'Touch & hold':'Hold Space','Release now',touch?'Drag right →':'Steer right →'][i]
    next.textContent=i===2?launchLabel:'Next'
    $('[data-action=skipTutorial]').hidden=i===2
  }
  function hold(id){
    if(holding!==null)return
    holding=id
    if(step!==0)return
    pad.classList.add('moving')
    hint.textContent='Keep holding…'
    timer=setTimeout(()=>show(1),850)
  }
  function release(id){
    if(holding!==id)return
    holding=null
    clearTimeout(timer)
    pad.classList.remove('moving')
    if(step===1)show(2)
    else if(step===0)hint.textContent='Try holding a little longer'
  }
  function steer(offset){
    x=Math.max(-134,Math.min(134,offset))
    $('.pilot').setAttribute('transform','translate('+x+' 0)')
    const hit=Math.abs(80-x)<25
    pad.classList.toggle('hit',hit)
    hint.textContent=hit?'On target!':x<80?'Steer right →':'← Steer left'
  }
  pad.onpointerdown=e=>{
    if(holding!==null||e.button!==0)return
    e.preventDefault()
    pad.setPointerCapture(e.pointerId)
    origin=e.clientX-x*pad.clientWidth/320
    hold(e.pointerId)
  }
  pad.onpointermove=e=>{
    if(step===2&&holding===e.pointerId)steer((e.clientX-origin)*320/pad.clientWidth)
  }
  pad.onlostpointercapture=e=>release(e.pointerId)
  const listen=(type,fn)=>window.addEventListener(type,fn,{signal:events.signal})
  listen('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return
    if(e.code==='Space'&&e.target===next&&step<2){
      e.preventDefault()
      if(!e.repeat)hold('Space')
    }else if(step===2&&['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(e.code)){
      e.preventDefault()
      steer(x+(['KeyD','ArrowRight'].includes(e.code)?20:-20))
    }
  })
  listen('keyup',e=>{
    if(e.code==='Space'&&holding==='Space'){e.preventDefault();release('Space')}
  })
  listen('blur',()=>release('Space'))
  show(0)
}
