import { describe, expect, it } from 'vitest';
import {
  SkillProjectSchema,
  createDefaultSettings,
  getAvailableInputChips,
  parseSkillProject,
  type SkillGraph,
} from '../src/index.js';

describe('schema and Smart Chips', () => {
  it('creates default settings with all 5 guardrail layers enabled sensibly', () => {
    const settings = createDefaultSettings();
    expect(settings.outputLanguage).toBe('vi');
    expect(settings.markupStyle).toBe('hybrid_xml');
    expect(settings.targetAi).toBe('universal');
    expect(settings.tone).toBe('friendly');
    expect(settings.strictHandshake).toBe(true);
    expect(settings.approvalMode).toBe('marked_only');
    expect(settings.outputFormat).toBe('markdown');
    expect(settings.includeMetadataHeader).toBe(true);
    expect(settings.includeQuickStartGuide).toBe(true);
    expect(settings.version).toBe('1.0');
  });

  it('parses a valid SkillProject and preserves schemaVersion 1', () => {
    const project = parseSkillProject({
      id: 'proj-1',
      title: 'Test Skill',
      graph: {
        nodes: [
          {
            id: 's',
            type: 'start',
            position: { x: 0, z: 0 },
            title: 'Start',
            data: { skillName: 'Test', persona: 'Helper', context: 'Testing' },
          },
          {
            id: 'e',
            type: 'end',
            position: { x: 4, z: 0 },
            title: 'End',
            data: { finalInstruction: 'Done' },
          },
        ],
        edges: [{ id: 'e1', source: 's', target: 'e' }],
      },
      settings: {},
      createdAt: '2026-12-27T00:00:00.000Z',
      updatedAt: '2026-12-27T00:00:00.000Z',
    });

    expect(project.schemaVersion).toBe(1);
    expect(project.settings.markupStyle).toBe('hybrid_xml');
    expect(() => SkillProjectSchema.parse({ ...project, schemaVersion: 99 })).toThrow();
  });

  it('allows draft empty loop fields during Zod parse so validator can emit soft errors', () => {
    const parsed = parseSkillProject({
      id: 'draft-loop',
      title: 'Draft Loop',
      graph: {
        nodes: [
          {
            id: 'l1',
            type: 'loop',
            position: { x: 0, z: 0 },
            title: 'Empty Loop',
            data: { steps: [], breakCondition: '', maxIterations: 3 },
          },
        ],
        edges: [],
      },
      settings: {},
      createdAt: '2026-12-27T00:00:00.000Z',
      updatedAt: '2026-12-27T00:00:00.000Z',
    });

    expect(parsed.graph.nodes).toHaveLength(1);
  });

  it('extracts deduplicated Smart Chips from ancestors and prior sub-steps inside a loop', () => {
    const graph: SkillGraph = {
      nodes: [
        {
          id: 'start',
          type: 'start',
          position: { x: 0, z: 0 },
          title: 'Start',
          data: {
            skillName: 'Demo',
            persona: 'Coach',
            context: 'Ctx',
            initialInputs: ['Platform', 'Topic'],
          },
        },
        {
          id: 'ask1',
          type: 'ask_input',
          position: { x: 2, z: 0 },
          title: 'Brief',
          data: {
            question: 'Tell me details',
            inputFields: [
              { id: 'f1', label: 'topic', required: true }, // duplicate case-insensitive
              { id: 'f2', label: 'Audience', required: true },
            ],
          },
        },
        {
          id: 'loop1',
          type: 'loop',
          position: { x: 4, z: 0 },
          title: 'Refine',
          data: {
            maxIterations: 3,
            breakCondition: 'OK',
            steps: [
              {
                id: 'sub1',
                type: 'ask_input',
                title: 'Feedback',
                question: 'Notes?',
                inputFields: [{ id: 'f3', label: 'Feedback', required: true }],
              },
              {
                id: 'sub2',
                type: 'ai_action',
                title: 'Revise',
                instruction: 'Revise now',
              },
              {
                id: 'sub3',
                type: 'ask_input',
                title: 'Later Ask',
                question: 'Should not appear in sub2',
                inputFields: [{ id: 'f4', label: 'FutureInput', required: false }],
              },
            ],
          },
        },
        {
          id: 'end',
          type: 'end',
          position: { x: 8, z: 0 },
          title: 'End',
          data: { finalInstruction: 'Wrap up', selfCheckItems: [] },
        },
      ],
      edges: [
        { id: 'e1', source: 'start', target: 'ask1' },
        { id: 'e2', source: 'ask1', target: 'loop1' },
        { id: 'e3', source: 'loop1', target: 'end' },
      ],
    };

    const chipsForLoopRevise = getAvailableInputChips(graph, 'loop1', 'sub2');
    expect(chipsForLoopRevise.map((c) => c.token)).toEqual([
      '[Platform]',
      '[Topic]',
      '[Audience]',
      '[Feedback]',
    ]);
    expect(chipsForLoopRevise.some((c) => c.label === 'FutureInput')).toBe(false);

    const chipsForEnd = getAvailableInputChips(graph, 'end');
    expect(chipsForEnd.map((c) => c.label)).toContain('FutureInput');
  });
});
