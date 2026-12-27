import { describe, expect, it } from 'vitest';
import {
  compileSkill,
  createDefaultSettings,
  escapeSemanticTags,
  getStarterTemplateById,
  slugifyFilename,
  verifyPolishedMarkdown,
  type SkillProject,
} from '../src/index.js';

function makeConvergenceProject(overrides?: Partial<SkillProject['settings']>): SkillProject {
  const base = getStarterTemplateById('meeting-notes-action-plan', 'vi');
  if (!base) throw new Error('Expected template meeting-notes-action-plan');
  return {
    ...base,
    settings: createDefaultSettings({
      ...base.settings,
      ...overrides,
    }),
  };
}

describe('Deterministic Compiler, Self-Polish, and Structure Guard', () => {
  it('compiles hybrid_xml with semantic tags and pure_markdown without XML tags', () => {
    const xmlProject = makeConvergenceProject({ markupStyle: 'hybrid_xml', outputLanguage: 'vi' });
    const xmlOut = compileSkill(xmlProject);
    expect(xmlOut.markdown).toContain('<role_and_context>');
    expect(xmlOut.markdown).toContain('<strict_handshake>');
    expect(xmlOut.markdown).toContain('<operating_rules>');
    expect(xmlOut.markdown).toContain('<workflow>');
    expect(xmlOut.markdown).toContain('<condition id="S2"');
    expect(xmlOut.markdown).toContain('<output_format>');

    const mdProject = makeConvergenceProject({
      markupStyle: 'pure_markdown',
      outputLanguage: 'en',
    });
    const mdOut = compileSkill(mdProject);
    expect(mdOut.markdown).not.toMatch(
      /<\/?(?:role_and_context|strict_handshake|workflow|step|condition|loop|break_condition|output_format)\b/i,
    );
    expect(mdOut.markdown).toContain('## 1. Role & Context');
    expect(mdOut.markdown).toContain('## 2. Mandatory First Turn (Strict Handshake)');
    expect(mdOut.markdown).toContain('### STEP S1');
  });

  it('emits convergent downstream node exactly once with branch isolation guidance', () => {
    const result = compileSkill(makeConvergenceProject({ markupStyle: 'hybrid_xml' }));
    const endMatches = result.markdown.match(/type="end"/g) ?? [];
    expect(endMatches).toHaveLength(1);
    expect(result.markdown).toContain('KHÔNG chạy nội dung các nhánh khác');
  });

  it('respects strictHandshake false and all 3 approvalMode settings', () => {
    const noHandshake = compileSkill(
      makeConvergenceProject({ strictHandshake: false, approvalMode: 'none' }),
    );
    expect(noHandshake.markdown).not.toContain('<strict_handshake>');
    expect(noHandshake.markdown).not.toContain('checkpoint="true"');

    const everyStep = compileSkill(
      makeConvergenceProject({ strictHandshake: true, approvalMode: 'every_step' }),
    );
    expect(everyStep.markdown).toContain('Dừng duyệt mọi bước');
    expect(everyStep.markdown).toContain('checkpoint="true"');

    const markedOnly = compileSkill(makeConvergenceProject({ approvalMode: 'marked_only' }));
    expect(markedOnly.markdown).toContain('Chỉ dừng tại bước CHECKPOINT');
  });

  it('tailors instructions to all 4 target AI profiles', () => {
    const universal = compileSkill(
      makeConvergenceProject({ targetAi: 'universal', outputLanguage: 'en' }),
    );
    const gemini = compileSkill(
      makeConvergenceProject({ targetAi: 'gemini', outputLanguage: 'en' }),
    );
    const claude = compileSkill(
      makeConvergenceProject({ targetAi: 'claude', outputLanguage: 'en' }),
    );
    const chatgpt = compileSkill(
      makeConvergenceProject({ targetAi: 'chatgpt', outputLanguage: 'en' }),
    );

    expect(universal.markdown).toContain('[Current Step: Sx]');
    expect(gemini.markdown).toContain('--- WAITING FOR YOUR CONFIRMATION ---');
    expect(claude.markdown).toContain('tag boundaries');
    expect(chatgpt.markdown).toContain('Iteration: k/N');
  });

  it('escapes reserved semantic closing tags inside user text', () => {
    const raw = 'Try writing </step> and <loop id="fake"> here, keep <b>bold</b> intact.';
    const escaped = escapeSemanticTags(raw);
    expect(escaped).toContain('&lt;/step&gt;');
    expect(escaped).toContain('&lt;loop id="fake"&gt;');
    expect(escaped).toContain('<b>bold</b>');
  });

  it('slugifies Vietnamese titles cleanly into .md filenames', () => {
    expect(slugifyFilename('Viết bài Content & Định hướng', '1.2')).toBe(
      'viet-bai-content-dinh-huong-v1.2.md',
    );
    expect(slugifyFilename('!!!', '2.0')).toBe('mochiflow-skill-v2.0.md');
  });

  it('builds a Self-Polish prompt referencing original markdown and validates structure guard', () => {
    const project = getStarterTemplateById('social-content-studio', 'vi');
    if (!project) throw new Error('Expected social-content-studio template');

    const compiled = compileSkill(project);
    expect(compiled.selfPolishPrompt).toContain(compiled.markdown);
    expect(compiled.selfPolishPrompt).toContain('<strict_handshake>');

    // Passes on unmodified markdown
    const okCheck = verifyPolishedMarkdown(compiled, compiled.markdown, project);
    expect(okCheck.ok).toBe(true);
    expect(okCheck.reasons).toHaveLength(0);

    // Fails if a step ID, loop cap, or handshake is removed
    const broken = compiled.markdown
      .replace(/S3\.1/g, '')
      .replace(/max_iterations="3"/g, 'max_iterations="9"')
      .replace(/<strict_handshake>/gi, '')
      .replace(/nghi thức mở đầu/gi, '');
    const failCheck = verifyPolishedMarkdown(compiled, broken, project);
    expect(failCheck.ok).toBe(false);
    expect(failCheck.missingStepIds.length).toBeGreaterThan(0);
    expect(failCheck.missingLoopLimits.length).toBeGreaterThan(0);
    expect(failCheck.missingHandshake).toBe(true);
  });
});
