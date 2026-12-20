// The crane announces the start and end of the door swing. All sounds share one mute button.
(() => {
  const toggle = document.querySelector('.sound')
  const meter = document.querySelector('#hoist .motor span')
  const hoist = document.querySelector('#hoist')
  const status = document.getElementById('audio-message')
  const controls = document.querySelectorAll('.voice')
  const captions = [
    [0, 'You’ve met the crane.'],
    [1.46, 'Now meet Sree, a computer science student and frontend developer.'],
    [5.56, 'Sree built PrepTrack to help students practice for interviews.'],
    [9.15, 'Open the orange container to try a sample question.']
  ]
  const levels = '0019997999487569877663000000007999999977878887620000087699559999889999978869989854894399848998799983664200000000067999899930489716699705989966759999973489804887746989998676567400000000899099996899999759877998862066679999888899839805987766550000000'
  document.getElementById('voice-transcript').textContent = captions.map(line => line[1]).join(' ')
  for(let i=0;i<5;i++) meter.append(document.createElement('b'))

  let ctx
  if (location.protocol !== 'file:') {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)() } catch {}
  }
  // Pre-decode these two short local tracks while the claw is moving.
  function track(url) {
    const native = new Audio(url)
    native.preload = ctx ? 'none' : 'auto'
    let source, start = 0, offset = 0, generation = 0, playing = false
    const ready = ctx ? fetch(url).then(response => {
      if (!response.ok) throw Error('Audio unavailable')
      return response.arrayBuffer()
    }).then(bytes => ctx.decodeAudioData(bytes)).catch(() => null) : Promise.resolve(null)
    const time = () => source ? ctx.currentTime - start : playing ? native.currentTime : offset
    function stop(keep = false) {
      generation++
      offset = keep ? time() : 0
      playing = false
      if (source) {
        source.onended = null
        source.stop()
        source.disconnect()
        source = null
      }
      native.onended = null
      native.pause()
      if (native.readyState && !keep) native.currentTime = 0
    }
    async function play(onStart, onEnd, onError) {
      const token = ++generation
      const buffer = await ready
      if (generation !== token || muted || document.hidden) return
      function done() {
        if (token !== generation) return
        if (source) source.disconnect()
        source = null
        offset = 0
        playing = false
        onEnd?.()
      }
      try {
        if (buffer) {
          if (ctx.state !== 'running') return onError?.({name:'NotAllowedError'})
          source = ctx.createBufferSource()
          source.buffer = buffer
          source.connect(ctx.destination)
          source.onended = done
          start = ctx.currentTime - offset
          source.start(0,offset)
        } else {
          native.onended = done
          if (native.readyState) native.currentTime = offset
          await native.play()
        }
        if (token !== generation) return
        playing = true
        onStart?.()
      } catch (error) {
        if (token === generation) {stop(); onError?.(error)}
      }
    }
    return {time,play,stop}
  }
  const voice = track('sree-intro.mp3')
  const door = track('container-open.mp3')
  let muted = false, blocked = true, autoSpeak = true
  let current, area, frame, playing = false, lastLine = -1
  let openSection, openingAt = -Infinity, timer, waiting = false
  const duration = 12.31
  function buttonState(label,isPlaying) {
    playing = isPlaying
    current.toggleAttribute('data-playing',isPlaying)
    current.querySelector('.voice-label').textContent = label
    current.setAttribute('aria-label',label === 'AI intro' ? 'Play AI intro, 12 seconds' : label + ' AI intro')
    hoist.classList.toggle('speaking',isPlaying)
  }
  function paint() {
    if (!current || !playing) return
    const time = voice.time()
    const part = captions.reduce((best, line, i) => line[0] <= time ? i : best, 0)
    if (part !== lastLine) {
      area.querySelector('.spoken').textContent = captions[part][1]
      area.classList.add('with-caption')
      lastLine = part
    }
    const stamp = '0:' + String(Math.max(0,Math.round(duration - time))).padStart(2,'0')
    const clock = current.querySelector('small')
    if (clock.textContent !== stamp) clock.textContent = stamp
    current.style.setProperty('--played', Math.min(1,time/duration))
    meter.style.setProperty('--level', document.body.classList.contains('paused') ? .65 : .18 + Number(levels[Math.floor(time*20)]||0)*.09)
    frame = requestAnimationFrame(paint)
  }
  function resetVoice() {
    clearTimeout(timer)
    waiting = false
    voice.stop()
    cancelAnimationFrame(frame)
    if (!current) return
    buttonState('AI intro',false)
    current.style.removeProperty('--played')
    current.querySelector('small').textContent = '0:12'
    area.classList.remove('with-caption')
    area.querySelector('.spoken').textContent = ''
    lastLine = -1
    current = area = null
  }
  function showSound() {
    const state = muted ? 'off' : blocked ? 'blocked' : 'on'
    toggle.dataset.state = state
    toggle.querySelector('span').textContent = muted ? 'Sound off' : blocked ? 'Tap for sound' : 'Sound on'
    toggle.setAttribute('aria-label',muted || blocked ? 'Enable sound' : 'Mute sound')
    toggle.title = toggle.getAttribute('aria-label')
  }
  function failed(error) {
    if (error.name === 'NotAllowedError') {
      blocked = true
      showSound()
    } else if (error.name !== 'AbortError') {
      status.textContent = 'Audio unavailable. Please try again.'
    }
  }
  function talk(button) {
    if (!button || button.closest('.wall').inert || muted || document.hidden) return
    clearTimeout(timer)
    waiting = false
    if (current !== button) {
      resetVoice()
      current = button
      area = button.closest('.inside').querySelector('.voice-text')
    }
    status.textContent = ''
    voice.play(() => {
      blocked = false
      showSound()
      buttonState('Pause',true)
      paint()
    }, resetVoice, error => { resetVoice(); failed(error) })
  }
  function speakWhenReady() {
    if (!waiting || !autoSpeak || muted || blocked || !openSection || document.hidden) return
    clearTimeout(timer)
    // Keep the latch sound ahead of the words even with reduced motion enabled.
    timer = setTimeout(() => {
      if (waiting) talk(openSection?.querySelector('.voice'))
    },Math.max(0,openingAt + 750 - performance.now()))
  }
  function audioState() {
    blocked = ctx && ctx.state !== 'running'
    showSound()
    speakWhenReady()
  }
  function enable() {
    if (ctx && ctx.state !== 'running') {
      ctx.resume().then(audioState).catch(failed)
    } else audioState()
  }
  if (ctx) ctx.addEventListener('statechange',audioState)
  audioState()
  // A selection is also a gesture that can enable sound before the crane arrives.
  document.addEventListener('click', e => {
    if (!muted && e.target.closest('[data-pick], .pick, .hull, .start-demo')) enable()
  },true)
  document.addEventListener('keydown', e => {
    if (!muted && e.key === 'Escape') enable()
  })
  toggle.addEventListener('click', () => {
    if (!muted && !blocked) {
      muted = true
      resetVoice()
      door.stop()
      showSound()
    } else {
      muted = false
      if (openSection?.querySelector('.voice') && !current && autoSpeak) waiting = true
      enable()
    }
  })
  document.addEventListener('depot-opening',() => {
    resetVoice()
    door.stop()
    openingAt = performance.now()
    if (!muted && !blocked && !document.hidden) door.play(null,null,failed)
  })
  document.addEventListener('depot-open',e => {
    openSection = e.target
    waiting = !!openSection.querySelector('.voice') && !muted && autoSpeak && !document.hidden
    speakWhenReady()
  })
  document.addEventListener('depot-closing',() => {
    openSection = null
    resetVoice()
    door.stop()
    status.textContent = ''
  })
  controls.forEach(button => {
    button.addEventListener('click',() => {
      if (button.closest('.wall').inert) return
      if (current === button && playing) {
        autoSpeak = false
        voice.stop(true)
        cancelAnimationFrame(frame)
        buttonState('Resume',false)
      } else {
        autoSpeak = true
        muted = false
        waiting = false
        if (ctx && ctx.state !== 'running') {
          ctx.resume().then(() => { audioState(); talk(button) }).catch(failed)
        } else {
          enable()
          talk(button)
        }
      }
    })
  })
  function stopAll(){ resetVoice(); door.stop() }
  window.addEventListener('pagehide',stopAll)
  document.addEventListener('visibilitychange',() => { if(document.hidden) stopAll() })
})()
