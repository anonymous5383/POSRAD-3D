import { expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import CTRoom from './CTRoom'
import { RoomSwitch } from '../components/RoomSwitch'
import { Workstation } from './Workstation'
import { defaultRange, initial } from './exam'

it('links both rooms and exposes the scanner controls without an X-ray exposure button', () => {
  const xr = renderToStaticMarkup(<RoomSwitch />)
  const ct = renderToStaticMarkup(<CTRoom />)
  expect(xr).toContain('href="#ct"')
  expect(ct).toContain('href="#xray"')
  expect(ct).toContain('Align chest to laser')
  expect(ct).toContain('Positioning lasers')
  expect(ct).toContain('Interactive CT room')
  expect(ct).not.toContain('Room exposure')
})
it('overlays the selected axial level and planned range on the scout', () => {
  const range = defaultRange('chest')
  const html = renderToStaticMarkup(
    <Workstation
      setup={initial}
      index={34}
      mode="Bone"
      range={range}
      review
      parts={[]}
      seek={() => {}}
    />,
  )
  expect(html).toContain('ct-slice-line" style="top:50%"')
  expect(html).toContain('35 / 69')
  expect(html).toContain('Chest simulated AP scout')
})
