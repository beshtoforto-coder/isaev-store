import * as T from '/three.module.js'
const clamp = (x) => Math.min(1, Math.max(0, x)),
  ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x))
const V = T.Vector3
function object(parent, geometry, mat, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geometry, mat)
  parent.add(o)
  o.position.set(x, y, z)
  return o
}
const kraft = (color, map = null) => new T.MeshStandardMaterial({ color, map, roughness: 0.83 })
const board = kraft(0xc89259),
  inside = kraft(0x865331),
  edge = kraft(0xf4cb96),
  base = kraft(0x714825)
function slab(parent, w, h, d, x, y, z, mat = board) {
  return object(parent, new T.BoxGeometry(w, h, d), mat, x, y, z)
}
function branding(logo) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 340
  const g = c.getContext('2d')
  g.fillStyle = '#edbf8b'
  g.fillRect(0, 0, 1024, 340)
  for (let i = 0; i < 15000; i++) {
    g.fillStyle = i % 2 ? '#71461e24' : '#ffffff21'
    g.fillRect(Math.random() * 1024, Math.random() * 340, 1 + Math.random() * 3, 1)
  }
  g.globalAlpha = 0.83
  g.drawImage(logo, 245, 0, 197, 196, 65, 86, 163, 165)
  g.fillStyle = '#381c0c'
  g.font = '800 133px Manrope'
  g.fillText('ИСАЕВ', 261, 217)
  g.fillRect(795, 82, 3, 179)
  g.font = '800 45px Manrope'
  g.fillText('330', 850, 165)
  g.font = '700 36px Manrope'
  g.fillText('МЛ', 857, 217)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return kraft(0xffffff, map)
}
function bottle(image) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 640
  const g = c.getContext('2d')
  for (let i = 0; i < 512; i++) {
    const a = 2 * Math.PI * (i / 512 - 0.5)
    g.drawImage(image, 640 + Math.sin(a) * 171, 222, 1, 858, i, 0, 1, 640)
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const model = new T.Group()
  const silver = new T.MeshStandardMaterial({ color: 0xf7f5f2, metalness: 0.28, roughness: 0.37 })
  object(model, new T.CylinderGeometry(0.442, 0.442, 2.2, 36), kraft(0xffffff, map), 0, 1.12)
  object(model, new T.CylinderGeometry(0.404, 0.442, 0.105, 36), silver, 0, 2.26)
  object(model, new T.TorusGeometry(0.397, 0.022, 6, 36), silver, 0, 2.315).rotation.x = Math.PI / 2
  object(model, new T.TorusGeometry(0.311, 0.014, 5, 28), kraft(0x969493), 0, 2.313).rotation.x = Math.PI / 2
  const tab = object(model, new T.TorusGeometry(0.083, 0.03, 6, 18), kraft(0x817e78), 0, 2.336, 0.04)
  tab.scale.x = 0.64
  tab.rotation.x = Math.PI / 2
  return model
}
function carton(group, w, d, height, front, tray = false) {
  const t = 0.044
  slab(group, w, 0.095, d, 0, -0.045, 0, base)
  for (const s of [-1, 1]) {
    slab(
      group,
      w,
      height,
      t,
      0,
      height / 2,
      (s * d) / 2,
      s > 0 ? [edge, edge, edge, edge, front, inside] : inside,
    )
    slab(group, t, height, d, (s * w) / 2, height / 2, 0, [board, board, edge, board, board, board])
    slab(group, w, 0.026, t, 0, height, (s * d) / 2, edge)
    if (!tray) slab(group, t, 0.025, d, (s * w) / 2, height, 0, edge)
  }
  if (tray) return
  for (let i = 1; i < w; i++)
    slab(group, 0.027, height * 0.88, d - 0.1, i - w * 0.5, height * 0.44, 0, [
      inside,
      inside,
      edge,
      inside,
      inside,
      inside,
    ])
  for (let i = 1; i < d; i++)
    slab(group, w - 0.1, height * 0.88, 0.027, 0, height * 0.44, i - d * 0.5, [
      inside,
      inside,
      edge,
      inside,
      inside,
      inside,
    ])
  return [-1, 1].map((s) => {
    const hinge = new T.Group()
    hinge.position.set((s * w) / 2, height + 0.026, 0)
    group.add(hinge)
    slab(hinge, w * 0.498, 0.051, d + 0.038, -s * w * 0.249, 0, 0, [
      inside,
      inside,
      edge,
      board,
      inside,
      board,
    ])
    return hinge
  })
}
function viewport() {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80)
  scene.add(new T.HemisphereLight(0xfffaf0, 0xffcfb2, 1.72))
  const sun = new T.DirectionalLight(0xfff8f2, 2.12)
  sun.position.set(-5, 9, 5)
  scene.add(sun)
  return { scene, camera }
}
function frame({ camera }, width, ratio, eye, target) {
  camera.left = -width / 2
  camera.right = width / 2
  camera.top = width / 2 / ratio
  camera.bottom = -camera.top
  camera.position.set(...eye)
  camera.lookAt(...target)
  camera.updateProjectionMatrix()
}
export function boxes(photos, logo) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  const forms = photos.map(bottle),
    front = branding(logo),
    solo = viewport(),
    bulk = viewport()
  const crate = document.querySelector('#crate'),
    packs = document.querySelector('.packs')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const cases = [0, 1, 2].map((n) => {
    const obj = new T.Group()
    bulk.scene.add(obj)
    carton(obj, 5, 2, 1.32, front, true)
    for (let i = 0; i < 10; i++) {
      const can = forms[(i + n * 3) % 5].clone()
      can.position.set((i % 5) - 2, 0, Math.floor(i / 5) - 0.5)
      obj.add(can)
    }
    obj.rotation.y = [-0.16, 0.21, -0.12][n]
    return obj
  })
  let model,
    flaps,
    canvas,
    slotCans = [],
    last = '',
    size = 0,
    settledWidth = 0,
    started = 0,
    full = false,
    running = false,
    opening = 0,
    packsLast = ''
  const second = document.createElement('canvas')
  packs.append(second)
  packs.classList.add('rendered')
  function draw(view, c) {
    const w = Math.min(1250, Math.round(c.clientWidth * Math.min(2, devicePixelRatio))),
      h = Math.round((w * c.clientHeight) / c.clientWidth)
    if (!w || !h) return
    if (c.width !== w || c.height !== h) {
      c.width = w
      c.height = h
    }
    if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w, h, false)
    renderer.render(view.scene, view.camera)
    const ctx = c.getContext('2d')
    ctx.clearRect(0, 0, w, h)
    ctx.drawImage(renderer.domElement, 0, 0)
  }
  function change() {
    const cells = [...crate.querySelectorAll('.slots>span,.slots>button')]
    if (!cells.length) return
    const cols = +crate.style.getPropertyValue('--cols'),
      rows = cells.length / cols
    const data = cells
      .filter((s) => s.tagName === 'BUTTON')
      .map((el) =>
        photos.findIndex((img) =>
          el.firstChild.style.getPropertyValue('--photo').includes(img.src.split('/').pop()),
        ),
      )
    const key = cells.length + '-' + data.join()
    if (key === last && canvas?.isConnected) return
    const grow = data.length > slotCans.length,
      wasFull = full
    full = data.length === cells.length
    last = key
    if (size !== cells.length) {
      if (model) {
        solo.scene.remove(model)
        model.traverse((n) => {
          if (n.isMesh && n.geometry.type === 'BoxGeometry') n.geometry.dispose()
        })
      }
      model = new T.Group()
      solo.scene.add(model)
      size = cells.length
      flaps = carton(model, cols, rows, 2.435, front)
      frame(solo, cols * 1.78 + 1.35, 1.24, [2.2, 10.3, 8.5], [0, 1.83, 0])
    }
    const previous = slotCans
    const stamp = performance.now()
    previous.forEach((n) => n.removeFromParent())
    slotCans = data.map((i, j) => {
      const can = previous[j]?.userData.flavor === i ? previous[j] : forms[i].clone()
      can.userData.flavor = i
      if (grow && j >= previous.length) can.userData.enter = stamp
      model.add(can)
      can.position.set((j % cols) - (cols - 1) / 2, 0, Math.floor(j / cols) - (rows - 1) / 2)
      return can
    })
    canvas ??= document.createElement('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    crate.append(canvas)
    crate.classList.add('rendered')
    canvas.onclick = (e) => {
      if (full) return
      const bounds = canvas.getBoundingClientRect(),
        ray = new T.Raycaster()
      ray.setFromCamera(
        {
          x: ((e.clientX - bounds.left) / bounds.width) * 2 - 1,
          y: 1 - ((e.clientY - bounds.top) / bounds.height) * 2,
        },
        solo.camera,
      )
      const hit = ray.intersectObjects(slotCans, true)[0]
      if (hit) cells[slotCans.indexOf(hit.object.parent)]?.click()
    }
    started = performance.now()
    opening = wasFull && !full ? 1 : 0
    settledWidth = 0
    request()
  }
  function request() {
    if (!running) {
      running = true
      requestAnimationFrame(render)
    }
  }
  function render(time) {
    running = false
    const age = reduced.matches ? 2 : Math.max(0, (time - started) / 1000)
    if (
      canvas &&
      (!settledWidth || settledWidth !== canvas.clientWidth) &&
      crate.getBoundingClientRect().top < innerHeight * 1.1 &&
      crate.getBoundingClientRect().bottom > 0
    ) {
      const f = full ? ease((age - 0.37) / 0.67) : opening * (1 - ease(age / 0.4))
      flaps.forEach((hinge, i) => (hinge.rotation.z = (i ? 1 : -1) * (-2.117 * (1 - f))))
      for (const can of slotCans) {
        const dt =
          reduced.matches || !can.userData.enter ? 1 : Math.max(0, (time - can.userData.enter) / 1000)
        const land = Math.min(1, dt / 0.39)
        can.position.y =
          1.55 * (1 - land * land) + 0.09 * Math.sin(Math.PI * Math.min(1, Math.max(0, dt - 0.39) / 0.12))
        can.rotation.y = (1 - ease(dt / 0.42)) * 0.65
        can.rotation.z = -(1 - ease(dt / 0.38)) * 0.09
      }
      draw(solo, canvas)
      if (age < (full ? 1.1 : 0.52)) request()
      else settledWidth = canvas.clientWidth
    }
    const box = packs.getBoundingClientRect(),
      t = Number(packs.style.getPropertyValue('--stack') || 0)
    if (box.top < innerHeight && box.bottom > 0 && packsLast !== t + '-' + box.width) {
      cases.forEach((o, n) => {
        const lift = 1 - ease(t * 2.15 - n * 0.41)
        o.position.set(
          (n === 0 ? -2.68 : n === 1 ? 2.54 : -0.4) + (n - 1) * (1 - t) * 2,
          n === 2 ? 2.47 + lift * 2 : 0,
          n === 1 ? 0.4 : 0,
        )
        o.children
          .filter((c) => c.isGroup)
          .forEach((can, i) => (can.position.y = 1.9 * lift * (1 + (i % 3) * 0.3)))
      })
      frame(bulk, 11.8, box.width / box.height, [2.4, 5.5, 17], [0, 2.48, 0])
      draw(bulk, second)
      packsLast = t + '-' + box.width
    }
  }
  new MutationObserver(change).observe(crate, { childList: true })
  addEventListener('scroll', request, { passive: true })
  addEventListener('resize', () => {
    settledWidth = 0
    packsLast = ''
    request()
  })
  change()
}
