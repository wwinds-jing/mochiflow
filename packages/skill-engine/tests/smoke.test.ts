import { describe, expect, it } from 'vitest';
import {
  CORE_NODE_TYPES,
  ENGINE_SCHEMA_VERSION,
  MARKUP_STYLES,
  TARGET_AI_PROFILES,
} from '../src/index.js';

describe('@mochiflow/skill-engine bootstrap smoke test', () => {
  it('exports schema version 1', () => {
    expect(ENGINE_SCHEMA_VERSION).toBe(1);
  });

  it('exports all 6 core node types in expected order', () => {
    expect(CORE_NODE_TYPES).toEqual([
      'start',
      'ask_input',
      'ai_action',
      'condition',
      'loop',
      'end',
    ]);
  });

  it('exports supported markup styles', () => {
    expect(MARKUP_STYLES).toEqual(['hybrid_xml', 'pure_markdown']);
  });

  it('exports all 4 target AI profiles', () => {
    expect(TARGET_AI_PROFILES).toEqual(['universal', 'gemini', 'claude', 'chatgpt']);
  });
});
