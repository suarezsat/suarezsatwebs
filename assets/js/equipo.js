;(() => {
  const list = document.querySelector('.roster')
  const narrow = matchMedia('(max-width: 820px)')
  const buttons = [...list.querySelectorAll('h3 button')]
  let selected = narrow.matches ? -1 : 0
  function show(index) {
    selected = index
    buttons.forEach((button, i) => {
      button.setAttribute('aria-expanded', String(i === index))
      button.closest('article').classList.toggle('selected', i === index)
      document.getElementById(button.getAttribute('aria-controls')).hidden = i !== index
    })
  }
  buttons.forEach((button, index) => {
    button.disabled = false
    button.onclick = () => {
      const current = index === selected
      show(narrow.matches && current ? -1 : index)
      if (narrow.matches && !current) {
        const row = button.closest('.crew-line')
        const rect = row.getBoundingClientRect()
        if (rect.top < 12 || rect.bottom > innerHeight * 0.6)
          row.scrollIntoView({ block: 'start', behavior: 'instant' })
      }
    }
    button.onkeydown = (event) => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
      if (!step) return
      event.preventDefault()
      const next = (index + step + buttons.length) % buttons.length
      if (!narrow.matches) show(next)
      buttons[next].focus()
    }
  })
  list.classList.add('choose-work')
  document.querySelector('.crew-tip').hidden = false
  show(selected)
  narrow.addEventListener('change', () => {
    if (!narrow.matches && selected === -1) show(0)
  })
})()
