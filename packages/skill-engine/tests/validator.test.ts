import { describe, expect, it } from 'vitest';
import { validateSkillGraph, type SkillGraph } from '../src/index.js';

function makeValidBaseGraph(): SkillGraph {
  return {
    nodes: [
      {
        id: 'start',
        type: 'start',
        position: { x: 0, z: 0 },
        title: 'Start',
        data: { skillName: 'Demo', persona: 'Coach', context: 'Ctx', initialInputs: [] },
      },
      {
        id: 'ask',
        type: 'ask_input',
        position: { x: 2, z: 0 },
        title: 'Ask',
        data: { question: 'What topic?', inputFields: [] },
      },
      {
        id: 'cond',
        type: 'condition',
        position: { x: 4, z: 0 },
        title: 'Branch',
        data: {
          description: 'Short or long?',
          branches: [
            { id: 'b1', label: 'Short', conditionText: 'Under 100 words', isDefault: false },
            { id: 'b2', label: 'Long', conditionText: '', isDefault: true },
          ],
        },
      },
      {
        id: 'act1',
        type: 'ai_action',
        position: { x: 6, z: -2 },
        title: 'Short Action',
        data: { instruction: 'Write short', requireApproval: false },
      },
      {
        id: 'loop1',
        type: 'loop',
        position: { x: 6, z: 2 },
        title: 'Polish Loop',
        data: {
          maxIterations: 3,
          breakCondition: 'User says OK',
          steps: [{ id: 's1', type: 'ai_action', title: 'Polish', instruction: 'Improve text' }],
        },
      },
      {
        id: 'end',
        type: 'end',
        position: { x: 10, z: 0 },
        title: 'End',
        data: { finalInstruction: 'Output result', selfCheckItems: [] },
      },
    ],
    edges: [
      { id: 'e1', source: 'start', target: 'ask' },
      { id: 'e2', source: 'ask', target: 'cond' },
      { id: 'e3', source: 'cond', sourceHandle: 'b1', target: 'act1' },
      { id: 'e4', source: 'cond', sourceHandle: 'b2', target: 'loop1' },
      { id: 'e5', source: 'act1', target: 'end' },
      { id: 'e6', source: 'loop1', target: 'end' },
    ],
  };
}

describe('validateSkillGraph', () => {
  it('passes a valid DAG with convergent condition branches and a loop container', () => {
    const result = validateSkillGraph(makeValidBaseGraph());
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.warnings).toHaveLength(0);
  });

  it('detects missing start, multiple starts, and missing end', () => {
    const noStart = validateSkillGraph({
      nodes: [
        {
          id: 'e',
          type: 'end',
          position: { x: 0, z: 0 },
          title: 'End',
          data: { finalInstruction: 'x', selfCheckItems: [] },
        },
      ],
      edges: [],
    });
    expect(noStart.errors.map((e) => e.code)).toContain('MISSING_START');

    const multiStartNoEnd = validateSkillGraph({
      nodes: [
        {
          id: 's1',
          type: 'start',
          position: { x: 0, z: 0 },
          title: 'S1',
          data: { skillName: 'a', persona: 'p', context: 'c', initialInputs: [] },
        },
        {
          id: 's2',
          type: 'start',
          position: { x: 2, z: 0 },
          title: 'S2',
          data: { skillName: 'b', persona: 'p', context: 'c', initialInputs: [] },
        },
      ],
      edges: [],
    });
    expect(multiStartNoEnd.errors.map((e) => e.code)).toContain('MULTIPLE_STARTS');
    expect(multiStartNoEnd.errors.map((e) => e.code)).toContain('MISSING_END');
  });

  it('detects invalid edge endpoints, duplicates, start incoming, end outgoing, and cycles', () => {
    const graph: SkillGraph = {
      nodes: [
        {
          id: 'start',
          type: 'start',
          position: { x: 0, z: 0 },
          title: 'Start',
          data: { skillName: 'a', persona: '', context: 'c', initialInputs: [] },
        },
        {
          id: 'a',
          type: 'ai_action',
          position: { x: 2, z: 0 },
          title: 'A',
          data: { instruction: 'do A', requireApproval: false },
        },
        {
          id: 'b',
          type: 'ai_action',
          position: { x: 4, z: 0 },
          title: 'B',
          data: { instruction: 'do B', requireApproval: false },
        },
        {
          id: 'end',
          type: 'end',
          position: { x: 6, z: 0 },
          title: 'End',
          data: { finalInstruction: 'done', selfCheckItems: [] },
        },
      ],
      edges: [
        { id: 'e1', source: 'start', target: 'a' },
        { id: 'e1-dup', source: 'start', target: 'a' },
        { id: 'e-self', source: 'a', target: 'a' },
        { id: 'e-missing', source: 'a', target: 'ghost' },
        { id: 'e-cycle1', source: 'a', target: 'b' },
        { id: 'e-cycle2', source: 'b', target: 'a' },
        { id: 'e-to-start', source: 'b', target: 'start' },
        { id: 'e-from-end', source: 'end', target: 'b' },
      ],
    };

    const res = validateSkillGraph(graph);
    const codes = res.errors.map((e) => e.code);
    expect(codes).toContain('DUPLICATE_EDGE');
    expect(codes).toContain('EDGE_INVALID_ENDPOINT');
    expect(codes).toContain('GRAPH_CYCLE_DETECTED');
    expect(codes).toContain('START_HAS_INCOMING');
    expect(codes).toContain('END_HAS_OUTGOING');
    expect(res.warnings.map((w) => w.code)).toContain('EMPTY_START_ROLE');
  });

  it('detects unreachable nodes and dead-end nodes', () => {
    const graph: SkillGraph = {
      nodes: [
        {
          id: 'start',
          type: 'start',
          position: { x: 0, z: 0 },
          title: 'Start',
          data: { skillName: 'a', persona: 'p', context: 'c', initialInputs: [] },
        },
        {
          id: 'dead',
          type: 'ai_action',
          position: { x: 2, z: 0 },
          title: 'Dead',
          data: { instruction: 'stuck', requireApproval: false },
        },
        {
          id: 'orphan',
          type: 'ask_input',
          position: { x: 2, z: 3 },
          title: 'Orphan',
          data: { question: 'Hello?', inputFields: [] },
        },
        {
          id: 'end',
          type: 'end',
          position: { x: 6, z: 0 },
          title: 'End',
          data: { finalInstruction: 'done', selfCheckItems: [] },
        },
      ],
      edges: [
        { id: 'e1', source: 'start', target: 'dead' },
        { id: 'e2', source: 'orphan', target: 'end' },
      ],
    };

    const codes = validateSkillGraph(graph).errors.map((e) => e.code);
    expect(codes).toContain('DEAD_END_NODE');
    expect(codes).toContain('UNREACHABLE_NODE');
  });

  it('validates condition branch count, empty conditions, and unconnected branches', () => {
    const fewBranches: SkillGraph = {
      nodes: [
        {
          id: 'start',
          type: 'start',
          position: { x: 0, z: 0 },
          title: 'Start',
          data: { skillName: 'a', persona: 'p', context: 'c', initialInputs: [] },
        },
        {
          id: 'c1',
          type: 'condition',
          position: { x: 2, z: 0 },
          title: 'C1',
          data: {
            description: 'check',
            branches: [{ id: 'b1', label: 'Only', conditionText: '', isDefault: false }],
          },
        },
        {
          id: 'end',
          type: 'end',
          position: { x: 4, z: 0 },
          title: 'End',
          data: { finalInstruction: 'done', selfCheckItems: [] },
        },
      ],
      edges: [{ id: 'e1', source: 'start', target: 'c1' }],
    };

    const codes1 = validateSkillGraph(fewBranches).errors.map((e) => e.code);
    expect(codes1).toContain('CONDITION_TOO_FEW_BRANCHES');
    expect(codes1).toContain('CONDITION_EMPTY_BRANCH_CONDITION');
    expect(codes1).toContain('CONDITION_UNCONNECTED_BRANCH');

    const tooMany: SkillGraph = {
      ...fewBranches,
      nodes: [
        fewBranches.nodes[0]!,
        {
          id: 'c1',
          type: 'condition',
          position: { x: 2, z: 0 },
          title: 'C1',
          data: {
            description: 'check',
            branches: [1, 2, 3, 4, 5, 6].map((n) => ({
              id: `b${n}`,
              label: `B${n}`,
              conditionText: `cond ${n}`,
              isDefault: false,
            })),
          },
        },
        fewBranches.nodes[2]!,
      ],
      edges: [
        { id: 'e1', source: 'start', target: 'c1' },
        ...[1, 2, 3, 4, 5, 6].map((n) => ({
          id: `eb${n}`,
          source: 'c1',
          sourceHandle: `b${n}`,
          target: 'end',
        })),
      ],
    };

    expect(validateSkillGraph(tooMany).errors.map((e) => e.code)).toContain(
      'CONDITION_TOO_MANY_BRANCHES',
    );
  });

  it('validates loop container rules and empty step contents (including sub-steps)', () => {
    const graph: SkillGraph = {
      nodes: [
        {
          id: 'start',
          type: 'start',
          position: { x: 0, z: 0 },
          title: 'Start',
          data: { skillName: 'a', persona: 'p', context: 'c', initialInputs: [] },
        },
        {
          id: 'ask-empty',
          type: 'ask_input',
          position: { x: 2, z: 0 },
          title: 'Empty Ask',
          data: { question: '   ', inputFields: [] },
        },
        {
          id: 'act-empty',
          type: 'ai_action',
          position: { x: 4, z: 0 },
          title: 'Empty Act',
          data: { instruction: '', requireApproval: false },
        },
        {
          id: 'loop-empty',
          type: 'loop',
          position: { x: 6, z: 0 },
          title: 'Bad Loop',
          data: { steps: [], breakCondition: '', maxIterations: 0 },
        },
        {
          id: 'loop-bad-sub',
          type: 'loop',
          position: { x: 8, z: 0 },
          title: 'Bad Substep Loop',
          data: {
            maxIterations: 11,
            breakCondition: 'ok',
            steps: [
              { id: 'sub-ask', type: 'ask_input', title: 'S1', question: '', inputFields: [] },
              { id: 'sub-act', type: 'ai_action', title: 'S2', instruction: '  ' },
            ],
          },
        },
        {
          id: 'end',
          type: 'end',
          position: { x: 10, z: 0 },
          title: 'End',
          data: { finalInstruction: 'done', selfCheckItems: [] },
        },
      ],
      edges: [
        { id: 'e1', source: 'start', target: 'ask-empty' },
        { id: 'e2', source: 'ask-empty', target: 'act-empty' },
        { id: 'e3', source: 'act-empty', target: 'loop-empty' },
        { id: 'e4', source: 'loop-empty', target: 'loop-bad-sub' },
        { id: 'e5', source: 'loop-bad-sub', target: 'end' },
      ],
    };

    const issues = validateSkillGraph(graph).errors;
    const codes = issues.map((e) => e.code);
    expect(codes).toContain('EMPTY_ASK_QUESTION');
    expect(codes).toContain('EMPTY_ACTION_INSTRUCTION');
    expect(codes).toContain('LOOP_EMPTY_STEPS');
    expect(codes).toContain('LOOP_MISSING_BREAK_CONDITION');
    expect(codes).toContain('LOOP_INVALID_MAX_ITERATIONS');
    expect(issues.some((i) => i.subStepId === 'sub-ask')).toBe(true);
    expect(issues.some((i) => i.subStepId === 'sub-act')).toBe(true);
  });
});
