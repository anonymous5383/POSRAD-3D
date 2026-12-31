const { app, BrowserWindow } = require('electron')
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const { URL } = require('node:url')

function startServer() {
  const root = path.join(__dirname, '..', 'dist')
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.bin': 'application/octet-stream', '.glb': 'model/gltf-binary', '.woff': 'font/woff', '.woff2': 'font/woff2', '.wasm': 'application/wasm' }
  return new Promise((resolve) => {
    const server = http.createServer((request, response) => {
      const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname)
      // Resolve URL paths from the packaged dist directory. Prefixing with '.'
      // keeps a leading slash from being treated as a drive/root path on Windows.
      const requested = path.resolve(root, pathname === '/' ? 'index.html' : `.${pathname}`)
      const file = requested === root || requested.startsWith(`${root}${path.sep}`) ? requested : path.join(root, 'index.html')
      fs.stat(file, (error, stat) => {
        const target = !error && stat.isFile() ? file : path.join(root, 'index.html')
        fs.readFile(target, (readError, data) => {
          if (readError) { response.writeHead(500); response.end('RadPos Simulator could not start'); return }
          response.writeHead(200, { 'Content-Type': types[path.extname(target)] || 'application/octet-stream', 'Cache-Control': 'no-store' })
          response.end(data)
        })
      })
    })
    server.listen(0, '127.0.0.1', () => resolve(server))
  })
}

async function createWindow() {
  const server = await startServer()
  const port = server.address().port
  const window = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#0d151f',
    webPreferences: { contextIsolation: true, sandbox: true },
  })
  window.loadURL(`http://127.0.0.1:${port}/`)
  window.on('closed', () => server.close())
}

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
})
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
