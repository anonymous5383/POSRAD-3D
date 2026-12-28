export type CameraAction = 'region' | '+' | '-' | 'up' | 'down' | 'left' | 'right'
export function moveCamera(action: CameraAction) {
  window.dispatchEvent(new CustomEvent('posirad:camera', { detail: action }))
}
