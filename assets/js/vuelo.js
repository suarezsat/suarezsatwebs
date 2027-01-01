;(() => {
  const section = document.querySelector('.flight')
  const tabs = [...section.querySelectorAll('[data-stage]')]
  const images = section.querySelectorAll('.flight-art img')
  const caption = section.querySelector('.flight-view figcaption')
  const description = caption.textContent
  const explore = section.querySelector('#explore-model')
  const zoom = section.querySelector('.roof-zoom')
  const zoomLabel = zoom.querySelector('span')
  function detail(active) {
    section.classList.toggle('detail', active)
    zoomLabel.textContent = active ? 'Alejar' : 'Ver anclaje'
  }
  zoom.onclick = () => detail(!section.classList.contains('detail'))
  function status() {
    const img = images[Number(section.dataset.leg)]
    zoom.hidden = img !== images[0] || !img.naturalWidth
    caption.textContent = !img.complete
      ? 'Preparando vista…'
      : img.naturalWidth
        ? description
        : 'Vista no disponible'
  }
  function display(index) {
    detail(false)
    section.dataset.leg = index
    explore.href = ['modelo.html#paracaidas', 'modelo.html#plegado', 'modelo.html'][index]
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-pressed', String(i === index))
      images[i].hidden = i !== index
    })
    status()
  }
  tabs.forEach((tab, i) => {
    tab.disabled = false
    tab.onclick = () => display(i)
    tab.onkeydown = (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
      if (!step) return
      event.preventDefault()
      const next = (i + step + tabs.length) % tabs.length
      tabs[next].focus()
      display(next)
    }
    images[i].onload = images[i].onerror = status
  })
  section.classList.add('selectable')
  status()
})()

;(() => {
  const figure = document.querySelector('.lift')
  const video = figure.querySelector('video')
  if (!video.canPlayType('video/mp4')) return
  const toggle = figure.querySelector('.lift-toggle')
  const label = toggle.querySelector('span')
  const phase = figure.querySelector('.lift-phase')
  const seek = figure.querySelector('input')
  const error = figure.querySelector('.lift-error')
  let pending = null
  let frame

  function position(percent) {
    const value = Math.round(percent)
    const name =
      value < 11 || value >= 89
        ? 'En tierra'
        : value < 40
          ? 'Ascenso'
          : value < 60
            ? 'En vuelo'
            : 'Aterrizaje'
    if (phase.textContent !== name) phase.textContent = name
    seek.value = value
    seek.style.setProperty('--pos', percent + '%')
    seek.setAttribute('aria-valuetext', name + ', ' + value + ' %')
  }
  function sync() {
    cancelAnimationFrame(frame)
    if (pending === null && video.duration) position((100 * video.currentTime) / video.duration)
    const playing = !video.paused && !video.ended
    toggle.classList.toggle('playing', playing)
    label.textContent = playing
      ? 'Pausar'
      : video.ended || seek.value === '100'
        ? 'Repetir'
        : video.currentTime || pending
          ? 'Continuar'
          : 'Despegar'
  }
  function progress() {
    if (!video.duration || video.paused || video.ended) return
    position((100 * video.currentTime) / video.duration)
    frame = requestAnimationFrame(progress)
  }
  function failed() {
    video.pause()
    pending = null
    error.hidden = false
    error.textContent = 'No se ha podido cargar la animación. Comprueba tu conexión.'
    toggle.classList.remove('playing')
    label.textContent = 'Reintentar'
  }
  toggle.onclick = () => {
    if (!video.paused) return video.pause()
    if (!error.hidden) {
      error.hidden = true
      video.load()
    }
    if (video.ended || seek.value === '100') {
      pending = null
      video.currentTime = 0
    }
    video.play().catch((e) => {
      if (e.name !== 'AbortError') failed()
    })
  }
  function moveTo(percent) {
    pending = null
    video.currentTime = (video.duration * percent) / 100
    sync()
  }
  seek.oninput = () => {
    video.pause()
    const value = seek.valueAsNumber
    position(value)
    if (video.duration) return moveTo(value)
    // El primer gesto puede ser mover la barra antes de pulsar Despegar.
    if (pending === null) {
      error.hidden = true
      video.preload = 'auto'
      video.load()
    }
    pending = value
  }
  video.onloadedmetadata = () => {
    if (pending !== null) moveTo(pending)
  }
  video.onplay = sync
  video.onplaying = () => {
    sync()
    progress()
  }
  video.onended = video.onpause = () => {
    if (error.hidden) sync()
  }
  video.onerror = video.querySelector('source').onerror = failed
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) video.pause()
  })
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      if (!entries[entries.length - 1].isIntersecting) video.pause()
    }).observe(figure)
  }
  // En algunos móviles la notificación de visibilidad se retrasa al volver al inicio.
  video.addEventListener('timeupdate', () => {
    if (video.paused || video.ended) return
    const { top, bottom } = figure.getBoundingClientRect()
    if (bottom <= 0 || top >= window.innerHeight) video.pause()
  })
  video.controls = false
  figure.querySelector('.lift-controls').hidden = false
  phase.hidden = false
})()
