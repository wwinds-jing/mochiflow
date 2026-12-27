import type { SkillNode } from '@mochiflow/skill-engine';

export const GRID_STEP = 0.5;

export function snapToGrid(value: number, step = GRID_STEP): number {
  if (step <= 0) return value;
  const snapped = Math.round(value / step) * step;
  return Object.is(snapped, -0) ? 0 : snapped;
}

export interface NodeDimensions {
  width: number;
  depth: number;
  height: number;
}

export function getNodeDimensions(node: SkillNode): NodeDimensions {
  if (node.type === 'loop') {
    const count = Math.max(1, node.data.steps.length);
    return {
      width: Math.max(3.4, 1.8 + count * 1.15),
      depth: 2.35,
      height: 0.45,
    };
  }
  return {
    width: 2.4,
    depth: 1.5,
    height: 0.55,
  };
}

export interface GraphBounds {
  centerX: number;
  centerZ: number;
  spanX: number;
  spanZ: number;
}

export function computeGraphBounds(nodes: SkillNode[]): GraphBounds {
  if (nodes.length === 0) {
    return { centerX: 0, centerZ: 0, spanX: 10, spanZ: 6 };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const node of nodes) {
    const dim = getNodeDimensions(node);
    minX = Math.min(minX, node.position.x - dim.width / 2);
    maxX = Math.max(maxX, node.position.x + dim.width / 2);
    minZ = Math.min(minZ, node.position.z - dim.depth / 2);
    maxZ = Math.max(maxZ, node.position.z + dim.depth / 2);
  }

  return {
    centerX: (minX + maxX) / 2,
    centerZ: (minZ + maxZ) / 2,
    spanX: Math.max(6, maxX - minX),
    spanZ: Math.max(4, maxZ - minZ),
  };
}

export type Vec3Tuple = [number, number, number];

export function computeBranchOffsetZ(sourceNode: SkillNode, sourceHandle?: string): number {
  if (sourceNode.type !== 'condition' || !sourceHandle) {
    return 0;
  }
  const branches = sourceNode.data.branches;
  const idx = branches.findIndex((b) => b.id === sourceHandle);
  if (idx < 0 || branches.length <= 1) {
    return 0;
  }
  const spread = Math.min(1.15, (sourceNode.data.branches.length - 1) * 0.4);
  const ratio = idx / (branches.length - 1) - 0.5;
  return ratio * spread;
}

export function computeConnectorCurvePoints(
  sourceNode: SkillNode,
  targetNode: SkillNode,
  sourceHandle?: string,
): [Vec3Tuple, Vec3Tuple, Vec3Tuple] {
  const sDim = getNodeDimensions(sourceNode);
  const tDim = getNodeDimensions(targetNode);
  const branchOffsetZ = computeBranchOffsetZ(sourceNode, sourceHandle);

  const goingLeft = targetNode.position.x < sourceNode.position.x - 0.5;
  const startX = sourceNode.position.x + (goingLeft ? -sDim.width / 2 : sDim.width / 2);
  const startZ = sourceNode.position.z + branchOffsetZ;
  const startY = sDim.height * 0.55;

  const endX = targetNode.position.x + (goingLeft ? tDim.width / 2 : -tDim.width / 2);
  const endZ = targetNode.position.z;
  const endY = tDim.height * 0.55;

  const dx = endX - startX;
  const dz = endZ - startZ;
  const dist = Math.hypot(dx, dz);
  const archHeight = Math.min(1.4, Math.max(0.55, dist * 0.14));

  return [
    [startX, startY, startZ],
    [(startX + endX) / 2, Math.max(startY, endY) + archHeight, (startZ + endZ) / 2],
    [endX, endY, endZ],
  ];
}

export function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    return gl !== null;
  } catch {
    return false;
  }
}
