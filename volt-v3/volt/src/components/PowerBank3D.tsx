import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import {
  Float,
  ContactShadows,
  RoundedBox,
} from '@react-three/drei'
import * as THREE from 'three'

type Props = {
  color: string
  scrollProgress?: number
}

function PowerBankModel({ color, scrollProgress = 0 }: Props) {
  const group = useRef<THREE.Group>(null)

  // Texte dessiné localement : aucune police à télécharger
  const screenTexture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 128
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#3478F6'
    ctx.font = 'bold 80px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('100%', 128, 64)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }, [])

  useFrame((state, delta) => {
    if (!group.current) return
    // Rotation légère + liée au scroll
    const targetY = scrollProgress * Math.PI * 2 + Math.sin(state.clock.elapsedTime * 0.4) * 0.15
    group.current.rotation.y = THREE.MathUtils.lerp(
      group.current.rotation.y,
      targetY,
      delta * 3
    )
    group.current.rotation.x = THREE.MathUtils.lerp(
      group.current.rotation.x,
      -0.1 + Math.sin(state.clock.elapsedTime * 0.3) * 0.05,
      delta * 2
    )
  })

  return (
    <group ref={group} scale={1.1}>
      {/* Corps principal */}
      <RoundedBox
        args={[2.2, 3.2, 0.5]}
        radius={0.18}
        smoothness={6}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          color={color}
          roughness={0.35}
          metalness={0.1}
          clearcoat={0.6}
          clearcoatRoughness={0.3}
        />
      </RoundedBox>

      {/* Écran numérique */}
      <mesh position={[0, 0.9, 0.26]}>
        <planeGeometry args={[0.9, 0.35]} />
        <meshBasicMaterial color="#0A0E14" />
      </mesh>
      <mesh position={[0, 0.9, 0.27]}>
        <planeGeometry args={[0.6, 0.3]} />
        <meshBasicMaterial map={screenTexture} transparent />
      </mesh>

      {/* Bandeau LED subtil */}
      <mesh position={[0, -1.2, 0.26]}>
        <planeGeometry args={[1.2, 0.06]} />
        <meshBasicMaterial color="#3478F6" />
      </mesh>

      {/* Connecteurs USB-C et USB-A en bas */}
      <mesh position={[-0.5, -1.62, 0]}>
        <boxGeometry args={[0.35, 0.06, 0.18]} />
        <meshStandardMaterial color="#222" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0.1, -1.62, 0]}>
        <boxGeometry args={[0.55, 0.06, 0.18]} />
        <meshStandardMaterial color="#222" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Petit câble intégré stylisé */}
      <mesh position={[0.95, -0.8, 0.1]} rotation={[0, 0, -0.4]}>
        <torusGeometry args={[0.35, 0.04, 12, 32, Math.PI * 1.2]} />
        <meshStandardMaterial color="#222" metalness={0.6} roughness={0.3} />
      </mesh>
    </group>
  )
}

export default function PowerBank3D({ color, scrollProgress = 0 }: Props) {
  return (
    <div className="w-full h-full">
      <Canvas
        shadows
        dpr={[1, 1.8]}
        camera={{ position: [0, 0, 9], fov: 35 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.25} />
        <spotLight
          position={[4, 6, 4]}
          angle={0.3}
          penumbra={1}
          intensity={2.5}
          color="#ffffff"
          castShadow
        />
        <spotLight
          position={[-5, 2, 2]}
          angle={0.4}
          penumbra={1}
          intensity={1.2}
          color="#3478F6"
        />
        {/* Rim light */}
        <spotLight
          position={[0, -4, -5]}
          angle={0.5}
          penumbra={1}
          intensity={2}
          color="#3478F6"
        />

        <Float speed={1.2} rotationIntensity={0.2} floatIntensity={0.4}>
          <PowerBankModel color={color} scrollProgress={scrollProgress} />
        </Float>

        <ContactShadows
          position={[0, -2.1, 0]}
          opacity={0.4}
          scale={8}
          blur={2.5}
          far={4}
          color="#000000"
        />

        <directionalLight position={[0, 2, 6]} intensity={1.2} />
      </Canvas>
    </div>
  )
}