import { assets } from './config/assets.js'

// Stage 1 only. Each destination selects a shell window with no screen or provider mounted.
const windows = [
  ['map', 'Nearby favors'],
  ['tasks', 'Requests & progress'],
  ['vault', 'Handover checklist'],
  ['profile', 'Friends & balance'],
]
const $ = selector => document.querySelector(selector)
const nav = $('#windows')
const commands = $('.commands')
$('.skip').addEventListener('click', event => {
  event.preventDefault()
  nav.querySelector('[aria-current]').focus()
})
$('#brand').textContent = assets.name + '-cli'
$('#version').textContent = 'v' + assets.version
$('#site').textContent = assets.campus

// Original 6 × 8 bitmap lettering, rendered as one sharp, scalable SVG path.
const letters = {
  f: [14, 24, 24, 62, 24, 24, 24, 24],
  a: [0, 0, 30, 3, 31, 51, 51, 31],
  v: [0, 0, 51, 51, 51, 51, 30, 12],
  o: [0, 0, 30, 51, 51, 51, 51, 30],
  r: [0, 0, 55, 59, 48, 48, 48, 48],
}
const glyph = document.createElementNS('http://www.w3.org/2000/svg', 'path')
let path = ''
for (const [i, letter] of [...assets.name].entries()) {
  letters[letter].forEach((row, y) => {
    for (let x = 0; x < 6; x++) {
      if (row & (32 >> x)) path += 'M' + (7*i+x) + ' ' + y + 'h1v1h-1z'
    }
  })
}
glyph.setAttribute('d', path)
$('#wordmark').append(glyph)

function link(parent, name, index) {
  const a = document.createElement('a')
  a.href = '#' + name
  a.setAttribute('aria-controls', 'workspace')
  a.dataset.window = name
  a.dataset.number = String(index + 1)
  parent.append(a)
  return a
}
windows.forEach(([name, description], i) => {
  const tab = link(nav, name, i)
  tab.textContent = '[' + (i+1) + ':' + name.toUpperCase() + ']'
  const row = link(commands, name, i)
  const code = document.createElement('code')
  const summary = document.createElement('span')
  code.textContent = name
  summary.textContent = description
  row.append(code, summary)
})

function render() {
  const index = Math.max(0, windows.findIndex(([name]) => location.hash === '#' + name))
  const [name] = windows[index]
  for (const link of document.querySelectorAll('[data-window]')) {
    if (link.dataset.window === name) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
  document.title = 'Favor · ' + name.toUpperCase()
  $('.counter').textContent = '0' + (index + 1) + ' / 0' + windows.length
  const command = document.createElement('span')
  command.dataset.decrypt = ''
  command.textContent = assets.name + ' ' + name
  $('#command').replaceChildren(command)
  window.wireBits?.()
}

// Scope shortcuts to the two link groups, leaving browser and assistive shortcuts intact.
function navigate(event) {
  if (event.altKey || event.ctrlKey || event.shiftKey || event.metaKey) return
  const group = event.currentTarget
  const count = group.children.length
  const current = Number(event.target.dataset.number || group.querySelector('[aria-current]').dataset.number) - 1
  const indices = {
    ArrowLeft: (current + count - 1) % count,
    ArrowRight: (current + 1) % count,
    Home: 0,
    End: count - 1,
  }
  if (group === commands) {
    indices.ArrowUp = indices.ArrowLeft
    indices.ArrowDown = indices.ArrowRight
  }
  const next = /^[1-4]$/.test(event.key) ? Number(event.key) - 1 : indices[event.key]
  if (!Number.isInteger(next)) return
  event.preventDefault()
  const tab = group.children[next]
  tab.focus()
  tab.click()
}
for (const group of [nav, commands]) group.addEventListener('keydown', navigate)
window.addEventListener('hashchange', render)
window.addEventListener('load', () => window.wireBits?.(), { once: true })
const workspace = $('#workspace')
let idle
workspace.addEventListener('scroll', () => {
  workspace.classList.add('scrolling')
  clearTimeout(idle)
  idle = setTimeout(() => workspace.classList.remove('scrolling'), 700)
}, { passive: true })
render()
