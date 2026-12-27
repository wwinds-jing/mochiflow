import { describe, expect, it } from 'vitest';
import { CORE_NODE_TYPES, getStarterTemplateById } from '@mochiflow/skill-engine';
import { brandConfig } from '../src/config/brand.config.js';
import { AssetRegistry } from '../src/scene3d/AssetRegistry.js';
import {
  computeConnectorCurvePoints,
  computeGraphBounds,
  detectWebGLSupport,
  getNodeDimensions,
  snapToGrid,
} from '../src/scene3d/sceneUtils.js';

describe('sceneUtils and AssetRegistry', () => {
  it('snaps coordinates cleanly to 0.5 grid steps without -0', () => {
    expect(snapToGrid(1.24)).toBe(1);
    expect(snapToGrid(1.26)).toBe(1.5);
    expect(snapToGrid(-0.1)).toBe(0);
    expect(Object.is(snapToGrid(-0.1), -0)).toBe(false);
  });

  it('defines AssetRegistry descriptors for every CoreNodeType matching brandConfig', () => {
    for (const type of CORE_NODE_TYPES) {
      expect(AssetRegistry[type]).toBeDefined();
      expect(AssetRegistry[type].baseColor).toBe(brandConfig.palette.light.nodes[type]);
    }
  });

  it('widens loop container dimensions as sub-steps increase', () => {
    const tpl = getStarterTemplateById('mock-interview-coach', 'en');
    const regular = tpl?.graph.nodes.find((n) => n.type === 'ask_input');
    const loop = tpl?.graph.nodes.find((n) => n.type === 'loop');
    if (!regular || !loop) throw new Error('Expected ask_input and loop nodes');

    const regDim = getNodeDimensions(regular);
    const loopDim = getNodeDimensions(loop);
    expect(loopDim.width).toBeGreaterThan(regDim.width);
    expect(loopDim.depth).toBeGreaterThan(regDim.depth);
  });

  it('computes elevated bezier curve points and safe graph bounds', () => {
    const tpl = getStarterTemplateById('customer-reply-desk', 'en');
    if (!tpl) throw new Error('Expected customer-reply-desk');

    const cond = tpl.graph.nodes.find((n) => n.id === 'cond-sentiment');
    const happy = tpl.graph.nodes.find((n) => n.id === 'act-happy');
    const complaint = tpl.graph.nodes.find((n) => n.id === 'act-complaint');
    if (!cond || !happy || !complaint) throw new Error('Expected nodes');

    const [p0a, p1a, p2a] = computeConnectorCurvePoints(cond, happy, 'b-happy');
    const [p0b, ,] = computeConnectorCurvePoints(cond, complaint, 'b-complaint');
    expect(p1a[1]).toBeGreaterThan(p0a[1]);
    expect(p1a[1]).toBeGreaterThan(p2a[1]);
    expect(p0a[2]).not.toBe(p0b[2]);

    const bounds = computeGraphBounds(tpl.graph.nodes);
    expect(bounds.spanX).toBeGreaterThan(0);
    expect(bounds.spanZ).toBeGreaterThan(0);
  });

  it('detects WebGL support safely in headless environments without throwing', () => {
    const supported = detectWebGLSupport();
    expect(typeof supported).toBe('boolean');
  });
});
