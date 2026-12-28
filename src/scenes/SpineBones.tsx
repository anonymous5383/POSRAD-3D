import * as T from 'three'
import { useLoader, useFrame } from '@react-three/fiber'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { useMemo, useRef } from 'react'
import { patientPoseController, usePatientPose } from '../store/patientPose'

const ids=['FJ3161','FJ3164','FJ3167','FJ3170','FJ3172','FJ3176','FJ3177','FJ3158','FJ3160','FJ3163','FJ3166','FJ3169','FJ3171','FJ3173','FJ3174','FJ3175','FJ3154','FJ3155','FJ3156','FJ3157','FJ3159','FJ3162','FJ3165','FJ3168','FJ3393']
const names=['C3','C4','C5','C6','C7','C1','C2','T1','T2','T3','T4','T5','T6','T7','T8','T9','T10','T11','T12','L1','L2','L3','L4','L5','Sacrum']
export function SpineBones(){
 const visible=usePatientPose(s=>s.appearance.inside); const objects=useLoader(OBJLoader,ids.map(id=>`/anatomy/bodyparts3d/spine/${id}.obj`))
 const prepared=useMemo(()=>objects.map((source,i)=>{const o=source.clone(true);o.name=names[i];o.traverse(n=>{if(n instanceof T.Mesh){n.material=new T.MeshStandardMaterial({color:'#d9dfdf',roughness:.72});n.castShadow=true;n.userData.anatomyBone=names[i]}});return o}),[objects]); const root=useRef<T.Group>(null)
 useFrame(()=>{const r=root.current,j=patientPoseController.rig.joints.get('thoracic'),p=r?.parent;if(!r||!j||!p)return;const q=p.worldToLocal(j.getWorldPosition(new T.Vector3()));r.position.copy(q).sub(new T.Vector3(0,1.337,0.103))})
 if(!visible)return null; return <group ref={root} rotation-x={-Math.PI/2} scale={[0.001,0.001,0.001]}>{prepared.map(o=><primitive key={o.uuid} object={o}/>)}</group>
}
