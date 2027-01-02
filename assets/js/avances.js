;(() => {
  const $ = (id) => document.getElementById(id)
  const feed = $('diary-feed'),
    status = $('diary-status'),
    more = $('diary-more'),
    retry = $('diary-retry'),
    filter = $('diary-month'),
    count = $('diary-count'),
    archive = $('diary-archive')
  const config = window.SUAREZSAT_DIARY
  const days = new Map(),
    seen = new Set(),
    months = new Set()
  const timeFormat = new Intl.DateTimeFormat('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Madrid',
  })
  const monthFormat = new Intl.DateTimeFormat('es-ES', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Madrid',
  })
  let cursor = null,
    newest = '',
    loaded = false,
    loading = false
  if (!feed) return
  function element(tag, className, text) {
    const node = document.createElement(tag)
    if (className) node.className = className
    if (text) node.textContent = text
    return node
  }
  // Si el equipo edita cualquiera de estas entradas en el panel, prevalece la nueva versión.
  const editions = {
    '250bdc41-ad19-45ab-bc50-19ce70d207da': {
      originalTitle: 'Nuevos videos y simulaciones',
      originalBody:
        'Subimos nuevos videos a redes y hicimos varias simualciones del dron y pruebas, Vibracion corregida.',
      title: 'Corregimos la vibración del dron',
      body: 'Ajustamos la respuesta de los tres ejes y filtramos el ruido de los motores. En el vídeo puedes seguir la inclinación del dron y su consumo de corriente durante el ensayo.',
      series: 'Telemetría',
      link: 'multimedia.html#ajuste',
      label: 'Cómo lo resolvimos',
    },
    'af15aa33-6e3e-403b-99dc-72a19fad5e46': {
      originalTitle: 'Primera integracion en este panel',
      originalBody: 'Aqui se veran avances cuando los podamos subir sobre el proyecto.',
      title: 'Pruebas de vuelo en el instituto',
      body: 'Abrimos la bitácora con un ensayo de nuestro prototipo anterior. Primero volamos en interior. En el patio, varios compañeros sostuvieron una tela para amortiguar la caída.',
      series: 'Ensayo de vuelo',
      link: 'mission.html#vuelo',
      label: 'Comparar con la R4',
    },
  }
  function render(entry) {
    if (!entry?.id || seen.has(entry.id) || !/^\d{4}-\d{2}-\d{2}$/.test(entry.day)) return
    const date = new Date(entry.day + 'T12:00:00Z')
    const stamp = new Date(entry.published_at)
    if (Number.isNaN(date.getTime()) || Number.isNaN(stamp.getTime())) return
    const archived = editions[entry.id]
    const story =
      archived && entry.title === archived.originalTitle && entry.body === archived.originalBody
        ? archived
        : null
    seen.add(entry.id)
    let day = days.get(entry.day)
    if (!day) {
      const section = element('section', 'diary-day')
      section.dataset.month = entry.day.slice(0, 7)
      const time = element('time', 'diary-date')
      time.dateTime = entry.day
      const dayNumber = element('span', 'diary-date-number', entry.day.slice(-2))
      dayNumber.setAttribute('aria-hidden', 'true')
      time.setAttribute(
        'aria-label',
        date.toLocaleDateString('es-ES', { dateStyle: 'long', timeZone: 'Europe/Madrid' }),
      )
      time.append(dayNumber, element('span', 'diary-date-label', monthFormat.format(date)))
      const heading = element('h2')
      heading.id = `dia-${entry.day}`
      heading.append(time)
      section.setAttribute('aria-labelledby', heading.id)
      day = element('div', 'diary-day-entries')
      section.append(heading, day)
      feed.append(section)
      days.set(entry.day, day)
      if (!months.has(section.dataset.month)) {
        months.add(section.dataset.month)
        const option = element('option', '', monthFormat.format(date))
        option.value = section.dataset.month
        filter.append(option)
      }
    }
    const article = element('article', 'diary-entry')
    article.id = `avance-${entry.id}`
    const copy = element('div', 'diary-copy')
    const meta = element('div', 'diary-entry-meta')
    const time = element('time', '', timeFormat.format(stamp))
    time.dateTime = entry.published_at
    const title = story?.title || entry.title
    meta.append(element('span', 'diary-label', story?.series || 'Bitácora del equipo'), time)
    copy.append(meta)
    if (title) copy.append(element('h3', '', title))
    if (entry.body) copy.append(element('p', 'diary-body', story?.body || entry.body))
    if (story) {
      const related = element('a', 'textlink', story.label)
      related.href = story.link
      const arrow = element('span', '', '→')
      arrow.setAttribute('aria-hidden', 'true')
      related.append(arrow)
      copy.append(related)
    }
    article.append(copy)
    // La foto de la mesa es ajena al ensayo. Se conserva en el panel.
    const files = Array.isArray(entry.media)
      ? entry.media.filter(
          (file) =>
            file?.url && typeof file.type === 'string' && file.id !== '42ac9693-37b4-4b26-a0cf-d86f1751d050',
        )
      : []
    if (files.length) {
      const gallery = element('div', 'diary-media-grid')
      files.forEach((file) => {
        let mediaUrl
        try {
          mediaUrl = new URL(file.url, config.apiBase)
        } catch {
          return
        }
        if (mediaUrl.origin !== new URL(config.apiBase).origin || !mediaUrl.pathname.startsWith('/media/'))
          return
        const figure = element('figure', 'diary-media')
        let media
        if (file.type.startsWith('image/')) {
          media = element('img')
          media.alt = file.caption || entry.title || 'Foto del proyecto SuarezSat'
          media.loading = 'lazy'
          media.decoding = 'async'
          media.src = mediaUrl.href
          const link = element('a')
          link.href = mediaUrl.href
          link.target = '_blank'
          link.rel = 'noopener'
          link.setAttribute('aria-label', `Ampliar: ${media.alt}`)
          link.append(media)
          figure.append(link)
        } else if (file.type.startsWith('video/')) {
          figure.classList.add('diary-media--video')
          media = element('video')
          media.controls = true
          media.preload = 'none'
          media.playsInline = true
          const historical = {
            '4c7e107e-a867-40e6-9bd5-7c8ab570d200': [
              'prueba',
              'ensayo',
              '9 / 16',
              'Prototipo anterior · 17 s',
            ],
            'fa1116d7-3b65-4616-ac10-511afbc1bc6a': [
              'simulador',
              'telemetria',
              '16 / 9',
              'Datos del ensayo · 44 s',
            ],
          }[file.id]
          if (historical) {
            figure.classList.add('diary-recording')
            media.style.aspectRatio = historical[2]
            media.poster = 'assets/visual/' + historical[0] + '.webp'
            const cc = element('track')
            cc.kind = 'captions'
            cc.srclang = 'es'
            cc.label = 'Español'
            cc.src = 'videos_multimedia/' + historical[1] + '.vtt'
            media.append(cc)
          } else media.poster = 'assets/visual/portada.webp'
          const frame = element('div', 'diary-video-frame')
          media.addEventListener('loadedmetadata', () => {
            if (media.videoWidth && media.videoHeight) {
              const ratio = media.videoWidth / media.videoHeight
              figure.style.setProperty('--video-width', `${Math.min(760, 560 * ratio)}px`)
              media.style.aspectRatio = String(ratio)
            }
          })
          media.setAttribute('aria-label', historical?.[3] || file.caption || title || 'Vídeo de SuarezSat')
          // Reproducir la copia optimizada con subtítulos y conservar el enlace al original.
          media.src = historical ? 'videos_multimedia/' + historical[1] + '.mp4' : mediaUrl.href
          media.append(element('p', '', 'Tu navegador no puede reproducir este vídeo.'))
          frame.append(media)
          figure.append(frame)
          const credit = element('figcaption', 'diary-credit')
          const caption = file.caption === 'Pruebas recientes del Dron' ? '' : file.caption
          if (caption || historical) credit.append(element('span', '', caption || historical[3]))
          const original = element('a', 'diary-video-link', 'Abrir vídeo ↗')
          original.href = mediaUrl.href
          original.target = '_blank'
          original.rel = 'noopener'
          original.setAttribute('aria-label', 'Abrir vídeo en otra pestaña. ' + (title || 'SuarezSat'))
          credit.append(original)
          figure.append(credit)
        } else return
        let retries = 0
        media.addEventListener('error', () => {
          if (retries++ < 2)
            setTimeout(() => {
              media.src = `${mediaUrl.href}?retry=${retries}`
            }, 60000)
        })
        if (file.caption && media.tagName === 'IMG') figure.append(element('figcaption', '', file.caption))
        gallery.append(figure)
      })
      if (gallery.childElementCount === 1 && gallery.firstChild.matches('.diary-recording'))
        article.classList.add('recorded')
      if (gallery.childElementCount) article.append(gallery)
    }
    day.append(article)
  }
  function applyFilter() {
    let n = 0,
      d = 0
    feed.querySelectorAll('.diary-day').forEach((section) => {
      section.hidden = Boolean(filter.value && section.dataset.month !== filter.value)
      if (section.hidden) {
        section.querySelectorAll('video').forEach((v) => v.pause())
        return
      }
      n += section.querySelectorAll('.diary-entry').length
      d++
    })
    count.textContent =
      n +
      (n === 1 ? ' avance' : ' avances') +
      ' · ' +
      d +
      (d === 1 ? ' día' : ' días') +
      (cursor ? ' cargados' : '')
    if (n && retry.hidden)
      status.textContent = filter.value
        ? 'Mostrando ' + filter.selectedOptions[0].textContent + '.'
        : 'Las publicaciones más recientes aparecen primero.'
  }
  async function readPage(after) {
    if (!config?.apiBase) throw new Error('Bitácora sin configurar.')
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15000)
    try {
      const url = new URL('/api/entries', config.apiBase)
      if (after) url.searchParams.set('cursor', after)
      const response = await fetch(url, { signal: controller.signal, cache: 'no-store' })
      if (!response.ok) throw new Error('No se ha podido cargar el diario.')
      const data = await response.json()
      if (!Array.isArray(data.entries)) throw new Error('Respuesta inesperada.')
      return data
    } finally {
      clearTimeout(timeout)
    }
  }
  function showPage(data) {
    if (!cursor) newest = JSON.stringify(data.entries)
    data.entries.forEach(render)
    cursor = data.nextCursor
    loaded = true
    more.hidden = !cursor
    retry.hidden = true
    archive.hidden = true
    const hasEntries = seen.size > 0
    $('diary-toolbar').hidden = !hasEntries
    $('diary-filter').hidden = months.size < 2
    $('diary-empty').hidden = hasEntries
    $('diary-footnote').hidden = !hasEntries
    $('diary-actions').hidden = !cursor
    status.hidden = !hasEntries
    status.textContent = ''
    applyFilter()
  }
  async function load() {
    if (loading) return
    loading = true
    feed.setAttribute('aria-busy', 'true')
    more.disabled = true
    retry.hidden = true
    archive.hidden = true
    status.hidden = false
    status.textContent = loaded ? 'Cargando más días…' : 'Abriendo la bitácora…'
    try {
      showPage(await readPage(cursor))
    } catch {
      status.textContent = loaded
        ? 'No hemos podido cargar los días anteriores.'
        : 'La bitácora no responde. Puedes ver los ensayos en Multimedia o volver a intentarlo.'
      retry.hidden = false
      more.hidden = true
      archive.hidden = loaded
      $('diary-empty').hidden = true
      $('diary-actions').hidden = false
    } finally {
      feed.setAttribute('aria-busy', 'false')
      loading = false
      more.disabled = false
    }
  }
  filter.addEventListener('change', applyFilter)
  more.addEventListener('click', load)
  retry.addEventListener('click', load)
  function reading() {
    return (
      document.hidden ||
      loading ||
      filter.value ||
      feed.contains(document.activeElement) ||
      [...feed.querySelectorAll('video')].some((v) => !v.paused)
    )
  }
  // Evitar que una actualización interrumpa un vídeo o una consulta por mes.
  setInterval(async () => {
    if (reading() || !config?.apiBase) return
    try {
      const data = await readPage()
      if (reading() || JSON.stringify(data.entries) === newest) return
      feed.replaceChildren()
      days.clear()
      seen.clear()
      months.clear()
      filter.options.length = 1
      cursor = null
      showPage(data)
    } catch {
      // Mantener la última página que se pudo leer.
    }
  }, 60000)
  load()
})()

// La clasificación funciona también cuando la bitácora está desconectada.
;(() => {
  const result = document.getElementById('resultado')
  if (!result?.showModal) return
  const proof = result.querySelector('.result-image')
  const photo = proof.querySelector('img')
  const status = result.querySelector('.result-info > span')
  const controls = result.querySelectorAll('[data-ranking]')
  const focused = photo.alt
  const general = document.querySelector('.proof-link img').alt
  function show(mode) {
    proof.dataset.view = mode
    controls.forEach((button) => button.setAttribute('aria-pressed', String(mode === button.dataset.ranking)))
    photo.alt = mode === 'equipo' ? focused : general
    status.textContent =
      mode === 'equipo' ? 'SuarezSat · 3.º con 10,00 puntos' : 'Los tres primeros equipos obtuvimos un 10,00.'
  }
  document.querySelectorAll('.rank-proof a').forEach((link) => {
    link.setAttribute('aria-haspopup', 'dialog')
    link.setAttribute('aria-controls', result.id)
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
      event.preventDefault()
      show('equipo')
      result.showModal()
      controls[0].focus({ preventScroll: true })
    })
  })
  controls.forEach((button) => (button.onclick = () => show(button.dataset.ranking)))
  result.querySelector('.dialog-close').onclick = () => result.close()
  result.addEventListener('click', (event) => {
    if (event.target !== result) return
    const box = result.getBoundingClientRect()
    if (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    )
      result.close()
  })
})()
