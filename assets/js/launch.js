// The static views remain usable even if the 3D bundle fails to transfer.
import('../3d/viewer.js?v=r4b').catch(() => {
  const root = document.getElementById('viewer')
  root.classList.add('failed')
  document.getElementById('busy').textContent = 'Vista en imágenes'
  document.getElementById('canvas-host').setAttribute('aria-busy', 'false')
  document.querySelector('.hint').textContent =
    'No se pudo cargar el visor 3D. Vuelve a cargar la página para intentarlo de nuevo.'
  const btns = root.querySelectorAll('[data-still]')
  btns.forEach(
    (b) =>
      (b.onclick = () => {
        root.querySelector('.poster').src = 'assets/visual/' + b.dataset.still + '.webp'
        root.querySelector('.poster').alt = 'Prototipo · ' + b.textContent
        btns.forEach((el) => el.setAttribute('aria-pressed', el === b))
      }),
  )
  Array.from(btns)
    .find((b) => b.dataset.still === location.hash.slice(1))
    ?.click()
})
