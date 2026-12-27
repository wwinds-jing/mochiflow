import { z } from 'zod';
import { OUTPUT_FORMATS } from './constants.js';

export const PositionSchema = z.object({
  x: z.number(),
  z: z.number(),
});

export type Position = z.infer<typeof PositionSchema>;

export const InputFieldSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  placeholder: z.string().optional(),
  required: z.boolean().default(true),
});

export type InputField = z.infer<typeof InputFieldSchema>;

export const ConditionBranchSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  conditionText: z.string().default(''),
  isDefault: z.boolean().default(false),
});

export type ConditionBranch = z.infer<typeof ConditionBranchSchema>;

export const LoopAskInputStepSchema = z.object({
  id: z.string().min(1),
  type: z.literal('ask_input'),
  title: z.string(),
  question: z.string(),
  inputFields: z.array(InputFieldSchema).default([]),
  example: z.string().optional(),
  missingInputStrategy: z.string().optional(),
});

export type LoopAskInputStep = z.infer<typeof LoopAskInputStepSchema>;

export const LoopAiActionStepSchema = z.object({
  id: z.string().min(1),
  type: z.literal('ai_action'),
  title: z.string(),
  instruction: z.string(),
  qualityCriteria: z.string().optional(),
  expectedOutput: z.string().optional(),
  requireApproval: z.boolean().optional(),
});

export type LoopAiActionStep = z.infer<typeof LoopAiActionStepSchema>;

export const LoopSubStepSchema = z.discriminatedUnion('type', [
  LoopAskInputStepSchema,
  LoopAiActionStepSchema,
]);

export type LoopSubStep = z.infer<typeof LoopSubStepSchema>;

const BaseNodeFields = {
  id: z.string().min(1),
  position: PositionSchema,
  title: z.string(),
};

export const StartNodeSchema = z.object({
  ...BaseNodeFields,
  type: z.literal('start'),
  data: z.object({
    skillName: z.string(),
    persona: z.string(),
    context: z.string(),
    greeting: z.string().optional(),
    initialInputs: z.array(z.string()).default([]),
  }),
});

export type StartNode = z.infer<typeof StartNodeSchema>;

export const AskInputNodeSchema = z.object({
  ...BaseNodeFields,
  type: z.literal('ask_input'),
  data: z.object({
    question: z.string(),
    inputFields: z.array(InputFieldSchema).default([]),
    example: z.string().optional(),
    missingInputStrategy: z.string().optional(),
  }),
});

export type AskInputNode = z.infer<typeof AskInputNodeSchema>;

export const AiActionNodeSchema = z.object({
  ...BaseNodeFields,
  type: z.literal('ai_action'),
  data: z.object({
    instruction: z.string(),
    qualityCriteria: z.string().optional(),
    expectedOutput: z.string().optional(),
    requireApproval: z.boolean().default(false),
  }),
});

export type AiActionNode = z.infer<typeof AiActionNodeSchema>;

export const ConditionNodeSchema = z.object({
  ...BaseNodeFields,
  type: z.literal('condition'),
  data: z.object({
    description: z.string(),
    branches: z.array(ConditionBranchSchema),
  }),
});

export type ConditionNode = z.infer<typeof ConditionNodeSchema>;

export const LoopNodeSchema = z.object({
  ...BaseNodeFields,
  type: z.literal('loop'),
  data: z.object({
    steps: z.array(LoopSubStepSchema),
    breakCondition: z.string(),
    maxIterations: z.number(),
    onMaxIterationsAction: z.string().optional(),
  }),
});

export type LoopNode = z.infer<typeof LoopNodeSchema>;

export const EndNodeSchema = z.object({
  ...BaseNodeFields,
  type: z.literal('end'),
  data: z.object({
    outputFormatOverride: z.enum(OUTPUT_FORMATS).optional(),
    finalInstruction: z.string(),
    selfCheckItems: z.array(z.string()).default([]),
    closingMessage: z.string().optional(),
  }),
});

export type EndNode = z.infer<typeof EndNodeSchema>;

export const SkillNodeSchema = z.discriminatedUnion('type', [
  StartNodeSchema,
  AskInputNodeSchema,
  AiActionNodeSchema,
  ConditionNodeSchema,
  LoopNodeSchema,
  EndNodeSchema,
]);

export type SkillNode = z.infer<typeof SkillNodeSchema>;

export const SkillEdgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  sourceHandle: z.string().optional(),
  label: z.string().optional(),
});

export type SkillEdge = z.infer<typeof SkillEdgeSchema>;

export const SkillGraphSchema = z.object({
  nodes: z.array(SkillNodeSchema),
  edges: z.array(SkillEdgeSchema),
});

export type SkillGraph = z.infer<typeof SkillGraphSchema>;
