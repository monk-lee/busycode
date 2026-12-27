const icons = {
  terminal: (
    <>
      <path d='m4 5 7 7-7 7m9 0h8' />
    </>
  ),
  expand: (
    <>
      <path d='M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5' />
    </>
  ),
  shrink: (
    <>
      <path d='M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5' />
    </>
  ),
  keys: (
    <>
      <rect x='2' y='5' width='20' height='14' rx='2' />
      <path d='M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8' />
    </>
  ),
  back: (
    <>
      <path d='m10 5-7 7 7 7m-7-7h18' />
    </>
  ),
  shuffle: (
    <>
      <path d='M3 6h2c5 0 9 12 14 12h2m-3-3 3 3-3 3M3 18h2c2 0 3-1.5 4.5-3.5m5-5C16 7 17 6 19 6h2m-3-3 3 3-3 3' />
    </>
  ),
  play: (
    <>
      <path d='M6 4 20 12 6 20Z' fill='currentColor' />
    </>
  ),
  pause: (
    <>
      <path strokeWidth='3.5' d='M8 5v14m8-14v14' />
    </>
  ),
  enter: (
    <>
      <path d='M20 5v10H4m5-5-5 5 5 5' />
    </>
  ),
  close: (
    <>
      <path d='m5 5 14 14M5 19 19 5' />
    </>
  ),
}

export default function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg className='icon' aria-hidden='true' viewBox='0 0 24 24'>
      {icons[name]}
    </svg>
  )
}
