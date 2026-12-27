import { describe, expect, it } from 'vitest';
import {
  compileSkill,
  createDefaultSettings,
  getStarterTemplateById,
  getStarterTemplates,
  runStaticABBenchmark,
  verifyPolishedMarkdown,
  type MarkupStyle,
  type OutputLanguage,
  type SkillProject,
  type TargetAiProfile,
} from '../src/index.js';

const GOLDEN_CASES: Array<{
  templateId: string;
  lang: OutputLanguage;
  targetAi: TargetAiProfile;
}> = [
  { templateId: 'social-content-studio', lang: 'vi', targetAi: 'universal' },
  { templateId: 'meeting-notes-action-plan', lang: 'en', targetAi: 'claude' },
  { templateId: 'customer-reply-desk', lang: 'vi', targetAi: 'gemini' },
  { templateId: 'language-writing-tutor', lang: 'en', targetAi: 'chatgpt' },
];

describe('Golden Compiler Snapshots & Playbook Eval Exit Criteria', () => {
  it('produces byte-identical deterministic output across repeated compiles', () => {
    const styles: MarkupStyle[] = ['hybrid_xml', 'pure_markdown'];
    for (const c of GOLDEN_CASES) {
      const base = getStarterTemplateById(c.templateId, c.lang);
      if (!base) throw new Error(`Missing template ${c.templateId}`);
      for (const markupStyle of styles) {
        const project: SkillProject = {
          ...base,
          settings: createDefaultSettings({
            ...base.settings,
            outputLanguage: c.lang,
            targetAi: c.targetAi,
            markupStyle,
          }),
        };
        const first = compileSkill(project);
        const second = compileSkill(project);
        expect(second.markdown).toBe(first.markdown);
        expect(second.filename).toBe(first.filename);
        expect(second.stats).toEqual(first.stats);
        expect(first.validation.valid).toBe(true);
      }
    }
  });

  it('passes verifyPolishedMarkdown across all 14 bilingual templates in both markup styles', () => {
    const langs: OutputLanguage[] = ['vi', 'en'];
    const styles: MarkupStyle[] = ['hybrid_xml', 'pure_markdown'];
    let totalChecked = 0;

    for (const lang of langs) {
      for (const tpl of getStarterTemplates(lang)) {
        for (const markupStyle of styles) {
          const variant: SkillProject = {
            ...tpl,
            settings: createDefaultSettings({
              ...tpl.settings,
              outputLanguage: lang,
              markupStyle,
            }),
          };
          const compiled = compileSkill(variant);
          const check = verifyPolishedMarkdown(compiled, compiled.markdown, variant);
          expect(check.ok, `${tpl.id}/${lang}/${markupStyle}: ${check.reasons.join('; ')}`).toBe(
            true,
          );
          totalChecked++;
        }
      }
    }
    expect(totalChecked).toBe(28);
  });

  it('meets Release 1 Testing Loop Tier-2 exit criteria (>= 95% score, 0 handshake violations)', () => {
    const bench = runStaticABBenchmark();
    expect(bench.totalCoreScenarios).toBe(28);
    expect(bench.profileGuardPassCount).toBe(bench.profileGuardTotalCount);

    expect(bench.hybridXml.averageScore).toBeGreaterThanOrEqual(95);
    expect(bench.hybridXml.strictHandshakeViolations).toBe(0);
    expect(bench.hybridXml.boundaryProtectionRate).toBe(100);

    expect(bench.pureMarkdown.averageScore).toBeGreaterThanOrEqual(95);
    expect(bench.pureMarkdown.strictHandshakeViolations).toBe(0);

    expect(bench.recommendedDefault).toBe('hybrid_xml');
  });

  it('emits multi-step exclusive branch isolation for custom 2-hop branches', () => {
    const base = getStarterTemplateById('meeting-notes-action-plan', 'vi');
    if (!base) throw new Error('Missing template meeting-notes-action-plan');
    const cond = base.graph.nodes.find((n) => n.type === 'condition');
    if (!cond || cond.type !== 'condition') throw new Error('Expected condition node');
    const firstBranch = cond.data.branches[0];
    if (!firstBranch) throw new Error('Expected branch');
    const firstEdge = base.graph.edges.find(
      (e) => e.source === cond.id && e.sourceHandle === firstBranch.id,
    );
    if (!firstEdge) throw new Error('Expected branch edge');

    const extraNode = {
      id: 'extra-hop',
      type: 'ai_action' as const,
      title: 'Kiểm tra chéo bước 2 nhánh',
      position: { x: 4, z: -2 },
      data: {
        instruction: 'Rà soát lại đầu ra nhánh này.',
        requireApproval: false,
      },
    };
    const downstreamEdge = base.graph.edges.find((e) => e.source === firstEdge.target);
    if (!downstreamEdge) throw new Error('Expected downstream edge');

    const customProject: SkillProject = {
      ...base,
      graph: {
        nodes: [...base.graph.nodes, extraNode],
        edges: [
          ...base.graph.edges.filter((e) => e.id !== downstreamEdge.id),
          {
            id: 'e-branch-to-extra',
            source: firstEdge.target,
            target: extraNode.id,
            sourceHandle: 'out',
          },
          {
            id: 'e-extra-to-end',
            source: extraNode.id,
            target: downstreamEdge.target,
            sourceHandle: 'out',
          },
        ],
      },
    };

    const compiled = compileSkill(customProject);
    const extraSid = compiled.stepIdMap[extraNode.id];
    expect(extraSid).toBeTruthy();
    expect(compiled.markdown).toContain('KHÔNG chạy nội dung các nhánh khác');
    const extraRegex = new RegExp(`<step\\s+id="${extraSid}"[^>]*>[\\s\\S]*?<\\/step>`, 'i');
    const extraBlock = extraRegex.exec(compiled.markdown)?.[0] ?? '';
    expect(extraBlock).toContain('KHÔNG chạy nội dung các nhánh khác');
  });
});
