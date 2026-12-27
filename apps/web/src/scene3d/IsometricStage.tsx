import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { compileSkill } from '@mochiflow/skill-engine';
import { brandConfig } from '../config/brand.config.js';
import { getDictionary } from '../i18n/index.js';
import { useStudioStore } from '../store/useStudioStore.js';
import { ChibiNodeMesh } from './ChibiNodeMesh.js';
import { FlowConnector3D } from './FlowConnector3D.js';
import { computeGraphBounds } from './sceneUtils.js';

function PastelDotGrid() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const countX = 24;
  const countZ = 16;
  const total = countX * countZ;

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let ix = 0; ix < countX; ix++) {
      for (let iz = 0; iz < countZ; iz++) {
        dummy.position.set((ix - countX / 2) * 1.5, 0.005, (iz - countZ / 2) * 1.5);
        dummy.rotation.x = -Math.PI / 2;
        dummy.updateMatrix();
        mesh.setMatrixAt(idx++, dummy.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [countX, countZ]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, total]}>
      <circleGeometry args={[0.045, 8]} />
      <meshBasicMaterial color="#E5DACB" />
    </instancedMesh>
  );
}

interface SceneContentProps {
  onDraggingChange: (dragging: boolean) => void;
  isDragging: boolean;
}

function SceneContent({ onDraggingChange, isDragging }: SceneContentProps) {
  const activeProject = useStudioStore((s) => s.activeProject);
  const selectedNodeId = useStudioStore((s) => s.selectedNodeId);
  const connectingFrom = useStudioStore((s) => s.connectingFrom);
  const validation = useStudioStore((s) => s.validation);
  const uiLang = useStudioStore((s) => s.uiLang);
  const cameraFocusRequest = useStudioStore((s) => s.cameraFocusRequest);
  const selectNode = useStudioStore((s) => s.selectNode);
  const moveNode = useStudioStore((s) => s.moveNode);
  const addNode = useStudioStore((s) => s.addNode);
  const startConnecting = useStudioStore((s) => s.startConnecting);
  const connectNodes = useStudioStore((s) => s.connectNodes);
  const deleteEdge = useStudioStore((s) => s.deleteEdge);

  const dict = getDictionary(uiLang);
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera, invalidate } = useThree();
  const lerpGoalRef = useRef<{ target: THREE.Vector3; camPos: THREE.Vector3 } | null>(null);

  const compilePreview = useMemo(() => compileSkill(activeProject), [activeProject]);
  const errorNodeIds = useMemo(
    () => new Set(validation.errors.map((e) => e.nodeId).filter((id): id is string => Boolean(id))),
    [validation.errors],
  );

  // Smooth camera focus when Validator issue or Center button triggers
  useEffect(() => {
    if (!cameraFocusRequest) return;
    if (cameraFocusRequest.nodeId === '__CENTER__') {
      const bounds = computeGraphBounds(activeProject.graph.nodes);
      const dist = Math.max(14, Math.max(bounds.spanX, bounds.spanZ) * 1.15);
      lerpGoalRef.current = {
        target: new THREE.Vector3(bounds.centerX, 0, bounds.centerZ),
        camPos: new THREE.Vector3(bounds.centerX, dist * 0.72, bounds.centerZ + dist * 0.85),
      };
      invalidate();
      return;
    }
    const targetNode = activeProject.graph.nodes.find((n) => n.id === cameraFocusRequest.nodeId);
    if (!targetNode) return;
    lerpGoalRef.current = {
      target: new THREE.Vector3(targetNode.position.x, 0, targetNode.position.z),
      camPos: new THREE.Vector3(targetNode.position.x, 12, targetNode.position.z + 13),
    };
    invalidate();
  }, [cameraFocusRequest, activeProject.graph.nodes, invalidate]);

  useFrame((_, delta) => {
    const goal = lerpGoalRef.current;
    const controls = controlsRef.current;
    if (!goal || !controls) return;
    const alpha = Math.min(1, delta * 7);
    controls.target.lerp(goal.target, alpha);
    camera.position.lerp(goal.camPos, alpha);
    controls.update();

    if (
      controls.target.distanceTo(goal.target) < 0.05 &&
      camera.position.distanceTo(goal.camPos) < 0.08
    ) {
      controls.target.copy(goal.target);
      camera.position.copy(goal.camPos);
      controls.update();
      lerpGoalRef.current = null;
    } else {
      invalidate();
    }
  });

  const nodeMap = useMemo(
    () => new Map(activeProject.graph.nodes.map((n) => [n.id, n])),
    [activeProject.graph.nodes],
  );

  return (
    <>
      <color attach="background" args={[brandConfig.palette.light.bgCanvas]} />
      <fog attach="fog" args={[brandConfig.palette.light.bgCanvas, 34, 65]} />

      {/* Offline-safe procedural pastel lighting */}
      <ambientLight intensity={0.85} />
      <hemisphereLight args={['#FFFDF9', '#F3E8D8', 0.65]} />
      <directionalLight
        position={[12, 20, 10]}
        intensity={0.9}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
      />

      {/* Warm cream diorama ground plane */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
        onPointerDown={() => {
          if (!connectingFrom) {
            selectNode(null);
          }
        }}
      >
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color={brandConfig.palette.light.bgCanvas} roughness={0.95} />
      </mesh>
      <PastelDotGrid />

      {/* Connectors */}
      {activeProject.graph.edges.map((edge) => {
        const source = nodeMap.get(edge.source);
        const target = nodeMap.get(edge.target);
        if (!source || !target) return null;
        const branchLabel =
          source.type === 'condition'
            ? source.data.branches.find((b) => b.id === edge.sourceHandle)?.label
            : undefined;
        return (
          <FlowConnector3D
            key={edge.id}
            edge={edge}
            sourceNode={source}
            targetNode={target}
            branchLabel={branchLabel}
            animateBead={isDragging || selectedNodeId !== null}
            deleteTitle={dict.canvas.deleteWire}
            onDeleteEdge={deleteEdge}
          />
        );
      })}

      {/* 6 Procedural Chibi Node Islands */}
      {activeProject.graph.nodes.map((node) => {
        const stepCode =
          node.type === 'start' ? 'START' : (compilePreview.stepIdMap[node.id] ?? '•');
        const isCheckpoint =
          node.type === 'ai_action' &&
          (activeProject.settings.approvalMode === 'every_step' ||
            (activeProject.settings.approvalMode === 'marked_only' && node.data.requireApproval));
        const isConnectCandidate =
          connectingFrom !== null && connectingFrom.nodeId !== node.id && node.type !== 'start';

        return (
          <ChibiNodeMesh
            key={node.id}
            node={node}
            stepCode={stepCode}
            isSelected={selectedNodeId === node.id}
            isConnectSource={connectingFrom?.nodeId === node.id}
            isConnectCandidate={isConnectCandidate}
            hasError={errorNodeIds.has(node.id)}
            isCheckpoint={isCheckpoint}
            dict={dict}
            onSelect={(id) => selectNode(id)}
            onMovePreview={(id, pos) => moveNode(id, pos, false)}
            onMoveCommit={(id, pos) => moveNode(id, pos, true)}
            onDragStateChange={onDraggingChange}
            onQuickAdd={(afterId) => addNode('ai_action', afterId)}
            onWireClick={(sourceId) => startConnecting(sourceId)}
            onConnectTarget={(targetId) => {
              if (connectingFrom) {
                connectNodes(connectingFrom.nodeId, targetId, connectingFrom.sourceHandle);
              }
            }}
          />
        );
      })}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={!isDragging}
        enableDamping
        dampingFactor={0.08}
        minDistance={7}
        maxDistance={38}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 2.55}
        onChange={() => invalidate()}
      />
    </>
  );
}

export function IsometricStage() {
  const [isDragging, setIsDragging] = useState(false);
  const setRenderMode = useStudioStore((s) => s.setRenderMode);
  const activeProject = useStudioStore((s) => s.activeProject);
  const [initialBounds] = useState(() => computeGraphBounds(activeProject.graph.nodes));

  return (
    <div className="relative h-full w-full">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        frameloop={isDragging ? 'always' : 'demand'}
        camera={{
          position: [initialBounds.centerX, 14, initialBounds.centerZ + 17],
          fov: 32,
          near: 0.1,
          far: 120,
        }}
        onCreated={({ gl }) => {
          const handleContextLost = (event: Event) => {
            event.preventDefault();
            setRenderMode('2d', 'webgl_context_lost');
          };
          gl.domElement.addEventListener('webglcontextlost', handleContextLost, false);
        }}
      >
        <SceneContent isDragging={isDragging} onDraggingChange={setIsDragging} />
      </Canvas>
    </div>
  );
}

export default IsometricStage;
