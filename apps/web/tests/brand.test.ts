import { describe, expect, it } from 'vitest';
import { CORE_NODE_TYPES } from '@mochiflow/skill-engine';
import { brandConfig } from '../src/config/brand.config.js';

function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace('#', '');
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  return [r, g, b];
}

function channelToLinear(value: number): number {
  const srgb = value / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channelToLinear(r) + 0.7152 * channelToLinear(g) + 0.0722 * channelToLinear(b);
}

function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const lumA = relativeLuminance(foregroundHex);
  const lumB = relativeLuminance(backgroundHex);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('brandConfig', () => {
  it('defines a pastel node color for every CoreNodeType', () => {
    for (const nodeType of CORE_NODE_TYPES) {
      expect(brandConfig.palette.light.nodes[nodeType]).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
    expect(Object.keys(brandConfig.palette.light.nodes)).toHaveLength(CORE_NODE_TYPES.length);
  });

  it('meets WCAG 2.1 AA contrast ratios (>= 4.5:1) for light palette text', () => {
    const { inkPrimary, inkSecondary, bgCanvas, surface, accentPrimary } =
      brandConfig.palette.light;

    expect(contrastRatio(inkPrimary, bgCanvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(inkPrimary, surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(inkSecondary, bgCanvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#FFFFFF', accentPrimary)).toBeGreaterThanOrEqual(4.5);
  });
});
