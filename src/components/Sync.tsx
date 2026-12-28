import { useState } from 'react'
import { useLearn, type Entry } from '../store/learn'

const url = import.meta.env.VITE_SUPABASE_URL
const apikey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

// Only run on an explicit request. Keep credentials out of the persistent store.
export function Sync() {
  const [status, set] = useState('')
  const [busy, lock] = useState(false)
  if (!url?.startsWith('https://') || !apikey) return null
  return (
    <details>
      <summary>Sync learning log</summary>
      <p>
        Use only on a personal browser. This merges the entire local history with your account. Imported
        attempts remain visible here after sign-out. Flashcard schedules stay local.
      </p>
      <form
        onSubmit={async (ev) => {
          ev.preventDefault()
          const form = ev.currentTarget
          const credentials = Object.fromEntries(new FormData(form))
          form.reset()
          lock(true)
          set('Signing in…')
          let access = ''
          try {
            const res = await fetch(url + '/auth/v1/token?grant_type=password', {
              method: 'POST',
              headers: { apikey, 'Content-Type': 'application/json' },
              body: JSON.stringify(credentials),
            })
            if (!res.ok) throw Error()
            const auth = await res.json()
            if (!auth.access_token) throw Error()
            access = auth.access_token
            const headers = {
              apikey,
              Authorization: 'Bearer ' + access,
              'Content-Type': 'application/json',
            }
            const endpoint = url + '/rest/v1/posirad_attempts'
            const { log } = useLearn.getState()
            if (log.length) {
              const sent = await fetch(endpoint, {
                method: 'POST',
                headers: { ...headers, Prefer: 'resolution=ignore-duplicates' },
                body: JSON.stringify(
                  log.map((activity) => ({
                    id: activity.id,
                    recorded_at: new Date(activity.when).toISOString(),
                    activity,
                  })),
                ),
              })
              if (!sent.ok) throw Error()
            }
            const read = await fetch(endpoint + '?select=activity&order=recorded_at.desc&limit=1000', {
              headers,
            })
            if (!read.ok) throw Error()
            const imported: Entry[] = (await read.json()).map((r: { activity: Entry }) => r.activity)
            const current = useLearn.getState()
            const merged = Array.from(
              new Map([...imported, ...current.log].map((a) => [a.id, a])).values(),
            )
              .sort((a, b) => b.when - a.when)
              .slice(0, 1000)
            localStorage.setItem(
              'posirad-learning-1',
              JSON.stringify({ log: merged, deck: current.deck }),
            )
            useLearn.setState({ log: merged, warning: false })
            set('History synced. ' + merged.length + ' activities on this browser.')
          } catch {
            set('Sync incomplete. Check your account, connection and storage. You can retry safely.')
          } finally {
            if (access)
              await fetch(url + '/auth/v1/logout?scope=local', {
                method: 'POST',
                headers: { apikey, Authorization: 'Bearer ' + access },
              }).catch(() => {})
            lock(false)
          }
        }}
      >
        <input
          required
          name="email"
          type="email"
          aria-label="Email"
          placeholder="Email"
          autoComplete="username"
        />
        <input
          required
          name="password"
          type="password"
          aria-label="Password"
          placeholder="Password"
          autoComplete="current-password"
        />
        <button className="action" disabled={busy}>
          Sign in and merge history
        </button>
        <p role="status">{status}</p>
      </form>
    </details>
  )
}
