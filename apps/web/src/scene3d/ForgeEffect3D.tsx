import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import type * as THREE from 'three';

export interface ForgeEffect3DProps {
  position: [number, number, number];
}

export function ForgeEffect3D({ position }: ForgeEffect3DProps) {
  const ringRef = useRef<THREE.Mesh>(null);
  const scrollRef = useRef<THREE.Group>(null);
  const sparksRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 2.5;
    }
    if (scrollRef.current) {
      scrollRef.current.rotation.y += delta * 2.1;
      scrollRef.current.position.y += delta * 0.15;
    }
    if (sparksRef.current) {
      sparksRef.current.rotation.y -= delta * 3.0;
    }
  });

  return (
    <group position={position}>
      <mesh ref={ringRef} position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.3, 0.06, 10, 36]} />
        <meshStandardMaterial color="#A78BFA" emissive="#7C6AE6" emissiveIntensity={0.6} />
      </mesh>

      <group ref={scrollRef} position={[0, 1.4, 0]}>
        <RoundedBox args={[0.95, 0.28, 0.28]} radius={0.12} smoothness={3} castShadow>
          <meshStandardMaterial color="#FFF4E6" emissive="#FDE68A" emissiveIntensity={0.25} />
        </RoundedBox>
        <mesh position={[-0.48, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.16, 0.16, 0.08, 12]} />
          <meshStandardMaterial color="#DDD6FE" />
        </mesh>
        <mesh position={[0.48, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.16, 0.16, 0.08, 12]} />
          <meshStandardMaterial color="#DDD6FE" />
        </mesh>
      </group>

      <group ref={sparksRef} position={[0, 1.2, 0]}>
        {[0, 1, 2, 3, 4].map((i) => {
          const angle = (i / 5) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(angle) * 1.15, (i % 2) * 0.35, Math.sin(angle) * 1.15]}
            >
              <octahedronGeometry args={[0.1, 0]} />
              <meshStandardMaterial color="#FDE047" emissive="#FACC15" emissiveIntensity={0.65} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}
