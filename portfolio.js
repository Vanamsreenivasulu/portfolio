'use strict'
const stage = document.querySelector('main')
const boxes = [...stage.querySelectorAll('section')]
const crane = document.querySelector('#hoist')
const word = stage.querySelector('.word')
const master = document.querySelector('#box')
const pause = document.querySelector('.motion')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const phone = matchMedia('(max-width: 700px)')
const landscape = matchMedia('(max-height: 600px) and (orientation: landscape)')
const announce = document.querySelector('#announce')
const shortcuts = [...document.querySelectorAll('[data-pick]')]
const desktop = [
  [.48,.66,-14,-24,6], [.13,.86,-16,28,16], [.36,.90,-12,-20,-10],
  [.60,.88,-14,24,12], [.86,.86,-16,-30,-14], [.25,.68,-14,30,-12], [.73,.68,-14,-26,16]
]
const mobile = [[.50,.645],[.164,.909],[.50,.922],[.842,.906],[.188,.757],[.5,.786],[.827,.751]]
const flat = [[.50,.85],[.10,.76],[.30,.84],[.70,.84],[.90,.76],[.13,.34],[.87,.34]]
const rad = Math.PI / 180
const px = n => n.toFixed(3) + 'px'
const mix = (a,b,t) => a+(b-a)*t
const clamp = (min,v,max) => Math.max(min,Math.min(v,max))
const lerp = (a,b,t) => a.map((v,i)=>mix(v,b[i],t))
let pile, display, rest, compact, short, track, width, height, beamGap
let active = -1, queued = -1, running = false, startTimer, finishFrame
let skip = reduced.matches

boxes.forEach((box,i) => {
  const content = box.querySelector('.wall')
  const frame = master.content.cloneNode(true)
  const body = frame.querySelector('.pose')
  body.prepend(content)
  const button = body.querySelector('.pick')
  button.setAttribute('aria-label','Open ' + box.dataset.name + ' container')
  box.setAttribute('aria-label',box.dataset.name)
  button.addEventListener('click',()=>requestPick(i))
  body.querySelectorAll('.end,.top,.under').forEach(face=>{
    face.addEventListener('click',()=>{if(!button.disabled)requestPick(i)})
  })
  body.querySelectorAll('.label').forEach(label => {
    const [line1,line2] = box.dataset.label.split('|')
    label.append(line1, document.createElement('br'), line2)
  })
  body.querySelector('.tag').textContent = box.dataset.code
  body.querySelectorAll('.end,.lining').forEach(panel=>{
    for(let j=0;j<2;j++) panel.insertAdjacentHTML('beforeend','<span class="pin"></span>')
  })
  body.querySelectorAll('.metal').forEach(panel=>{
    for(let j=0;j<4;j++) panel.insertAdjacentHTML('beforeend','<span class="fitting"></span>')
  })
  box.append(frame)
  box.front = button
  box.wall = content
  box.heading = box.querySelector('h1,h2')
  box.classList.add('resting')
  box.front.setAttribute('aria-expanded','false')
})
shortcuts.forEach(link=>{
  const index=Number(link.dataset.pick)
  link.addEventListener('click',()=>requestPick(index))
  link.addEventListener('pointerenter',()=>boxes[index].classList.add('aim'))
  link.addEventListener('pointerleave',()=>boxes[index].classList.remove('aim'))
})

// World position, physical width, height, depth, then the three rotation angles.
function measure(){
  width = stage.clientWidth
  height = stage.clientHeight
  short = landscape.matches
  compact = phone.matches && !short
  track = parseFloat(getComputedStyle(stage).getPropertyValue('--rail')) + 8
  beamGap = short ? 10 : compact ? 11 : 15
  let w = compact ? Math.min(170,width*.38) : clamp(200,width*.2,310)
  let ratio = compact ? .60 : .43
  let depth = compact ? .56 : .40
  if(short){
    w = Math.min(190,width*.178,height*.455)
  } else if(width<960 && !compact){
    w = 200
  }
  const h=w*ratio,d=w*depth
  pile = desktop.map(([x,y,rx,ry,rz],i)=>{
    if(compact){
      [x,y]=mobile[i]
      if(i===4 || i===6) ry=-ry*.82
      if(i===5) ry=18
      // Keep all three front labels exposed even on a short phone.
      if(i>3) y-=clamp(0,(w/height-.20)*.44,.047)
      if(i>0&&i<4) y-=clamp(0,(w/height-.20)*.24,.025)
    }else if(!short && height>width*.9 && i>0){
      const amount=clamp(0,(height/width-.9)*3,1)
      if(i>4) y+=amount*.066
      if(i<5) y+=amount*.012
    }
    if(short) [x,y]=flat[i]
    const size = compact && i!==0 ? .865 : 1
    let p = [width*x,height*y,w*size,h*size,d*size,rx,ry,rz]
    boxes[i].style.zIndex=String(1+Math.round(y*16))
    return p
  })
  const limit = short ? (height*.65 - 38) : height*(compact?.55:.51)-(compact?78:88)
  const targetW = Math.min(w*(compact?2.4:width<960&&!short&&height>width*.88?2.35:1.95),width*(compact?.93:.62),
    Math.max(short?width*.35:width*(compact?.82:.31),limit/(ratio+.12*depth)))
  const targetH = targetW*ratio, targetD = targetW*depth
  const tx=short?-3:-7, ty=compact?-3:short?-5:-11
  const baseY = (short?57:compact?87:99) + (targetH + targetD*Math.sin(-tx*rad))*.5
  const cy = Math.max(baseY,height*(short ? .336 : compact ? .308 : width<960 ? .325 : .289))
  display=[width*.5-Math.sin(ty*rad)*targetD*.5,cy,targetW,targetH,targetD,tx,ty,0]
  rest = [width*.5,short ? 52 : height*.12+32,w,h,d,0,0,0]
  word.style.setProperty('--fit',String(Math.min(1.12,width*.951/word.offsetWidth)))
}

function draw(box,p,angle=0,reveal=0){
  const [x,y,w,h,d,rx,ry,rz] = p
  const s=box.style
  s.transform='translate3d('+px(x-w/2)+','+px(y-h/2)+',0)'
  s.setProperty('--w',px(w))
  s.setProperty('--h',px(h))
  s.setProperty('--d',px(d))
  s.setProperty('--rx',rx+'deg')
  s.setProperty('--ry',ry+'deg')
  s.setProperty('--rz',rz+'deg')
  s.setProperty('--angle',angle+'deg')
  s.setProperty('--reveal',reveal)
}

// Project the box's top edge, so a rotated box meets the tips on both sides.
function grip(p){
  const [x,y,w,h,d,rx,ry,rz]=p
  const tilt=rz*rad
  const edgeX = Math.cos(ry*rad)
  const edgeY = Math.sin(rx*rad)*Math.sin(ry*rad)
  const slope = tilt + Math.atan2(edgeY,edgeX)
  const span = 1.06*w*Math.hypot(edgeX,edgeY)
  return [x+h*.5*Math.cos(rx*rad)*Math.sin(tilt),y-h*.5*Math.cos(rx*rad)*Math.cos(tilt)-Math.max(beamGap,d*Math.sin(-rx*rad)*.5+10),span,slope/rad,Math.min(h*.55,98)]
}
function overhead(i){
  const [x,,span,,hang]=grip(pile[i])
  return [x,short ? 58 : Math.min(135,height*.127 + 24),span,0,hang]
}
function drawCrane(g,openness=0){
  const [x,y,span,slope,hang] = g
  const s=crane.style
  s.transform='translateX('+px(x)+')'
  s.setProperty('--rod',px(Math.max(26,y-track)))
  s.setProperty('--span',px(span))
  s.setProperty('--hang',px(hang))
  s.setProperty('--slope',slope+'deg')
  s.setProperty('--arm',px(clamp(10,span*.066,19)))
  s.setProperty('--joint',px(clamp(15,span*.087,26)))
  s.setProperty('--op',(-16*openness)+'deg')
}
function layout(){
  measure()
  boxes.forEach((b,i)=>{
    if(i!==active&&!b.classList.contains('busy'))draw(b,pile[i])
  })
  if(running) return
  if(active!==-1){
    draw(boxes[active],display,122,1)
    drawCrane(grip(display))
  } else {
    drawCrane([rest[0],rest[1],rest[2]*1.06,0,rest[3]*.55],1)
  }
}
const observer = new ResizeObserver(layout)
observer.observe(stage)
document.fonts.ready.then(layout)
document.fonts.addEventListener('loadingdone',layout)
layout()

// Solve the x component of cubic-bezier(.55,0,.25,1) for the animation clock.
function curve(t){
  if(t===0||t===1)return t
  let lo=0,hi=1
  for(let i=0;i<13;i++){
    const u=(lo+hi)/2,v=1-u
    if(1.65*u*v*v+.75*u*u*v+u*u*u<t) lo=u
    else hi=u
  }
  const f=(lo+hi)/2
  return f*f*(3-2*f)
}
function tween(ms,paint){
  if(skip){paint(1,1);return Promise.resolve()}
  return new Promise(resolve=>{
    let frame
    const begin=performance.now()
    const finish=()=>{
      cancelAnimationFrame(frame)
      finishFrame=null
      paint(1,1)
      resolve()
    }
    finishFrame=finish
    function tick(now){
      const k=clamp(0,(now-begin)/ms,1)
      if(k>=1||skip){finish();return}
      paint(curve(k),k)
      frame=requestAnimationFrame(tick)
    }
    tick(begin)
  })
}
function spring(eased,t){
  return eased + Math.sin(Math.PI*clamp(0,(t-.48)/.52,1))*.065
}
function showSection(i){
  shortcuts.forEach(b=>{
    if(Number(b.dataset.pick)===i)b.setAttribute('aria-current','page')
    else b.removeAttribute('aria-current')
  })
}
async function returnBox(i){
  const b=boxes[i]
  b.dispatchEvent(new Event('depot-closing',{bubbles:true}))
  b.wall.inert=true
  b.classList.add('busy')
  crane.classList.remove('loaded')
  await tween(450,(v)=>{
    draw(b,display,122*(1-v),Math.max(0,1-2.1*v))
    drawCrane(grip(display))
  })
  b.dispatchEvent(new Event('packed'))
  await tween(850,v=>{
    const p=lerp(display,pile[i],v)
    draw(b,p)
    drawCrane(grip(p))
  })
  b.classList.remove('carried')
  await tween(240,(v,t)=>drawCrane(grip(pile[i]),spring(v,t)))
  b.front.disabled=false
  b.front.setAttribute("aria-expanded","false")
  b.classList.replace('busy','resting')
  draw(b,pile[i])
}
async function pickBox(i,previous){
  const b=boxes[i]
  announce.textContent='Fetching '+b.dataset.name
  showSection(i)
  await tween(750,(v,t)=>{
    if(previous===-1){
      drawCrane(lerp([rest[0],rest[1],rest[2]*1.06,0,rest[3]*.55],overhead(i),v),1)
    }else{
      // Clear the pile vertically before traversing the rail.
      const prev=overhead(previous),next=overhead(i)
      const g=lerp(grip(pile[previous]),prev,curve(Math.min(t/.46,1)))
      g[0]=mix(prev[0],next[0],curve(Math.max(0,(t-.32)/.68)))
      g[2]=mix(prev[2],next[2],v)
      drawCrane(g,1)
    }
  })
  b.classList.remove('aim','resting')
  b.classList.add('busy')
  b.front.disabled=true
  await tween(560,v=>drawCrane(lerp(overhead(i),grip(pile[i]),v),1))
  await tween(240,v=>drawCrane(grip(pile[i]),1-v))
  b.classList.add('carried')
  await tween(950,(v,t)=>{
    const p=lerp(pile[i],display,v)
    p[6]+=1.6*Math.sin(Math.PI*t*2)*(1-t)
    draw(b,p)
    drawCrane(grip(p))
  })
  b.dispatchEvent(new Event('depot-opening',{bubbles:true}))
  await tween(750,(v,t)=>{
    draw(b,display,122*spring(v,t),curve(clamp(0,(t-.23)/.72,1)))
    drawCrane(grip(display))
  })
  b.classList.remove('busy')
  b.wall.inert=false
  b.front.setAttribute("aria-expanded","true")
  active=i
  crane.classList.add('loaded')
  announce.textContent=''
  b.dispatchEvent(new Event('depot-open',{bubbles:true}))
  b.heading.focus({preventScroll:true})
}
function requestPick(i){
  startDemo.hidden=true
  clearTimeout(startTimer)
  queued=i
  if(!running) processQueue()
}
async function processQueue(){
  running=true
  while(queued!==-1){
    const next=queued
    queued=-1
    if(active===next){
      boxes[active].dispatchEvent(new Event('packed'))
      boxes[active].heading.focus({preventScroll:true})
      continue
    }
    const previous=active
    if(active!==-1){
      await returnBox(active)
      active=-1
    }
    await pickBox(next,previous)
  }
  running=false
  layout()
}
function setMotion(value){
  skip=value
  document.body.classList.toggle('paused',skip)
  pause.setAttribute('aria-pressed',String(skip))
  pause.title=skip?'Enable animations':'Pause animations'
  pause.setAttribute('aria-label',pause.title)
  if(skip){
    finishFrame?.()
    if(!running && active<0)requestPick(0)
  }
}
pause.addEventListener('click',()=>setMotion(!skip))
reduced.addEventListener('change',e=>setMotion(e.matches))
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!document.querySelector('dialog[open]')){e.preventDefault();requestPick(0)}
})
const startDemo=document.querySelector('.start-demo')
if(new URLSearchParams(location.search).get('demo')==='sound'){
  startDemo.hidden=false
  startDemo.addEventListener('click',()=>requestPick(0))
  if(skip){
    document.body.classList.add('paused')
    pause.setAttribute('aria-pressed','true')
    pause.title='Enable animations'
    pause.setAttribute('aria-label',pause.title)
  }
}else if(skip) setMotion(true)
else startTimer=setTimeout(()=>requestPick(0),500)
