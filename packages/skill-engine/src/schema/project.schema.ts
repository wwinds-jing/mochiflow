import { z } from 'zod';
import { ENGINE_SCHEMA_VERSION } from './constants.js';
import { SkillGraphSchema } from './graph.schema.js';
import { SkillSettingsSchema } from './settings.schema.js';

export const SkillProjectSchema = z.object({
  id: z.string().min(1),
  schemaVersion: z.literal(ENGINE_SCHEMA_VERSION).default(ENGINE_SCHEMA_VERSION),
  title: z.string().min(1),
  description: z.string().optional(),
  graph: SkillGraphSchema,
  settings: SkillSettingsSchema,
  templateId: z.string().optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export type SkillProject = z.infer<typeof SkillProjectSchema>;

export function parseSkillProject(raw: unknown): SkillProject {
  return SkillProjectSchema.parse(raw);
}
