import type { RefObject } from 'react';
import { useMemo, useRef, useState } from 'react';
import { Html, RoundedBox } from '@react-three/drei';
import { useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { SkillNode } from '@mochiflow/skill-engine';
import { brandConfig } from '../config/brand.config.js';
import { AssetRegistry, getLoopSubStepTileColor } from './AssetRegistry.js';
import { getNodeDimensions, snapToGrid } from './sceneUtils.js';
import type { I18nDictionary } from '../i18n/index.js';

export interface ChibiNodeMeshProps {
  node: SkillNode;
  stepCode: string;
  isSelected: boolean;
  isConnectSource: boolean;
  isConnectCandidate: boolean;
  hasError: boolean;
  isCheckpoint: boolean;
  dict: I18nDictionary;
  onSelect: (nodeId: string) => void;
  onMovePreview: (nodeId: string, pos: { x: number; z: number }) => void;
  onMoveCommit: (nodeId: string, pos: { x: number; z: number }) => void;
  onDragStateChange: (dragging: boolean) => void;
  onQuickAdd: (afterNodeId: string) => void;
  onWireClick: (nodeId: string) => void;
  onConnectTarget: (targetNodeId: string) => void;
  htmlPortalRef?: RefObject<HTMLDivElement | null>;
}

const GROUND_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function NodeOrnament({ node, accentColor }: { node: SkillNode; accentColor: string }) {
  switch (node.type) {
    case 'start':
      return (
        <group position={[-0.75, 0.42, -0.32]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.04, 0.05, 0.36, 10]} />
            <meshStandardMaterial color="#10B981" roughness={0.5} />
          </mesh>
          <mesh position={[0.09, 0.16, 0]} rotation={[0, 0, -0.5]} castShadow>
            <sphereGeometry args={[0.11, 12, 10]} />
            <meshStandardMaterial color={accentColor} roughness={0.4} />
          </mesh>
          <mesh position={[-0.08, 0.14, 0.04]} rotation={[0, 0, 0.6]} castShadow>
            <sphereGeometry args={[0.085, 12, 10]} />
            <meshStandardMaterial color="#6EE7B7" roughness={0.4} />
          </mesh>
        </group>
      );
    case 'ask_input':
      return (
        <group position={[-0.72, 0.48, -0.3]}>
          <RoundedBox args={[0.38, 0.28, 0.18]} radius={0.08} smoothness={3} castShadow>
            <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
          </RoundedBox>
          <mesh position={[0, -0.14, 0]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.1, 0.1, 0.12]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
          </mesh>
        </group>
      );
    case 'ai_action':
      return (
        <group position={[-0.72, 0.5, -0.28]} rotation={[0.3, 0.5, 0.2]}>
          <mesh castShadow>
            <octahedronGeometry args={[0.2, 0]} />
            <meshStandardMaterial color={accentColor} roughness={0.3} metalness={0.12} />
          </mesh>
        </group>
      );
    case 'condition':
      return (
        <group position={[-0.7, 0.5, -0.25]}>
          <mesh rotation={[0, Math.PI / 4, Math.PI / 4]} castShadow>
            <boxGeometry args={[0.26, 0.26, 0.26]} />
            <meshStandardMaterial color={accentColor} roughness={0.4} />
          </mesh>
        </group>
      );
    case 'loop':
      return (
        <mesh position={[0, 0.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.05, 1.18, 36]} />
          <meshStandardMaterial
            color={accentColor}
            transparent
            opacity={0.45}
            side={THREE.DoubleSide}
            roughness={0.4}
          />
        </mesh>
      );
    case 'end':
      return (
        <group position={[-0.7, 0.45, -0.25]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.2, 0.14, 0.18, 6]} />
            <meshStandardMaterial color={accentColor} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.17, 0]} castShadow>
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshStandardMaterial color="#FDE047" roughness={0.25} />
          </mesh>
        </group>
      );
  }
}

export function ChibiNodeMesh({
  node,
  stepCode,
  isSelected,
  isConnectSource,
  isConnectCandidate,
  hasError,
  isCheckpoint,
  dict,
  onSelect,
  onMovePreview,
  onMoveCommit,
  onDragStateChange,
  onQuickAdd,
  onWireClick,
  onConnectTarget,
  htmlPortalRef,
}: ChibiNodeMeshProps) {
  const { gl, invalidate } = useThree();
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragOffsetRef = useRef<{ dx: number; dz: number }>({ dx: 0, dz: 0 });
  const latestPosRef = useRef<{ x: number; z: number }>(node.position);
  const hitPoint = useMemo(() => new THREE.Vector3(), []);

  const descriptor = AssetRegistry[node.type];
  const dim = getNodeDimensions(node);
  const liftY = dragging ? 0.3 : hovered ? 0.08 : 0;

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();

    if (isConnectCandidate) {
      onConnectTarget(node.id);
      return;
    }

    onSelect(node.id);

    // Start Y=0 plane-locked drag
    if (e.ray.intersectPlane(GROUND_PLANE, hitPoint)) {
      dragOffsetRef.current = {
        dx: node.position.x - hitPoint.x,
        dz: node.position.z - hitPoint.z,
      };
    } else {
      dragOffsetRef.current = { dx: 0, dz: 0 };
    }
    latestPosRef.current = { x: node.position.x, z: node.position.z };
    setDragging(true);
    onDragStateChange(true);
    gl.domElement.setPointerCapture?.(e.pointerId);
    invalidate();
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!dragging) return;
    e.stopPropagation();
    if (e.ray.intersectPlane(GROUND_PLANE, hitPoint)) {
      const nextPos = {
        x: snapToGrid(hitPoint.x + dragOffsetRef.current.dx),
        z: snapToGrid(hitPoint.z + dragOffsetRef.current.dz),
      };
      if (nextPos.x !== latestPosRef.current.x || nextPos.z !== latestPosRef.current.z) {
        latestPosRef.current = nextPos;
        onMovePreview(node.id, nextPos);
        invalidate();
      }
    }
  };

  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (!dragging) return;
    e.stopPropagation();
    setDragging(false);
    onDragStateChange(false);
    try {
      gl.domElement.releasePointerCapture?.(e.pointerId);
    } catch {
      // Ignore release failure if pointer capture already dropped
    }
    onMoveCommit(node.id, latestPosRef.current);
    invalidate();
  };

  const borderColor = hasError
    ? '#E11D48'
    : isConnectSource
      ? brandConfig.palette.light.accentPrimary
      : isSelected
        ? brandConfig.palette.light.inkPrimary
        : isConnectCandidate
          ? '#059669'
          : '#EFE6DA';

  const shortTitle = node.title.length > 22 ? `${node.title.slice(0, 21)}…` : node.title;

  return (
    <group
      position={[node.position.x, liftY, node.position.z]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = isConnectCandidate ? 'crosshair' : 'grab';
        invalidate();
      }}
      onPointerOut={() => {
        setHovered(false);
        if (!dragging) document.body.style.cursor = 'auto';
        invalidate();
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Ground contact shadow pad */}
      <mesh position={[0, -liftY + 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry
          args={[dim.width + (dragging ? 0.45 : 0.2), dim.depth + (dragging ? 0.45 : 0.2)]}
        />
        <meshBasicMaterial color="#9E8D7B" transparent opacity={dragging ? 0.16 : 0.1} />
      </mesh>

      {/* Main Rounded Pastel Island Body */}
      <RoundedBox
        args={[dim.width, dim.height, dim.depth]}
        radius={0.18}
        smoothness={4}
        position={[0, dim.height / 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={descriptor.baseColor} roughness={0.55} metalness={0.04} />
      </RoundedBox>

      {/* White ceramic highlight cap */}
      <RoundedBox
        args={[dim.width - 0.18, 0.08, dim.depth - 0.18]}
        radius={0.04}
        smoothness={3}
        position={[0, dim.height + 0.01, 0]}
        receiveShadow
      >
        <meshStandardMaterial color="#FFFFFF" transparent opacity={0.42} roughness={0.3} />
      </RoundedBox>

      {/* Selection / Error / Connect Outline Frame */}
      {(isSelected || hasError || isConnectSource || isConnectCandidate) && (
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry
            args={[
              Math.max(dim.width, dim.depth) * 0.56,
              Math.max(dim.width, dim.depth) * 0.61,
              48,
            ]}
          />
          <meshBasicMaterial
            color={borderColor}
            side={THREE.DoubleSide}
            transparent
            opacity={0.85}
          />
        </mesh>
      )}

      {/* Node-specific cute 3D ornament */}
      <NodeOrnament node={node} accentColor={descriptor.accentColor} />

      {/* Checkpoint Golden Star Badge */}
      {isCheckpoint && node.type === 'ai_action' && (
        <mesh
          position={[dim.width / 2 - 0.28, dim.height + 0.22, -dim.depth / 2 + 0.25]}
          castShadow
        >
          <dodecahedronGeometry args={[0.14, 0]} />
          <meshStandardMaterial color="#FACC15" roughness={0.28} metalness={0.2} />
        </mesh>
      )}

      {/* Condition branch port pins */}
      {node.type === 'condition' &&
        node.data.branches.map((branch, idx) => {
          const count = node.data.branches.length;
          const spread = Math.min(1.15, (count - 1) * 0.4);
          const ratio = count <= 1 ? 0 : idx / (count - 1) - 0.5;
          const pinZ = ratio * spread;
          return (
            <mesh key={branch.id} position={[dim.width / 2 + 0.04, dim.height * 0.55, pinZ]}>
              <sphereGeometry args={[0.1, 10, 10]} />
              <meshStandardMaterial
                color={branch.isDefault ? '#64748B' : descriptor.accentColor}
                roughness={0.35}
              />
            </mesh>
          );
        })}

      {/* Loop Container stepping-stone tiles for child sub-steps */}
      {node.type === 'loop' &&
        node.data.steps.map((sub, idx) => {
          const count = node.data.steps.length;
          const spacing = 1.05;
          const startX = -((count - 1) * spacing) / 2;
          return (
            <RoundedBox
              key={sub.id}
              args={[0.85, 0.24, 0.95]}
              radius={0.1}
              smoothness={3}
              position={[startX + idx * spacing, dim.height + 0.14, 0.1]}
              castShadow
            >
              <meshStandardMaterial
                color={getLoopSubStepTileColor(sub.type)}
                roughness={0.5}
                metalness={0.04}
              />
            </RoundedBox>
          );
        })}

      {/* Sharp HTML HUD Label Chip above the island */}
      <Html
        position={[0, dim.height + (node.type === 'loop' ? 0.92 : 0.72), 0]}
        center
        distanceFactor={19}
        zIndexRange={[10, 0]}
        portal={htmlPortalRef as RefObject<HTMLElement>}
      >
        <div
          className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border px-2.5 py-1 shadow-sm select-none whitespace-nowrap transition-transform"
          style={{
            backgroundColor: brandConfig.palette.light.surface,
            borderColor: borderColor,
            color: brandConfig.palette.light.inkPrimary,
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <span
            className="rounded-lg px-1.5 py-0.5 text-[10px] font-extrabold"
            style={{
              backgroundColor: descriptor.baseColor,
              color: brandConfig.palette.light.inkPrimary,
            }}
          >
            {stepCode}
          </span>
          <span className="max-w-[140px] truncate text-xs font-bold">{shortTitle}</span>
          {node.type === 'loop' && (
            <span className="rounded-md bg-amber-100 px-1 py-0.5 text-[10px] font-bold text-amber-900">
              {dict.canvas.maxPrefix} {node.data.maxIterations}
            </span>
          )}
          {isCheckpoint && node.type === 'ai_action' && (
            <span className="rounded-md bg-yellow-100 px-1 py-0.5 text-[10px] font-bold text-yellow-900">
              ★
            </span>
          )}
          {node.type !== 'end' && (
            <div className="ml-0.5 flex items-center gap-0.5">
              <button
                type="button"
                title={dict.canvas.wireAction}
                onClick={(e) => {
                  e.stopPropagation();
                  onWireClick(node.id);
                }}
                className="flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold transition hover:bg-violet-100"
                style={{ color: brandConfig.palette.light.accentPrimary }}
              >
                ↗
              </button>
              <button
                type="button"
                title={dict.canvas.quickAdd}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickAdd(node.id);
                }}
                className="flex h-5 w-5 items-center justify-center rounded-full text-[12px] font-bold transition hover:bg-emerald-100"
                style={{ color: '#059669' }}
              >
                +
              </button>
            </div>
          )}
        </div>
      </Html>
    </group>
  );
}
