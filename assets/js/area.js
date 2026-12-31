// Presentation gate retained for existing partners. Files on Pages are public.
;(() => {
  const $ = (s) => document.querySelector(s)
  function show(active) {
    $('.gate').hidden = active
    $('#resources').hidden = !active
    try {
      if (active) sessionStorage.setItem('sponsorsAuth', 'true')
      else sessionStorage.removeItem('sponsorsAuth')
    } catch {}
  }
  try {
    show(sessionStorage.getItem('sponsorsAuth') === 'true')
  } catch {
    show(false)
  }
  $('#access').onsubmit = async (e) => {
    e.preventDefault()
    const key = $('#key')
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key.value)))
    key.value = ''
    if (
      Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('') ===
      '7d9919a4ab258d6b22061c86a8bc15cba59f6fb7d2347d10cc9a7475b8c287f5'
    ) {
      $('.error').textContent = ''
      show(true)
      $('#resources a').focus()
    } else {
      $('.error').textContent = 'Contraseña incorrecta. Vuelve a intentarlo.'
      key.focus()
    }
  }
  $('#leave').onclick = () => {
    show(false)
    $('#key').focus()
  }
})()
