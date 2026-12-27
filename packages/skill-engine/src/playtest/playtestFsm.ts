import type { CoreNodeType } from '../schema/constants.js';
import type { LoopNode, SkillNode } from '../schema/graph.schema.js';
import type { SkillProject } from '../schema/project.schema.js';
import { validateSkillGraph, type ValidationIssue } from '../validator/validateGraph.js';

export type MascotMood = 'happy' | 'thinking' | 'question' | 'warning' | 'celebrate';

export type PlaytestStatus =
  'ready' | 'running' | 'waiting_branch' | 'waiting_loop_decision' | 'completed' | 'invalid';

export type PlaytestAction =
  | { type: 'NEXT' }
  | { type: 'CHOOSE_BRANCH'; branchId: string }
  | { type: 'LOOP_CONTINUE' }
  | { type: 'LOOP_BREAK' }
  | { type: 'RESET' };

export interface PlaytestBranchOption {
  branchId: string;
  label: string;
  conditionText: string;
  isDefault: boolean;
  targetNodeId: string;
}

export interface PlaytestLoopState {
  loopNodeId: string;
  iteration: number;
  maxIterations: number;
  subStepIndex: number;
  breakCondition: string;
}

export interface PlaytestLogEntry {
  stepIndex: number;
  nodeId: string;
  subStepId?: string;
  nodeType: CoreNodeType;
  title: string;
  mood: MascotMood;
  detail: string;
  loopIteration?: number;
  maxIterations?: number;
  requiresApproval?: boolean;
}

export interface PlaytestState {
  status: PlaytestStatus;
  currentNodeId: string | null;
  currentSubStepId: string | null;
  loopState: PlaytestLoopState | null;
  visitedNodeIds: string[];
  history: PlaytestLogEntry[];
  availableBranches: PlaytestBranchOption[];
  requiresApprovalAtCurrentStep: boolean;
  mascotMood: MascotMood;
  validationErrors: ValidationIssue[];
}

function getMoodForNode(nodeType: CoreNodeType): MascotMood {
  switch (nodeType) {
    case 'start':
      return 'happy';
    case 'ask_input':
      return 'question';
    case 'ai_action':
      return 'thinking';
    case 'condition':
      return 'question';
    case 'loop':
      return 'thinking';
    case 'end':
      return 'celebrate';
  }
}

function computeApprovalFlag(
  project: SkillProject,
  node: SkillNode,
  subStepIndex?: number,
): boolean {
  const mode = project.settings.approvalMode;
  if (node.type === 'ai_action') {
    if (mode === 'every_step') return true;
    if (mode === 'none') return false;
    return node.data.requireApproval;
  }
  if (node.type === 'loop' && subStepIndex !== undefined) {
    const subStep = node.data.steps[subStepIndex];
    if (subStep?.type === 'ai_action') {
      if (mode === 'every_step') return true;
      if (mode === 'none') return false;
      return Boolean(subStep.requireApproval);
    }
  }
  return false;
}

function getNextNodeId(project: SkillProject, nodeId: string, handle?: string): string | undefined {
  const edge = project.graph.edges.find(
    (e) => e.source === nodeId && (handle === undefined ? true : e.sourceHandle === handle),
  );
  return edge?.target;
}

function enterNode(
  project: SkillProject,
  prevState: PlaytestState,
  nodeId: string,
  extraLog?: PlaytestLogEntry,
): PlaytestState {
  const node = project.graph.nodes.find((n) => n.id === nodeId);
  const baseHistory = extraLog ? [...prevState.history, extraLog] : [...prevState.history];

  if (!node) {
    return {
      ...prevState,
      status: 'invalid',
      mascotMood: 'warning',
      history: baseHistory,
    };
  }

  const visitedNodeIds = prevState.visitedNodeIds.includes(node.id)
    ? prevState.visitedNodeIds
    : [...prevState.visitedNodeIds, node.id];

  if (node.type === 'end') {
    const entry: PlaytestLogEntry = {
      stepIndex: baseHistory.length,
      nodeId: node.id,
      nodeType: 'end',
      title: node.title,
      mood: 'celebrate',
      detail: node.data.finalInstruction,
    };
    return {
      ...prevState,
      status: 'completed',
      currentNodeId: node.id,
      currentSubStepId: null,
      loopState: null,
      visitedNodeIds,
      history: [...baseHistory, entry],
      availableBranches: [],
      requiresApprovalAtCurrentStep: false,
      mascotMood: 'celebrate',
    };
  }

  if (node.type === 'condition') {
    const availableBranches: PlaytestBranchOption[] = [];
    for (const branch of node.data.branches) {
      const targetNodeId = getNextNodeId(project, node.id, branch.id);
      if (targetNodeId) {
        availableBranches.push({
          branchId: branch.id,
          label: branch.label,
          conditionText: branch.conditionText,
          isDefault: branch.isDefault,
          targetNodeId,
        });
      }
    }
    const entry: PlaytestLogEntry = {
      stepIndex: baseHistory.length,
      nodeId: node.id,
      nodeType: 'condition',
      title: node.title,
      mood: 'question',
      detail: node.data.description,
    };
    return {
      ...prevState,
      status: 'waiting_branch',
      currentNodeId: node.id,
      currentSubStepId: null,
      loopState: null,
      visitedNodeIds,
      history: [...baseHistory, entry],
      availableBranches,
      requiresApprovalAtCurrentStep: false,
      mascotMood: 'question',
    };
  }

  if (node.type === 'loop') {
    const firstSub = node.data.steps[0];
    if (!firstSub) {
      const nextId = getNextNodeId(project, node.id);
      if (nextId)
        return enterNode(project, { ...prevState, visitedNodeIds, history: baseHistory }, nextId);
      return {
        ...prevState,
        status: 'invalid',
        mascotMood: 'warning',
        history: baseHistory,
      };
    }

    const requiresApproval = computeApprovalFlag(project, node, 0);
    const mood = getMoodForNode(firstSub.type);
    const entry: PlaytestLogEntry = {
      stepIndex: baseHistory.length,
      nodeId: node.id,
      subStepId: firstSub.id,
      nodeType: 'loop',
      title: `${node.title} → ${firstSub.title}`,
      mood,
      detail: firstSub.type === 'ask_input' ? firstSub.question : firstSub.instruction,
      loopIteration: 1,
      maxIterations: node.data.maxIterations,
      requiresApproval,
    };

    return {
      ...prevState,
      status: 'running',
      currentNodeId: node.id,
      currentSubStepId: firstSub.id,
      loopState: {
        loopNodeId: node.id,
        iteration: 1,
        maxIterations: node.data.maxIterations,
        subStepIndex: 0,
        breakCondition: node.data.breakCondition,
      },
      visitedNodeIds,
      history: [...baseHistory, entry],
      availableBranches: [],
      requiresApprovalAtCurrentStep: requiresApproval,
      mascotMood: mood,
    };
  }

  const requiresApproval = computeApprovalFlag(project, node);
  const mood = getMoodForNode(node.type);
  const detail =
    node.type === 'start'
      ? node.data.greeting || node.data.persona
      : node.type === 'ask_input'
        ? node.data.question
        : node.data.instruction;

  const entry: PlaytestLogEntry = {
    stepIndex: baseHistory.length,
    nodeId: node.id,
    nodeType: node.type,
    title: node.title,
    mood,
    detail,
    requiresApproval,
  };

  return {
    ...prevState,
    status: node.type === 'start' ? 'ready' : 'running',
    currentNodeId: node.id,
    currentSubStepId: null,
    loopState: null,
    visitedNodeIds,
    history: [...baseHistory, entry],
    availableBranches: [],
    requiresApprovalAtCurrentStep: requiresApproval,
    mascotMood: mood,
  };
}

function exitLoop(
  project: SkillProject,
  state: PlaytestState,
  loopNode: LoopNode,
  reason: 'manual_break' | 'max_iterations',
): PlaytestState {
  const iteration = state.loopState?.iteration ?? loopNode.data.maxIterations;
  const max = loopNode.data.maxIterations;
  const nextId = getNextNodeId(project, loopNode.id);

  const exitEntry: PlaytestLogEntry = {
    stepIndex: state.history.length,
    nodeId: loopNode.id,
    nodeType: 'loop',
    title: loopNode.title,
    mood: reason === 'max_iterations' ? 'warning' : 'happy',
    detail:
      reason === 'max_iterations'
        ? `Auto-break: reached max iterations (${iteration}/${max})`
        : `Break condition met at iteration ${iteration}/${max}`,
    loopIteration: iteration,
    maxIterations: max,
  };

  if (!nextId) {
    return {
      ...state,
      status: 'completed',
      loopState: null,
      currentSubStepId: null,
      history: [...state.history, exitEntry],
      mascotMood: 'celebrate',
      requiresApprovalAtCurrentStep: false,
    };
  }

  return enterNode(
    project,
    { ...state, loopState: null, currentSubStepId: null },
    nextId,
    exitEntry,
  );
}

export function createPlaytestSession(project: SkillProject): PlaytestState {
  const validation = validateSkillGraph(project.graph);
  if (!validation.valid) {
    return {
      status: 'invalid',
      currentNodeId: null,
      currentSubStepId: null,
      loopState: null,
      visitedNodeIds: [],
      history: [],
      availableBranches: [],
      requiresApprovalAtCurrentStep: false,
      mascotMood: 'warning',
      validationErrors: validation.errors,
    };
  }

  const startNode = project.graph.nodes.find((n) => n.type === 'start');
  if (!startNode) {
    return {
      status: 'invalid',
      currentNodeId: null,
      currentSubStepId: null,
      loopState: null,
      visitedNodeIds: [],
      history: [],
      availableBranches: [],
      requiresApprovalAtCurrentStep: false,
      mascotMood: 'warning',
      validationErrors: validation.errors,
    };
  }

  const emptyState: PlaytestState = {
    status: 'ready',
    currentNodeId: null,
    currentSubStepId: null,
    loopState: null,
    visitedNodeIds: [],
    history: [],
    availableBranches: [],
    requiresApprovalAtCurrentStep: false,
    mascotMood: 'happy',
    validationErrors: [],
  };

  return enterNode(project, emptyState, startNode.id);
}

export function stepPlaytest(
  project: SkillProject,
  state: PlaytestState,
  action: PlaytestAction,
): PlaytestState {
  if (action.type === 'RESET') {
    return createPlaytestSession(project);
  }

  if (state.status === 'invalid' || state.status === 'completed' || !state.currentNodeId) {
    return state;
  }

  const currentNode = project.graph.nodes.find((n) => n.id === state.currentNodeId);
  if (!currentNode) {
    return state;
  }

  if (action.type === 'CHOOSE_BRANCH') {
    if (state.status !== 'waiting_branch' || currentNode.type !== 'condition') {
      return state;
    }
    const chosen = state.availableBranches.find((b) => b.branchId === action.branchId);
    if (!chosen) {
      return state;
    }
    const branchNote: PlaytestLogEntry = {
      stepIndex: state.history.length,
      nodeId: currentNode.id,
      nodeType: 'condition',
      title: `${currentNode.title}: ${chosen.label}`,
      mood: 'happy',
      detail: chosen.conditionText || chosen.label,
    };
    return enterNode(project, { ...state, availableBranches: [] }, chosen.targetNodeId, branchNote);
  }

  if (action.type === 'LOOP_BREAK') {
    if (state.status !== 'waiting_loop_decision' || currentNode.type !== 'loop') {
      return state;
    }
    return exitLoop(project, state, currentNode, 'manual_break');
  }

  if (action.type === 'LOOP_CONTINUE') {
    if (
      state.status !== 'waiting_loop_decision' ||
      currentNode.type !== 'loop' ||
      !state.loopState
    ) {
      return state;
    }
    // Hard safety cap: never allow exceeding maxIterations
    if (state.loopState.iteration >= currentNode.data.maxIterations) {
      return exitLoop(project, state, currentNode, 'max_iterations');
    }
    const nextIteration = state.loopState.iteration + 1;
    const firstSub = currentNode.data.steps[0];
    if (!firstSub) {
      return exitLoop(project, state, currentNode, 'max_iterations');
    }
    const requiresApproval = computeApprovalFlag(project, currentNode, 0);
    const mood = getMoodForNode(firstSub.type);
    const entry: PlaytestLogEntry = {
      stepIndex: state.history.length,
      nodeId: currentNode.id,
      subStepId: firstSub.id,
      nodeType: 'loop',
      title: `${currentNode.title} → ${firstSub.title}`,
      mood,
      detail: firstSub.type === 'ask_input' ? firstSub.question : firstSub.instruction,
      loopIteration: nextIteration,
      maxIterations: currentNode.data.maxIterations,
      requiresApproval,
    };
    return {
      ...state,
      status: 'running',
      currentSubStepId: firstSub.id,
      loopState: {
        ...state.loopState,
        iteration: nextIteration,
        subStepIndex: 0,
      },
      history: [...state.history, entry],
      requiresApprovalAtCurrentStep: requiresApproval,
      mascotMood: mood,
    };
  }

  // action.type === 'NEXT'
  if (state.status === 'waiting_branch' || state.status === 'waiting_loop_decision') {
    return state;
  }

  if (currentNode.type === 'loop' && state.loopState) {
    const nextSubIndex = state.loopState.subStepIndex + 1;
    const nextSub = currentNode.data.steps[nextSubIndex];
    if (nextSub) {
      const requiresApproval = computeApprovalFlag(project, currentNode, nextSubIndex);
      const mood = getMoodForNode(nextSub.type);
      const entry: PlaytestLogEntry = {
        stepIndex: state.history.length,
        nodeId: currentNode.id,
        subStepId: nextSub.id,
        nodeType: 'loop',
        title: `${currentNode.title} → ${nextSub.title}`,
        mood,
        detail: nextSub.type === 'ask_input' ? nextSub.question : nextSub.instruction,
        loopIteration: state.loopState.iteration,
        maxIterations: currentNode.data.maxIterations,
        requiresApproval,
      };
      return {
        ...state,
        status: 'running',
        currentSubStepId: nextSub.id,
        loopState: {
          ...state.loopState,
          subStepIndex: nextSubIndex,
        },
        history: [...state.history, entry],
        requiresApprovalAtCurrentStep: requiresApproval,
        mascotMood: mood,
      };
    }

    // Reached end of current loop iteration
    if (state.loopState.iteration >= currentNode.data.maxIterations) {
      return exitLoop(project, state, currentNode, 'max_iterations');
    }

    return {
      ...state,
      status: 'waiting_loop_decision',
      mascotMood: 'question',
      requiresApprovalAtCurrentStep: false,
    };
  }

  const nextNodeId = getNextNodeId(project, currentNode.id);
  if (!nextNodeId) {
    return {
      ...state,
      status: 'invalid',
      mascotMood: 'warning',
    };
  }

  return enterNode(project, state, nextNodeId);
}
