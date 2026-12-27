import type { RefObject } from 'react';
import { useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { SkillEdge, SkillNode } from '@mochiflow/skill-engine';
import { brandConfig } from '../config/brand.config.js';
import { prefersReducedMotion } from '../utils/sfx.js';
import { computeConnectorCurvePoints } from './sceneUtils.js';

export interface FlowConnector3DProps {
  edge: SkillEdge;
  sourceNode: SkillNode;
  targetNode: SkillNode;
  branchLabel?: string;
  animateBead: boolean;
  deleteTitle: string;
  onDeleteEdge: (edgeId: string) => void;
  htmlPortalRef?: RefObject<HTMLDivElement | null>;
}

export function FlowConnector3D({
  edge,
  sourceNode,
  targetNode,
  branchLabel,
  animateBead,
  deleteTitle,
  onDeleteEdge,
  htmlPortalRef,
}: FlowConnector3DProps) {
  const { invalidate } = useThree();
  const [hovered, setHovered] = useState(false);
  const beadRef = useRef<THREE.Mesh>(null);
  const tRef = useRef((edge.id.charCodeAt(edge.id.length - 1) % 10) * 0.1);
  const reduceMotion = prefersReducedMotion();

  const { curve, midpoint } = useMemo(() => {
    const [p0, p1, p2] = computeConnectorCurvePoints(sourceNode, targetNode, edge.sourceHandle);
    const bezier = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(...p0),
      new THREE.Vector3(...p1),
      new THREE.Vector3(...p2),
    );
    return {
      curve: bezier,
      midpoint: bezier.getPoint(0.5),
    };
  }, [sourceNode, targetNode, edge.sourceHandle]);

  const tubeGeometry = useMemo(() => new THREE.TubeGeometry(curve, 24, 0.06, 8, false), [curve]);

  useFrame((_, delta) => {
    if (!beadRef.current) return;
    if (!reduceMotion && animateBead) {
      tRef.current = (tRef.current + delta * 0.42) % 1;
    }
    const pos = curve.getPoint(tRef.current);
    beadRef.current.position.copy(pos);
  });

  const pipeColor = hovered ? '#F43F5E' : branchLabel ? '#FDBA74' : '#C4B5FD';

  return (
    <group
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        invalidate();
      }}
      onPointerOut={() => {
        setHovered(false);
        invalidate();
      }}
    >
      <mesh geometry={tubeGeometry}>
        <meshStandardMaterial color={pipeColor} roughness={0.35} transparent opacity={0.92} />
      </mesh>

      {/* Moving pastel light bead */}
      <mesh ref={beadRef} position={[midpoint.x, midpoint.y, midpoint.z]}>
        <sphereGeometry args={[0.11, 12, 12]} />
        <meshStandardMaterial
          color="#FFFFFF"
          emissive={branchLabel ? '#FB923C' : '#7C6AE6'}
          emissiveIntensity={0.45}
          roughness={0.2}
        />
      </mesh>

      {(branchLabel || hovered) && (
        <Html
          position={[midpoint.x, midpoint.y + 0.3, midpoint.z]}
          center
          distanceFactor={20}
          zIndexRange={[10, 0]}
          portal={htmlPortalRef as RefObject<HTMLElement>}
        >
          <div
            className="pointer-events-auto flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-sm whitespace-nowrap"
            style={{
              backgroundColor: brandConfig.palette.light.surface,
              borderColor: hovered ? '#FDA4AF' : brandConfig.palette.light.borderSubtle,
              color: brandConfig.palette.light.inkPrimary,
            }}
          >
            {branchLabel && <span>{branchLabel}</span>}
            {hovered && (
              <button
                type="button"
                title={deleteTitle}
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteEdge(edge.id);
                }}
                className="ml-0.5 rounded-full px-1 text-rose-600 hover:bg-rose-100"
              >
                ×
              </button>
            )}
          </div>
        </Html>
      )}
    </group>
  );
}
