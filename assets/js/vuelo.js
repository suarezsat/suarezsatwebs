;(() => {
  const section = document.querySelector('.flight')
  const tabs = [...section.querySelectorAll('[data-stage]')]
  const images = section.querySelectorAll('.flight-art img')
  const caption = section.querySelector('.flight-view figcaption')
  const description = caption.textContent
  const status = () => {
    const img = images[Number(section.dataset.leg)]
    caption.textContent = !img.complete
      ? 'Preparando vista…'
      : img.naturalWidth
        ? description
        : 'Vista no disponible'
  }
  function display(index) {
    section.dataset.leg = index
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
})()
