;(() => {
  const $ = (s) => document.querySelector(s),
    $$ = (s) => document.querySelectorAll(s)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  $('#year').textContent = new Date().getFullYear()
  const progress = $('.fund progress')
  if (progress) {
    const share = (progress.value * 100) / progress.max
    const amount = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, useGrouping: 'always' })
    $('.fund').style.setProperty('--share', share)
    const collected = amount.format(progress.value)
    $('.fund strong').textContent = collected + ' €'
    $('.fund strong').classList.toggle('long-amount', collected.length > 4)
    $('.fund-goal').textContent = 'Objetivo de ' + amount.format(progress.max) + ' €'
    const remainder = progress.max - progress.value
    $('.fund-left').textContent =
      remainder > 0
        ? Math.floor(share) +
          ' % · ' +
          (remainder === 1 ? 'Falta ' : 'Faltan ') +
          amount.format(remainder) +
          ' €'
        : '100 % · Objetivo alcanzado'
  }
  const menu = $('#menu'),
    nav = $('#nav')
  function toggle(open) {
    menu.setAttribute('aria-expanded', String(open))
    menu.setAttribute('aria-label', open ? 'Cerrar el menú' : 'Menú de navegación')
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
  // Solo el desplazamiento del lector hace volver la cabecera. Los enlaces
  // internos y el ajuste automático del visor dejan el destino despejado.
  const mast = $('.mast')
  mast.classList.add('follow')
  let lastY = window.scrollY
  let backtrack = 0
  let scrollingBack = false
  let touchY = 0
  function moveHeader() {
    const y = Math.max(0, window.scrollY)
    const delta = lastY - y
    lastY = y
    if (delta < 0 || !scrollingBack) backtrack = 0
    else backtrack += delta
    mast.classList.toggle('scrolled', y > 8)
    if (y < 36 || backtrack > 54) mast.classList.remove('tucked')
    else if (y > 56 && !nav.classList.contains('open')) mast.classList.add('tucked')
  }
  window.addEventListener(
    'wheel',
    (e) => {
      scrollingBack = e.deltaY < 0
    },
    { passive: true },
  )
  window.addEventListener(
    'touchstart',
    (e) => {
      touchY = e.touches[0].clientY
    },
    { passive: true },
  )
  window.addEventListener(
    'touchmove',
    (e) => {
      scrollingBack = e.touches.length === 1 && e.touches[0].clientY > touchY
      touchY = e.touches[0].clientY
    },
    { passive: true },
  )
  document.addEventListener('pointerdown', () => {
    scrollingBack = false
  })
  document.addEventListener('keydown', (e) => {
    scrollingBack = e.key === 'PageUp' || e.key === 'ArrowUp'
  })
  window.addEventListener('scroll', moveHeader, { passive: true })
  window.addEventListener('pageshow', () => {
    toggle(false)
    moveHeader()
  })
  moveHeader()
  const film = $('#film')
  if (film) {
    const v = film.querySelector('video')
    $$('[data-film]').forEach(
      (button) =>
        (button.onclick = (event) => {
          if (
            !film.showModal ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            event.metaKey ||
            event.button !== 0
          )
            return
          event.preventDefault()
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
  // El diario añade sus vídeos después de cargar la página.
  document.addEventListener(
    'play',
    (event) => {
      if (event.target.tagName !== 'VIDEO') return
      $$('video').forEach((video) => {
        if (event.target !== video && !video.paused) video.pause()
      })
    },
    true,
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
    const views = $$('.view-strip button')
    const switcher = $('.switcher')
    switcher.hidden = false
    function selectView(index) {
      const next = (index + frames.length) % frames.length
      if (next === n) return
      stopSpin()
      n = next
      views.forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)))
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
      if (!reduced.matches && pic.animate)
        pic.animate(
          [
            { opacity: 0.25, transform: 'scale(.93) rotate(-3deg)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 480, easing: 'ease-out' },
        )
    }
    $$('[data-switch]').forEach((b) => (b.onclick = () => selectView(n + Number(b.dataset.switch))))
    views.forEach((button, index) => (button.onclick = () => selectView(index)))
    function arrow(event) {
      if (event.metaKey || event.altKey || event.ctrlKey) return
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
      if (!step) return
      event.preventDefault()
      selectView(n + step)
      if (event.target.matches('[data-slide]')) views[n].focus({ preventScroll: true })
    }
    switcher.addEventListener('keydown', arrow)
    air.addEventListener('keydown', arrow)
    // Keep vertical scrolling and pinch zoom native. A completed horizontal
    // gesture must not also follow the link to the 3D viewer.
    let start,
      suppressClick = false
    air.addEventListener('pointerdown', (e) => {
      suppressClick = false
      start = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null
      if (start && e.pointerType === 'mouse') air.setPointerCapture(e.pointerId)
    })
    // Firefox on hybrid devices can emit only mouse events for a mouse drag.
    air.addEventListener('mousedown', (e) => {
      if (!start && e.button === 0) start = { x: e.clientX, y: e.clientY, id: 'mouse' }
    })
    air.addEventListener('pointercancel', () => (start = null))
    function finishSwipe(e) {
      if (!start || start.id !== (e.pointerId ?? 'mouse')) return
      const dx = e.clientX - start.x,
        dy = e.clientY - start.y
      start = null
      if (Math.abs(dx) < 38 || Math.abs(dx) < 1.6 * Math.abs(dy)) return
      suppressClick = true
      selectView(n + (dx < 0 ? 1 : -1))
    }
    air.addEventListener('pointerup', finishSwipe)
    window.addEventListener('mouseup', finishSwipe)
    window.addEventListener('blur', () => {
      start = null
      suppressClick = false
    })
    air.addEventListener('click', (e) => {
      if (suppressClick && e.detail !== 0) e.preventDefault()
      suppressClick = false
    })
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
    'Pulsa «Persona» o «Humo» para ampliar la zona. Después elige «Mapa» para situarla en el terreno.',
    'Mapa simulado. Pulsa «Persona» o «Humo» para ver qué tendría que revisar el equipo en tierra.',
  ]
  $$('.demo').forEach((demo) => {
    const buttons = demo.querySelectorAll('[data-step]')
    const map = demo.querySelector('.map')
    const pins = map.querySelectorAll('[data-alert]')
    const caption = demo.querySelector('figcaption')
    const targets = demo.querySelectorAll('[data-object]')
    const reset = demo.querySelector('.detail-object')
    const section = demo.closest('.band')
    const inspect = section.querySelector('.inspection')
    const instruction = section.querySelector('[data-instruction]')
    const prompts = [
      instruction?.textContent,
      'Spark ha marcado dos zonas de la imagen. Amplía cada una para ver qué ha encontrado y después sitúala en el mapa.',
      'En tierra, el equipo recibe los dos avisos. Elige un punto del mapa para ver qué habría que comprobar antes de actuar.',
    ]
    const evidence = inspect?.querySelectorAll('[data-inspect]')
    const forward = inspect?.querySelector('[data-forward]')
    const image = demo.querySelector('.screen img')
    const reducedView = matchMedia('(max-width:820px)')
    const messages = [
      'Persona en el sendero. La imagen permite señalar dónde buscar. El equipo tendría que confirmar si se trata de la persona desaparecida.',
      'Posible humo entre los pinos. El equipo tendría que contrastar la imagen con otras tomas para descartar polvo o niebla.',
    ]
    const closeups = [
      'Una persona de naranja en el sendero. Verla en la imagen no basta para saber si necesita ayuda.',
      'Humo entre los pinos. Antes de dar la alerta habría que comprobar si es humo, polvo o niebla.',
    ]
    let active = -1
    function view(k, index = -1) {
      const enlarged = k === 1 && index !== -1
      active = index
      demo.dataset.state = k
      if (enlarged) demo.dataset.zoom = index
      else delete demo.dataset.zoom
      image.alt = enlarged
        ? closeups[index]
        : 'Escena simulada con una persona en un sendero y humo al fondo.'
      image.setAttribute('aria-hidden', String(k === 2))
      map.setAttribute('aria-hidden', String(k !== 2))
      pins.forEach((pin, i) => pin.setAttribute('aria-pressed', String(k === 2 && i === index)))
      targets.forEach((target, i) => {
        target.hidden = k !== 1 || enlarged
        target.setAttribute('aria-pressed', String(enlarged && i === index))
      })
      if (reset) reset.hidden = !enlarged
      buttons.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === k)))
      caption.textContent = index === -1 ? steps[k] : k === 2 ? messages[index] : closeups[index]
      if (instruction) instruction.textContent = prompts[k]
      if (inspect) {
        inspect.hidden = false
        inspect.querySelector('.evidence').hidden = k === 0
        evidence.forEach((control, i) => control.setAttribute('aria-pressed', String(i === index)))
        forward.textContent = ['Mostrar detecciones', 'Ver en el mapa', 'Volver a la cámara'][k]
      }
    }
    function onScreen() {
      const rect = demo.getBoundingClientRect()
      if (reducedView.matches && (rect.top < 0 || rect.bottom > innerHeight))
        demo.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'instant' : 'smooth' })
    }
    function close() {
      const prior = active
      view(1)
      targets[prior]?.focus({ preventScroll: true })
    }
    targets.forEach(
      (target, i) =>
        (target.onclick = () => {
          view(1, i)
          reset.focus({ preventScroll: true })
        }),
    )
    if (reset) reset.onclick = close
    section.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && demo.dataset.zoom !== undefined) {
        e.preventDefault()
        close()
      }
    })
    pins.forEach((pin, i) => (pin.onclick = () => view(2, i)))
    buttons.forEach((tab, k) => (tab.onclick = () => view(k, k === 2 ? active : -1)))
    evidence?.forEach(
      (control, i) =>
        (control.onclick = () => {
          view(1, i === active && demo.dataset.state === '1' ? -1 : i)
          onScreen()
        }),
    )
    if (forward)
      forward.onclick = () => {
        const k = (Number(demo.dataset.state) + 1) % 3
        view(k, k === 2 ? active : -1)
        onScreen()
      }
    view(Number(demo.dataset.state))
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
    const presets = $$('.amount-presets button')
    const proposal = new Map([
      [
        'material',
        'Hola, nos gustaría aportar material para el prototipo. ¿Qué componentes o consumibles os hacen falta ahora?',
      ],
      [
        'acceso',
        'Hola, colaboramos con SuarezSat y nos gustaría solicitar acceso a los recursos de marca para patrocinadores.',
      ],
      [
        'espacio',
        'Hola, nos gustaría ofrecer un espacio para los ensayos del dron. ¿Qué condiciones necesitáis para las pruebas?',
      ],
    ]).get(q.get('apoyo'))
    const copy = $('.copy-address')
    if (copy && navigator.clipboard?.writeText) {
      copy.hidden = false
      copy.onclick = async () => {
        const address = $('.address')
        try {
          await navigator.clipboard.writeText(address.textContent.trim())
          $('#copy-result').textContent = 'Correo copiado.'
        } catch {
          const selection = window.getSelection()
          selection.selectAllChildren(address)
          $('#copy-result').textContent = 'Correo seleccionado. Puedes copiarlo manualmente.'
        }
      }
    }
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
      if ($('#proposal-note')) $('#proposal-note').hidden = !active
      if ($('#write-title'))
        $('#write-title').textContent = motivo.value === 'patrocinio' ? 'Tu propuesta' : 'Escribe al equipo'
      $('#news-info').hidden = motivo.value !== 'newsletter'
      const value = donation.valueAsNumber
      const valid = active && donation.validity.valid && value > 0
      presets.forEach((b) =>
        b.setAttribute('aria-pressed', String(valid && value === Number(b.dataset.amount))),
      )
      const orbit = valid ? orbits.find((item) => value >= item.min) : null
      tier.value = orbit?.name || ''
      tier.disabled = !orbit
      benefits.textContent = orbit
        ? orbit.name + ' · ' + orbit.benefit
        : valid
          ? 'Puedes aportar la cantidad que quieras. Las órbitas empiezan en 10 €.'
          : motivo.value === 'patrocinio' && !donation.validity.badInput
            ? 'Para colaborar con material o un espacio de ensayo puedes dejar el importe en blanco.'
            : ''
      logo.hidden = !orbit || orbit.min !== 100
      logoBox.disabled = logo.hidden
      if (logo.hidden) logoBox.checked = false
      let next = ''
      if (motivo.value === 'patrocinio' && !donation.value && proposal) next = proposal
      if (motivo.value === 'voluntariado' && topic === 'voluntariado')
        next =
          'Hola, me gustaría colaborar como mentor y conocer los retos técnicos en los que estáis trabajando.'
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
    if (presets.length) {
      $('.amount-presets').hidden = false
      presets.forEach((b) => {
        b.onclick = () => {
          donation.value = b.getAttribute('aria-pressed') === 'true' ? '' : b.dataset.amount
          updateSupport()
        }
      })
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
    const phase = panel.querySelector('#arm-phase')
    if (phase)
      phase.textContent = i === 0 ? 'Plegado' : i < 20 ? 'Primer par' : i < 40 ? 'Segundo par' : 'Abierto'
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
