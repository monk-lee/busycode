// Pixel lettering drawn on a one-unit grid, scaled without filtering.
export function drawWord(word: CanvasRenderingContext2D) {
  const alphabet: Record<string, string[]> = {
    B: ['1111110', '1100011', '1100011', '1111110', '1100011', '1100011', '1100011', '1111110'],
    U: ['1100011', '1100011', '1100011', '1100011', '1100011', '1100011', '1100011', '0111110'],
    S: ['0111111', '1100000', '1100000', '0111110', '0000011', '0000011', '0000011', '1111110'],
    Y: ['1100011', '1100011', '1100011', '0110110', '0011100', '0011100', '0011100', '0011100'],
    C: ['0111111', '1100000', '1100000', '1100000', '1100000', '1100000', '1100000', '0111111'],
    O: ['0111110', '1100011', '1100011', '1100011', '1100011', '1100011', '1100011', '0111110'],
    D: ['1111100', '1100110', '1100011', '1100011', '1100011', '1100011', '1100110', '1111100'],
    E: ['1111111', '1100000', '1100000', '1111110', '1100000', '1100000', '1100000', '1111111'],
  }
  for (const shadow of [1, 0]) {
    ;[...'BUSYCODE'].forEach((c, i) => {
      word.fillStyle = shadow ? (i < 4 ? '#696d75' : '#648c34') : i < 4 ? '#f3f3ed' : '#b6f566'
      alphabet[c].forEach((row, y) =>
        [...row].forEach((bit, x) => {
          if (bit === '1') word.fillRect(i * 8 + x, y + shadow, 1, 1)
        }),
      )
    })
    word.fillRect(65, 6 + shadow, 6, 2)
  }
}
export function drawCat(pen: CanvasRenderingContext2D, catAwake: boolean, t = 0) {
  const colors: Record<string, string> = {
    k: '#231d23',
    a: '#b45836',
    b: '#de763e',
    c: '#ff9b51',
    d: '#ffbc6e',
    e: '#ffdc98',
    w: '#fff0cf',
    p: '#ff8a84',
    g: '#767887',
    h: '#aaaeb8',
    s: '#464751',
    l: '#c2f875',
  }
  function block(color: string, x: number, y: number, w = 1, h = 1) {
    pen.fillStyle = colors[color]
    pen.fillRect(x, y, w, h)
  }
  function pixels(rows: string[], x: number, y: number) {
    rows.forEach((row, j) =>
      [...row].forEach((c, i) => {
        if (colors[c]) block(c, x + i, y + j)
      }),
    )
  }
  const nap = [
    '...dd..............dd...',
    '...ded............ded...',
    '..cdped..dddddd..depd...',
    '..cdppddddbccbdddpppd...',
    '..cdpccbccbccbccbcccd...',
    '..cccccbccccccccbcccd...',
    '.dcccccccccccccccccccd..',
    '.dccbccccccccccccccbcc..',
    'dccbbckccccccccckccbbcc.',
    'dcccccckkkcccckkkcccccc.',
    'ecccppccccceeeccccppccc.',
    'deeeeeeeeewkkwweeeeeeea.',
    '.ewwwwwwwwkwwkwwwwwwwe..',
    '..dewwwwwwwwwwwwwwwed...',
    '....aadeeeeeeeeeeda.....',
  ]
  pen.clearRect(0, 0, 60, 30)
  // Keyboard, stabilizers and LEDs
  block('s', 3, 26, 54, 3)
  block('s', 5, 29, 50)
  block('h', 4, 25, 52, 2)
  block('g', 3, 27, 54)
  for (let x = 5; x < 55; x += 4) {
    block('g', x, 24, 3, 2)
    block('h', x, 24, 3)
  }
  block('l', 51, 27, 2)
  block('k', 48, 27, 2)
  block('k', 7, 27, 6)
  const n = catAwake ? -2 : t % 4 === 1 ? -1 : 0
  // Curved tail
  pixels(
    [
      '....aaa',
      '...abbbc',
      '..abbbbc',
      '..abacc',
      '..abacc',
      '..abbbc',
      '..abbdc',
      '.abbdc.',
      'bbbdc..',
      'bbc....',
    ],
    48,
    12 + n,
  )
  // Back, stripes and curled hindleg
  block('b', 21, 17, 30, 7)
  block('c', 23, 14, 26, 8)
  block('c', 25, 12 + n, 21, 8)
  block('d', 27, 11 + n, 17)
  block('d', 25, 12 + n, 21)
  block('c', 47, 15, 3, 5)
  block('c', 49, 17, 2, 5)
  block('d', 46, 13 + n, 2)
  block('d', 48, 14 + n, 1, 2)
  for (const x of [29, 34, 39]) {
    block('b', x, 12 + n, 3, 2)
    block('b', x + 1, 14 + n, 2, 2)
    block('b', x + 1, 16 + n)
  }
  block('b', 32, 21, 14, 3)
  block('a', 30, 23, 16, 1)
  pixels(
    [
      '...bbccccc',
      '..bcccccccc',
      '..bccccbbcc',
      '..bcccbbccc',
      '..bcccccccb',
      '.ceedcccccb',
      'ewwwwddcbbb',
      'wwweeeeeba.',
    ],
    40,
    17,
  )
  pixels(nap, 7, 10 + n)
  if (catAwake) {
    for (const x of [14, 21]) {
      block('c', x - 1, 16, 4, 2)
      block('k', x, 15, 2, 3)
      block('w', x, 15)
    }
    pixels(['ll', 'll', 'll', '..', 'll'], 33, 3)
  } else {
    const z = t % 3
    pixels(['ggg', '..g', '.g.', 'ggg'], 4, 6 - z)
    pixels(['hhhh', '...h', '..h.', '.h..', 'hhhh'], 10, 3 - (z === 2 ? 1 : 0))
  }
  for (const x of [10, 25]) pixels(['..eee..', '.wwwww.', 'wweweww', 'deeeeed'], x, 22)
  block('w', 10, 22, 2)
  block('w', 30, 22, 2)
}
