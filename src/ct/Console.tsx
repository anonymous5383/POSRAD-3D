import { useEffect, useMemo, useLayoutEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { half, painted } from '../scenes/model'
import { parkZ, protocols, type Setup } from './exam'

export function Console({
  setup,
  z,
  active,
  phase,
  progress,
}: {
  setup: Setup
  z: number
  active: boolean
  phase: string
  progress: number
}) {
  const screens = useMemo(() => [0, 1].map(() => painted(640, 360, () => {})), [])
  const { invalidate } = useThree()
  useEffect(() => () => screens.forEach((t) => t.dispose()), [screens])
  useLayoutEffect(() => {
    const color = active ? '#ffd075' : '#69ebd3'
    const travel = Math.round(parkZ - z)
    screens.forEach((texture, i) => {
      const c = (texture.image as HTMLCanvasElement).getContext('2d')!
      c.fillStyle = '#061423'
      c.fillRect(0, 0, 640, 360)
      c.fillStyle = '#183649'
      c.fillRect(0, 0, 640, 58)
      c.fillStyle = '#e0f6ff'
      c.font = 'bold 25px sans-serif'
      c.fillText(i ? '02    /    ACQUISITION' : '02    /    POSITION', 25, 39)
      c.fillStyle = color
      c.font = 'bold 20px monospace'
      c.fillText('SIMULATION', 490, 38)
      if (!i) {
        c.lineWidth = 12
        c.strokeStyle = '#417187'
        c.beginPath()
        c.arc(158, 206, 101, 0, Math.PI * 2)
        c.stroke()
        c.fillStyle = '#b9eff6'
        c.fillRect(86 + setup.x * 0.29, 244 - setup.height * 0.29, 144, 12)
        c.fillStyle = color
        c.fillRect(158, 83, 2, 246)
        c.fillRect(36, 206, 244, 2)
        const values = [travel, setup.height, setup.x]
        for (let j = 0; j < 3; j++) {
          c.font = '22px sans-serif'
          c.fillStyle = '#b7d6df'
          c.fillText(['Travel', 'Height offset', 'Lateral'][j], 310, 149 + j * 67)
          c.font = 'bold 26px monospace'
          c.fillStyle = color
          c.textAlign = 'right'
          c.fillText(values[j] + ' mm', 616, 149 + j * 67)
          c.textAlign = 'left'
        }
      } else {
        c.font = 'bold 34px sans-serif'
        c.fillStyle = '#dff2fa'
        c.fillText(
          protocols[setup.region].name + '    /    ' + (setup.feet ? 'FFS' : 'HFS'),
          28,
          116,
        )
        c.font = '26px sans-serif'
        c.fillStyle = color
        c.fillText(phase, 29, 165)
        c.fillStyle = '#2d4e61'
        c.fillRect(28, 188, 584, 15)
        c.fillStyle = color
        c.fillRect(28, 188, 584 * progress, 15)
        c.fillStyle = '#395e73'
        c.fillRect(262, 238, 76, 91)
        c.fillStyle = color
        c.fillRect(297, 229, 4, 108)
        c.fillStyle = '#bcd4de'
        c.fillRect(300 + z * 0.105 - 138, 278, 276, 12)
      }
      texture.needsUpdate = true
    })
    invalidate()
  }, [setup, z, active, phase, progress, screens, invalidate])
  return (
    <>
      {screens.map((screen, i) => (
        <mesh
          key={i}
          position={[-4.132, 1.009, 0.4 + (i === 0 ? -0.319 : 0.319)]}
          rotation-y={-half}
        >
          <planeGeometry args={[0.59, 0.325]} />
          <meshBasicMaterial map={screen} />
        </mesh>
      ))}
      <mesh position={[-3.63, 2.47, 2.72]} rotation-y={half}>
        <boxGeometry args={[0.587, 0.072, 0.006]} />
        <meshBasicMaterial color={active ? '#ff8945' : '#84e8d7'} />
      </mesh>
    </>
  )
}
