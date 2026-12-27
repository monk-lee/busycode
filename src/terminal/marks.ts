// Cropped and recolored from Codex v0.180.0 fresh_thread_header.snap, Apache-2.0. See public/licenses/.
const blossom = [
  '           ⣀⣤⣤⣤⣀⣀',
  '        ⣠⣶⣿⣿⣿⣿⣿⣿⣿⣿⣦⣤⣤⣤⣤⣤⣤⡀',
  '      ⢀⣾⣿⣿⠿⠋⠉⠉⢉⣭⣿⣿⣿⣿⣿⠿⣿⣿⣿⣿⣷⣄',
  '     ⣀⣾⣿⣿⠃ ⣀⣴⣾⣿⣿⡿⠟⠋ ⣀⡀ ⠈⠙⢿⣿⣿⣧',
  '  ⣀⣶⣿⣿⣿⣿⡇ ⢸⣿⣿⡿⠛⠉⢀⣠⣴⣿⣿⣿⣷⣦⣀⠈⢻⣿⣿⡇',
  ' ⣰⣿⣿⡿⢿⣿⣿⡇ ⢸⣿⣿⢀⣤⣶⣿⣿⣿⠟⠛⠻⣿⣿⣿⣿⣮⣿⣿⡷',
  '⢰⣿⣿⡟⠁⢸⣿⣿⡇ ⢸⣿⣿⣿⣿⠿⠿⣿⣿⣿⣦⣄⡀⠈⠛⠿⣿⣿⣿⣧⡀',
  '⣾⣿⣿⠃ ⢸⣿⣿⡇ ⢸⣿⣿⠋⠁  ⠈⠙⢻⣿⣿⣿⣶⣤⡀ ⠹⢿⣿⣷⡄',
  '⢸⣿⣿⣇ ⠸⣿⣿⣷⣦⣼⣿⣿      ⢸⣿⣿⠻⢿⣿⣿⡇ ⠘⣿⣿⣿',
  '⠈⢿⣿⣿⣦⡀⠈⠛⠿⣿⣿⣿⣿⣄⡀  ⢀⣠⣼⣿⣿  ⣿⣿⡇  ⣿⣿⣿⠇',
  '  ⢻⣿⣿⣿⣷⣦⣀⠈⠙⠻⣿⣿⣿⣶⣶⣿⣿⣿⣿⣿  ⣿⣿⡇ ⣠⣿⣿⣿',
  '  ⢸⣿⣿⡿⢿⣿⣿⣿⣦⣠⣴⣿⣿⣿⡿⠟⠋⢸⣿⣿  ⣿⣿⣷⣴⣿⣿⣿⠃',
  '  ⠘⣿⣿⣷ ⠈⠛⢿⣿⣿⣿⠿⠋⠉ ⣠⣴⣿⣿⣿  ⣿⣿⣿⣿⣿⠟⠁',
  '   ⠻⣿⣿⣿⣤⣀ ⠈⠉ ⢀⣤⣶⣿⣿⣿⠿⠟⠁ ⣰⣿⣿⡟⠋⠁',
  '    ⠈⠿⣿⣿⣿⣿⣶⣾⣿⣿⣿⣿⠟⠋⠁  ⣠⣼⣿⣿⡟',
  '       ⠙⠛⠛⠛⠻⠛⢿⣿⣿⣿⣿⣷⣾⣿⣿⣿⡿⠏',
  '              ⠈⠙⠛⠿⠿⠿⠿⠛⠉',
]

// Turn terminal braille cells into a dot field. Fades to a static mark after three spins.
export function drawBlossom(canvas: HTMLCanvasElement, still: boolean) {
  const cx = canvas.getContext('2d')!
  let frame = 0,
    last = -Infinity
  const dots: number[][] = []
  const grid = [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 0],
    [1, 1],
    [1, 2],
    [0, 3],
    [1, 3],
  ]
  blossom.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === ' ') return
      grid.forEach(([dx, dy], b) => {
        if (ch.charCodeAt(0) & (1 << b)) dots.push([x * 2 + dx - 32, y * 4 + dy - 33])
      })
    }),
  )
  const origin = performance.now()
  function paint(now: number) {
    if (now - last < 45) {
      frame = requestAnimationFrame(paint)
      return
    }
    last = now
    const t = still ? 11200 : Math.min(11200, now - origin)
    const angle = (Math.min(10800, t) * Math.PI) / 1800
    const cs = Math.cos(angle),
      sn = Math.sin(angle)
    cx.clearRect(0, 0, 456, 456)
    for (const [x, y] of dots) {
      const u = Math.round(x * cs - y * sn),
        v = Math.round(x * sn + y * cs)
      const d = (Math.cos(0.55 * Math.hypot(x, y) + Math.atan2(y, x) * 6) + 1) * 0.5
      const light = Math.min(1, Math.max(0, 0.54 - (u + v) / 88 + (d - 0.5) * 0.55))
      cx.fillStyle =
        'rgb(' +
        Math.round(53 + 195 * light) +
        ',' +
        Math.round(77 + 163 * light) +
        ',' +
        Math.round(106 + 132 * light) +
        ')'
      cx.beginPath()
      cx.arc(228 + u * 6, 228 + v * 6, 2.65, 0, Math.PI * 2)
      cx.fill()
    }
    canvas.style.opacity = String(1 - (Math.max(0, t - 10800) / 400) * 0.82)
    if (t < 11200) frame = requestAnimationFrame(paint)
  }
  paint(origin)
  return () => cancelAnimationFrame(frame)
}
// Adapted terminal glyphs from OpenCode v2.6.7 (MIT).
const openGlyphs = [
  ['                   ', '█▀▀█ █▀▀█ █▀▀█ █▀▀▄', '█__█ █__█ █^^^ █__█', '▀▀▀▀ █▀▀▀ ▀▀▀▀ ▀~~▀'],
  ['             ▄     ', '█▀▀▀ █▀▀█ █▀▀█ █▀▀█', '█___ █__█ █__█ █^^^', '▀▀▀▀ ▀▀▀▀ ▀▀▀▀ ▀▀▀▀'],
]
export function drawOpen(canvas: HTMLCanvasElement, i: number) {
  const ctx = canvas.getContext('2d')!
  openGlyphs[i].forEach((row, y) =>
    [...row].forEach((cell, x) => {
      if (cell === ' ') return
      ctx.fillStyle = i ? '#464646' : '#292929'
      ctx.fillRect(x * 10, y * 20, 10, 20)
      if (cell === '_') return
      if (cell !== '~') ctx.fillStyle = i ? '#eeeeee' : '#828282'
      ctx.fillRect(x * 10, y * 20 + (cell === '▄' ? 10 : 0), 10, cell === '█' ? 20 : 10)
      if (cell === '~') ctx.clearRect(x * 10, y * 20 + 10, 10, 10)
    }),
  )
}
