import { useRoom } from '../store/room'

/** Visible positioning preview for browsers that cannot create a WebGL context. */
export function RoomFallback() {
  const patientType = useRoom((state) => state.patientType)
  const anatomy = useRoom((state) => state.anatomyView)
  const rotation = useRoom((state) => state.study?.a.rotation ?? state.yaw)
  const turn = Math.max(0.2, Math.abs(Math.cos((rotation * Math.PI) / 180)))
  const posture = useRoom((state) => state.study?.a.position)
  const postureParameter = useRoom((state) => state.study?.e.parameter)
  const part = useRoom((state) => state.study?.a.part ?? 0)
  const roomPose = useRoom((state) => state.pose)
  const displayedPosture = posture && posture !== 'Choose posture' ? posture : roomPose
  const lying = posture
    ? ['Supine', 'Prone', 'Side-lying'].includes(posture)
    : roomPose === 'Supine'
  const patientTransform = lying
    ? 'translate(320 220) rotate(90) scale(1 0.62) translate(-320 -220)'
    : `translate(320 0) scale(${turn} 1) translate(-320 0)`

  return (
    <div className="room-fallback" role="img" aria-label={`${patientType} patient, 2D positioning preview, rotated ${rotation} degrees`}>
      <div className="room-fallback-heading">
        <span className="room-fallback-kicker">2D ROOM PREVIEW</span>
        <strong>{patientType} teaching patient</strong>
        <span>{displayedPosture} · Patient rotation {rotation}°</span>
        {postureParameter === 'Shoulders forward' && <span>Shoulders forward {part}%</span>}
      </div>
      <svg className="room-fallback-illustration" viewBox="0 0 640 450" aria-hidden="true">
        <defs>
          <linearGradient id="room-floor" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#253b4b" />
            <stop offset="1" stopColor="#152531" />
          </linearGradient>
          <linearGradient id="patient-surface" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#efc6a5" />
            <stop offset="1" stopColor="#bd8f78" />
          </linearGradient>
        </defs>
        <path d="M24 356H616L640 424H0Z" fill="url(#room-floor)" />
        <path d="M75 78h110v270H75z" fill="#203545" stroke="#627d8d" strokeWidth="3" />
        <path d="M91 94h78v235H91z" fill="#132630" stroke="#37515f" strokeWidth="2" />
        <path d="M90 100h80M90 322h80" stroke="#59e1ca" strokeWidth="3" opacity=".8" />
        <path d="M470 185h58v14h-58zM488 199v156h22V199" fill="#869aa6" />
        <path d="M448 180h103v10H448z" fill="#b9c9d2" />
        <path d="M499 120v56m-20-56h40" stroke="#94a8b3" strokeWidth="8" strokeLinecap="round" />
        <path d="M255 365h130" stroke="#718a98" strokeWidth="2" />
        <ellipse cx="321" cy="376" rx="94" ry="14" fill="#0b151c" opacity=".55" />
        <g transform={patientTransform} stroke="#7c5f55" strokeWidth="3" strokeLinejoin="round">
          <circle cx="320" cy="91" r="35" fill="url(#patient-surface)" />
          <path d="M306 124h28v19h-28z" fill="#d4aa91" />
          <path d="M277 139q43-24 86 0l24 103q-18 29-35 41h-64q-17-12-35-41z" fill="url(#patient-surface)" />
          <path d="M281 148q-17 2-23 20l-36 92q-6 16 7 22 12 6 19-9l47-70M359 148q17 2 23 20l36 92q6 16-7 22-12 6-19-9l-47-70" fill="url(#patient-surface)" />
          <path d="M292 276h56l-3 41-10 49h-24l-4-49z" fill="url(#patient-surface)" />
          <path d="M294 364h-22q-13 0-17 10h43zM334 364h22q13 0 17 10h-43z" fill="#c59b83" />
          <path d="M283 171q37 19 74 0M287 187q33 18 66 0M292 202q28 14 56 0" fill="none" stroke="#f7d7bd" strokeWidth="3" opacity=".7" />
          <path d="M320 146v119m-24-9q24 10 48 0m-44 12q20 12 40 0" fill="none" stroke="#f7d7bd" strokeWidth="3" opacity=".75" />
        </g>
        <g transform={patientTransform} fill="#59e1ca" stroke="#102b35" strokeWidth="2">
          <circle cx="320" cy="145" r="6" />
          <circle cx="320" cy="211" r="6" />
          <circle cx="289" cy="266" r="6" />
          <circle cx="351" cy="266" r="6" />
          <circle cx="294" cy="311" r="6" />
          <circle cx="346" cy="311" r="6" />
          <circle cx="291" cy="349" r="6" />
          <circle cx="349" cy="349" r="6" />
        </g>
        <text x="29" y="50" fill="#a9bdc9" fontSize="13" fontFamily="Inter, sans-serif">WALL BUCKY</text>
        <text x="455" y="166" fill="#a9bdc9" fontSize="13" fontFamily="Inter, sans-serif">X-RAY TUBE</text>
        <text x="320" y="420" textAnchor="middle" fill="#a9bdc9" fontSize="13" fontFamily="Inter, sans-serif">{anatomy} view · simplified teaching diagram</text>
      </svg>
      <div className="room-fallback-note">
        Enable WebGL 2 or hardware acceleration for the interactive 3D room.
      </div>
    </div>
  )
}
