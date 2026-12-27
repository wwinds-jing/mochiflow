import { describe, expect, it } from 'vitest';
import { compileSkill, getStarterTemplateById } from '@mochiflow/skill-engine';
import { parsePlaybookBlocks } from '../src/components/handoff/renderMarkdownBlocks.js';

describe('parsePlaybookBlocks (safe semantic tag rendering)', () => {
  it('preserves every semantic XML tag visibly as structured blocks', () => {
    const tpl = getStarterTemplateById('language-writing-tutor', 'vi');
    if (!tpl) throw new Error('Expected language-writing-tutor');

    const compiled = compileSkill({
      ...tpl,
      settings: { ...tpl.settings, markupStyle: 'hybrid_xml' },
    });
    const blocks = parsePlaybookBlocks(compiled.markdown);
    const tagNames = new Set(blocks.map((b) => b.tagName).filter(Boolean));

    expect(tagNames.has('role_and_context')).toBe(true);
    expect(tagNames.has('strict_handshake')).toBe(true);
    expect(tagNames.has('operating_rules')).toBe(true);
    expect(tagNames.has('workflow')).toBe(true);
    expect(tagNames.has('step')).toBe(true);
    expect(tagNames.has('condition')).toBe(true);
    expect(tagNames.has('branch')).toBe(true);
    expect(tagNames.has('loop')).toBe(true);
    expect(tagNames.has('break_condition')).toBe(true);
    expect(tagNames.has('output_format')).toBe(true);
  });

  it('parses pure_markdown playbooks cleanly into headings and text blocks', () => {
    const tpl = getStarterTemplateById('meeting-notes-action-plan', 'en');
    if (!tpl) throw new Error('Expected meeting-notes-action-plan');

    const compiled = compileSkill({
      ...tpl,
      settings: { ...tpl.settings, markupStyle: 'pure_markdown' },
    });
    const blocks = parsePlaybookBlocks(compiled.markdown);
    expect(blocks.some((b) => b.kind === 'heading' && b.label === 'h1')).toBe(true);
    expect(blocks.some((b) => b.kind === 'heading' && b.label === 'h3')).toBe(true);
    expect(blocks.some((b) => b.kind === 'loop')).toBe(false);
  });
});
