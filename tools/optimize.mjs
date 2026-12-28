// Run after patient.py. Keep the temporary source copies outside the app bundle.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, copyFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const scratch = mkdtempSync(join(tmpdir(), 'posirad-models-'))
const packer = resolve('node_modules/.bin', process.platform === 'win32' ? 'gltfpack.cmd' : 'gltfpack')
for (const name of ['adult', 'seated', 'supine']) {
  const raw = join(scratch, name + '.glb')
  const dest = resolve('src/assets/models', name)
  copyFileSync(dest + '.glb', raw)
  for (const [suffix, ratio] of [
    ['', '1'],
    ['-low', '0.24'],
  ]) {
    execFileSync(packer, ['-i', raw, '-o', dest + suffix + '.glb', '-si', ratio, '-cc', '-ce', 'ext'], {
      stdio: 'inherit',
    })
  }
}
