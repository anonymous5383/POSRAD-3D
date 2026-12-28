import type { Pose, View } from '../data/room'

export function Person({ pose }: { pose: Pose }) {
  return (
    <svg
      viewBox="0 0 44 40"
      width="44"
      height="40"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      {pose === 'Standing' ? (
        <>
          <circle cx="22" cy="6" r="3.1" fill="currentColor" />
          <path
            strokeWidth="2.6"
            d="m14 22 2.2-8.2c.4-1.5 1.6-2.2 3-2.2h5.6c1.4 0 2.6.7 3 2.2L30 22M20.2 21l-1.5 14M23.8 21l1.5 14"
          />
          <rect x="19.2" y="12" width="5.6" height="10.5" rx="2.3" fill="currentColor" />
          <path opacity=".5" d="M11.5 38h21" />
        </>
      ) : pose === 'Seated' ? (
        <>
          <path opacity=".56" d="M10 15v12h15M13 27v10M23 27v10" />
          <circle cx="16" cy="6" r="3.1" fill="currentColor" />
          <path d="M16 13v9h11.8l3.4 12.7" strokeWidth="4.2" />
          <path d="m18 12 4 6h6.4M31 35h4" strokeWidth="2.3" />
        </>
      ) : (
        <>
          <circle cx="7" cy="18" r="3.1" fill="currentColor" />
          <path strokeWidth="4.5" d="M14 19h11l12 1" />
          <path strokeWidth="2.2" d="M14 15.6h9M38 20v-5" />
          <path opacity=".56" d="M2 25h40M5 25v6M39 25v6" />
        </>
      )}
    </svg>
  )
}
export function ViewBox({ side }: { side: View }) {
  const highlighted = side === 'Top' ? 2 : side === 'Left' || side === 'Right' ? 1 : 0
  const mirrored = side === 'Left' || side === 'Back'
  return (
    <svg
      viewBox="0 0 32 32"
      width="30"
      height="30"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="1.45"
      aria-hidden="true"
    >
      <g transform={mirrored ? 'translate(32) scale(-1 1)' : undefined}>
        {[
          'M3.5 9.6 18.9 13.9V29L3.5 24.4Z',
          'M18.9 13.9 28.4 7.7v14.9L18.9 29Z',
          'M3.5 9.6 13.4 3l15 4.7-9.5 6.2Z',
        ].map((d, i) => (
          <path
            key={d}
            d={d}
            stroke={highlighted === i ? 'var(--mint)' : 'currentColor'}
            fill={highlighted === i ? 'var(--mint)' : 'currentColor'}
            fillOpacity={highlighted === i ? 0.48 : 0.06}
          />
        ))}
        {side === 'Back' && <path d="m9.8 5.5 5 1.5" stroke="currentColor" />}
      </g>
    </svg>
  )
}
