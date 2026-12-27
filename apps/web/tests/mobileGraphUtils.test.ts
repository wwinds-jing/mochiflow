import { describe, expect, it } from 'vitest';
import { getStarterTemplates } from '@mochiflow/skill-engine';
import { buildMobileCardOrder } from '../src/components/mobile/mobileGraphUtils.js';

describe('buildMobileCardOrder', () => {
  it('orders all 7 bilingual starter templates with zero dropped nodes, start first, and end last', () => {
    for (const lang of ['vi', 'en'] as const) {
      for (const tpl of getStarterTemplates(lang)) {
        const cards = buildMobileCardOrder(tpl.graph);
        expect(cards).toHaveLength(tpl.graph.nodes.length);
        expect(cards[0]?.node.type).toBe('start');
        expect(cards[cards.length - 1]?.node.type).toBe('end');

        const condCards = cards.filter((c) => c.node.type === 'condition');
        for (const cond of condCards) {
          expect(cond.branchTargets.length).toBeGreaterThanOrEqual(2);
          for (const target of cond.branchTargets) {
            expect(target.targetNodeId).toBeTruthy();
            expect(target.targetStepCode).toBeTruthy();
          }
        }
      }
    }
  });
});
