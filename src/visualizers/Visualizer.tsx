import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, OrbitControls, useAnimations, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js'

export interface VisualizerProps {
  frequencyData: React.RefObject<Uint8Array<ArrayBuffer>>
  timeDomainData: React.RefObject<Uint8Array<ArrayBuffer>>
  isActive: boolean
  width: number
  height: number
}

function avg(data: Uint8Array<ArrayBuffer>, start: number, end: number) {
  let sum = 0
  for (let i = start; i < end; i++) sum += data[i]
  return sum / Math.max(1, end - start) / 255
}

function getVolume(data: Uint8Array<ArrayBuffer>) {
  let sum = 0
  for (let i = 0; i < data.length; i++) {
    const v = (data[i] - 128) / 128
    sum += v * v
  }
  return Math.sqrt(sum / data.length)
}

function VoiceReactiveLights({
  frequencyData,
  timeDomainData,
}: Pick<VisualizerProps, 'frequencyData' | 'timeDomainData'>) {
  const spot = useRef<THREE.SpotLight>(null)
  const point = useRef<THREE.PointLight>(null)

  const smooth = useRef({
    volume: 0,
    treble: 0,
  })

  useFrame(() => {
    const freq = frequencyData.current
    const time = timeDomainData.current

    const volume = getVolume(time)
    const treble = avg(freq, 140, 360)

    smooth.current.volume = THREE.MathUtils.lerp(smooth.current.volume, volume, 0.16)
    smooth.current.treble = THREE.MathUtils.lerp(smooth.current.treble, treble, 0.18)

    if (spot.current) {
      spot.current.intensity = 24 + smooth.current.volume * 180
      spot.current.angle = 0.34 + smooth.current.treble * 0.14
    }

    if (point.current) {
      point.current.intensity = 3 + smooth.current.volume * 28
    }
  })

  return (
    <>
      <ambientLight intensity={0.35} />
      <spotLight
        ref={spot}
        position={[0, 5, 3]}
        angle={0.32}
        penumbra={1}
        intensity={55}
        castShadow
        color="##fff4e8"
      />
      <pointLight
        ref={point}
        position={[0, 1.8, 2.2]}
        intensity={6}
        color="#f3d6ff"
      />
    </>
  )
}

function Dancer({
  frequencyData,
  timeDomainData,
  isActive,
}: Pick<VisualizerProps, 'frequencyData' | 'timeDomainData' | 'isActive'>) {
  const group = useRef<THREE.Group>(null)
  const { camera } = useThree()
  const { scene, animations } = useGLTF('/models/ronaldo_dancing_twerk.glb')

  const clonedScene = useMemo(() => {
  const clone = cloneSkeleton(scene) as THREE.Group

  clone.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true
      child.receiveShadow = true
    }
  })

    return clone
  }, [scene])

  const { actions, names } = useAnimations(animations, group)

  // log - check if actions and names are loaded correctly
  // console.log('names', names, 'actions', actions)
  

  const smooth = useRef({
    volume: 0,
    bass: 0,
    mid: 0,
    treble: 0,
    t: 0,
  })

  useEffect(() => {
    if (!actions || names.length === 0) return
    const first = actions[names[0]]
    if (!first) return

    first.reset()
    first.enabled = true
    first.play()
    first.paused = false
    first.timeScale = 1
  }, [actions, names])

  useFrame((_, delta) => {
    const g = group.current
    if (!g) return

    const freq = frequencyData.current
    const time = timeDomainData.current
    const s = smooth.current

    const volume = getVolume(time)
    const bass = avg(freq, 0, 30)
    const mid = avg(freq, 30, 140)
    const treble = avg(freq, 140, 360)

    s.volume = THREE.MathUtils.lerp(s.volume, volume, 0.18)
    s.bass = THREE.MathUtils.lerp(s.bass, bass, 0.14)
    s.mid = THREE.MathUtils.lerp(s.mid, mid, 0.16)
    s.treble = THREE.MathUtils.lerp(s.treble, treble, 0.2)
    s.t += delta

    // determine if the dancer should be moving based on the volume threshold
    const hasVoice = isActive && s.volume > 0.005

    // this is the animation speed multiplier
    const speed = THREE.MathUtils.clamp(0.5 + s.volume * 9.5, 0, 2.1)

    if (actions && names.length > 0) {
      const first = actions[names[0]]
      if (first) {
        first.paused = false
        first.timeScale = hasVoice ? speed : 0
        first.weight = 1
        first.enabled = true
      }
    }

    const sway = hasVoice ? Math.sin(s.t * 1.4) * (0.01 + s.bass * 0.04) : 0
    const bounce = hasVoice ? Math.sin(s.t * 2.4) * (0.004 + s.volume * 0.01) : 0

    g.position.set(0, -1.9 + bounce, 0)
    g.rotation.set(0, -1.1, sway)
    g.scale.setScalar(1.1 + s.volume * 0.07)

    // these lines fix the camera movement.

    // camera.position.x = Math.sin(s.t * 0.25) * 0.08
    // camera.position.y = 0.62 + s.volume * 0.12
    // camera.position.z = 5.5 - s.volume * 0.2
    // camera.lookAt(0, 0.2, 0)
  })

  return <primitive ref={group} object={clonedScene} />
}

function Scene(props: Pick<VisualizerProps, 'frequencyData' | 'timeDomainData' | 'isActive'>) {
  return (
    <>
      <color attach="background" args={['#050505']} />
      <fog attach="fog" args={['#050505', 4, 12]} />

      <VoiceReactiveLights
        frequencyData={props.frequencyData}
        timeDomainData={props.timeDomainData}
      />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.0, 0]} receiveShadow>
        <circleGeometry args={[1.7, 64]} />
        <meshStandardMaterial color="#101010" roughness={0.82} metalness={0.12} />
      </mesh>

      <Suspense fallback={null}>
        <Dancer {...props} />
        <Environment preset="studio" />
      </Suspense>

      <OrbitControls enablePan={false} enableZoom={false} />
    </>
  )
}

export function Visualizer({
  frequencyData,
  timeDomainData,
  isActive,
  width,
  height,
}: VisualizerProps) {
  return (
    <div style={{ width, height, background: '#050505' }}>
      <Canvas
        shadows
        camera={{ position: [0, 1.2, 5.8], fov: 36 }}
        gl={{ antialias: true }}
      >
        <Scene
          frequencyData={frequencyData}
          timeDomainData={timeDomainData}
          isActive={isActive}
        />
      </Canvas>
    </div>
  )
}

useGLTF.preload('/models/ronaldo_dancing_twerk.glb')