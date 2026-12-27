import { describe, expect, it } from 'vitest';
import {
  STARTER_TEMPLATES_META,
  SkillProjectSchema,
  compileSkill,
  createPlaytestSession,
  getStarterTemplates,
  stepPlaytest,
  validateSkillGraph,
  verifyPolishedMarkdown,
  type OutputLanguage,
} from '../src/index.js';

describe('7 Bilingual Starter Templates', () => {
  it('defines 7 starter template metadata entries', () => {
    expect(STARTER_TEMPLATES_META).toHaveLength(7);
  });

  for (const lang of ['vi', 'en'] as OutputLanguage[]) {
    describe(`language: ${lang}`, () => {
      const templates = getStarterTemplates(lang);

      it(`returns 7 valid, compilable, playable templates in ${lang}`, () => {
        expect(templates).toHaveLength(7);

        for (const tpl of templates) {
          // 1. Zod parse succeeds
          const parsed = SkillProjectSchema.parse(tpl);
          expect(parsed.settings.outputLanguage).toBe(lang);

          // 2. Validator passes with zero errors
          const validation = validateSkillGraph(parsed.graph);
          expect(
            validation.valid,
            `${tpl.id} validation errors: ${JSON.stringify(validation.errors)}`,
          ).toBe(true);
          expect(validation.errors).toHaveLength(0);

          // 3. Compiles cleanly in both hybrid_xml and pure_markdown and passes polishGuard
          const xmlProject = {
            ...parsed,
            settings: { ...parsed.settings, markupStyle: 'hybrid_xml' as const },
          };
          const xmlRes = compileSkill(xmlProject);
          expect(verifyPolishedMarkdown(xmlRes, xmlRes.markdown, xmlProject).ok).toBe(true);

          const mdProject = {
            ...parsed,
            settings: { ...parsed.settings, markupStyle: 'pure_markdown' as const },
          };
          const mdRes = compileSkill(mdProject);
          expect(verifyPolishedMarkdown(mdRes, mdRes.markdown, mdProject).ok).toBe(true);
          expect(mdRes.markdown).not.toMatch(
            /<\/?(?:role_and_context|strict_handshake|workflow|step|condition|loop|break_condition|output_format)\b/i,
          );

          // 4. Playtest walks cleanly from start to completed
          let state = createPlaytestSession(parsed);
          expect(state.status).toBe('ready');

          let safetyCounter = 0;
          while (state.status !== 'completed' && safetyCounter < 40) {
            safetyCounter++;
            if (state.status === 'waiting_branch') {
              const firstBranch = state.availableBranches[0];
              if (!firstBranch) throw new Error(`Template ${tpl.id} has no available branch`);
              state = stepPlaytest(parsed, state, {
                type: 'CHOOSE_BRANCH',
                branchId: firstBranch.branchId,
              });
            } else if (state.status === 'waiting_loop_decision') {
              state = stepPlaytest(parsed, state, { type: 'LOOP_BREAK' });
            } else {
              state = stepPlaytest(parsed, state, { type: 'NEXT' });
            }
          }

          expect(state.status, `Template ${tpl.id} failed to finish playtest`).toBe('completed');
          expect(state.mascotMood).toBe('celebrate');
        }
      });
    });
  }
});
