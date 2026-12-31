;(() => {
  const $ = (s) => document.querySelector(s),
    $$ = (s) => document.querySelectorAll(s)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  $('#year').textContent = new Date().getFullYear()
  const menu = $('#menu'),
    nav = $('#nav')
  function toggle(open) {
    menu.setAttribute('aria-expanded', String(open))
    nav.classList.toggle('open', open)
  }
  menu.onclick = () => {
    toggle(!nav.classList.contains('open'))
    if (nav.classList.contains('open')) nav.querySelector('a').focus()
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      toggle(false)
      menu.focus()
    }
  })
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#menu')) toggle(false)
  })
  document.addEventListener('focusin', (e) => {
    if (!e.target.closest('.mast')) toggle(false)
  })
  matchMedia('(max-width:1000px)').addEventListener('change', () => toggle(false))
  const film = $('#film')
  if (film) {
    const v = film.querySelector('video')
    $$('[data-film]').forEach(
      (button) =>
        (button.onclick = () => {
          film.showModal()
          v.currentTime = 0
          v.play().catch(() => {})
        }),
    )
    film.addEventListener('close', () => v.pause())
    film.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]') || e.target === film) film.close()
    })
  }
  $$('video').forEach((v) =>
    v.addEventListener('play', () =>
      $$('video').forEach((w) => {
        if (v !== w) w.pause()
      }),
    ),
  )
  const air = $('#model-link')
  if (air) {
    const frames = [
      ['portada', 'Desplegado'],
      ['plegado', 'Plegado'],
      ['despiece', 'Despiece'],
      ['plano', 'Plano'],
    ]
    const spin = $('#hero-spin'),
      photo = air.querySelector('img'),
      source = air.querySelector('source')
    const alt = photo.alt
    let n = 0,
      spinning = false,
      request = 0
    // Load the Blender animation only when requested. A late response cannot
    // overwrite a different view after the visitor changes slides.
    function stopSpin() {
      request++
      if (spinning) {
        source.srcset = 'assets/visual/movil.webp'
        photo.src = 'assets/visual/portada.webp'
      }
      spinning = false
      spin.setAttribute('aria-pressed', 'false')
      spin.setAttribute('aria-busy', 'false')
      spin.querySelector('span').textContent = 'Girar hélices'
    }
    spin.hidden = false
    spin.onclick = async () => {
      if (spinning) return stopSpin()
      const current = ++request
      spinning = true
      spin.setAttribute('aria-busy', 'true')
      spin.querySelector('span').textContent = 'Cargando…'
      const animation = new Image()
      const mobile = matchMedia(source.media).matches
      animation.src = 'assets/visual/' + (mobile ? 'giro-movil' : 'giro') + '.webp'
      try {
        await animation.decode()
      } catch {
        if (current === request) {
          stopSpin()
          spin.querySelector('span').textContent = 'Reintentar'
        }
        return
      }
      if (current !== request) return
      source.srcset = animation.src
      photo.src = animation.src
      spin.setAttribute('aria-pressed', 'true')
      spin.setAttribute('aria-busy', 'false')
      spin.querySelector('span').textContent = 'Parar hélices'
    }
    if ('IntersectionObserver' in window)
      new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting && spinning) stopSpin()
      }).observe(air)
    $$('[data-switch]').forEach(
      (b) =>
        (b.onclick = () => {
          stopSpin()
          n = (n + Number(b.dataset.switch) + frames.length) % frames.length
          spin.hidden = n !== 0
          const [src, label] = frames[n],
            pic = air.querySelector('picture')
          source.srcset = 'assets/visual/' + (n === 0 ? 'movil' : src) + '.webp'
          photo.src = 'assets/visual/' + src + '.webp'
          photo.alt = n === 0 ? alt : 'Prototipo SuarezSat · ' + label
          air.href = 'modelo.html' + (['plegado', 'despiece'].includes(src) ? '#' + src : '')
          air.dataset.vista = src
          const mobileLabel = $('.small-shot')
          if (mobileLabel) mobileLabel.textContent = label
          $('#shot').textContent =
            String(n + 1).padStart(2, '0') + ' / ' + String(frames.length).padStart(2, '0') + '   ' + label
          if (!reduced.matches)
            pic.animate(
              [
                { opacity: 0.25, transform: 'scale(.93) rotate(-3deg)' },
                { opacity: 1, transform: 'none' },
              ],
              { duration: 480, easing: 'ease-out' },
            )
        }),
    )
    if (matchMedia('(pointer:fine)').matches) {
      air.onpointermove = (e) => {
        if (reduced.matches) return
        const r = air.getBoundingClientRect()
        air.style.transform =
          'perspective(1000px) rotateY(' +
          ((e.clientX - r.left) / r.width - 0.5) * 8 +
          'deg) rotateX(' +
          (0.5 - (e.clientY - r.top) / r.height) * 8 +
          'deg)'
      }
      air.onpointerleave = () => (air.style.transform = '')
    }
  }
  const steps = [
    'La cámara capta el terreno. Observa el sendero de la izquierda y la zona de pinos de la derecha.',
    'Spark busca indicios de humo, fuego y personas. Las marcas de esta escena son ilustrativas.',
    'Mapa simulado. Pulsa «Persona» o «Humo» para ver qué tendría que revisar el equipo en tierra.',
  ]
  $$('.demo').forEach((demo) => {
    const buttons = demo.querySelectorAll('[data-step]')
    const map = demo.querySelector('.map')
    const pins = map.querySelectorAll('[data-alert]')
    const caption = demo.querySelector('figcaption')
    const messages = [
      'Persona en el sendero. La imagen permite señalar dónde buscar. El equipo tendría que confirmar si se trata de la persona desaparecida.',
      'Posible humo entre los pinos. El equipo tendría que contrastar la imagen con otras tomas para descartar polvo o niebla.',
    ]
    pins.forEach(
      (pin) =>
        (pin.onclick = () => {
          pins.forEach((p) => p.setAttribute('aria-pressed', p === pin))
          caption.textContent = messages[pin.dataset.alert]
        }),
    )
    buttons.forEach(
      (b) =>
        (b.onclick = () => {
          const k = b.dataset.step
          map.setAttribute('aria-hidden', k !== '2')
          pins.forEach((p) => p.setAttribute('aria-pressed', 'false'))
          demo.dataset.state = k
          buttons.forEach((el) => el.setAttribute('aria-pressed', el === b))
          demo.querySelector('figcaption').textContent = steps[k]
        }),
    )
  })
  const motivo = $('#motivo')
  if (motivo) {
    const q = new URLSearchParams(location.search),
      topic = q.get('motivo'),
      level = q.get('nivel')
    if ([...motivo.options].some((o) => o.value === topic)) motivo.value = topic
    const support = $('#colaboracion')
    const donation = $('#aportacion')
    const tier = $('#opt-orbit')
    const benefits = $('#opt-level')
    const logo = $('#opt-logo')
    const logoBox = logo.querySelector('input')
    const message = $('#mensaje')
    const orbits = [
      {
        min: 100,
        name: 'Órbita Alta',
        benefit: 'Visibilidad en todos los canales y opción de solicitar el logo en el paracaídas y el dron.',
      },
      { min: 50, name: 'Órbita Media', benefit: 'Banner de apoyo y logo en todos nuestros canales.' },
      { min: 10, name: 'Órbita Baja', benefit: 'Tu nombre en el banner de apoyo.' },
    ]
    // Los enlaces de fichas anteriores también seleccionan la órbita vigente.
    if (
      topic === 'patrocinio' &&
      level &&
      /^\d{1,8}(?:[.,]\d{1,2})?$/.test(level) &&
      Number(level.replace(',', '.')) > 0
    )
      donation.value = level.replace(',', '.')
    let suggested = ''
    const euros = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 })
    function updateSupport() {
      const active = ['patrocinio', 'donaciones'].includes(motivo.value)
      support.hidden = !active
      support.disabled = !active
      $('#news-info').hidden = motivo.value !== 'newsletter'
      const value = donation.valueAsNumber
      const valid = active && donation.validity.valid && value > 0
      const orbit = valid ? orbits.find((item) => value >= item.min) : null
      tier.value = orbit?.name || ''
      tier.disabled = !orbit
      benefits.textContent = orbit
        ? orbit.name + ' · ' + orbit.benefit
        : valid
          ? 'Puedes aportar la cantidad que quieras. Las órbitas empiezan en 10 €.'
          : ''
      logo.hidden = !orbit || orbit.min !== 100
      logoBox.disabled = logo.hidden
      if (logo.hidden) logoBox.checked = false
      let next = ''
      if (motivo.value === 'patrocinio' && orbit)
        next =
          'Hola, nos gustaría colaborar con SuarezSat con una aportación de ' +
          euros.format(value) +
          ' € (' +
          orbit.name +
          '). ¿Cuáles son los siguientes pasos?'
      if (motivo.value === 'newsletter')
        next = 'Hola, colaboro con SuarezSat y me gustaría recibir la newsletter del equipo en este correo.'
      if (message.value === suggested) message.value = next
      suggested = next
    }
    motivo.addEventListener('change', updateSupport)
    donation.addEventListener('input', updateSupport)
    updateSupport()
    if (q.get('enviado') === '1') {
      const confirmation = $('.notice')
      confirmation.hidden = false
      confirmation.textContent = 'Gracias por escribirnos. Te responderemos por correo.'
      confirmation.scrollIntoView({ block: 'center' })
    }
  }
  // Keep content visible without JavaScript and respect reduced motion.
  if ('IntersectionObserver' in window && !reduced.matches) {
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          obs.unobserve(e.target)
          if (e.boundingClientRect.top > 40 && !reduced.matches)
            e.target.animate(
              [
                { transform: 'translateY(17px)', opacity: 0.5 },
                { transform: 'none', opacity: 1 },
              ],
              { duration: 550, easing: 'ease-out' },
            )
        }
      },
      { threshold: 0.07 },
    )
    $$('.split>div,.roster article,.levels a,.films article,.facts>div,.call').forEach((el) =>
      obs.observe(el),
    )
  }
})()

;(() => {
  const panel = document.querySelector('.sequence')
  if (!panel) return
  const control = document.getElementById('frame'),
    play = document.getElementById('animate'),
    art = panel.querySelector('.atlas')
  let frame = 0,
    playing = false,
    then = 0,
    loading
  function load() {
    if (loading) return loading
    const image = new Image()
    image.src = 'assets/visual/brazos.webp'
    loading = image
      .decode()
      .then(() => {
        art.style.backgroundImage = 'url("' + image.src + '")'
        art.classList.add('loaded')
        show(frame)
      })
      .catch(() => {
        panel.querySelector('.transport').innerHTML =
          '<a class="textlink" href="modelo.html">Abrir visor 3D →</a>'
        stop()
      })
    return loading
  }
  function show(i) {
    control.value = frame = i
    art.style.backgroundPosition = art.classList.contains('loaded')
      ? (i % 6) * 20 + '% ' + (Math.floor(i / 6) * 100) / 6 + '%'
      : 'center'
    control.setAttribute(
      'aria-valuetext',
      i === 0 ? 'Plegado' : i === 40 ? 'Desplegado' : i * 2.5 + ' % de la secuencia',
    )
  }
  function stop() {
    playing = false
    play.classList.remove('running')
    play.setAttribute('aria-label', 'Reproducir apertura')
  }
  function step(now) {
    if (!playing) return
    if (now - then >= 55) {
      then = now
      show(Math.min(40, frame + 1))
    }
    if (frame === 40) stop()
    else requestAnimationFrame(step)
  }
  play.onclick = async () => {
    if (playing) {
      stop()
      return
    }
    playing = true
    play.classList.add('running')
    play.setAttribute('aria-label', 'Pausar apertura')
    if (frame === 40) show(0)
    await load()
    requestAnimationFrame(step)
  }
  control.oninput = () => {
    stop()
    show(Number(control.value))
    load()
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !navigator.connection?.saveData) load()
      if (!entry.isIntersecting) stop()
    })
    observer.observe(panel)
  }
})()
