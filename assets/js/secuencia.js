// Los rótulos del vídeo y la lista de capítulos cuentan la misma secuencia.
// Sin JavaScript se mantienen el reproductor nativo y el texto de las cuatro etapas.
;(() => {
  const film = document.getElementById('clip-r4')
  const screen = film.parentElement
  const chapters = [...document.querySelectorAll('.clip-chapters button')]
  const error = document.querySelector('.clip-error')
  const start = chapters.map((b) => Number(b.dataset.start))
  const bar = screen.querySelector('.clip-bar')
  const toggle = bar.querySelector('.clip-toggle')
  const label = toggle.querySelector('span')
  const full = bar.querySelector('.clip-full')
  const clock = bar.querySelector('.clip-time')
  const range = bar.querySelector('input')
  const source = film.querySelector('source')
  let pending = null
  let chosen = -1
  let retriedSeek = false

  function update() {
    const t = pending ?? film.currentTime
    const index = Math.max(0, start.filter((s) => s <= t + 1 / 60).length - 1)
    if (index !== chosen) {
      chosen = index
      chapters.forEach((b, i) => {
        if (i === index) b.setAttribute('aria-current', 'step')
        else b.removeAttribute('aria-current')
      })
    }
    const playing = !film.paused && !film.ended
    toggle.classList.toggle('playing', playing)
    label.textContent = !error.hidden
      ? 'Reintentar'
      : playing
        ? 'Pausar'
        : film.ended
          ? 'Repetir'
          : t > 0
            ? 'Continuar'
            : 'Reproducir'
    range.value = t
    const secs = Math.floor(t)
    clock.textContent = '00:' + String(secs).padStart(2, '0')
    range.setAttribute(
      'aria-valuetext',
      chapters[index].querySelector('strong').textContent + ', ' + secs + ' s',
    )
  }
  function failed() {
    pending ??= film.currentTime
    film.pause()
    error.hidden = false
    update()
  }
  // En algunos móviles preload="none" no basta para evitar la petición inicial.
  // El navegador elige la fuente directamente cuando JavaScript está desactivado.
  function prepare() {
    if (!film.hasAttribute('src') || film.error || !error.hidden) {
      error.hidden = true
      retriedSeek = false
      film.preload = 'auto'
      film.src = source.src
    }
  }
  function seek() {
    if (pending === null || film.readyState < 1) return
    film.currentTime = pending
  }
  // Conserva el capítulo elegido hasta que el navegador confirme el salto.
  function settled(event) {
    if (!film.seeking && pending !== null && film.readyState >= 1) {
      const delta = film.currentTime - pending
      if (event.type === 'seeked') {
        // WebKit puede confirmar el primer salto en el segundo cero. Repetirlo solo una vez.
        if (!retriedSeek && (delta < -0.1 || (film.paused && delta > 0.1))) {
          retriedSeek = true
          seek()
          return
        }
        pending = null
      } else if (Math.abs(delta) < 0.04 || (!film.paused && delta >= 0) || film.ended) pending = null
    }
    update()
  }
  function play() {
    if (film.ended && pending === null) pending = 0
    prepare()
    seek()
    film.play().catch((e) => {
      if (e.name !== 'AbortError') failed()
    })
    update()
  }
  function togglePlay() {
    if (film.paused || film.ended) play()
    else film.pause()
  }
  range.oninput = () => {
    retriedSeek = false
    pending = range.valueAsNumber
    film.pause()
    prepare()
    seek()
    update()
  }
  chapters.forEach((b, i) => {
    b.disabled = false
    b.onclick = (e) => {
      const { top, bottom } = screen.getBoundingClientRect()
      if (top < 0 || bottom > innerHeight) {
        if (e.detail === 0) toggle.focus({ preventScroll: true })
        screen.scrollIntoView({ block: 'center', behavior: 'instant' })
      }
      retriedSeek = false
      pending = start[i]
      play()
    }
  })
  toggle.onclick = film.onclick = togglePlay
  film.onloadedmetadata = () => {
    range.max = film.duration
    seek()
    update()
  }
  for (const name of ['play', 'pause', 'ended']) film.addEventListener(name, update)
  for (const name of ['playing', 'timeupdate', 'seeked']) film.addEventListener(name, settled)
  film.onerror = failed
  error.querySelector('button').onclick = () => {
    toggle.focus({ preventScroll: true })
    play()
  }

  full.hidden = !(document.fullscreenEnabled || film.webkitEnterFullscreen)
  full.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (document.fullscreenEnabled) await screen.requestFullscreen()
      else film.webkitEnterFullscreen()
      syncFullscreen()
    } catch {
      full.hidden = true
    }
  }
  function syncFullscreen() {
    const on = document.fullscreenElement === screen || !!film.webkitDisplayingFullscreen
    full.setAttribute('aria-pressed', String(on))
    full.title = on ? 'Salir de pantalla completa' : 'Pantalla completa'
    full.setAttribute('aria-label', full.title)
  }
  document.addEventListener('fullscreenchange', syncFullscreen)
  film.addEventListener('webkitbeginfullscreen', syncFullscreen)
  film.addEventListener('webkitendfullscreen', syncFullscreen)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && document.pictureInPictureElement !== film) film.pause()
  })
  if ('IntersectionObserver' in window) {
    let visible = false
    const separate = () =>
      document.pictureInPictureElement === film ||
      film.webkitDisplayingFullscreen ||
      document.fullscreenElement === screen
    new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting
      if (!visible && !film.paused && !separate()) film.pause()
    }).observe(film)

    // Al girar el móvil, la altura del visor de arriba cambia. Mantener el
    // vídeo a la vista sin mover la página si el lector ya salió de la sección.
    function keepFrame() {
      if (!visible || separate() || (film.paused && location.hash !== '#secuencia')) return
      const { top, bottom } = screen.getBoundingClientRect()
      if (top < 0 || bottom > innerHeight) screen.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
    matchMedia('(orientation: portrait)').addEventListener('change', keepFrame)
    matchMedia('(max-width: 820px)').addEventListener('change', keepFrame)
  }
  film.controls = false
  bar.hidden = false
  update()
})()
