// Las portadas son locales. El reproductor oficial se solicita solo al pulsar una.
;(() => {
  const player = document.getElementById('reel-player')
  if (!player?.showModal) return
  const label = document.getElementById('reel-label')
  const host = document.getElementById('reel-frame')
  const link = document.getElementById('open-post')
  const close = player.querySelector('.dialog-close')
  const unload = () => host.replaceChildren()
  document.querySelectorAll('a[data-reel]').forEach((post) => {
    post.setAttribute('aria-haspopup', 'dialog')
    post.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return
      event.preventDefault()
      document.querySelectorAll('video').forEach((v) => v.pause())
      label.textContent = post.closest('article').querySelector('h3').textContent
      link.href = post.href
      const iframe = document.createElement('iframe')
      iframe.title = 'Reel de SuarezSat · ' + label.textContent
      iframe.allow = 'fullscreen; picture-in-picture'
      iframe.referrerPolicy = 'strict-origin-when-cross-origin'
      iframe.src = post.href + 'embed/'
      host.replaceChildren(iframe)
      player.showModal()
      close.focus({ preventScroll: true })
    })
  })
  close.addEventListener('click', () => player.close())
  player.addEventListener('close', unload)
  player.addEventListener('click', (e) => {
    if (e.target === player) player.close()
  })
  window.addEventListener('pagehide', () => {
    if (player.open) player.close()
    unload()
  })
})()
