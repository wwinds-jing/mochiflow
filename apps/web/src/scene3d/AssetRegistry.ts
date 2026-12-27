import type { CoreNodeType, SkillNode } from '@mochiflow/skill-engine';
import { brandConfig } from '../config/brand.config.js';

export type NodeOrnamentKind = 'sprout' | 'bubble' | 'star' | 'diamond' | 'ring' | 'crown';

export interface NodeAssetDescriptor {
  type: CoreNodeType;
  baseColor: string;
  accentColor: string;
  ornamentKind: NodeOrnamentKind;
  glbUrl?: string;
}

/**
 * Single asset registry for 3D islands.
 * Defaults to lightweight procedural Three.js geometry (<100KB).
 * To swap in custom Blender models later, set `glbUrl` for any node type.
 */
export const AssetRegistry: Record<CoreNodeType, NodeAssetDescriptor> = {
  start: {
    type: 'start',
    baseColor: brandConfig.palette.light.nodes.start,
    accentColor: '#34D399',
    ornamentKind: 'sprout',
  },
  ask_input: {
    type: 'ask_input',
    baseColor: brandConfig.palette.light.nodes.ask_input,
    accentColor: '#38BDF8',
    ornamentKind: 'bubble',
  },
  ai_action: {
    type: 'ai_action',
    baseColor: brandConfig.palette.light.nodes.ai_action,
    accentColor: '#8B5CF6',
    ornamentKind: 'star',
  },
  condition: {
    type: 'condition',
    baseColor: brandConfig.palette.light.nodes.condition,
    accentColor: '#FB923C',
    ornamentKind: 'diamond',
  },
  loop: {
    type: 'loop',
    baseColor: brandConfig.palette.light.nodes.loop,
    accentColor: '#EAB308',
    ornamentKind: 'ring',
  },
  end: {
    type: 'end',
    baseColor: brandConfig.palette.light.nodes.end,
    accentColor: '#FB7185',
    ornamentKind: 'crown',
  },
};

export function getLoopSubStepTileColor(subStepType: 'ask_input' | 'ai_action'): string {
  return brandConfig.palette.light.nodes[subStepType];
}

export function getNodeDimensionsFromType(node: SkillNode): {
  width: number;
  depth: number;
  height: number;
} {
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
