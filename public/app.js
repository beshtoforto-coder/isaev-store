import { lightweight } from './scene/light.js'
import { shop } from './shop.js'
const $ = (q) => document.querySelector(q),
  all = (q) => [...document.querySelectorAll(q)]
const paths = {
  bag: 'M4 7h16l1 14H3L4 7ZM8 9V6a4 4 0 0 1 8 0v3',
  diag: 'M5 19 19 5M6 5h13v13',
  arrow: 'M3 12h18m-8-8 8 8-8 8',
  menu: 'M3 8h18M3 16h18',
  plus: 'M4 12h16M12 4v16',
  pause: 'M9 6v12m6-12v12',
  play: 'M7 5v14l11-7z',
  rotate: 'M19 11c0-4-3-7-7-7S5 7 5 11m-2-2 2 3 3-2m-3 4c-6 4 0 6 7 6s13-2 7-6m-2-1 2-2 2 2',
  close: 'M5 5l14 14M19 5 5 19',
  trash: 'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7',
}
const icon = (k) =>
  '<svg viewBox="0 0 24 24" fill="' +
  (k === 'play' ? 'currentColor' : 'none') +
  '" stroke="currentColor" stroke-width="' +
  (k === 'pause' ? 3 : 1.75) +
  '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  paths[k] +
  '"/></svg>'
all('[data-icon]').forEach((n) => (n.innerHTML = icon(n.dataset.icon)))
const stageEl = $('#studio'),
  mobile = matchMedia('(max-width: 760px) and (max-aspect-ratio: 6/5), (max-aspect-ratio: 9/10)'),
  reduced = matchMedia('(prefers-reduced-motion: reduce)')
const palettes = [
  [
    '#b30930',
    '#64051c',
    '#ff7180',
    '#ffa49d',
    '#ffe4e3',
    'Терпкий гранат и мягкое яблоко. Яркое сочетание с лёгкой кислинкой.',
  ],
  [
    '#bc4909',
    '#772005',
    '#ffa632',
    '#ffcc7c',
    '#ffefd2',
    'Манго в двух текстурах. В этом вкусе сочетаются сок и пюре спелого плода.',
  ],
  [
    '#007451',
    '#00382d',
    '#7dc676',
    '#c5ea9c',
    '#e2f5cf',
    'Цитрусовая кислинка каламанси на мягкой яблочной основе.',
  ],
  [
    '#69359f',
    '#311350',
    '#c28bea',
    '#dec1ff',
    '#f2e7ff',
    'Тропическая маракуйя и яблочный сок. Сочная кислинка в каждом глотке.',
  ],
  [
    '#c63566',
    '#771639',
    '#ff9396',
    '#ffbaa0',
    '#ffe3e6',
    'Розовое тропическое настроение. В одной банке — сок и пюре гуавы.',
  ],
]
const props = ['--accent', '--deep', '--glow', '--floor', '--pale']
const mod = (n) => ((n % 5) + 5) % 5,
  ease = (t) => ((t = Math.min(1, Math.max(0, t))), t * t * (3 - 2 * t)),
  rub = (n) => n.toLocaleString('ru-RU') + ' ₽'
const progress = $('progress')
const get = async (url) => {
  if (window.storeData?.[url]) return window.storeData[url]
  const r = await fetch(url)
  if (!r.ok) throw Error(url)
  return r.json()
}
const load = async (path) => {
  const img = new Image()
  img.src = '/assets/' + path
  await img.decode()
  progress.value++
  return img
}
const [items, config] = await Promise.all([get('/catalog.json'), get('/api/config')])
const photo = (i) => 'url(/assets/' + items[i].id + '.jpg)',
  tin = (i) => '<span class="tin" style="--photo:' + photo(i) + '"></span>'
const fruit = (i) =>
  '<span class="fruit" style="--pos:' + (i % 3) * 50 + '% ' + Math.floor(i / 3) * 100 + '%"></span>'
const swatches = items
  .map(
    (x, i) =>
      '<button data-choose="' +
      i +
      '" style="--tone:' +
      palettes[i][0] +
      '" aria-label="' +
      x.name +
      '">' +
      fruit(i) +
      '</button>',
  )
  .join('')
all('.arrows').forEach(
  (n) =>
    (n.innerHTML =
      '<button class="round prev" aria-label="Назад"><i>' +
      icon('arrow') +
      '</i></button><button class="round next" aria-label="Вперёд"><i>' +
      icon('arrow') +
      '</i></button>'),
)
all('.swatches').forEach((n) => (n.innerHTML = swatches))
$('.picker').innerHTML = items
  .map((x, i) => '<button data-choose="' + i + '" aria-label="' + x.name + '">' + tin(i) + '</button>')
  .join('')
const s = {
  clock: 0,
  index: 0,
  old: 0,
  originIndex: 0,
  startOffset: 0,
  time: 0,
  manual: false,
  progress: 0,
  dir: 1,
  scroll: 0,
  assembly: 0,
  drag: 0,
  turn: 0,
  paused: reduced.matches,
  pointer: 0,
}
let qty = 1,
  scene,
  elapsed = 0,
  assembly,
  dirty = true,
  lastIndex = -1,
  interact,
  hold = false,
  visible = true
const shopUI = shop({ $, all, items, config, tin, fruit, icon, rub, palettes, s })
function dots(n) {
  return Array.from(
    { length: n },
    (_, i) =>
      '<b class="droplet" style="--x:' +
      (2 + ((i * 31) % 97)) +
      '%;--y:' +
      ((i * 43) % 98) +
      '%;--r:' +
      (4 + ((i * 7) % 14)) +
      'px"></b>',
  ).join('')
}
function cloud(i) {
  const c = $('.fruitCloud')
  c.querySelectorAll('.float').forEach((n) => {
    n.classList.add('out')
    setTimeout(() => n.remove(), 815)
  })
  ;[
    [-0.77, 0.94, 1.08, -22, i],
    [0.81, -0.88, 0.75, 29, i],
    [-0.65, -0.87, 0.63, -31, 5],
    [0.65, 0.78, 0.62, 44, 5],
  ].forEach(([x, y, z, angle, k]) => {
    c.insertAdjacentHTML(
      'beforeend',
      '<div class="float" style="--x:' +
        x * 100 +
        '%;--y:' +
        y * 100 +
        '%;--angle:' +
        angle +
        'deg;--s:' +
        z +
        '">' +
        fruit(k) +
        dots(6) +
        '</div>',
    )
  })
}
const story = $('.fruitStory')
const storyCopy = $('.storyCopy')
let inStory = false
new IntersectionObserver(
  ([entry]) => {
    inStory = entry.intersectionRatio >= 0.18
    if (inStory && !reduced.matches) story.lastElementChild?.classList.add('arrive')
  },
  { threshold: 0.18 },
).observe(story)

function showFruit(i, previous) {
  const dir = previous < 0 || stepTo(i, previous) > 0 ? 1 : -1
  const outgoing = story.lastElementChild
  const animate = inStory && !reduced.matches
  // A swipe can interrupt an entrance. Only the current pair may be on stage.
  story.querySelector('.depart')?.remove()
  if (outgoing && animate) {
    outgoing.style.setProperty('--exit', -dir)
    outgoing.classList.add('depart')
    outgoing.onanimationend = (event) => {
      if (event.target === outgoing) outgoing.remove()
    }
  } else outgoing?.remove()
  const frame = document.createElement('div')
  frame.className = 'flavorFrame' + (animate ? ' arrive' : '')
  frame.style.setProperty('--dir', dir)
  frame.innerHTML =
    '<div class="storyFruit">' +
    fruit(i) +
    '</div>' +
    '<div class="storyCan">' +
    tin(i) +
    '</div>' +
    '<div class="storyLeaves">' +
    fruit(5) +
    '</div>' +
    '<div class="spray">' +
    dots(16) +
    '</div>'
  story.append(frame)
  if (animate) {
    storyCopy.getAnimations().forEach((a) => a.cancel())
    storyCopy.animate(
      [
        { opacity: 0, transform: 'translateY(12px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 460, easing: 'cubic-bezier(.2,.7,.25,1)' },
    )
  }
}
function update(i) {
  if (lastIndex === i) return
  showFruit(i, lastIndex)
  lastIndex = i
  const p = items[i]
  all('[data-name]').forEach((n) => (n.textContent = p.name))
  all('[data-description]').forEach((n) => (n.textContent = palettes[i][5]))
  all('[data-price]').forEach((n) => (n.textContent = rub(p.price)))
  all('[data-choose]').forEach((n) => {
    const active = Number(n.dataset.choose) === i
    n.classList.toggle('active', active)
    n.setAttribute('aria-pressed', active)
  })
  document.body.style.setProperty('--photo', photo(i))
  $('#counter').textContent = '0' + (i + 1)
  $('#facts').innerHTML =
    '<p><b>Состав</b><br>' +
    p.ingredients +
    '</p><p><b>На 100 мл</b><br>' +
    p.nutrition +
    '</p><a href="https://www.isaevproduct.ru/products" target="_blank" rel="noopener">Каталог производителя ↗</a>'
  qty = 1
  $('.step span').textContent = '1'
  cloud(i)
}
function paint(a, b, t) {
  props.forEach((v, j) =>
    document.body.style.setProperty(
      v,
      'color-mix(in srgb,' + palettes[a][j] + ',' + palettes[b][j] + ' ' + t * 100 + '%)',
    ),
  )
}
function pause(value) {
  s.paused = value
  $('#pause').innerHTML = icon(value ? 'play' : 'pause')
  $('#pause').setAttribute('aria-label', value ? 'Воспроизвести' : 'Пауза')
  dirty = true
}
pause(s.paused)
let pending = 0
const stepTo = (i, base) => (mod(i - base) > 2 ? mod(i - base) - 5 : mod(i - base))
function choose(i, d) {
  if (assembly) return
  if (s.manual) {
    // Accumulate relative presses, including reversals. A thumbnail is absolute.
    pending = d == null ? stepTo(i, s.index) : (pending + d) % 5
    return
  }
  if (i === s.index) return
  s.originIndex = s.old
  const startPan = ease((s.clock - 2.03) / 2.39)
  s.startOffset = startPan - (s.originIndex === s.index ? 0 : 1)
  s.old = s.index
  s.index = i
  s.dir = d ?? stepTo(i, s.old)
  s.duration = s.scroll < 0.5 ? (s.dir < 0 ? 2.54 : 2.16) : 0.98
  s.manual = true
  s.progress = 0
  elapsed = 0
  s.turn = s.drag = 0
  pause(true)
  update(i)
}
function selectStory(i) {
  if (assembly || (i === s.index && !s.manual)) return
  pending = 0
  s.manual = false
  s.clock = s.turn = s.drag = s.progress = 0
  s.old = s.index = s.originIndex = i
  pause(true)
  update(i)
  paint(i, i, 0)
}
all('[data-choose]').forEach((n) => {
  const select = n.closest('#about') ? selectStory : choose
  n.onclick = () => select(+n.dataset.choose)
})
let swipe
story.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return
  story.setPointerCapture(e.pointerId)
  swipe = { x: e.clientX, y: e.clientY }
}
story.onlostpointercapture = () => (swipe = null)
story.onpointerup = (e) => {
  if (!swipe || !e.isPrimary) return
  const dx = e.clientX - swipe.x
  if (Math.abs(dx) > Math.max(34, 1.3 * Math.abs(e.clientY - swipe.y))) {
    selectStory(mod(s.index - Math.sign(dx)))
  }
}
all('#studio .arrows button').forEach(
  (n) =>
    (n.onclick = () => {
      const d = n.matches('.next') ? 1 : -1
      choose(mod(s.index + d), d)
    }),
)
$('#pause').onclick = () => pause(!s.paused)
$('#menu').onclick = () => $('#menu').setAttribute('aria-expanded', $('header').classList.toggle('expanded'))
all('header a').forEach(
  (a) =>
    (a.onclick = () => {
      $('header').classList.remove('expanded')
      $('#menu').setAttribute('aria-expanded', 'false')
    }),
)
window.addEventListener('keydown', (e) => {
  if ((!visible && !inStory) || $('#panel').open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return
  const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
  if (d) {
    e.preventDefault()
    if (inStory && (!visible || e.target.closest('#about'))) selectStory(mod(s.index + d))
    else choose(mod(s.index + d), d)
  }
})
const pad = $('#interaction')
pad.onpointerdown = (e) => {
  if (assembly || s.manual) return
  if (e.target.id === 'rotate') prepare3D()
  pad.setPointerCapture(e.pointerId)
  interact = { x: e.clientX, rotate: e.target.id === 'rotate', time: performance.now() }
}
pad.onpointermove = (e) => {
  if (!interact) return
  const dx = e.clientX - interact.x
  if (interact.rotate) s.turn = dx * 0.026
  else s.drag = Math.min(0.92, Math.max(-0.92, dx / (innerWidth * 0.33)))
  dirty = true
}
pad.onpointerup = pad.onpointercancel = (e) => {
  if (interact && !interact.rotate && Math.abs(s.drag) > 0.16 && e.type !== 'pointercancel') {
    const d = s.drag > 0 ? -1 : 1,
      offset = Math.abs(s.drag)
    choose(mod(s.index + d), d)
    elapsed = s.duration * (0.5 - Math.asin(1 - 2 * offset) / Math.PI)
  }
  interact = null
  dirty = true
}
let pointer = 0
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' && !reduced.matches) {
    pointer = (e.clientX / innerWidth) * 2 - 1
    dirty = true
  }
})
function scroll() {
  const h = stageEl.offsetHeight,
    r = scrollY / h
  const wasVisible = visible
  visible = r < 2
  s.mobile = mobile.matches
  const q = ease(r)
  const changed = !wasVisible || q !== s.scroll
  const packs = $('.packs')
  const stack = reduced.matches ? 1 : ease((h - packs.getBoundingClientRect().top) / (0.53 * h))
  s.scroll = q
  if (r > 0.012 && !hold) {
    hold = true
  } else if (r <= 0.012) hold = false
  if (q > 0.85 && !s.manual) {
    s.clock = 0
    s.old = s.index
  }
  stageEl.style.setProperty('--q', q)
  stageEl.style.setProperty('--vis', 1 - ease(q * 2.15))
  $('.intro').inert = q > 0.41
  $('.showroom').inert = q < 0.67 || !!assembly
  $('header').classList.toggle('solid', r > 1.91)
  packs.style.setProperty('--stack', stack)
  if (visible && changed) dirty = true
}
let scrolled = false
addEventListener(
  'scroll',
  () => {
    scrolled = true
  },
  { passive: true },
)
addEventListener('resize', () => {
  scroll()
  dirty = true
})
function assemble() {
  if (assembly || s.manual || performance.now() < (assemble.until || 0)) return
  assembly = { index: s.index, qty, t: 0 }
  stageEl.classList.add('assembling')
  $('#skip').hidden = false
  $('.showroom').inert = true
  if (reduced.matches || failed) finish()
  else if (!scene) {
    const request = assembly
    prepare3D()
    setTimeout(() => {
      if (!scene && assembly === request) finish()
    }, 2800)
  }
}
function finish() {
  if (!assembly) return
  const a = assembly
  assembly = null
  assemble.until = performance.now() + 620
  s.assembly = 0
  stageEl.classList.remove('assembling')
  $('#skip').hidden = true
  $('.showroom').inert = s.scroll < 0.67
  shopUI.add([a.index], a.qty, $('#view'))
  dirty = true
}
$('#skip').onclick = finish
$('#add').onclick = assemble
$('#quickAdd').onclick = () => shopUI.add([s.index], 1, $('#quick .tin'))
$('#info').onclick = () => shopUI.info(items[s.index].name, $('#facts').innerHTML)
$('#now').onclick = () => shopUI.checkout([{ ids: [s.index], qty }])
all('[data-qty]').forEach(
  (b) =>
    (b.onclick = () => {
      qty = Math.min(999, Math.max(1, qty + Number(b.dataset.qty)))
      $('.details .step span').textContent = qty
    }),
)
let last = performance.now()
function qActive() {
  return s.scroll > 0 && s.scroll < 0.67
}
function tick(now) {
  requestAnimationFrame(tick)
  if (scrolled) {
    scrolled = false
    scroll()
  }
  if (lite && now - last < 29 && (!dirty || (s.scroll > 0 && s.scroll < 1))) return
  const dt = Math.min(0.165, (now - last) / 1000)
  last = now
  if (document.hidden) return
  if (assembly && !scene && s.scroll < 0.52) finish()
  if (assembly && scene) {
    assembly.t += dt
    s.assembly = Math.min(1, assembly.t / 3.78)
    if (s.assembly === 1 || s.scroll < 0.52) finish()
    dirty = true
  }
  if (lite && !dirty && !assembly && !s.manual && (hold || s.paused || !visible)) return
  const run = visible && !$('#panel').open && !s.paused && !hold
  if (run && !s.manual) {
    s.clock += dt
    if (s.clock >= 5) {
      s.clock -= 5
      s.old = mod(s.old + 1)
    }
    s.index = mod(s.old + (s.clock >= 3.23 ? 1 : 0))
    update(s.index)
  }
  if (s.manual) {
    elapsed += dt * (pending && s.scroll < 0.5 ? 1.57 : 1)
    s.progress = reduced.matches ? 1 : ease(elapsed / s.duration)
    const colorStart = ease((s.clock - 1.86) / 2.37)
    props.forEach((v, j) => {
      const base =
        'color-mix(in srgb,' +
        palettes[s.originIndex][j] +
        ',' +
        palettes[mod(s.originIndex + 1)][j] +
        ' ' +
        colorStart * 100 +
        '%)'
      document.body.style.setProperty(
        v,
        'color-mix(in srgb,' + base + ',' + palettes[s.index][j] + ' ' + s.progress * 100 + '%)',
      )
    })
    if (s.progress >= 1) {
      s.manual = false
      s.old = s.index
      s.clock = 0
      if (pending) {
        const next = pending
        pending = 0
        choose(mod(s.index + next), s.scroll < 0.5 ? Math.sign(next) : undefined)
      }
    }
    dirty = true
  } else if (run || dirty) paint(s.old, mod(s.old + 1), ease((s.clock - 1.86) / 2.37))
  const idle = !lite && visible && s.scroll > 0.5 && !reduced.matches && !$('#panel').open
  if (!dirty && !idle && !run && !(hold && !lite && qActive() && !s.paused && visible)) return
  if (run || s.manual || idle || (hold && !s.paused && qActive())) s.time = (s.time + dt) % 25
  const offset = s.startOffset * (1 - s.progress) + Math.sign(s.dir) * s.progress
  const pan = s.manual ? Math.abs(offset) : ease((s.clock - 2.03) / 2.39)
  const moving = ease(pan / 0.14) - ease((pan - 0.68) / 0.25)
  stageEl.style.setProperty('--pass', moving)
  $('.copy').style.visibility = !s.mobile && moving > 0.985 ? 'hidden' : ''
  $('#quick').style.visibility = pan > 0.3 && pan < 0.75 ? 'hidden' : ''
  stageEl.style.setProperty('--card', 1 - (ease((pan - 0.16) / 0.15) - ease((pan - 0.73) / 0.21)))
  if (!interact) {
    const decay = Math.exp(-dt * 9)
    s.turn *= decay
    s.drag *= decay
  }
  s.pointer += (pointer - s.pointer) * 0.09
  if (s.paused && !s.scroll) s.pointer = 0
  stageEl.style.setProperty('--mx', s.pointer * 12 + 'px')
  $('#track span').style.transform =
    'scaleX(' + (0.04 + 0.96 * (s.manual ? s.progress : ((s.clock + 1.77) % 5) / 5)) + ')'
  if (visible) {
    const use3D = !!scene
    if (poster.hidden !== use3D) {
      poster.hidden = use3D
      view.style.visibility = use3D ? 'visible' : 'hidden'
    }
    if (use3D) {
      scene(s)
      if (drawLight) {
        drawLight = null
        poster.replaceChildren()
      }
    } else drawLight?.(s)
    if (lite && (Math.abs(s.turn) > 0.005 || Math.abs(s.drag) > 0.001) && !interact) {
      dirty = true
      return
    }
  }
  dirty = false
}

const lite = mobile.matches || matchMedia('(pointer:coarse)').matches
const poster = $('#fallback'),
  view = $('#view')
let drawLight,
  preparing,
  failed = false
function fallback() {
  if (lite && !drawLight)
    drawLight = lightweight(poster, tin, () => {
      dirty = true
    })
  failed = true
  scene = null
  poster.hidden = false
  view.style.visibility = 'hidden'
  $('.spinHint').textContent = 'Режим без 3D'
  if (assembly) finish()
  dirty = true
}
function prepare3D() {
  if (preparing || failed) return
  preparing = init3D().catch(fallback)
}
async function init3D() {
  const [module, skin, photos] = await Promise.all([
    import('./scene/stage.js'),
    load('skin.webp'),
    Promise.all(items.map((p) => load(p.id + '.jpg'))),
  ])
  let texture
  if (skin) {
    texture = new (await import('/three.module.js')).Texture(skin)
    texture.colorSpace = 'srgb'
    texture.needsUpdate = true
  }
  if (!view.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance' }))
    return fallback()
  scene = module.stage(view, { skin: texture, photos, mobile: lite })
  dirty = true
  const observe = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      observe.disconnect()
      Promise.all([import('./scene/box.js'), load('brand.webp')])
        .then(([m, logo]) => m.boxes(photos, logo))
        .catch(() => {})
    },
    { rootMargin: '480px' },
  )
  observe.observe($('#box'))
  observe.observe($('#wholesale'))
}
view.addEventListener('webglcontextlost', fallback)
update(0)
paint(0, 0, 0)
scroll()
if (lite) {
  view.style.visibility = 'hidden'
  drawLight = lightweight(poster, tin, () => {
    dirty = true
  })
  drawLight(s)
  prepare3D()
  $('#preloader').remove()
} else {
  prepare3D()
  await preparing
  if (scene) {
    scene(s)
    poster.hidden = true
  }
  $('#preloader').remove()
}
last = performance.now()
requestAnimationFrame(tick)
