import { beforeEach, describe, expect, it } from 'vitest';
import { CORE_NODE_TYPES } from '@mochiflow/skill-engine';
import { clearMemoryStorageForTests } from '../src/storage/projectStorage.js';
import { useStudioStore } from '../src/store/useStudioStore.js';

describe('useStudioStore', () => {
  beforeEach(() => {
    clearMemoryStorageForTests();
    useStudioStore.getState().loadTemplate('social-content-studio', 'vi');
    useStudioStore.getState().setUiLang('vi');
  });

  it('loads starter template valid with zero errors and keeps uiLang independent from outputLanguage', () => {
    const store = useStudioStore.getState();
    expect(store.validation.valid).toBe(true);
    expect(store.activeProject.settings.outputLanguage).toBe('vi');

    store.setUiLang('en');
    expect(useStudioStore.getState().uiLang).toBe('en');
    expect(useStudioStore.getState().activeProject.settings.outputLanguage).toBe('vi');

    store.updateSettings({ outputLanguage: 'en', markupStyle: 'pure_markdown' });
    expect(useStudioStore.getState().activeProject.settings.outputLanguage).toBe('en');
    expect(useStudioStore.getState().activeProject.settings.markupStyle).toBe('pure_markdown');
  });

  it('supports adding core nodes, preventing duplicate start, and connecting/deleting edges', () => {
    const store = useStudioStore.getState();
    // Duplicate start is ignored
    expect(store.addNode('start')).toBeNull();

    for (const t of CORE_NODE_TYPES) {
      if (t === 'start') continue;
      const newId = useStudioStore.getState().addNode(t);
      expect(newId).toBeTruthy();
    }

    const askNode = useStudioStore
      .getState()
      .activeProject.graph.nodes.find((n) => n.type === 'ask_input');
    const endNode = useStudioStore
      .getState()
      .activeProject.graph.nodes.find((n) => n.type === 'end');
    if (!askNode || !endNode) throw new Error('Expected ask_input and end nodes');

    useStudioStore.getState().connectNodes(askNode.id, endNode.id);
    const createdEdge = useStudioStore
      .getState()
      .activeProject.graph.edges.find((e) => e.source === askNode.id && e.target === endNode.id);
    expect(createdEdge).toBeTruthy();

    if (createdEdge) {
      useStudioStore.getState().deleteEdge(createdEdge.id);
      expect(
        useStudioStore.getState().activeProject.graph.edges.some((e) => e.id === createdEdge.id),
      ).toBe(false);
    }
  });

  it('records one clean Undo step per drag sequence and supports Redo', () => {
    const startNode = useStudioStore
      .getState()
      .activeProject.graph.nodes.find((n) => n.id === 'start');
    if (!startNode) throw new Error('Expected start node');
    const originalX = startNode.position.x;

    const initialPastLen = useStudioStore.getState().past.length;
    useStudioStore.getState().moveNode('start', { x: -5.2, z: 0 }, false);
    useStudioStore.getState().moveNode('start', { x: -4.1, z: 1.2 }, false);
    useStudioStore.getState().moveNode('start', { x: -2.9, z: 1.4 }, true);

    expect(useStudioStore.getState().past.length).toBe(initialPastLen + 1);
    const moved = useStudioStore.getState().activeProject.graph.nodes.find((n) => n.id === 'start');
    expect(moved?.position).toEqual({ x: -3, z: 1.5 });

    useStudioStore.getState().undo();
    const reverted = useStudioStore
      .getState()
      .activeProject.graph.nodes.find((n) => n.id === 'start');
    expect(reverted?.position.x).toBe(originalX);

    useStudioStore.getState().redo();
    const redone = useStudioStore
      .getState()
      .activeProject.graph.nodes.find((n) => n.id === 'start');
    expect(redone?.position).toEqual({ x: -3, z: 1.5 });
  });

  it('manages loop sub-steps and condition branches while updating validator realtime', () => {
    const loopId = 'refine-loop';
    useStudioStore.getState().addLoopSubStep(loopId, 'ai_action');
    let loopNode = useStudioStore.getState().activeProject.graph.nodes.find((n) => n.id === loopId);
    if (!loopNode || loopNode.type !== 'loop') throw new Error('Expected loop node');
    expect(loopNode.data.steps).toHaveLength(3);

    const thirdSubId = loopNode.data.steps[2]!.id;
    useStudioStore.getState().moveLoopSubStep(loopId, thirdSubId, 'up');
    loopNode = useStudioStore.getState().activeProject.graph.nodes.find((n) => n.id === loopId);
    if (!loopNode || loopNode.type !== 'loop') throw new Error('Expected loop node');
    expect(loopNode.data.steps[1]?.id).toBe(thirdSubId);

    useStudioStore.getState().deleteLoopSubStep(loopId, thirdSubId);
    loopNode = useStudioStore.getState().activeProject.graph.nodes.find((n) => n.id === loopId);
    if (!loopNode || loopNode.type !== 'loop') throw new Error('Expected loop node');
    expect(loopNode.data.steps).toHaveLength(2);

    // Condition branch add/delete
    useStudioStore.getState().loadTemplate('meeting-notes-action-plan', 'vi');
    useStudioStore.getState().addConditionBranch('cond-type');
    const condNode = useStudioStore
      .getState()
      .activeProject.graph.nodes.find((n) => n.id === 'cond-type');
    if (!condNode || condNode.type !== 'condition') throw new Error('Expected condition node');
    expect(condNode.data.branches).toHaveLength(3);
    // Unconnected new branch triggers realtime validation error
    expect(useStudioStore.getState().validation.valid).toBe(false);

    const addedBranchId = condNode.data.branches[2]!.id;
    useStudioStore.getState().deleteConditionBranch('cond-type', addedBranchId);
    expect(useStudioStore.getState().validation.valid).toBe(true);
  });

  it('runs playtest to completion, unlocks badges on generate, and marks onboarding seen', () => {
    useStudioStore.setState({
      unlockedBadges: [],
      recentBadgeToast: null,
      onboardingSeen: false,
      onboardingOpen: true,
    });
    useStudioStore.getState().loadTemplate('social-content-studio', 'en');
    useStudioStore.getState().setUiLang('vi');

    useStudioStore.getState().startPlaytest();
    expect(useStudioStore.getState().playtest?.status).toBe('ready');

    let guard = 0;
    while (
      useStudioStore.getState().playtest &&
      useStudioStore.getState().playtest?.status !== 'completed' &&
      guard < 25
    ) {
      guard++;
      const status = useStudioStore.getState().playtest?.status;
      if (status === 'waiting_loop_decision') {
        useStudioStore.getState().dispatchPlaytest({ type: 'LOOP_BREAK' });
      } else {
        useStudioStore.getState().dispatchPlaytest({ type: 'NEXT' });
      }
    }

    expect(useStudioStore.getState().playtest?.status).toBe('completed');
    expect(useStudioStore.getState().unlockedBadges).toContain('playtest_explorer');

    useStudioStore.getState().finishGenerateFlow();
    expect(useStudioStore.getState().handoffOpen).toBe(true);
    expect(useStudioStore.getState().unlockedBadges).toContain('first_scroll');
    expect(useStudioStore.getState().unlockedBadges).toContain('loop_tamer');
    expect(useStudioStore.getState().unlockedBadges).toContain('polyglot_crafter');

    useStudioStore.getState().closeHandoff();
    expect(useStudioStore.getState().handoffOpen).toBe(false);

    useStudioStore.getState().markOnboardingSeen();
    expect(useStudioStore.getState().onboardingSeen).toBe(true);
    expect(useStudioStore.getState().onboardingOpen).toBe(false);
  });
});
