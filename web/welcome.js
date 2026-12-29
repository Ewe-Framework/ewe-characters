const welcome = document.getElementById('welcome')
const playButton = document.getElementById('welcome-play-button')
const loadingText = document.getElementById('welcome-loading-text')

function showWelcome({title, icon, accent}) {
    document.documentElement.style.setProperty('--accent', accent)
    const code = welcomeIcons[icon]
    document.getElementById('welcome-logo').textContent = String.fromCodePoint(
        Number.isInteger(code) ? code : welcomeIcons.settings
    )
    document.documentElement.classList.add('welcoming')
    document.body.hidden = false
    document.getElementById('welcome-title').textContent = title
    welcome.hidden = false
    playButton.disabled = false
    loadingText.classList.remove('is-visible')
    welcome.classList.add('is-visible')
    playButton.focus()
}

function hideWelcome() {
    welcome.hidden = true
    welcome.classList.remove('is-visible')
    document.documentElement.classList.remove('welcoming')
}

function acceptWelcome() {
    if (welcome.hidden || playButton.disabled) return
    playButton.disabled = true
    loadingText.classList.add('is-visible')
    post('welcome:play')
}

playButton.addEventListener('click', acceptWelcome)
window.addEventListener('keydown', event => {
    if (welcome.hidden || event.key !== 'Enter') return
    event.preventDefault()
    if (!event.repeat) acceptWelcome()
})
