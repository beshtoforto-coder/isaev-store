// Pivot on planted feet, then travel towards the previous can.
// Camera motion is separate from the distance driving the foot cycle.
export function reverseStep(p, start, cameraStart) {
  const smooth = (value) => {
    const x = Math.min(1, Math.max(0, value))
    return x * x * (3 - 2 * x)
  }
  const facing = smooth(p / 0.105) - smooth((p - 0.895) / 0.105)
  const travel = smooth((p - 0.105) / 0.79)
  const walk = start + (-0.891 - start) * travel
  const slide = cameraStart + (-1 - cameraStart) * travel + 0.052 * Math.sin(Math.PI * travel)
  const cycles = (start + 0.891) * 5
  const end = Math.round(start * 5 + cycles - 0.545) + 0.545
  return { facing, walk, slide, phase: start * 5 + (end - start * 5) * travel }
}
