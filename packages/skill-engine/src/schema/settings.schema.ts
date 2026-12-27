import { z } from 'zod';
import {
  APPROVAL_MODES,
  MARKUP_STYLES,
  OUTPUT_FORMATS,
  OUTPUT_LANGUAGES,
  TARGET_AI_PROFILES,
  TONE_PRESETS,
} from './constants.js';

export const SkillSettingsSchema = z.object({
  outputLanguage: z.enum(OUTPUT_LANGUAGES).default('vi'),
  markupStyle: z.enum(MARKUP_STYLES).default('hybrid_xml'),
  targetAi: z.enum(TARGET_AI_PROFILES).default('universal'),
  tone: z.enum(TONE_PRESETS).default('friendly'),
  strictHandshake: z.boolean().default(true),
  approvalMode: z.enum(APPROVAL_MODES).default('marked_only'),
  outputFormat: z.enum(OUTPUT_FORMATS).default('markdown'),
  customOutputFormat: z.string().optional(),
  includeMetadataHeader: z.boolean().default(true),
  includeQuickStartGuide: z.boolean().default(true),
  recommendedModelHint: z.string().optional(),
  author: z.string().optional(),
  version: z.string().default('1.0'),
});

export type SkillSettings = z.infer<typeof SkillSettingsSchema>;

export function createDefaultSettings(overrides?: Partial<SkillSettings>): SkillSettings {
  return SkillSettingsSchema.parse(overrides ?? {});
}
