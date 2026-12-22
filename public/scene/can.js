import * as T from '/three.module.js'
const PI = Math.PI,
  TAU = 2 * PI,
  R = 0.189,
  H = 0.934
const pass = (t, a, b) => T.MathUtils.smoothstep(t, a, b)
function mesh(parent, geo, mat, y = 0) {
  const o = new T.Mesh(geo, mat)
  parent.add(o)
  o.position.y = y
  return o
}
function lathe(parent, profile, mat) {
  return mesh(
    parent,
    new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      96,
    ),
    mat,
  )
}
function studio() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 256
  const g = c.getContext('2d'),
    d = g.createLinearGradient(0, 0, 0, 256)
  ;['#fff', '#929499', '#24232a', '#fafafa', '#919094', '#22212b', '#eee', '#fff', '#666', '#fff'].forEach(
    (col, i) => d.addColorStop(i / 9, col),
  )
  g.fillStyle = d
  g.fillRect(0, 0, 1024, 256)
  for (const x of [70, 230, 610, 920]) {
    g.fillStyle = '#ffffffef'
    g.fillRect(x, 50, 53, 149)
    g.fillStyle = '#17131aaf'
    g.fillRect(x + 55, 52, 36, 184)
  }
  const map = new T.CanvasTexture(c)
  map.mapping = T.EquirectangularReflectionMapping
  map.colorSpace = T.SRGBColorSpace
  return map
}
const env = studio()
const alloy = new T.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.27,
  metalness: 0.8,
  envMap: env,
  envMapIntensity: 1.55,
  side: T.DoubleSide,
})
const dark = new T.MeshStandardMaterial({ color: 0x585457, metalness: 0.5, roughness: 0.35 })
// Inverse cylindrical projection of the manufacturer’s front view. No invented back copy.
function labelTexture(image) {
  const c = document.createElement('canvas')
  c.width = 350
  c.height = 858
  const ctx = c.getContext('2d', { willReadFrequently: true })
  // Keep the original texels. Project the label once, at display resolution.
  ctx.drawImage(image, 465, 222, c.width, c.height, 0, 0, c.width, c.height)
  const [r, g, b] = ctx.getImageData(169, 57, 1, 1).data
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return { map, back: new T.Color(r / 255, g / 255, b / 255).convertSRGBToLinear() }
}
function paper(parent, image) {
  const n = 144,
    profile = [
      [0.027, 0.179],
      [0.032, 0.186],
      [0.039, R],
      [0.91, R],
      [0.929, 0.187],
      [0.948, 0.18],
      [0.961, 0.176],
      [0.966, 0.176],
    ]
  const geom = new T.PlaneGeometry(1, 1, n, profile.length - 1)
  const { map, back } = labelTexture(image)
  const mat = new T.MeshBasicMaterial({ map, side: T.DoubleSide })
  const shine = { value: 0 }
  mat.onBeforeCompile = (s) => {
    s.uniforms.sheen = shine
    s.uniforms.backColor = { value: back }
    s.vertexShader =
      'varying vec3 N;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n N=normalize(normalMatrix*normal);',
      )
    s.fragmentShader =
      'varying vec3 N; uniform float sheen; uniform vec3 backColor;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      float angle = (vMapUv.x - .5) * 6.2831853;
      vec2 labelUV = vec2(.5 + .5 * sin(clamp(angle,-1.34,1.34)), vMapUv.y);
      vec3 ink = texture2D(map, labelUV).rgb;
      diffuseColor.rgb *= mix(ink, backColor, smoothstep(.18,.30,abs(vMapUv.x-.5)));
      vec3 n=normalize(N);
      float band=exp(-pow(abs((n.x+.62+sheen)*9.),2.));
      float fres=pow(max(0.,1.-abs(n.z)),3.);
      diffuseColor.rgb *= (1.13+.14*n.y+.12*n.z-.21*n.x);
      diffuseColor.rgb += vec3(1.,.92,.88)*(.11*band+.36*fres+.055*exp(-abs(n.x-.76)*29.));
    `,
      )
  }
  const sheet = mesh(parent, geom, mat)
  sheet.frustumCulled = false
  const { position, uv } = geom.attributes
  let last = -1
  function wrap(k) {
    if (last === k) return
    last = k
    for (let j = 0; j < profile.length; j++) {
      const [y, r] = profile[profile.length - 1 - j]
      for (let i = 0; i <= n; i++) {
        const f = i / n,
          idx = j * (n + 1) + i,
          a = TAU * (Math.min(f, k) - 0.5)
        const loose = Math.max(0, f - k) * TAU * r,
          bend = loose * 0.83
        const l = Math.sin(bend) / 0.83,
          out = (1 - Math.cos(bend)) / 0.83
        position.setXYZ(
          idx,
          (r + out) * Math.sin(a) + l * Math.cos(a),
          y,
          (r + out) * Math.cos(a) - l * Math.sin(a),
        )
        uv.setXY(idx, f, (y - 0.027) / 0.939)
      }
    }
    position.needsUpdate = true
    geom.computeVertexNormals()
  }
  wrap(1)
  return { sheet, wrap, shine }
}
function dew(parent, low) {
  const n = low ? 170 : 490
  const mat = new T.ShaderMaterial({
    vertexShader: `varying vec3 N; void main(){N=normalize(normalMatrix*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 N; void main(){
      vec3 n=normalize(N);float light=dot(n,normalize(vec3(-.44,.63,.54)));
      float v=.94*pow(max(0.,light),9.)+.52*pow(max(0.,-n.y),5.);
      gl_FragColor=vec4(mix(vec3(.09,.01,.025),vec3(1.),min(1.,v*1.6)),.24+v+.19*(1.-n.z));}`,
    transparent: true,
    depthWrite: false,
  })
  const drops = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), mat, n),
    o = new T.Object3D()
  let seed = 127
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < n; i++) {
    const a = (rand() - 0.5) * 3.95,
      s = 0.00085 + 0.005 * rand() ** 3
    o.position.set(R * Math.sin(a), 0.053 + 0.85 * rand(), R * Math.cos(a))
    o.rotation.y = a
    o.scale.set(s, s * (1 + rand() * 0.45), s * 0.74)
    o.updateMatrix()
    drops.setMatrixAt(i, o.matrix)
  }
  parent.add(drops)
  return drops
}
function liquid(parent, color) {
  const juice = new T.MeshPhysicalMaterial({
    color,
    roughness: 0.13,
    metalness: 0.08,
    clearcoat: 1,
    ior: 1.34,
    envMap: env,
    envMapIntensity: 0.74,
    transparent: true,
    opacity: 0.94,
  })
  const water = new T.Group()
  parent.add(water)
  const body = mesh(water, new T.CylinderGeometry(0.169, 0.171, 1, 64), juice)
  const cap = mesh(water, new T.CircleGeometry(0.17, 64), juice)
  cap.rotation.x = -PI / 2
  const stream = mesh(water, new T.CylinderGeometry(0.034, 0.024, 1, 24, 44), juice)
  const base = stream.geometry.attributes.position.clone()
  const bubbles = new T.InstancedMesh(
    new T.SphereGeometry(1, 9, 7),
    new T.MeshPhysicalMaterial({
      color: 0xffe6c6,
      transparent: true,
      opacity: 0.58,
      envMap: env,
      roughness: 0.08,
    }),
    72,
  )
  const splash = new T.InstancedMesh(new T.SphereGeometry(1, 9, 7), juice, 24),
    dummy = new T.Object3D()
  water.add(bubbles, splash)
  return (t) => {
    water.visible = t > 0.142 && t < 0.633
    if (!water.visible) return
    const f = pass(t, 0.188, 0.579),
      h = 0.036 + f * 0.879
    body.scale.y = h - 0.028
    body.position.y = (h + 0.028) / 2
    cap.position.y = h + 0.001
    const att = pass(t, 0.17, 0.24) * (1 - pass(t, 0.562, 0.64)),
      p = cap.geometry.attributes.position
    for (let i = 0; i < p.count; i++)
      p.setZ(i, att * (0.009 * Math.sin(i * 0.48 + t * 91) + 0.005 * Math.sin(i * 0.22 - t * 69)))
    p.needsUpdate = true
    cap.geometry.computeVertexNormals()
    const bottom = h + (1 - pass(t, 0.142, 0.206)) * (1.72 - h),
      top = 1.85 - (1.85 - h) * pass(t, 0.5, 0.578)
    stream.visible = top > bottom
    stream.position.y = (top + bottom) / 2
    stream.scale.y = Math.max(0.001, top - bottom)
    const s = stream.geometry.attributes.position
    for (let i = 0; i < s.count; i++) {
      const a = base.getY(i) * 30 + t * 131,
        b = 1 + 0.1 * Math.sin(a)
      s.setXYZ(
        i,
        base.getX(i) * b + 0.008 * Math.sin(a * 0.51),
        base.getY(i),
        base.getZ(i) * b + 0.004 * Math.cos(a),
      )
    }
    s.needsUpdate = true
    stream.geometry.computeVertexNormals()
    for (let i = 0; i < 96; i++) {
      const a = i * 13.8,
        u = (i * 0.373 + t * 6) % 1,
        air = i >= 72,
        r = air ? 0.042 + 0.16 * u : 0.166
      const size = air ? 0.009 * att * (1 - u) : (0.002 + (0.004 * (i % 7)) / 7) * f
      dummy.position.set(
        r * Math.cos(a),
        air ? h + 0.32 * u * (1 - u) * att : 0.032 + u * (h - 0.034),
        r * Math.sin(a),
      )
      dummy.scale.set(size, size * (air ? 1.6 : 1), size)
      dummy.updateMatrix()
      ;(air ? splash : bubbles).setMatrixAt(air ? i - 72 : i, dummy.matrix)
    }
    splash.instanceMatrix.needsUpdate = bubbles.instanceMatrix.needsUpdate = true
  }
}
export function can(image, color, low) {
  const root = new T.Group(),
    spin = new T.Group(),
    lid = new T.Group()
  root.add(spin, lid)
  const shell = alloy.clone()
  shell.transparent = true
  shell.depthWrite = false
  const metal = lathe(
    spin,
    [
      [0.174, 0.026],
      [0.187, 0.04],
      [0.187, 0.91],
      [0.174, 0.959],
      [0.174, 0.969],
    ],
    shell,
  )
  const base = lathe(
    spin,
    [
      [0, 0],
      [0.155, 0],
      [0.166, 0.003],
      [0.169, 0.018],
      [0.186, 0.032],
      [0.186, 0.04],
    ],
    alloy,
  )
  lathe(
    lid,
    [
      [0.171, 0],
      [0.18, 0.002],
      [0.182, 0.011],
      [0.18, 0.021],
      [0.174, 0.023],
      [0.168, 0.021],
      [0.161, 0.008],
      [0, 0.008],
    ],
    alloy,
  )
  mesh(lid, new T.TorusGeometry(0.144, 0.0035, 8, 80), dark, 0.01).rotation.x = PI / 2
  const tab = mesh(lid, new T.TorusGeometry(0.038, 0.011, 9, 28), alloy, 0.016)
  tab.scale.x = 0.65
  tab.rotation.x = PI / 2
  tab.position.z = 0.021
  const { sheet, wrap, shine } = paper(spin, image),
    drops = dew(spin, low)
  let fill
  function frame(t, yaw, time, active) {
    const k = 1 - pass(t, 0, 0.172) + pass(t, 0.614, 0.9),
      lift = pass(t, 0.068, 0.186) - pass(t, 0.535, 0.633)
    const open = pass(t, 0.129, 0.19) - pass(t, 0.559, 0.626)
    lid.rotation.y = yaw
    lid.position.set(
      lift * -0.297,
      0.961 +
        0.064 * (pass(t, 0, 0.127) - pass(t, 0.895, 1)) +
        lift * 0.082 -
        0.016 * Math.sin(PI * pass(t, 0.63, 0.665)),
      0,
    )
    lid.rotation.z = lift * 0.43
    spin.rotation.y = yaw + (1 - k) * TAU - 1.83 * (pass(t, 0.005, 0.066) - pass(t, 0.817, 0.942))
    spin.position.y = 0.064 * (pass(t, 0, 0.127) - pass(t, 0.895, 1))
    metal.visible = k < 1
    shell.opacity = 1 - open * 0.85
    sheet.visible = k > 0.001
    wrap(k)
    drops.visible = active && k > 0.997
    drops.position.y = -0.0025 * (1 + Math.sin(time * 1.256637))
    shine.value = 0.12 * Math.sin(time * 1.256637) + 1.55 * (pass(t, 0.63, 0.69) - pass(t, 0.71, 0.83))
    if (t > 0 && !fill) fill = liquid(spin, color)
    fill?.(t)
  }
  return { root, frame }
}
