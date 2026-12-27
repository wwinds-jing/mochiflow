import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { MascotMood } from '@mochiflow/skill-engine';
import { prefersReducedMotion } from '../utils/sfx.js';

export interface MochiMascot3DProps {
  mood: MascotMood;
  targetPosition: [number, number, number];
  scale?: number;
  animate?: boolean;
}

const CONFETTI_OFFSETS: Array<{ x: number; y: number; z: number; color: string }> = [
  { x: -0.65, y: 1.05, z: 0.2, color: '#A7F3D0' },
  { x: 0.65, y: 1.15, z: -0.1, color: '#FED7AA' },
  { x: -0.4, y: 1.35, z: -0.35, color: '#DDD6FE' },
  { x: 0.45, y: 1.3, z: 0.35, color: '#FECDD3' },
  { x: 0, y: 1.5, z: 0.1, color: '#FEF08A' },
];

export function MochiMascot3D({
  mood,
  targetPosition,
  scale = 1,
  animate = true,
}: MochiMascot3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Mesh>(null);
  const confettiRef = useRef<THREE.Group>(null);
  const currentPosRef = useRef<THREE.Vector3>(new THREE.Vector3(...targetPosition));
  const targetVec = useMemo(() => new THREE.Vector3(...targetPosition), [targetPosition]);
  const clockOffsetRef = useRef(0);
  const reduceMotion = prefersReducedMotion();

  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;
    clockOffsetRef.current += delta;
    const t = clockOffsetRef.current;

    if (reduceMotion || !animate) {
      currentPosRef.current.copy(targetVec);
      g.position.copy(targetVec);
      return;
    }

    const dist = currentPosRef.current.distanceTo(targetVec);
    if (dist > 0.03) {
      currentPosRef.current.lerp(targetVec, Math.min(1, delta * 6.5));
      const hopArc = Math.min(1.4, dist * 0.32) * Math.sin(Math.min(Math.PI, dist * 0.9));
      g.position.set(
        currentPosRef.current.x,
        currentPosRef.current.y + Math.abs(hopArc),
        currentPosRef.current.z,
      );
      if (bodyRef.current) {
        bodyRef.current.scale.set(0.95, 1.08, 0.95);
      }
    } else {
      currentPosRef.current.copy(targetVec);
      const bob =
        mood === 'celebrate' ? Math.abs(Math.sin(t * 7)) * 0.25 : Math.sin(t * 2.8) * 0.05;
      g.position.set(targetVec.x, targetVec.y + bob, targetVec.z);
      if (bodyRef.current) {
        const squash = 1 + Math.sin(t * 2.8) * 0.035;
        bodyRef.current.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
      }
    }

    if (confettiRef.current && mood === 'celebrate') {
      confettiRef.current.rotation.y += delta * 1.8;
    }
  });

  const eyeColor = mood === 'warning' ? '#BE123C' : '#2D2A32';

  return (
    <group ref={groupRef} position={targetPosition} scale={scale}>
      {/* Soft squishy mochi body */}
      <mesh ref={bodyRef} position={[0, 0.38, 0]} castShadow>
        <sphereGeometry args={[0.42, 24, 18]} />
        <meshStandardMaterial color="#FFFDF9" roughness={0.42} metalness={0.02} />
      </mesh>

      {/* Cute cat/mochi ears */}
      <mesh position={[-0.24, 0.72, 0]} rotation={[0, 0, 0.35]} castShadow>
        <coneGeometry args={[0.13, 0.24, 12]} />
        <meshStandardMaterial color="#FFFDF9" roughness={0.45} />
      </mesh>
      <mesh position={[0.24, 0.72, 0]} rotation={[0, 0, -0.35]} castShadow>
        <coneGeometry args={[0.13, 0.24, 12]} />
        <meshStandardMaterial color="#FFFDF9" roughness={0.45} />
      </mesh>
      <mesh position={[-0.22, 0.71, 0.05]} rotation={[0, 0, 0.35]}>
        <coneGeometry args={[0.065, 0.14, 10]} />
        <meshStandardMaterial color="#FED7AA" roughness={0.5} />
      </mesh>
      <mesh position={[0.22, 0.71, 0.05]} rotation={[0, 0, -0.35]}>
        <coneGeometry args={[0.065, 0.14, 10]} />
        <meshStandardMaterial color="#FED7AA" roughness={0.5} />
      </mesh>

      {/* Tiny pastel sprout crown */}
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.018, 0.022, 0.16, 8]} />
        <meshStandardMaterial color="#34D399" roughness={0.4} />
      </mesh>
      <mesh position={[0.06, 0.92, 0]} rotation={[0, 0, -0.5]}>
        <sphereGeometry args={[0.06, 10, 8]} />
        <meshStandardMaterial color="#6EE7B7" roughness={0.4} />
      </mesh>

      {/* Eyes */}
      <mesh position={[-0.14, 0.42, 0.38]}>
        <sphereGeometry args={[mood === 'celebrate' ? 0.048 : 0.042, 10, 10]} />
        <meshStandardMaterial color={eyeColor} roughness={0.2} />
      </mesh>
      <mesh position={[0.14, 0.42, 0.38]}>
        <sphereGeometry args={[mood === 'celebrate' ? 0.048 : 0.042, 10, 10]} />
        <meshStandardMaterial color={eyeColor} roughness={0.2} />
      </mesh>

      {/* Blush cheeks */}
      <mesh position={[-0.24, 0.32, 0.34]} scale={[1.2, 0.7, 0.5]}>
        <sphereGeometry args={[0.065, 10, 8]} />
        <meshStandardMaterial color="#FDA4AF" roughness={0.6} transparent opacity={0.75} />
      </mesh>
      <mesh position={[0.24, 0.32, 0.34]} scale={[1.2, 0.7, 0.5]}>
        <sphereGeometry args={[0.065, 10, 8]} />
        <meshStandardMaterial color="#FDA4AF" roughness={0.6} transparent opacity={0.75} />
      </mesh>

      {/* Mood indicator accessory */}
      {mood === 'warning' && (
        <mesh position={[0.38, 0.96, 0]}>
          <octahedronGeometry args={[0.12, 0]} />
          <meshStandardMaterial color="#F43F5E" emissive="#FB7185" emissiveIntensity={0.35} />
        </mesh>
      )}
      {mood === 'question' && (
        <mesh position={[0.38, 0.96, 0]}>
          <sphereGeometry args={[0.11, 12, 12]} />
          <meshStandardMaterial color="#7C6AE6" emissive="#A78BFA" emissiveIntensity={0.35} />
        </mesh>
      )}
      {mood === 'thinking' && (
        <mesh position={[0.36, 0.95, 0]}>
          <sphereGeometry args={[0.09, 10, 10]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.3} />
        </mesh>
      )}

      {/* Celebratory confetti */}
      {mood === 'celebrate' && (
        <group ref={confettiRef}>
          {CONFETTI_OFFSETS.map((c, idx) => (
            <mesh key={idx} position={[c.x, c.y, c.z]}>
              <octahedronGeometry args={[0.08, 0]} />
              <meshStandardMaterial
                color={c.color}
                emissive={c.color}
                emissiveIntensity={0.25}
                roughness={0.3}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
