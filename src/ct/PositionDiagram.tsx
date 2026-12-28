import { useEffect, useRef } from 'react'
import { Vector3 } from 'three'
import { createPatientRig } from '../scenes/patientRig'
import { PatientPoseController } from '../scenes/patientPoseController'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { configureAnatomy } from '../scenes/usePatientModel'
import { patientFiles,jointMapFile } from '../scenes/anatomyFit'
import { laserZ, parkZ, protocols, type Setup } from './exam'

// Orthographic projection of the same posed patient for devices without WebGL.
async function silhouette(profile: 'Boy' | 'Girl', arms: boolean) {
  const [{scene},csv]=await Promise.all([configureAnatomy(new GLTFLoader()).loadAsync(patientFiles[profile]),fetch(jointMapFile).then(r=>r.text())])
  const rig = createPatientRig({scene,profile,csv}),
    pose = new PatientPoseController(rig)
  pose.setBodySize(170, 'Average')
  pose.setProfile(profile)
  pose.setPatientPosition('Supine')
  for (const joint of ['shoulderLeft', 'shoulderRight'] as const)
    pose.setJointAngle(joint, 'flexion', arms ? 176 : 0)
  rig.root.updateMatrixWorld(true)
  const canvas = document.createElement('canvas')
  canvas.width = 1315
  canvas.height = 380
  const c = canvas.getContext('2d')!,
    v = new Vector3()
  c.fillStyle = '#d1ecf4'
  const body = rig.body!
  const vertices = Array.from({ length: body.geometry.attributes.position.count }, (_, i) => {
    body.getVertexPosition(i, v).applyMatrix4(body.matrixWorld)
    return [657.5 + (850 - v.y * 1000) / 2, 190 + v.x * 500] as const
  })
  const indices = body.geometry.index!.array
  for (let i = 0; i < indices.length; i += 3) {
    c.beginPath()
    c.moveTo(...vertices[indices[i]])
    c.lineTo(...vertices[indices[i + 1]])
    c.lineTo(...vertices[indices[i + 2]])
    c.closePath()
    c.fill()
  }
  rig.dispose()
  return canvas
}
export function PositionDiagram({
  profile,
  setup,
  z,
  active,
  laser,
}: {
  profile: 'Boy' | 'Girl'
  setup: Setup
  z: number
  active: boolean
  laser: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { feet, arms, x, height, region } = setup
  useEffect(() => {
    let active=true
    silhouette(profile, arms).then(model=>{
      if(!active || !ref.current)return
      const ctx=ref.current.getContext('2d')!
      ctx.clearRect(0,0,model.width,model.height)
      ctx.drawImage(model,0,0)
    })
    return ()=>{active=false}
  }, [profile, arms])
  const color = active ? '#ffcf7a' : '#64e5d2'
  return (
    <div className="ct-diagram">
      <span>2D positioning · WebGL unavailable</span>
      <svg viewBox="-2500 -1250 5600 2500" role="img" aria-label="Overhead CT table and patient">
        <rect x="-415" y="-1070" width="870" height="2140" rx="184" fill="#cbd9e2" />
        <rect x="-355" y="-1030" width="730" height="2060" rx="165" fill="#f4fcff" />
        <rect x="-419" y="-440" width="879" height="880" fill="#173044" />
        <rect x="520" y="-284" width="1900" height="568" rx="99" fill="#668096" />
        <g transform={'translate(' + z + ' ' + x + ') rotate(' + (feet ? 180 : 0) + ')'}>
          <rect
            x="-1315"
            y="-269"
            width="2630"
            height="538"
            rx="56"
            stroke="#8ba8b9"
            strokeWidth="13"
            fill="#415d72"
          />
          <foreignObject x="-1315" y="-380" width="2630" height="760">
            <canvas ref={ref} width={1315} height={380} style={{ width: '100%', height: '100%' }} />
          </foreignObject>
          <circle
            cx={850 - protocols[region].center}
            cy="0"
            r="37"
            stroke="#163e49"
            strokeWidth="11"
            fill="#4ee6c9"
          />
        </g>
        <rect x="-415" y="-445" width="870" height="890" fill="#8fc6d5" opacity=".21" />
        {[-1, 1].map((s) => (
          <rect key={s} x="-320" y={s * 489 - 27} width="675" height="54" rx="22" fill={color} />
        ))}
        <path d="M0 -440V440" stroke={color} strokeDasharray="30,21" strokeWidth="16" />
        {laser && (
          <path d={'M' + laserZ + ' -461V461 M322 0H1612'} stroke="#ff515f" strokeWidth="13" />
        )}
        <text fill="#134455" fontSize="148" fontWeight="bold" textAnchor="middle" y="-702">
          CT 02
        </text>
        <text fill="#134455" fontSize="118" textAnchor="middle" y="818">
          {feet ? 'FFS' : 'HFS'}
        </text>
      </svg>
      <p>
        {protocols[region].name} · Travel {Math.round(parkZ - z)} mm · Height offset {height} mm
      </p>
    </div>
  )
}
