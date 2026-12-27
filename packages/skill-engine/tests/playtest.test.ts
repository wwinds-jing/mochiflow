import { describe, expect, it } from 'vitest';
import {
  createDefaultSettings,
  createPlaytestSession,
  getStarterTemplateById,
  stepPlaytest,
  type SkillProject,
} from '../src/index.js';

describe('Playtest State Machine Simulator', () => {
  it('returns invalid status with warning mood for an invalid graph', () => {
    const badProject: SkillProject = {
      id: 'bad',
      schemaVersion: 1,
      title: 'Broken',
      graph: { nodes: [], edges: [] },
      settings: createDefaultSettings(),
      createdAt: '2026-12-27T00:00:00.000Z',
      updatedAt: '2026-12-27T00:00:00.000Z',
    };
    const session = createPlaytestSession(badProject);
    expect(session.status).toBe('invalid');
    expect(session.mascotMood).toBe('warning');
    expect(session.validationErrors.length).toBeGreaterThan(0);
  });

  it('walks through condition branching and convergence cleanly', () => {
    const project = getStarterTemplateById('meeting-notes-action-plan', 'en');
    if (!project) throw new Error('Expected meeting-notes-action-plan');

    let state = createPlaytestSession(project);
    expect(state.status).toBe('ready');
    expect(state.currentNodeId).toBe('start');

    state = stepPlaytest(project, state, { type: 'NEXT' }); // ask-notes
    expect(state.currentNodeId).toBe('ask-notes');

    state = stepPlaytest(project, state, { type: 'NEXT' }); // cond-type
    expect(state.status).toBe('waiting_branch');
    expect(state.availableBranches).toHaveLength(2);

    state = stepPlaytest(project, state, { type: 'CHOOSE_BRANCH', branchId: 'b-client' });
    expect(state.currentNodeId).toBe('act-client');
    expect(state.requiresApprovalAtCurrentStep).toBe(true);

    state = stepPlaytest(project, state, { type: 'NEXT' }); // end
    expect(state.status).toBe('completed');
    expect(state.mascotMood).toBe('celebrate');
  });

  it('handles loop manual continue, manual break, and reset', () => {
    const project = getStarterTemplateById('social-content-studio', 'vi');
    if (!project) throw new Error('Expected social-content-studio');

    let state = createPlaytestSession(project);
    state = stepPlaytest(project, state, { type: 'NEXT' }); // ask-brief
    state = stepPlaytest(project, state, { type: 'NEXT' }); // draft-post
    state = stepPlaytest(project, state, { type: 'NEXT' }); // refine-loop sub0 (iter 1)
    expect(state.currentNodeId).toBe('refine-loop');
    expect(state.loopState?.iteration).toBe(1);

    state = stepPlaytest(project, state, { type: 'NEXT' }); // refine-loop sub1 (iter 1)
    state = stepPlaytest(project, state, { type: 'NEXT' }); // waiting_loop_decision (1 < 3)
    expect(state.status).toBe('waiting_loop_decision');

    state = stepPlaytest(project, state, { type: 'LOOP_CONTINUE' }); // iter 2 sub0
    expect(state.status).toBe('running');
    expect(state.loopState?.iteration).toBe(2);

    state = stepPlaytest(project, state, { type: 'NEXT' }); // iter 2 sub1
    state = stepPlaytest(project, state, { type: 'NEXT' }); // waiting_loop_decision
    state = stepPlaytest(project, state, { type: 'LOOP_BREAK' }); // exit to end
    expect(state.status).toBe('completed');
    expect(state.history.some((h) => h.detail.includes('2/3'))).toBe(true);

    state = stepPlaytest(project, state, { type: 'RESET' });
    expect(state.status).toBe('ready');
    expect(state.currentNodeId).toBe('start');
    expect(state.history).toHaveLength(1);
  });

  it('auto-breaks at maxIterations and cannot infinite-loop', () => {
    const project = getStarterTemplateById('weekly-report-builder', 'en'); // maxIterations: 2, every_step approval
    if (!project) throw new Error('Expected weekly-report-builder');

    let state = createPlaytestSession(project);
    state = stepPlaytest(project, state, { type: 'NEXT' }); // ask-updates
    state = stepPlaytest(project, state, { type: 'NEXT' }); // act-draft
    expect(state.requiresApprovalAtCurrentStep).toBe(true);

    state = stepPlaytest(project, state, { type: 'NEXT' }); // loop iter 1 sub0
    state = stepPlaytest(project, state, { type: 'NEXT' }); // loop iter 1 sub1
    expect(state.requiresApprovalAtCurrentStep).toBe(true);
    state = stepPlaytest(project, state, { type: 'NEXT' }); // decision 1/2
    expect(state.status).toBe('waiting_loop_decision');

    state = stepPlaytest(project, state, { type: 'LOOP_CONTINUE' }); // iter 2 sub0
    expect(state.loopState?.iteration).toBe(2);
    state = stepPlaytest(project, state, { type: 'NEXT' }); // iter 2 sub1
    state = stepPlaytest(project, state, { type: 'NEXT' }); // auto-break -> end!

    expect(state.status).toBe('completed');
    expect(state.history.some((h) => h.detail.includes('Auto-break'))).toBe(true);
  });
});
