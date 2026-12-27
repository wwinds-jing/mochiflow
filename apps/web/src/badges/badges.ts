import type { SkillProject } from '@mochiflow/skill-engine';
import type { UiLanguage } from '../i18n/index.js';

export type BadgeCode =
  'first_scroll' | 'branch_master' | 'loop_tamer' | 'playtest_explorer' | 'polyglot_crafter';

export interface BadgeDefinition {
  code: BadgeCode;
  icon: 'scroll' | 'branch' | 'repeat' | 'gamepad' | 'languages';
  tint: string;
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  { code: 'first_scroll', icon: 'scroll', tint: '#DDD6FE' },
  { code: 'branch_master', icon: 'branch', tint: '#FED7AA' },
  { code: 'loop_tamer', icon: 'repeat', tint: '#FEF08A' },
  { code: 'playtest_explorer', icon: 'gamepad', tint: '#A7F3D0' },
  { code: 'polyglot_crafter', icon: 'languages', tint: '#BAE6FD' },
];

export interface BadgeEvalContext {
  event: 'generate' | 'playtest_completed';
  project: SkillProject;
  uiLang: UiLanguage;
  isValid: boolean;
}

export function evaluateNewBadges(
  alreadyUnlocked: BadgeCode[],
  context: BadgeEvalContext,
): BadgeCode[] {
  const unlocked = new Set<BadgeCode>(alreadyUnlocked);
  const newlyEarned: BadgeCode[] = [];

  const grant = (code: BadgeCode) => {
    if (!unlocked.has(code)) {
      unlocked.add(code);
      newlyEarned.push(code);
    }
  };

  if (context.event === 'playtest_completed') {
    grant('playtest_explorer');
    return newlyEarned;
  }

  // event === 'generate'
  grant('first_scroll');

  if (context.isValid && context.project.graph.nodes.some((n) => n.type === 'condition')) {
    grant('branch_master');
  }
  if (context.isValid && context.project.graph.nodes.some((n) => n.type === 'loop')) {
    grant('loop_tamer');
  }
  if (context.uiLang !== context.project.settings.outputLanguage) {
    grant('polyglot_crafter');
  }

  return newlyEarned;
}
