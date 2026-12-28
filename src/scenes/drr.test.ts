import {it,expect} from 'vitest'
import {Group} from 'three'
import {testPatient} from './testPatient'
import {poseProjection} from './poseProjection'
import {exams,example,originalChart} from '../data/exams'
import {geometry} from '../utils/physics'
import {render} from '../utils/imaging/render'

it.each(['Boy','Girl'] as const)('projects the posed %s patient through the live field',async profile=>{
  const rig=await testPatient(profile)
  const group=new Group()
  group.add(rig.root)
  group.position.set(1.41,0,-.88)
  const e=exams.find(e=>e.id==='chest-pa')!, c=originalChart(e), a=example(e,c)
  const snapshot=()=>poseProjection(geometry(a.setup).plane,rig)
  const parts=snapshot()
  expect(parts.some(p=>p.kind==='lung')).toBe(true)
  const film=(p=parts,b=a,noise=false)=>render(e,b,c,p,128,{},noise).pixels
  const first=film()
  expect(first.every(Number.isFinite)).toBe(true)
  expect(first.some(v=>v>.25)).toBe(true)
  const diff=(pixels:Float32Array)=>pixels.reduce((sum,v,i)=>sum+Math.abs(v-first[i]),0)
  expect(diff(film(parts,{...a,moving:true,ms:200}))).toBeGreaterThan(1)
  expect(diff(film(parts,{...a,kv:a.kv-10}))).toBeGreaterThan(1)
  expect(diff(film(parts,a,true))).toBeGreaterThan(1)
  rig.breathe(.047)
  expect(diff(film(snapshot()))).toBeGreaterThan(1)
  group.rotation.y=.5
  expect(diff(film(snapshot()))).toBeGreaterThan(1)
  expect(diff(film(parts,{...a,setup:{...a.setup,width:5}}))).toBeGreaterThan(1)
  rig.dispose()
},30000)

it('magnifies a 10 cm phantom by SID / (SID - OID)', async () => {
  const {BoxGeometry}=await import('three')
  const e=exams.find(e=>e.id==='chest-pa')!, c=originalChart(e), a=example(e,c)
  const {w,h}=geometry(a.setup)
  for(const oid of [5,40]){
    const box=new BoxGeometry(10,10,1).translate(0,0,oid)
    const film=render(e,a,c,[{group:'posed',label:'phantom',kind:'bone',
      vertices:new Float32Array(box.attributes.position.array),indices:new Uint16Array(box.index!.array)}],300,{},false)
    const row=film.w*Math.floor(film.h/2)
    const width=film.pixels.slice(row,row+film.w).filter(v=>v>.09).length*Math.max(w,h)/300
    expect(Math.abs(width-10*a.setup.gap/(a.setup.gap-oid))).toBeLessThan(.5)
    box.dispose()
  }
})
