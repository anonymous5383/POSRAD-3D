import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = 'dist'
const compatibilityDirectory = 'tools/legacy-assets'
if (existsSync(compatibilityDirectory)) {
  for (const file of readdirSync(compatibilityDirectory)) {
    const target = join(root, 'assets', file)
    if (!existsSync(target)) copyFileSync(join(compatibilityDirectory, file), target)
  }
}
const files = ['index.html', 'mark.svg', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png']
for (const directory of ['assets', 'examples']) {
  for (const file of readdirSync(join(root, directory)).sort()) {
    if (/\.(js|css|bin|woff2?|glb|webp)$/.test(file)) files.push(join(directory, file))
  }
}
const hash = createHash('sha256')
for (const file of files) hash.update(file).update(readFileSync(join(root, file)))
const cacheName = 'posirad-offline-' + hash.digest('hex').slice(0, 16)
writeFileSync(
  join(root, 'offline-worker.js'),
  `
const revision = ${JSON.stringify(cacheName)}
const appFiles = ${JSON.stringify(files)}
const locationFor = file => new URL(file, self.registration.scope).href
const supported = new Set(appFiles.map(locationFor))

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(revision)
      for (let i = 0; i < appFiles.length; i += 8) {
        await Promise.all(appFiles.slice(i, i + 8).map(async file => {
          const url = locationFor(file)
          const response = await fetch(url, {cache:'reload', credentials:'same-origin', redirect:'error'})
          if (!response.ok || (file !== 'index.html' && response.headers.get('content-type')?.includes('text/html'))) {
            throw new Error('Unable to save ' + file)
          }
          await cache.put(url, response)
        }))
      }
    } catch (error) {
      await caches.delete(revision)
      throw error
    }
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('posirad-offline-') && key !== revision) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const url = event.request.url
  if (event.request.mode === 'navigate' && new URL(url).pathname === new URL(self.registration.scope).pathname) {
    event.respondWith(fetch(event.request).catch(async () => {
      const cache = await caches.open(revision)
      return (await cache.match(locationFor('index.html'))) || Response.error()
    }))
  } else if (supported.has(url)) {
    event.respondWith(caches.open(revision).then(async cache => (await cache.match(url)) || fetch(event.request)))
  }
})
`,
)
