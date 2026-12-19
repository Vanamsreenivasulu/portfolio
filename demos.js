'use strict'
;(()=>{
  const gallery=document.querySelector('#gallery')
  const views=[...gallery.querySelectorAll('.views button')]
  const live=gallery.querySelector('.visit')
  function showView(id){
    const currentImage=document.getElementById(id)
    gallery.querySelectorAll('.gallery-image img').forEach(image=>image.hidden=image!==currentImage)
    gallery.querySelector('h2').textContent=currentImage.dataset.project
    gallery.querySelector('.full-image').href=currentImage.src
    gallery.querySelector('.views').hidden=currentImage.dataset.project!=='PrepTrack'
    views.forEach(view=>view.setAttribute('aria-pressed',String(view.getAttribute('aria-controls')===id)))
  }
  views.forEach(view=>view.addEventListener('click',()=>showView(view.getAttribute('aria-controls'))))
  document.querySelectorAll('[data-screen]').forEach(button=>button.addEventListener('click',()=>{
    showView(button.dataset.screen)
    const link=button.parentElement.querySelector('a.trial')
    live.hidden=!link
    if(link)live.href=link.href
    else live.removeAttribute('href')
    gallery.showModal()
  }))
  gallery.querySelector('.dismiss').addEventListener('click',()=>gallery.close())
  gallery.addEventListener('click',event=>{
    if(event.target!==gallery)return
    const box=gallery.getBoundingClientRect()
    if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)gallery.close()
  })
  const projectBox=document.querySelector('section[data-name="Selected work"]')
  const list=projectBox.querySelector('.work')
  const prep=document.querySelector('#prep')
  const pads=[...document.querySelectorAll('.pad button')]
  const play=document.querySelector('.start')
  const status=document.querySelector('.rules p')
  const search=document.querySelector('#filter')
  const output=document.querySelector('.results')
  const choices=[...prep.querySelectorAll('.options button')]
  const feedback=document.querySelector('.feedback')
  const initial=feedback.textContent
  let current,button,audio,sequence=[],attempt=0,mode='idle',generation=0
  const notes=projectBox.querySelector('.notes')
  projectBox.querySelectorAll('.demo .read').forEach(link=>link.addEventListener('click',()=>{
    if(current.id==='game')reset()
    current.hidden=true
    notes.querySelector('strong').textContent=current.querySelector('strong').textContent
    notes.querySelectorAll('.note').forEach(el=>el.hidden=el.dataset.for!==current.id)
    notes.hidden=false
    notes.querySelector('strong').focus({preventScroll:true})
  }))
  notes.querySelector('.read').addEventListener('click',()=>{
    notes.hidden=true
    current.hidden=false
    current.querySelector('strong').focus({preventScroll:true})
  })
  function reset(){
    generation++
    sequence=[]
    mode='idle'
    play.textContent='Start game'
    status.textContent='Watch the sequence, then repeat it.'
    pads.forEach(pad=>{pad.classList.remove('lit');pad.disabled=true})
    choices.forEach(option=>option.classList.remove('wrong','correct'))
    feedback.textContent=initial
    search.value=''
  }
  function back(){
    if(!current)return
    reset()
    notes.hidden=true
    current.hidden=true
    current=null
    list.hidden=false
  }
  list.querySelectorAll('[data-demo]').forEach(b=>b.addEventListener('click',()=>{
    current=document.getElementById(b.dataset.demo)
    button=b
    list.hidden=true
    current.hidden=false
    current.querySelector('strong').focus({preventScroll:true})
    filter()
  }))
  projectBox.addEventListener('packed',back)
  projectBox.querySelectorAll('.back').forEach(b=>b.addEventListener('click',()=>{
    back()
    button.focus({preventScroll:true})
  }))
  choices.forEach((option,i)=>option.addEventListener('click',()=>{
    choices.forEach(c=>c.classList.remove('correct','wrong'))
    option.classList.add(i===1?'correct':'wrong')
    feedback.textContent=['A stack takes the last item first. Think of a line at a ticket counter.','Correct! A queue removes items in the order they arrive.','A heap orders items by priority. Which structure preserves arrival order?'][i]
  }))
  const repos=[['simon-game','JavaScript'],['GitHub-Finder-','JavaScript'],['prepTrack','React']]
  function filter(){
    const query=search.value.trim().toLowerCase()
    const hits=repos.filter(pair=>pair.join(' ').toLowerCase().includes(query))
    output.replaceChildren()
    for(const [name] of hits){
      const span=document.createElement('span')
      span.textContent=name
      output.append(span)
    }
    if(!hits.length)output.textContent='No matches. Try “Simon” or “React”.'
  }
  search.addEventListener('input',filter)
  function tone(i){
    if(!audio||audio.state!=='running')return
    const note=audio.createOscillator(),volume=audio.createGain()
    note.frequency.value=[329.63,392,440,523.25][i]
    const t=audio.currentTime
    volume.gain.setValueAtTime(0,t)
    volume.gain.linearRampToValueAtTime(.055,t+.015)
    volume.gain.exponentialRampToValueAtTime(.0001,t+.28)
    note.connect(volume).connect(audio.destination)
    note.start(t);note.stop(t+.3)
  }
  function later(action,ms){
    const id=generation
    setTimeout(()=>{if(id===generation)action()},ms)
  }
  function light(n,ms){
    tone(n)
    pads[n].classList.add('lit')
    later(()=>pads[n].classList.remove('lit'),ms)
  }
  function watch(){
    mode='watch'
    attempt=0
    play.textContent='Restart'
    sequence.push(Math.floor(Math.random()*4))
    pads.forEach(p=>p.disabled=true)
    status.textContent='Watch round '+sequence.length
    const still=document.body.classList.contains('paused')
    if(still)status.textContent='Repeat '+sequence.map(n=>n+1).join(' · ')
    else sequence.forEach((n,i)=>later(()=>light(n,410),280+i*670))
    later(()=>{
      mode='repeat'
      if(!still)status.textContent='Your turn · '+sequence.length+' to repeat'
      pads.forEach(p=>p.disabled=false)
    },still?0:300+sequence.length*670)
  }
  play.addEventListener('click',()=>{
    if(window.AudioContext){
      try{audio ||= new AudioContext(); audio.resume().catch(()=>{})}catch{}
    }
    generation++
    pads.forEach(p=>p.classList.remove('lit'))
    sequence=[]
    watch()
  })
  pads.forEach((p,i)=>{
    p.disabled=true
    p.addEventListener('click',()=>{
      if(mode!=='repeat')return
      light(i,160)
      if(sequence[attempt++]!==i){
        mode='idle'
        status.textContent='Game over · Score '+(sequence.length-1)
        pads.forEach(p=>p.disabled=true)
        play.textContent='Play again'
      }else if(attempt===sequence.length){
        mode='next'
        status.textContent='Round '+sequence.length+' complete!'
        pads.forEach(p=>p.disabled=true)
        later(watch,750)
      }
    })
  })
})()
