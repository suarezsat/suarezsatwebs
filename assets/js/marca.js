;(() => {
  const section = document.getElementById('marca')
  const get = (selector) => section.querySelector(selector)
  const canvas = get('canvas')
  const output = canvas.getContext('2d')
  const label = document.createElement('canvas')
  const pen = label.getContext('2d', { willReadFrequently: true })
  if (!output || !pen) return

  // Nine points on each curved surface, projected from the 1920 × 1408 renders.
  // Only the small area occupied by the logo is redrawn.
  const scenes = {
    r4: {
      caption: 'R4 · Vista inferior',
      ratio: 51 / 20.7,
      zoom: 2.7,
      x: [850, 1059, 1267, 831, 1039, 1248, 805, 1014, 1222],
      y: [804, 834, 865, 887, 918, 948, 958, 988, 1018],
    },
    vela: {
      caption: 'Paracaídas en cruz · Recreación',
      ratio: 112.5 / 54,
      zoom: 2.18,
      x: [832, 1096, 1344, 859, 1133, 1388, 879, 1159, 1417],
      y: [592, 510, 493, 728, 644, 626, 868, 778, 764],
    },
  }
  const name = get('#marca-nombre')
  const picker = get('#marca-archivo')
  const choose = get('#marca-elegir')
  const reset = get('#marca-borrar')
  const zoom = get('#marca-zoom')
  const status = get('#marca-estado')
  let scene = scenes.r4
  let dark = false
  let closeUp = false
  let logo = null
  let request = 0

  function curve(a, mid, b, t) {
    return a + (b - a) * t + (2 * mid - a - b) * 2 * t * (1 - t)
  }
  function project(p, u, v) {
    return curve(curve(p[0], p[1], p[2], u), curve(p[3], p[4], p[5], u), curve(p[6], p[7], p[8], u), v)
  }
  function buildMap({ x, y, ratio }) {
    const left = Math.min(...x) - 6
    const top = Math.min(...y) - 6
    const width = Math.max(...x) - left + 6
    const height = Math.max(...y) - top + 6
    const w = 960
    const h = Math.round(w / ratio)
    const frame = output.createImageData(width * 2, height * 2)
    const indices = new Int32Array(frame.width * frame.height)
    function inverse(px, py) {
      let u = 0.5
      let v = 0.5
      for (let step = 0; step < 5; step++) {
        u += (px - project(x, u, v)) / (x[5] - x[3])
        v += (py - project(y, u, v)) / (y[7] - y[1])
      }
      return { u, v }
    }
    // Sample at double resolution for sharp zoomed edges. Each short run
    // interpolates between two exact positions on the curved surface.
    const step = 16
    for (let j = 0; j < frame.height; j++) {
      const py = top + (j + 0.5) / 2
      let a = inverse(left + 0.25, py)
      for (let i = 0; i < frame.width; i += step) {
        const b = inverse(left + (i + step + 0.5) / 2, py)
        const count = Math.min(step, frame.width - i)
        for (let k = 0; k < count; k++) {
          const u = a.u + (b.u - a.u) * (k / step)
          const v = a.v + (b.v - a.v) * (k / step)
          indices[j * frame.width + i + k] =
            u > 0.025 && u < 0.975 && v > 0.055 && v < 0.945 ? Math.floor(v * h) * w + Math.floor(u * w) : -1
        }
        a = b
      }
    }
    return { indices, left, top, width, height, w, h, frame }
  }

  function draw() {
    if (!scene.map) return
    const { indices, frame, w, h } = scene.map
    pen.fillStyle = dark ? '#102944' : '#fff'
    pen.fillRect(0, 0, w, h)
    if (logo) {
      const scale = Math.min((w * 0.84) / logo.naturalWidth, (h * 0.74) / logo.naturalHeight)
      const width = logo.naturalWidth * scale
      const height = logo.naturalHeight * scale
      pen.imageSmoothingQuality = 'high'
      pen.drawImage(logo, (w - width) / 2, (h - height) / 2, width, height)
    } else {
      const text = name.value.trim() || 'TU MARCA'
      pen.font = '800 160px Barlow, sans-serif'
      const size = Math.min(0.82 * h, (160 * w * 0.84) / Math.max(1, pen.measureText(text).width))
      pen.font = '800 ' + size + 'px Barlow, sans-serif'
      pen.textAlign = 'center'
      pen.fillStyle = dark ? '#ffffff' : '#081d36'
      const m = pen.measureText(text)
      const baseline = m.actualBoundingBoxAscent - m.actualBoundingBoxDescent || size * 0.68
      pen.fillText(text, w / 2, (h + baseline) / 2, w * 0.85)
    }
    const pixels = new Uint32Array(pen.getImageData(0, 0, w, h).data.buffer)
    const result = new Uint32Array(frame.data.buffer)
    for (let i = 0; i < indices.length; i++) {
      result[i] = indices[i] < 0 ? 0 : pixels[indices[i]]
    }
    output.putImageData(frame, 0, 0)
    updateReset()
    get('label').textContent = logo ? 'Sustituir por texto' : 'Nombre de tu marca'
    name.placeholder = logo ? 'Logo aplicado' : 'Tu marca'
    choose.querySelector('span').textContent = logo ? 'Cambiar logo' : 'Elegir logo'
  }
  function updateZoom() {
    const x = 50 - (scene.x[4] / 1920) * 100
    const y = 50 - (scene.y[4] / 1408) * 100
    get('.mark-object').style.transform = closeUp
      ? 'scale(' + scene.zoom + ') translate(' + x + '%, ' + y + '%)'
      : ''
    zoom.setAttribute('aria-pressed', String(closeUp))
    zoom.querySelector('span').textContent = closeUp ? 'Reducir' : 'Ampliar'
    zoom.setAttribute('aria-label', closeUp ? 'Reducir la vista del logotipo' : 'Ampliar el logotipo')
    updateReset()
  }
  function updateReset() {
    reset.hidden = !name.value && !logo && !dark && !closeUp && !status.textContent
  }
  function show(view) {
    scene = scenes[view]
    for (const button of section.querySelectorAll('[data-view]')) {
      const id = button.dataset.view
      button.setAttribute('aria-pressed', String(id === view))
      get('#marca-' + id).hidden = id !== view
    }
    updatePhoto()
    if (!scene.map) scene.map = buildMap(scene)
    const { left, top, width, height, w, h, frame } = scene.map
    canvas.width = frame.width
    canvas.height = frame.height
    canvas.style.left = (left / 1920) * 100 + '%'
    canvas.style.top = (top / 1408) * 100 + '%'
    canvas.style.width = (width / 1920) * 100 + '%'
    canvas.style.height = (height / 1408) * 100 + '%'
    label.width = w
    label.height = h
    updateZoom()
    draw()
  }
  function background(useDark) {
    dark = useDark
    get('[data-color="claro"]').setAttribute('aria-pressed', String(!dark))
    get('[data-color="oscuro"]').setAttribute('aria-pressed', String(dark))
    draw()
  }

  function report(message = '', error = false) {
    status.toggleAttribute('data-error', error)
    status.textContent = message
    updateReset()
  }
  // Select a contrasting background for a white logo on a transparent sheet.
  function prefersDark(image) {
    const sample = document.createElement('canvas')
    sample.width = sample.height = 48
    const ctx = sample.getContext('2d')
    ctx.drawImage(image, 0, 0, 48, 48)
    const { data } = ctx.getImageData(0, 0, 48, 48)
    let brightness = 0
    let alpha = 0
    for (let i = 0; i < data.length; i += 4) {
      brightness += (data[i] + data[i + 1] + data[i + 2]) * data[i + 3]
      alpha += data[i + 3]
    }
    if (!alpha) throw new Error('Empty image')
    return alpha < 0.96 * 255 * 48 * 48 ? brightness / (3 * alpha) > 176 : dark
  }
  // Some devices provide WebP files with an empty MIME type. Read the
  // signature locally instead of relying on the extension or picker metadata.
  async function imageType(file) {
    const header = new Uint8Array(await file.slice(0, 12).arrayBuffer())
    const tag = String.fromCharCode(...header)
    if (tag.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png'
    if (tag.startsWith('\xff\xd8\xff')) return 'image/jpeg'
    if (tag.startsWith('RIFF') && tag.slice(8) === 'WEBP') return 'image/webp'
    return null
  }
  async function loadFile() {
    const file = picker.files[0]
    picker.value = ''
    if (!file) return
    const current = ++request
    if (file.size > 8 * 1024 * 1024) return report('La imagen supera los 8 MB. Elige otra más pequeña.', true)
    report('Preparando la vista…')
    let url
    try {
      const type = await imageType(file)
      if (request !== current) return
      if (!type) return report('No hemos podido leer el logo. Elige un archivo PNG, JPG o WebP.', true)
      url = URL.createObjectURL(file.slice(0, file.size, type))
      const image = new Image()
      image.src = url
      await image.decode()
      if (request !== current) return
      if (image.naturalWidth * image.naturalHeight > 25000000) {
        return report('La resolución es demasiado alta. Prueba una versión de hasta 25 megapíxeles.', true)
      }
      const backdrop = prefersDark(image)
      logo = image
      name.value = ''
      background(backdrop)
      report('Logo aplicado a las dos vistas.')
    } catch {
      if (request === current) report('No hemos podido leer el logo. Prueba con otra imagen.', true)
    } finally {
      if (url) URL.revokeObjectURL(url)
    }
  }
  get('[data-view="r4"]').onclick = () => show('r4')
  get('[data-view="vela"]').onclick = () => show('vela')
  get('[data-color="claro"]').onclick = () => background(false)
  get('[data-color="oscuro"]').onclick = () => background(true)
  zoom.onclick = () => {
    closeUp = !closeUp
    updateZoom()
  }
  choose.onclick = () => picker.click()
  picker.onchange = loadFile
  name.oninput = () => {
    request++
    logo = null
    report()
    draw()
  }
  reset.onclick = () => {
    request++
    name.value = ''
    logo = null
    closeUp = false
    report()
    updateZoom()
    background(false)
    name.focus({ preventScroll: true })
  }
  get('.mark-toolbar').hidden = false
  get('.mark-editor').hidden = false
  function updatePhoto() {
    const photo = get('.mark-object img:not([hidden])')
    const failed = photo.complete && !photo.naturalWidth
    canvas.hidden = !photo.naturalWidth
    zoom.disabled = failed
    get('figcaption').textContent = failed
      ? 'No se pudo cargar esta vista. Prueba la otra.'
      : photo.complete
        ? scene.caption
        : 'Cargando vista…'
  }
  for (const img of section.querySelectorAll('.mark-object img')) {
    img.onload = img.onerror = () => {
      if (!img.hidden) updatePhoto()
    }
  }
  function init() {
    if (!scene.map) show('r4')
    document.fonts.ready.then(draw)
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect()
          init()
        }
      },
      { rootMargin: '620px' },
    )
    observer.observe(section)
  } else init()
})()
