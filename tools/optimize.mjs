// Read the original GLBs outside public. Preserve per-part identities for rigging and selection.
import { execFileSync } from 'node:child_process'
import { resolve, join } from 'node:path'
import { existsSync } from 'node:fs'

const folder = process.argv[2]
if (!folder)
  throw Error('Pass the folder containing the original male_body.glb and female_body.glb')
const names = ['male_body', 'female_body']
for (const name of names)
  if (!existsSync(join(folder, name + '.glb'))) throw Error('Missing ' + name + '.glb')
const packer = resolve(
  'node_modules/.bin',
  process.platform === 'win32' ? 'gltfpack.cmd' : 'gltfpack',
)
for (const name of names) {
  execFileSync(
    packer,
    [
      '-i',
      resolve(folder, name + '.glb'),
      '-o',
      resolve('public/models', name + '.parts.glb'),
      '-kn',
      '-ke',
      '-vp',
      '16',
      '-cc',
    ],
    { stdio: 'inherit' },
  )
}
