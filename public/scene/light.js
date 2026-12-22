import { reverseStep } from './stride.js'
// Mobile uses a transparent walk cycle rendered from the same rig and shader.
// Only the small animal surface is repainted. Cans move on compositor layers.
export function lightweight(host, tin, invalidate) {
  host.className = 'lightStage'
  host.innerHTML =
    '<canvas width="704" height="264"></canvas>' +
    Array.from({ length: 5 }, (_, i) => '<div class="bottle">' + tin(i) + '</div>').join('')
  const canvas = host.firstChild,
    ctx = canvas.getContext('2d')
  const cans = [...host.querySelectorAll('.bottle')]
  const sheets = new Map()
  const still = new Image()
  still.onload = () => {
    if (!drawn) ctx.drawImage(still, 0, 0)
  }
  still.src = '/assets/rest.webp'
  function sheet(i) {
    if (!sheets.has(i)) {
      const img = new Image()
      img.decoding = 'async'
      img.src = '/assets/walk' + i + '.webp'
      sheets.set(i, null)
      img
        .decode()
        .then(() => {
          if (!sheets.has(i)) return
          sheets.set(i, img)
          invalidate()
        })
        .catch(() => {
          /* Keep the last complete frame on a failed connection. */
        })
    }
    return sheets.get(i)
  }
  const clamp = (x) => Math.max(0, Math.min(1, x))
  const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
  const mix = (a, b, t) => a + (b - a) * t
  const ring = (i) => ((i + 7) % 5) - 2
  let drawn = ''
  return (s) => {
    const { index, old, clock, manual, progress: p, scroll: q, drag } = s
    const w = host.clientWidth,
      h = host.clientHeight
    const size = s.mobile
      ? mix(Math.min(h * 0.365, w * 0.83, h * 0.445 - w * 0.122), Math.min(h * 0.395, w * 0.87), q)
      : mix(Math.min(h * 0.635, w * 0.427), Math.min(h * 0.63, w * 0.403), q)
    const gap = s.mobile ? Math.max(1.16 * size, w * 0.81) : Math.max(1.59 * size, w * 0.523)
    const cx = mix(w * (s.mobile ? 0.328 : 0.595), w * 0.5, q),
      base = s.mobile ? mix(h * 0.782, h * 0.597, q) : mix(h * 0.805, h * 0.829, q)
    const pan = smooth((clock - 2.03) / 2.39),
      sign = Math.sign(s.dir)
    const start =
      0.109 + 0.069 * clock + 0.25 * smooth((clock - 2.22) / 1.47) + 0.405 * smooth((clock - 3.87) / 1.13)
    const reverse =
      manual && sign < 0 ? reverseStep(p, start - (s.originIndex === old ? 0 : 1), s.startOffset) : null
    const slide = reverse ? reverse.slide : manual ? mix(s.startOffset, sign, p) : pan
    canvas.hidden = q > 0.58
    if (!canvas.hidden) {
      const next = manual ? index : (old + 1) % 5,
        prior = manual ? s.originIndex : old
      for (const id of sheets.keys()) if (id !== prior && id !== next) sheets.delete(id)
      const first = sheet(prior)
      if (manual || clock > 1.3) sheet(next)
      const wave = manual ? p : smooth((clock - 1.72) / 2.27)
      const second = sheets.get(next)
      const walk = reverse
        ? reverse.walk
        : manual
          ? mix(start - (s.originIndex === old ? 0 : 1), sign + 0.109, p) +
            sign * 0.103 * Math.sin(2 * Math.PI * p)
          : start
      const step = manual ? mix(clock * 0.8, 0, p) : clock * 0.8
      const frame =
        ((Math.floor(
          (reverse ? reverse.phase + clock * 0.8 * (1 - smooth((p - 0.105) / 0.79)) : walk * 5 + step) * 16,
        ) %
          16) +
          16) %
        16
      const key = [prior, next, frame, Math.round(wave * 16), !!first, !!second].join()
      if (key !== drawn && (first || second)) {
        drawn = key
        const part = (img, alpha) => {
          if (!img || alpha <= 0) return
          ctx.globalAlpha = alpha
          ctx.drawImage(img, (frame % 4) * 704, Math.floor(frame / 4) * 264, 704, 264, 0, 0, 704, 264)
        }
        ctx.clearRect(0, 0, 704, 264)
        part(first, second ? 1 - wave : 1)
        ctx.globalCompositeOperation = 'lighter'
        part(second, first ? wave : 1)
        ctx.globalCompositeOperation = 'source-over'
      }
      const width = s.mobile ? Math.min(size * 1.445, w * 0.915) : Math.min(size * 1.52, w * 0.59)
      canvas.style.width = width + 'px'
      const x = cx + (s.mobile ? 0.103 * w : 0) + (walk - slide) * gap + q * q * w * 3.4
      const flip = reverse ? Math.cos(Math.PI * reverse.facing) : 1
      canvas.style.transform =
        'translate3d(' + (x - width * 0.556) + 'px,' + (base - width * 0.35) + 'px,0) scaleX(' + flip + ')'
    }
    cans.forEach((can, i) => {
      const delta = ring(i - index)
      const slot = manual && i === index ? sign : ring(i - old)
      const d =
        (manual ? ring(i - old) + 5 * Math.round((s.dir * p - ring(i - old)) / 5) - s.dir * p : delta) + drag
      const fall = clamp(Math.abs(d))
      const hero = (slot - slide) * gap
      const x = cx + mix(hero, d * (s.mobile ? w * 0.44 : Math.min(0.17 * w, 0.65 * size)), q)
      const shown =
        q > 0.01 ? Math.abs(d) < 1.45 || q < 0.7 : i === old || i === (manual ? index : (old + 1) % 5)
      can.hidden = !shown || x < -0.25 * size || x > w + 0.25 * size
      if (can.hidden) return
      can.style.height = size + 'px'
      const scale = mix(1, 1 - 0.51 * fall - 0.46 * smooth((Math.abs(d) - 1) / 0.4), q)
      const y = base - size * (1 + q * (0.038 + fall * 0.201))
      can.style.transform =
        'translate3d(' +
        (x - size * 0.1902) +
        'px,' +
        y +
        'px,0) rotate(' +
        -q * d * 0.053 +
        'rad) scale(' +
        scale +
        ')'
    })
  }
}
