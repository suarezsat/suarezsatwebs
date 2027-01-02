const host = document.getElementById('canvas-host')
host.setAttribute('aria-busy', 'true')
// La misma lámina sirve de transición mientras se carga el modelo y de alternativa sin WebGL.
function preset() {
  const id = location.hash.slice(1)
  return ['liberador', 'electronica'].includes(id) ? 'despiece' : id
}
function showPreview() {
  if (host.getAttribute('aria-busy') !== 'true') return
  const view = Array.from(document.querySelectorAll('[data-still]')).find((b) => b.dataset.still === preset())
  if (!view) return
  const poster = host.querySelector('.poster')
  poster.src = view.dataset.poster || 'assets/visual/' + view.dataset.still + '.webp'
  poster.alt =
    view.dataset.still === 'paracaidas'
      ? 'La R4 cuelga en vertical bajo el paracaídas rojo'
      : 'Prototipo R4 · ' + view.textContent.trim()
}
showPreview()
window.addEventListener('hashchange', showPreview)
// Las vistas siguen disponibles si se interrumpe la descarga del visor.
function loadViewer() {
  import('../3d/viewer.js?v=r4e').catch(() => {
    const root = document.getElementById('viewer')
    root.classList.add('failed')
    document.getElementById('busy').textContent = 'Vista en imágenes'
    host.setAttribute('aria-busy', 'false')
    document.querySelector('.hint').textContent =
      'No se pudo cargar el visor 3D. Vuelve a cargar la página para intentarlo de nuevo.'
    const btns = root.querySelectorAll('[data-still]')
    btns.forEach(
      (b) =>
        (b.onclick = () => {
          root.querySelector('.poster').src = b.dataset.poster || 'assets/visual/' + b.dataset.still + '.webp'
          root.querySelector('.poster').alt = 'Prototipo · ' + b.textContent
          btns.forEach((el) => el.setAttribute('aria-pressed', el === b))
        }),
    )
    Array.from(btns)
      .find((b) => b.dataset.still === preset())
      ?.click()
  })
}
// Un enlace al vídeo permite verlo sin cargar primero la geometría del taller.
if (location.hash === '#secuencia' && 'IntersectionObserver' in window) {
  // Al cambiar de orientación puede asomar el borde del visor sobre el vídeo.
  const threshold = 0.4
  const watch = new IntersectionObserver(
    (entries) => {
      if (entries[entries.length - 1].intersectionRatio < threshold) return
      watch.disconnect()
      loadViewer()
    },
    { threshold },
  )
  window.addEventListener('load', () => requestAnimationFrame(() => watch.observe(host)), { once: true })
} else loadViewer()
