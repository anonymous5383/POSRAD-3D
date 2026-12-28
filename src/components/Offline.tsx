import { useEffect, useState } from 'react'

export function Offline() {
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    navigator.serviceWorker?.getRegistration().then((r) => setReady(r?.active?.state === 'activated'))
  }, [])

  async function save() {
    setBusy(true)
    setStatus('Downloading the simulator and exercise assets…')
    try {
      const registration = await navigator.serviceWorker.register('./offline-worker.js')
      const worker = registration.installing ?? registration.waiting ?? registration.active
      if (!worker) throw new Error('Offline worker did not start')
      await new Promise<void>((resolve, reject) => {
        const check = () => {
          if (worker.state === 'activated' || worker.state === 'redundant') {
            worker.removeEventListener('statechange', check)
            if (worker.state === 'activated') resolve()
            else reject(new Error('Download did not complete'))
          }
        }
        worker.addEventListener('statechange', check)
        check()
      })
      setReady(true)
      setStatus(
        'Ready for offline practice in this browser. Use your browser’s install option for an app shortcut.',
      )
    } catch {
      setStatus(
        'Offline setup failed. Check that you are online and have enough browser storage, then retry.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setBusy(true)
    try {
      await (await navigator.serviceWorker.getRegistration())?.unregister()
      for (const key of await caches.keys()) {
        if (key.startsWith('posirad-offline-')) await caches.delete(key)
      }
      setReady(false)
      setStatus('Offline assets removed. Reload to end the current offline session.')
    } finally {
      setBusy(false)
    }
  }

  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return null
  return (
    <section aria-label="Offline practice">
      <h3>Offline practice</h3>
      <p>Save the teaching app on this device. Progress and charts stay in this browser.</p>
      <button className="action" disabled={busy} onClick={save}>
        {ready ? 'Check offline download' : 'Save for offline use'}
      </button>
      {ready && (
        <button className="action" disabled={busy} onClick={remove}>
          Remove offline copy
        </button>
      )}
      <p role="status">{status}</p>
    </section>
  )
}
