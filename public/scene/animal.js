import * as T from '/three.module.js'
const V = T.Vector3,
  sin = Math.sin,
  cos = Math.cos,
  PI = Math.PI,
  TAU = PI * 2
const v = (...p) => new V(...p)
function sample(rows, t) {
  const n = rows.findIndex((p) => p[0] >= t)
  if (n <= 0) return rows[n === 0 ? 0 : rows.length - 1]
  const a = rows[n - 1],
    b = rows[n],
    f = (t - a[0]) / (b[0] - a[0])
  return a.map((x, i) => x + (b[i] - x) * f)
}
function grid(n, m, reverse = false) {
  const g = new T.BufferGeometry(),
    tri = []
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = i * (m + 1) + j,
        b = a + m + 1
      tri.push(...(reverse ? [a, b, a + 1, b, b + 1, a + 1] : [a, a + 1, b, b, a + 1, b + 1]))
    }
  g.setIndex(tri)
  for (const [name, k] of [
    ['position', 3],
    ['uv', 2],
  ])
    g.setAttribute(name, new T.BufferAttribute(new Float32Array((n + 1) * (m + 1) * k), k))
  return g
}
// A continuous surface swept along a joint chain. Transporting the frame avoids wrist flips.
function sweep(parent, mat, n, m, widths, patch = 0) {
  const g = grid(n, m),
    obj = new T.Mesh(g, mat)
  obj.frustumCulled = false
  parent.add(obj)
  const { position, uv } = g.attributes
  const isTail = patch === 'tail'
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      if (isTail) {
        uv.setXY(i * (m + 1) + j, i / n, j / m)
        continue
      }
      uv.setXY(
        i * (m + 1) + j,
        (520 + patch + (730 * i) / n + 50 * sin((TAU * j) / m)) / 2172,
        (285 + 120 * cos((TAU * j) / m) + 90 * sin((15 * i) / n)) / 724,
      )
    }
  const curve = new T.CatmullRomCurve3()
  const path = Array.from({ length: n + 1 }, () => v())
  const radii = path.map((_, i) => sample(widths, i / n))
  const ring = Array.from({ length: m + 1 }, (_, j) => [cos((j * TAU) / m), sin((j * TAU) / m)])
  const up = v(),
    side = v(),
    tangent = v()
  position.setUsage(T.DynamicDrawUsage)
  return (points) => {
    curve.points = points
    if (isTail) curve.updateArcLengths()
    for (let i = 0; i <= n; i++) {
      if (isTail) curve.getPointAt(i / n, path[i])
      else curve.getPoint(i / n, path[i])
    }
    up.set(0, 0, 1)
    for (let i = 0; i <= n; i++) {
      tangent
        .copy(path[Math.min(i + 1, n)])
        .sub(path[Math.max(0, i - 1)])
        .normalize()
      side.crossVectors(up, tangent).normalize()
      up.crossVectors(tangent, side).normalize()
      const [, r, h] = radii[i]
      for (let j = 0; j <= m; j++) {
        const x = ring[j][0] * r,
          y = ring[j][1] * (h || r),
          p = path[i]
        position.setXYZ(
          i * (m + 1) + j,
          p.x + side.x * x + up.x * y,
          p.y + side.y * x + up.y * y,
          p.z + side.z * x + up.z * y,
        )
      }
    }
    position.needsUpdate = true
    g.computeVertexNormals()
  }
}
function skinMaterial(map, uniforms, gain = 1, tail = false) {
  const mat = new T.MeshBasicMaterial({ map, side: T.DoubleSide })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, { gain: { value: gain }, isTail: { value: tail } })
    s.vertexShader =
      'varying vec3 surf; varying vec3 norm; varying vec2 along; uniform bool isTail;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      along=uv;
      if(isTail){
        float u=1.-abs(2.*fract(uv.x*1.82)-1.);
        vMapUv=vec2(.24+.345*u,.385+(.121-.085*uv.x)*cos(6.283185*uv.y));
      }
      norm=normalize(normalMatrix*normal);
      surf=(modelMatrix*vec4(transformed,1.)).xyz;
    `,
      )
    s.fragmentShader =
      `
      varying vec3 surf; varying vec3 norm; varying vec2 along;
      uniform bool isTail;
      uniform vec3 origin,axis;
      uniform float scaleUnit,front,previousFlavor,flavor,gain,initialFront,initialFlavor;
      // Use the photograph's red scales for the body, pale lateral stripe for
      // fruit accents, and retain colourless highlights and scale boundaries.
      vec3 pigment(vec3 rgb, float id) {
        if(id < .5) return rgb;
        float light=max(rgb.r,max(rgb.g,rgb.b));
        float fleck=smoothstep(.03,.24,min(rgb.g,rgb.b)-rgb.r*.64);
        float shine=smoothstep(.18,.88,min(rgb.r,min(rgb.g,rgb.b)));
        float amber=smoothstep(.09,.53,rgb.g/max(.01,rgb.r))*smoothstep(.06,.45,rgb.r);
        vec3 base,fruit;
        if(id<1.5){
          base=vec3(.055,.435,.301); fruit=vec3(1.,.55,.085);
        }else if(id<2.5){
          base=vec3(.026,.72,.76); fruit=vec3(.56,1.,.89);
        }else if(id<3.5){
          base=vec3(.22,.128,.455); fruit=vec3(1.,.675,.075);
        }else{
          base=vec3(.215,.47,.108); fruit=vec3(1.,.355,.31);
        }
        float tint=clamp(fleck*1.32+amber*.18,0.,1.);
        vec3 skin=mix(base,fruit,tint)*light+min(rgb.r,min(rgb.g,rgb.b))*.44;
        return mix(skin,vec3(light),shine*.85);
      }
      ` +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec3 rgb=diffuseColor.rgb;
      vec3 local=(surf-origin)/scaleUnit;
      float X=dot(local,axis)+.16*local.y+sin(25.*local.y)*.017;
      if(isTail) {
        X=-.393-.74*along.x;
        float bands=cos(68.*along.x+.38*cos(6.283185*along.y));
        rgb*=.86+.22*bands;
      }
      float phase=smoothstep(-.105,.105,X-front);
      vec3 a=mix(pigment(rgb,previousFlavor),pigment(rgb,initialFlavor),smoothstep(-.105,.105,X-initialFront));
      vec3 c=mix(a,pigment(rgb,flavor),phase);
      vec3 N=normalize(norm);
      float rim=pow(1.-abs(N.z),3.);
      float sun=dot(N,normalize(vec3(-.25,.84,.48)));
      diffuseColor.rgb=c*gain*(.66+.48*sun)+(.05+.22*max(N.y,0.))*rim*vec3(1.,.79,.65);
    `,
      )
  }
  return mat
}
// Each row describes the skull or rib cage at a longitudinal station in atlas coordinates.
const ribs = [
  [21, 461, 557, 59],
  [36, 443, 566, 74],
  [100, 427, 562, 90],
  [214, 370, 581, 108],
  [350, 268, 623, 138],
  [500, 181, 669, 169],
  [660, 113, 699, 201],
  [800, 84, 707, 225],
  [943, 77, 705, 235],
  [1090, 94, 674, 217],
  [1220, 119, 638, 193],
  [1320, 154, 609, 169],
  [1410, 186, 592, 146],
  [1460, 158, 590, 154],
  [1478, 39, 598, 172],
  [1490, 12, 601, 182],
  [1540, 14, 604, 185],
  [1610, 25, 605, 196],
  [1720, 80, 572, 207],
  [1810, 139, 532, 195],
  [1890, 140, 487, 181],
  [1940, 155, 455, 159],
  [2020, 214, 412, 127],
  [2110, 273, 375, 72],
  [2137, 294, 353, 42],
  [2152, 305, 321, 7],
]
export function animal(map, shadow, low) {
  const root = new T.Group(),
    body = new T.Group()
  root.add(body)
  const U = {
    origin: { value: root.position },
    axis: { value: v(1, 0, 0) },
    scaleUnit: { value: 1 },
    front: { value: -2 },
    previousFlavor: { value: 0 },
    flavor: { value: 0 },
    initialFront: { value: 1 },
    initialFlavor: { value: 0 },
  }
  const mat = skinMaterial(map, U),
    far = skinMaterial(map, U, 0.53)
  const n = low ? 170 : 340,
    m = low ? 36 : 64,
    g = grid(n, m)
  const weights = [],
    indices = []
  for (let i = 0; i <= n; i++) {
    const x = 21 + (2131 * i) / n,
      [, top, bottom, r] = sample(ribs, x),
      mid = (top + bottom) / 2
    for (let j = 0; j <= m; j++) {
      const a = (j / m) * TAU,
        idx = i * (m + 1) + j
      const spines =
        x > 130 && x < 1430
          ? Math.pow(Math.max(0, cos((x - 875) * 0.193)), 2) * Math.pow(Math.max(0, cos(a)), 125) * 22
          : 0
      const y = mid - cos(a) * (bottom - top) * 0.5 - spines
      const z = sin(a) * r * (1 - 0.36 * Math.pow(Math.max(0, cos(a)), 5))
      g.attributes.position.setXYZ(idx, x - 1000, 1010 - y, z)
      g.attributes.uv.setXY(idx, x / 2172, 1 - (y + spines + cos(a) * 7) / 724)
      const w = T.MathUtils.smoothstep(x, 1270, 1510),
        b = T.MathUtils.smoothstep(x, 350, 1100)
      weights.push((1 - b) * (1 - w), b * (1 - w), w, 0)
      indices.push(0, 1, 2, 0)
    }
  }
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  g.computeVertexNormals()
  const torso = new T.SkinnedMesh(g, mat),
    hip = new T.Bone(),
    chest = new T.Bone(),
    neck = new T.Bone()
  torso.frustumCulled = false
  torso.add(hip)
  hip.add(chest)
  chest.add(neck)
  neck.position.set(425, 610, 0)
  torso.bind(new T.Skeleton([hip, chest, neck]))
  body.add(torso)
  const eyes = []
  for (const sign of [-1, 1]) {
    const pivot = new T.Group()
    neck.add(pivot)
    pivot.position.set(448, 155, sign * 159)
    const eg = new T.SphereGeometry(89, 40, 28)
    for (let i = 0; i < eg.attributes.position.count; i++) {
      const p = eg.attributes.position
      eg.attributes.uv.setXY(i, (1873 + p.getX(i) * 0.94) / 2172, 1 - (245 - p.getY(i) * 0.94) / 724)
    }
    const turret = new T.Mesh(eg, mat)
    pivot.add(turret)
    const cornea = new T.Mesh(
      new T.SphereGeometry(16, 24, 16),
      new T.MeshPhongMaterial({ color: 0x190b03, shininess: 90, specular: 0xeeeeee }),
    )
    cornea.position.set(34, 12, sign * 77)
    pivot.add(cornea)
    const glint = new T.Mesh(new T.SphereGeometry(4, 10, 8), new T.MeshBasicMaterial({ color: 0xfff9ec }))
    glint.position.set(30, 18, sign * 91)
    pivot.add(glint)
    eyes.push(pivot)
  }
  const tail = sweep(
    body,
    skinMaterial(map, U, 1, true),
    low ? 128 : 204,
    low ? 16 : 24,
    [
      [0, 81],
      [0.13, 69],
      [0.34, 57],
      [0.54, 46],
      [0.73, 34],
      [0.89, 24],
      [0.98, 13],
      [1, 2],
    ],
    'tail',
  )
  const tailShade = shadow(root, 920, 98, 0.38)
  const legs = []
  for (const front of [true, false])
    for (const side of [-1, 1]) {
      const material = side === 1 ? mat : far
      const limb = sweep(
        root,
        material,
        30,
        14,
        [
          [0, 60],
          [0.12, 90],
          [0.24, 83],
          [0.4, 72],
          [0.48, 62],
          [0.6, 72],
          [0.77, 53],
          [0.85, 43],
          [0.93, 29, 53],
          [1, 15, 37],
        ],
        front ? 190 : 0,
      )
      const hand = new T.Group()
      root.add(hand)
      for (let i = 0; i < 5; i++) {
        const dx = i < 3 ? 1 : -1,
          z = (i - 2) * 19
        const finger = sweep(hand, material, 9, 7, [
          [0, 18],
          [0.5, 16],
          [0.73, 12],
          [0.91, 8],
          [1, 1],
        ])
        finger([
          v(0, 1, z * 0.52),
          v(36 * dx, 0, z),
          v(68 * dx, 3, z * 1.35),
          v((90 - 6 * Math.abs(i - 2)) * dx, -11, z * 1.53),
        ])
      }
      const shade = shadow(root, 460, 72, 0.72)
      legs.push({ limb, hand, front, side, shade })
    }
  const ground = shadow(root, 3290, 265, 0.52)
  ground.position.set(-180, 18, -100)
  function animate({
    time,
    distance,
    stride,
    height,
    flavor,
    prior,
    wave,
    look,
    initialFlavor,
    initialWave,
  }) {
    U.axis.value.set(1, 0, 0).applyQuaternion(root.quaternion)
    U.scaleUnit.value = height
    U.previousFlavor.value = prior
    U.flavor.value = flavor
    U.initialFlavor.value = initialFlavor
    U.initialFront.value = 0.76 - initialWave * 2.06
    U.front.value = 0.76 - wave * 2.06
    const t = 100 + distance / stride,
      phase = t * TAU
    time *= TAU / 6.25
    const rise = sin(phase * 2) * 16 + sin(time * 4) * 6
    body.position.y = rise
    hip.rotation.y = sin(phase) * 0.047
    chest.rotation.y = -sin(phase) * 0.075
    chest.scale.y = 1 + 0.009 * sin(time * 4)
    neck.rotation.z = 0.048 * sin(phase * 2 + 0.4) + 0.021 * sin(time * 3) + look * 0.19
    neck.rotation.y = -0.095 - 0.13 * look + 0.04 * cos(phase)
    eyes.forEach((o, i) => {
      o.rotation.y =
        (i ? 1 : -1) * (0.19 * sin(2 * time + i) + 0.09 * Math.tanh(6 * sin(3 * time + i)) - 0.18 * look)
      o.rotation.x = 0.14 * sin(time * 3 + i * 2) - 0.08 * look
    })
    // Blend the hip tangent into a progressively tightening spiral.
    const sway = sin(time * 1.5 - 0.55),
      curl = sin(time * 2 - 0.35)
    const cx = -1610 + 24 * sway,
      cy = 339 + 12 * curl - rise * 0.65
    const pts = []
    const join = -0.37
    const a = v(-891, 511, 0),
      b = v(-1112, 498, 17)
    const end = v(cx + 328 * cos(join), cy + 328 * sin(join), 42)
    const tangent = v(
      313 * cos(join) - 328 * TAU * 1.65 * sin(join),
      313 * sin(join) + 328 * TAU * 1.65 * cos(join),
      0,
    )
    const bridge = new T.CubicBezierCurve3(a, b, end.clone().addScaledVector(tangent, 0.047), end)
    for (let i = 0; i < 14; i++) pts.push(bridge.getPoint(i / 14))
    for (let j = 0; j <= 60; j++) {
      const f = j / 60,
        r = 328 - 313 * f,
        angle = join - TAU * 1.65 * f + 0.29 * sway * f * f
      pts.push(v(cx + r * cos(angle), cy + r * sin(angle), 42 + 53 * sin(time * 1.75 + f * 3) * f))
    }
    tailShade.position.set(cx - 28, 10, 20)
    tailShade.material.opacity = 0.27 - 0.09 * curl
    tail(pts)
    for (const { limb, front, side, hand, shade } of legs) {
      const step = (t + (side < 0 ? 0.5 : 0) + (front ? 0 : 0.56)) % 1
      const swing = Math.max(0, (step - 0.61) / 0.39),
        lift = sin(PI * swing)
      const advance = (0.305 - step + swing * swing * (3 - 2 * swing)) * stride
      const x = front ? 327 : -620,
        y = (front ? 495 : 462) + rise,
        z = side * (front ? 136 : 107)
      const foot = x + (front ? 94 : -91) + advance,
        fy = 23 + lift * 153,
        fz = side * (317 + lift * 82)
      const bend =
        (front ? -1 : 1) * Math.sqrt(Math.max(3400, 355 ** 2 - ((foot - x) ** 2 + (fy - y) ** 2) * 0.25))
      const joint = v(
        (x + foot) * 0.5 + bend * 0.84,
        (y + fy) * 0.5 - ((bend * (foot - x)) / (fy - y)) * 0.57 + lift * 46,
        side * 355,
      )
      const shoulder = v(x, y, z),
        wrist = v(foot, fy + 26, fz)
      limb([
        shoulder,
        shoulder
          .clone()
          .lerp(joint, 0.45)
          .add(v(0, 15, side * 50)),
        joint,
        joint.clone().lerp(wrist, 0.45),
        wrist,
        v(foot + 78, fy, fz),
      ])
      hand.position.set(foot + 75, fy, fz)
      hand.rotation.z = -lift * 0.51
      shade.position.set(foot + 48, 5, fz - 30)
      shade.material.opacity = 0.7 - lift * 0.58
    }
  }
  return { root, animate }
}
