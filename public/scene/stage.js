import { reverseStep } from './stride.js'
import * as T from '/three.module.js'
import { animal } from './animal.js'
import { can } from './can.js'
const clamp = (x) => Math.max(0, Math.min(1, x)),
  ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x)),
  mix = (a, b, x) => a + (b - a) * x
const liquids = [0xbe0928, 0xff9500, 0xc0df32, 0xffae0d, 0xff596e]
let blob
function shadow(group, w, h, opacity) {
  if (!blob) {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 64
    const g = c.getContext('2d')
    g.scale(4, 1)
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    for (const [x, a] of [
      [0, 1],
      [0.28, 0.84],
      [0.58, 0.44],
      [0.8, 0.12],
      [1, 0],
    ])
      grad.addColorStop(x, 'rgba(40,5,15,' + a + ')')
    g.fillStyle = grad
    g.fillRect(0, 0, 64, 64)
    blob = new T.CanvasTexture(c)
    blob.colorSpace = T.SRGBColorSpace
  }
  const shade = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: blob, transparent: true, opacity, depthWrite: false }),
  )
  shade.renderOrder = -2
  group.add(shade)
  return shade
}
export function stage(canvas, assets) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80)
  const low = assets.mobile || (navigator.hardwareConcurrency || 6) <= 4
  let w = 0,
    h = 0,
    density = 0,
    limited = false
  if (assets.skin) assets.skin.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
  scene.add(new T.HemisphereLight(0xfff9f1, 0xffe6da, 1.64))
  const sun = new T.DirectionalLight(0xfff6ef, 2.4)
  sun.position.set(-4, 7, 5)
  scene.add(sun)
  const lizard = assets.skin ? animal(assets.skin, shadow, low) : { root: new T.Group() }
  scene.add(lizard.root)
  const drinks = assets.photos.map((im, i) => {
    const model = can(im, liquids[i], low)
    scene.add(model.root)
    const contact = shadow(scene, 0.61, 0.062, 0.76),
      cast = shadow(scene, 1.36, 0.129, 0.45)
    return { ...model, contact, cast }
  })
  const host = canvas.parentElement
  let cropped
  function resize(crop) {
    cropped = crop
    w = host.clientWidth
    h = host.clientHeight
    density = window.devicePixelRatio || 1
    // Draw only the vertical band containing the models on portrait phones.
    const height = crop ? Math.ceil(h * 0.53) : h
    const cap = assets.mobile ? (limited ? 1.65 : 2.2) : limited ? 2 : 3
    const budget = assets.mobile ? (limited ? 560000 : 940000) : limited ? 1900000 : 3300000
    const ratio = Math.min(cap, density, Math.sqrt(budget / (w * height)))
    canvas.style.height = height + 'px'
    renderer.setDrawingBufferSize(w, height, ratio)
  }
  let frames = 0,
    start = 0,
    previous = 0
  return (s) => {
    const crop = s.mobile && !s.assembly
    if (
      w !== host.clientWidth ||
      h !== host.clientHeight ||
      density !== window.devicePixelRatio ||
      crop !== cropped
    )
      resize(crop)
    const {
      index,
      old,
      progress: p,
      scroll: q,
      clock,
      time,
      assembly: t,
      drag,
      turn,
      mobile,
      manual,
      dir,
      paused,
      pointer,
    } = s
    if (!limited && (!paused || manual) && q === 0) {
      const now = performance.now()
      if (now - previous > 350) frames = 0
      previous = now
      if (!frames) start = now
      if (++frames === 24) {
        if (now - start > 1060) {
          limited = true
          resize(crop)
        }
        frames = 0
      }
    } else frames = 0
    const a = w / h,
      zoom = ease(t / 0.13) - ease((t - 0.86) / 0.14)
    const size =
      mix(
        mobile ? Math.min(0.365, a * 0.83, 0.445 - a * 0.122) : Math.min(0.635, 0.427 * a),
        mobile ? Math.min(0.395, a * 0.87) : Math.min(0.63, 0.403 * a),
        q,
      ) *
      (1 + zoom * 0.035)
    const H = 1 / size,
      W = H * a,
      base = mix(mobile ? 0.782 : 0.805, mobile ? 0.597 : 0.829, q) + zoom * 0.075
    const cx = mix(mobile ? 0.328 : 0.595, 0.5, q)
    camera.left = -cx * W
    camera.right = (1 - cx) * W
    const top = crop ? Math.round((base - 0.445) * h) : 0
    canvas.style.transform = 'translateY(' + top + 'px)'
    camera.top = H * (base - top / h)
    camera.bottom = camera.top - H * (crop ? Math.ceil(h * 0.53) / h : 1)
    camera.position.set(0, 0.57, 10)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    const gap = mobile ? Math.max(1.16, W * 0.81) : Math.max(1.59, W * 0.523),
      pan = ease((clock - 2.03) / 2.39)
    const shift = manual && s.originIndex !== old ? 1 : 0
    const startPan = pan - shift
    const direction = Math.sign(dir)

    const ratio = mobile ? Math.min(0.000411, W * 0.00026) : Math.min(0.000456, W * 0.000172)
    const rest = 0.109
    const startWalk =
      rest + 0.069 * clock + 0.25 * ease((clock - 2.22) / 1.47) + 0.405 * ease((clock - 3.87) / 1.13) - shift
    const reverse = manual && direction < 0 ? reverseStep(p, startWalk, startPan) : null
    const slide = reverse ? reverse.slide : manual ? mix(startPan, direction, p) : pan
    const turnBack = reverse?.facing || 0
    const walk = reverse
      ? reverse.walk
      : manual
        ? mix(startWalk, direction + rest, p) + direction * 0.103 * Math.sin(2 * Math.PI * p)
        : startWalk
    const path = gap * (walk - slide)
    // Swing away from the product when reversing. Keep the entire swept
    // volume behind the cylinder, including the end of the coiled tail.
    const yaw = -Math.PI * turnBack
    const retreat = Math.abs(Math.sin(yaw)) * ratio * 1370
    const z = -0.43 - retreat
    const k = ratio / 0.00045
    lizard.root.visible = !!assets.skin && q < 0.54
    if (lizard.root.visible) {
      lizard.root.scale.setScalar(ratio)
      lizard.root.rotation.y = yaw
      const clearance = mobile ? 0.103 * W * (1 - turnBack) : 0
      lizard.root.position.set(clearance + path + q * q * W * 2.6, 0.005 - retreat * 0.057, z)
      const stride = gap / ratio / 5
      const footPhase = reverse ? reverse.phase : walk * 5
      const distance = footPhase * stride + (q * q * W * 2.6) / ratio
      const autoWave = ease((clock - 1.72) / 2.27)
      lizard.animate({
        time,
        distance,
        stride,
        height: k,
        flavor: manual ? index : (old + 1) % 5,
        prior: manual ? s.originIndex : old,
        initialFlavor: (s.originIndex + 1) % 5,
        initialWave: manual ? autoWave : 0,
        wave: manual ? p : autoWave,
        look:
          (manual ? 1 - p : 1) * (ease((clock - 0.88) / 0.65) - ease((clock - 1.67) / 0.55)) +
          (manual ? 0.62 * Math.sin(Math.PI * p) : 0) +
          0.37 * Math.sin(time * 1.00530965),
      })
    }
    const ring = (i) => ((i + 7) % 5) - 2
    for (let i = 0; i < 5; i++) {
      const drink = drinks[i],
        delta = ring(i - index)
      const heroSlot = manual && i === index ? direction : ring(i - old)
      let heroX = (heroSlot - slide) * gap
      if (q > 0 && !manual) heroX = mix(heroX, delta * gap, ease(q / 0.74))
      const d =
        (manual ? ring(i - old) + 5 * Math.round((dir * p - ring(i - old)) / 5) - dir * p : delta) + drag
      const fall = clamp(Math.abs(d)),
        away = ease((Math.abs(d) - 1) / 0.4)
      const dist = mobile ? 0.44 * W : Math.min(0.17 * W, 0.65)
      const exit = heroX < 0 ? ease((-heroX / gap - 0.16) / 0.65) * (Math.max(0, cx * W - gap) + 0.41) : 0
      const x = mix(heroX - exit, d * dist, q)
      const scale = mix(
        1 + 0.023 * ease(clock / 2) * (1 - pan) * (manual ? 1 - p : 1),
        1 - 0.51 * fall - 0.46 * away,
        q,
      )
      const y = q * (0.038 + fall * 0.201) + 0.013 * q * Math.sin(time * 2.38 + i)
      const active = i === index
      const visible =
        (q > 0.01 || i === old || (!manual && i === (old + 1) % 5) || active) &&
        (q < 0.66 ? x > camera.left - 0.34 && x < camera.right + 0.35 : Math.abs(d) < 1.399) &&
        (!zoom || active || zoom < 0.97)
      drink.root.visible = drink.contact.visible = drink.cast.visible = visible
      if (!visible) continue
      const shrink = active ? 1 : 1 - zoom
      const root = drink.root
      root.position.set(x, y, -fall * 0.51 * q)
      root.rotation.x = 0.114 * zoom
      root.rotation.z = q * (d * -0.053 + 0.035 * pointer * (1 - fall)) * (1 - zoom)
      root.scale.setScalar(scale * shrink)
      drink.contact.position.set(x, 0.004, 0)
      drink.cast.position.set(x + 0.29, 0.016, -0.14)
      drink.cast.rotation.z = 0.022
      drink.contact.scale.x = drink.cast.scale.x = scale * shrink
      drink.contact.material.opacity = (0.95 - 0.64 * q) * (1 - 0.62 * zoom) * shrink
      drink.cast.material.opacity = (0.48 - 0.34 * q) * shrink
      drink.frame(
        active ? t : 0,
        (active ? turn : 0) + pointer * 0.085 + q * (d * 0.57 + Math.sin(d * Math.PI) * 1.3),
        time,
        active || q === 0,
      )
    }
    renderer.render(scene, camera)
  }
}
