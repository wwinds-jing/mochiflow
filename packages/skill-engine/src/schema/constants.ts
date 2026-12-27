export const ENGINE_SCHEMA_VERSION = 1 as const;

export const CORE_NODE_TYPES = [
  'start',
  'ask_input',
  'ai_action',
  'condition',
  'loop',
  'end',
] as const;

export type CoreNodeType = (typeof CORE_NODE_TYPES)[number];

export const MARKUP_STYLES = ['hybrid_xml', 'pure_markdown'] as const;

export type MarkupStyle = (typeof MARKUP_STYLES)[number];

export const TARGET_AI_PROFILES = ['universal', 'gemini', 'claude', 'chatgpt'] as const;

export type TargetAiProfile = (typeof TARGET_AI_PROFILES)[number];

export const OUTPUT_LANGUAGES = ['vi', 'en'] as const;

export type OutputLanguage = (typeof OUTPUT_LANGUAGES)[number];

export const TONE_PRESETS = ['professional', 'friendly', 'concise', 'creative'] as const;

export type TonePreset = (typeof TONE_PRESETS)[number];

export const APPROVAL_MODES = ['every_step', 'marked_only', 'none'] as const;

export type ApprovalMode = (typeof APPROVAL_MODES)[number];

export const OUTPUT_FORMATS = ['markdown', 'table', 'checklist', 'report', 'custom'] as const;

export type OutputFormat = (typeof OUTPUT_FORMATS)[number];
