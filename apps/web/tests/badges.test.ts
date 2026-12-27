import { describe, expect, it } from 'vitest';
import { getStarterTemplateById } from '@mochiflow/skill-engine';
import { BADGE_DEFINITIONS, evaluateNewBadges } from '../src/badges/badges.js';

describe('Cozy Badges evaluator', () => {
  it('defines 5 cozy badges', () => {
    expect(BADGE_DEFINITIONS).toHaveLength(5);
  });

  it('unlocks first_scroll, branch_master, loop_tamer, and polyglot_crafter accurately', () => {
    const tutor = getStarterTemplateById('language-writing-tutor', 'en');
    if (!tutor) throw new Error('Expected language-writing-tutor');

    const earned = evaluateNewBadges([], {
      event: 'generate',
      project: tutor,
      uiLang: 'vi',
      isValid: true,
    });
    expect(earned).toEqual(['first_scroll', 'branch_master', 'loop_tamer', 'polyglot_crafter']);

    // Re-evaluating with alreadyUnlocked grants no duplicates
    const dup = evaluateNewBadges(earned, {
      event: 'generate',
      project: tutor,
      uiLang: 'vi',
      isValid: true,
    });
    expect(dup).toEqual([]);
  });

  it('only awards branch_master / loop_tamer when flow is valid and grants playtest_explorer', () => {
    const tutor = getStarterTemplateById('language-writing-tutor', 'vi');
    if (!tutor) throw new Error('Expected language-writing-tutor');

    const invalidGenerate = evaluateNewBadges([], {
      event: 'generate',
      project: tutor,
      uiLang: 'vi',
      isValid: false,
    });
    expect(invalidGenerate).toEqual(['first_scroll']);

    const playtest = evaluateNewBadges(invalidGenerate, {
      event: 'playtest_completed',
      project: tutor,
      uiLang: 'vi',
      isValid: true,
    });
    expect(playtest).toEqual(['playtest_explorer']);
  });
});
