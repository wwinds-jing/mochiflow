import { create } from 'zustand';
import {
  ENGINE_SCHEMA_VERSION,
  createDefaultSettings,
  createPlaytestSession,
  getStarterTemplateById,
  stepPlaytest,
  validateSkillGraph,
  type ConditionBranch,
  type CoreNodeType,
  type LoopSubStep,
  type OutputLanguage,
  type PlaytestAction,
  type PlaytestState,
  type SkillGraph,
  type SkillNode,
  type SkillProject,
  type SkillSettings,
  type ValidationResult,
} from '@mochiflow/skill-engine';
import { evaluateNewBadges, type BadgeCode } from '../badges/badges.js';
import type { UiLanguage } from '../i18n/index.js';
import { snapToGrid } from '../scene3d/sceneUtils.js';
import {
  deleteProject as deleteStoredProject,
  deserializeProjectFromJson,
  listProjects,
  loadPreferences,
  savePreferences,
  saveProject as saveStoredProject,
} from '../storage/projectStorage.js';
import { playCozySfx, prefersReducedMotion } from '../utils/sfx.js';

export type ActivePanel = 'inspector' | 'settings' | 'preview' | null;

const MAX_HISTORY = 50;

let idCounter = 1;
function makeId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : `${Date.now().toString(36)}-${idCounter++}`;
  return `${prefix}-${randomPart}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function cloneGraph(graph: SkillGraph): SkillGraph {
  return JSON.parse(JSON.stringify(graph)) as SkillGraph;
}

function cloneProject(project: SkillProject): SkillProject {
  return JSON.parse(JSON.stringify(project)) as SkillProject;
}

function makeDefaultInitialProject(lang: UiLanguage = 'vi'): SkillProject {
  const tpl = getStarterTemplateById('social-content-studio', lang);
  if (tpl) {
    return {
      ...cloneProject(tpl),
      id: 'project-initial-welcome',
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
  }
  return createBlankProjectModel(lang);
}

function createBlankProjectModel(lang: UiLanguage): SkillProject {
  const ts = nowIso();
  return {
    id: makeId('proj'),
    schemaVersion: ENGINE_SCHEMA_VERSION,
    title: lang === 'vi' ? 'Quy trình AI mới' : 'New AI Workflow',
    description: '',
    createdAt: ts,
    updatedAt: ts,
    settings: createDefaultSettings({ outputLanguage: lang }),
    graph: {
      nodes: [
        {
          id: 'start',
          type: 'start',
          position: { x: -4, z: 0 },
          title: lang === 'vi' ? 'Bắt đầu & Nhập vai' : 'Start & Persona',
          data: {
            skillName: lang === 'vi' ? 'Quy trình AI mới' : 'New AI Workflow',
            persona:
              lang === 'vi'
                ? 'Trợ lý AI tận tâm, dẫn dắt rõ ràng từng bước.'
                : 'Attentive AI assistant guiding every step clearly.',
            context: '',
            initialInputs: [],
          },
        },
        {
          id: 'end',
          type: 'end',
          position: { x: 4, z: 0 },
          title: lang === 'vi' ? 'Kết thúc & Đầu ra' : 'End & Output',
          data: {
            finalInstruction:
              lang === 'vi'
                ? 'Tổng hợp kết quả rõ ràng và gửi người dùng.'
                : 'Summarize the final deliverable cleanly.',
            selfCheckItems: [],
          },
        },
      ],
      edges: [{ id: makeId('edge'), source: 'start', target: 'end' }],
    },
  };
}

function createNodeByType(
  type: CoreNodeType,
  position: { x: number; z: number },
  lang: UiLanguage,
): SkillNode {
  const id = makeId(type);
  switch (type) {
    case 'start':
      return {
        id,
        type: 'start',
        position,
        title: lang === 'vi' ? 'Bắt đầu' : 'Start',
        data: { skillName: '', persona: '', context: '', initialInputs: [] },
      };
    case 'ask_input':
      return {
        id,
        type: 'ask_input',
        position,
        title: lang === 'vi' ? 'Hỏi thông tin' : 'Ask Input',
        data: {
          question:
            lang === 'vi'
              ? 'Bạn chia sẻ giúp mình thông tin đầu vào nhé?'
              : 'Could you share the input needed for this step?',
          inputFields: [
            {
              id: makeId('field'),
              label: lang === 'vi' ? 'Thông tin chính' : 'Main Input',
              required: true,
            },
          ],
        },
      };
    case 'ai_action':
      return {
        id,
        type: 'ai_action',
        position,
        title: lang === 'vi' ? 'AI xử lý' : 'AI Action',
        data: {
          instruction:
            lang === 'vi'
              ? 'Phân tích thông tin người dùng cung cấp và thực hiện bước này.'
              : 'Analyze the provided input and complete this step.',
          requireApproval: true,
        },
      };
    case 'condition':
      return {
        id,
        type: 'condition',
        position,
        title: lang === 'vi' ? 'Điều kiện rẽ nhánh' : 'Condition',
        data: {
          description:
            lang === 'vi'
              ? 'Phân loại trường hợp để chọn hướng xử lý.'
              : 'Check which branch applies next.',
          branches: [
            {
              id: makeId('br'),
              label: lang === 'vi' ? 'Nhánh A' : 'Branch A',
              conditionText: lang === 'vi' ? 'Khi đáp ứng điều kiện A' : 'When case A applies',
              isDefault: false,
            },
            {
              id: makeId('br'),
              label: lang === 'vi' ? 'Mặc định' : 'Default',
              conditionText: lang === 'vi' ? 'Các trường hợp còn lại' : 'All other cases',
              isDefault: true,
            },
          ],
        },
      };
    case 'loop':
      return {
        id,
        type: 'loop',
        position,
        title: lang === 'vi' ? 'Vòng lặp tinh chỉnh' : 'Refinement Loop',
        data: {
          maxIterations: 3,
          breakCondition:
            lang === 'vi'
              ? 'Người dùng xác nhận "OK / chốt bản này".'
              : 'User confirms "OK / lock this version".',
          steps: [
            {
              id: makeId('sub'),
              type: 'ask_input',
              title: lang === 'vi' ? 'Nhận góp ý' : 'Collect Feedback',
              question:
                lang === 'vi'
                  ? 'Bạn muốn chỉnh chỗ nào? Nhắn "OK" nếu đã ưng ý.'
                  : 'What should we adjust? Reply "OK" when satisfied.',
              inputFields: [
                {
                  id: makeId('field'),
                  label: lang === 'vi' ? 'Góp ý' : 'Feedback',
                  required: true,
                },
              ],
            },
            {
              id: makeId('sub'),
              type: 'ai_action',
              title: lang === 'vi' ? 'Cập nhật theo góp ý' : 'Apply Feedback',
              instruction:
                lang === 'vi'
                  ? 'Chỉnh sửa kết quả theo [Góp ý] (hoặc [Feedback]).'
                  : 'Update the draft using [Feedback].',
              requireApproval: true,
            },
          ],
        },
      };
    case 'end':
      return {
        id,
        type: 'end',
        position,
        title: lang === 'vi' ? 'Kết thúc & Đầu ra' : 'End & Output',
        data: {
          finalInstruction:
            lang === 'vi'
              ? 'Tổng hợp kết quả hoàn chỉnh sạch đẹp cho người dùng.'
              : 'Present the polished final output cleanly.',
          selfCheckItems: [],
        },
      };
  }
}

let persistTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSaveProject(project: SkillProject): void {
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    void saveStoredProject(project);
  }, 150);
}

function upsertProjectInList(list: SkillProject[], project: SkillProject): SkillProject[] {
  const exists = list.some((p) => p.id === project.id);
  const updated = exists
    ? list.map((p) => (p.id === project.id ? project : p))
    : [project, ...list];
  return updated.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export interface StudioState {
  projects: SkillProject[];
  activeProject: SkillProject;
  selectedNodeId: string | null;
  selectedSubStepId: string | null;
  connectingFrom: { nodeId: string; sourceHandle?: string } | null;
  validation: ValidationResult;
  past: SkillGraph[];
  future: SkillGraph[];
  uiLang: UiLanguage;
  renderMode: '3d' | '2d';
  webglFallbackReason: string | null;
  soundEnabled: boolean;
  activePanel: ActivePanel;
  cameraFocusRequest: { nodeId: string; nonce: number } | null;
  hydrated: boolean;
  dragSnapshot: SkillGraph | null;

  // Wave 3: Gameplay, Handoff, Onboarding, Badges, Mobile
  playtest: PlaytestState | null;
  isForging: boolean;
  handoffOpen: boolean;
  templateGalleryOpen: boolean;
  badgesOpen: boolean;
  onboardingOpen: boolean;
  onboardingSeen: boolean;
  unlockedBadges: BadgeCode[];
  recentBadgeToast: BadgeCode | null;
  mobileViewMode: 'cards' | 'map';

  hydrateFromStorage: () => Promise<void>;
  selectProject: (id: string) => void;
  createBlankProject: () => void;
  loadTemplate: (templateId: string, lang: OutputLanguage) => void;
  deleteProjectById: (id: string) => void;
  importProjectJson: (rawJson: string) => { ok: true } | { ok: false; error: string };
  updateProjectMeta: (patch: { title?: string; description?: string }) => void;
  updateSettings: (patch: Partial<SkillSettings>) => void;

  selectNode: (nodeId: string | null, subStepId?: string | null) => void;
  focusNode: (nodeId: string) => void;
  requestCenterCamera: () => void;
  addNode: (type: CoreNodeType, afterNodeId?: string, sourceHandle?: string) => string | null;
  updateNode: (nodeId: string, updater: (node: SkillNode) => SkillNode) => void;
  moveNode: (nodeId: string, position: { x: number; z: number }, recordHistory?: boolean) => void;
  deleteNode: (nodeId: string) => void;

  startConnecting: (nodeId: string, sourceHandle?: string) => void;
  cancelConnecting: () => void;
  connectNodes: (sourceId: string, targetId: string, sourceHandle?: string) => void;
  deleteEdge: (edgeId: string) => void;

  addLoopSubStep: (loopNodeId: string, type: 'ask_input' | 'ai_action') => void;
  updateLoopSubStep: (loopNodeId: string, subStepId: string, patch: Partial<LoopSubStep>) => void;
  deleteLoopSubStep: (loopNodeId: string, subStepId: string) => void;
  moveLoopSubStep: (loopNodeId: string, subStepId: string, direction: 'up' | 'down') => void;

  addConditionBranch: (conditionNodeId: string) => void;
  updateConditionBranch: (
    conditionNodeId: string,
    branchId: string,
    patch: Partial<ConditionBranch>,
  ) => void;
  deleteConditionBranch: (conditionNodeId: string, branchId: string) => void;

  undo: () => void;
  redo: () => void;

  setUiLang: (lang: UiLanguage) => void;
  setRenderMode: (mode: '3d' | '2d', fallbackReason?: string | null) => void;
  toggleSound: () => void;
  setActivePanel: (panel: ActivePanel) => void;

  // Wave 3 actions
  startPlaytest: () => void;
  dispatchPlaytest: (action: PlaytestAction) => void;
  stopPlaytest: () => void;
  startGenerateFlow: () => void;
  finishGenerateFlow: () => void;
  closeHandoff: () => void;
  setTemplateGalleryOpen: (open: boolean) => void;
  setBadgesOpen: (open: boolean) => void;
  setOnboardingOpen: (open: boolean) => void;
  markOnboardingSeen: () => void;
  dismissBadgeToast: () => void;
  setMobileViewMode: (mode: 'cards' | 'map') => void;
}

const initialProject = makeDefaultInitialProject('vi');

export const useStudioStore = create<StudioState>((set, get) => {
  const applyGraphChange = (nextGraph: SkillGraph, recordHistory = true) => {
    const state = get();
    const updatedProject: SkillProject = {
      ...state.activeProject,
      graph: nextGraph,
      updatedAt: nowIso(),
    };
    const nextPast = recordHistory
      ? [...state.past.slice(-(MAX_HISTORY - 1)), cloneGraph(state.activeProject.graph)]
      : state.past;

    set({
      activeProject: updatedProject,
      projects: upsertProjectInList(state.projects, updatedProject),
      validation: validateSkillGraph(nextGraph),
      past: nextPast,
      future: recordHistory ? [] : state.future,
    });
    scheduleSaveProject(updatedProject);
  };

  return {
    projects: [initialProject],
    activeProject: initialProject,
    selectedNodeId: null,
    selectedSubStepId: null,
    connectingFrom: null,
    validation: validateSkillGraph(initialProject.graph),
    past: [],
    future: [],
    uiLang: 'vi',
    renderMode: '3d',
    webglFallbackReason: null,
    soundEnabled: false,
    activePanel: null,
    cameraFocusRequest: null,
    hydrated: false,
    dragSnapshot: null,

    playtest: null,
    isForging: false,
    handoffOpen: false,
    templateGalleryOpen: false,
    badgesOpen: false,
    onboardingOpen: false,
    onboardingSeen: false,
    unlockedBadges: [],
    recentBadgeToast: null,
    mobileViewMode: 'cards',

    hydrateFromStorage: async () => {
      const [storedProjects, prefs] = await Promise.all([listProjects(), loadPreferences()]);
      let active = storedProjects.find((p) => p.id === prefs.activeProjectId) ?? storedProjects[0];
      let projects = storedProjects;

      if (!active) {
        active = makeDefaultInitialProject(prefs.uiLang);
        projects = [active];
        await saveStoredProject(active);
      }

      const onboardingSeen = Boolean(prefs.onboardingSeen);
      set((state) => ({
        projects,
        activeProject: active,
        validation: validateSkillGraph(active.graph),
        uiLang: prefs.uiLang,
        soundEnabled: prefs.soundEnabled,
        renderMode: state.webglFallbackReason ? '2d' : (prefs.renderMode ?? state.renderMode),
        onboardingSeen,
        onboardingOpen: !onboardingSeen,
        unlockedBadges: prefs.unlockedBadges ?? [],
        hydrated: true,
        past: [],
        future: [],
      }));
    },

    selectProject: (id) => {
      const state = get();
      const target = state.projects.find((p) => p.id === id);
      if (!target) return;
      set({
        activeProject: target,
        validation: validateSkillGraph(target.graph),
        selectedNodeId: null,
        selectedSubStepId: null,
        connectingFrom: null,
        past: [],
        future: [],
        cameraFocusRequest: { nodeId: '__CENTER__', nonce: Date.now() },
      });
      void savePreferences({
        activeProjectId: target.id,
        uiLang: state.uiLang,
        soundEnabled: state.soundEnabled,
        renderMode: state.renderMode,
      });
    },

    createBlankProject: () => {
      const state = get();
      const project = createBlankProjectModel(state.uiLang);
      playCozySfx('pop', state.soundEnabled);
      set({
        activeProject: project,
        projects: upsertProjectInList(state.projects, project),
        validation: validateSkillGraph(project.graph),
        selectedNodeId: 'start',
        selectedSubStepId: null,
        activePanel: 'inspector',
        connectingFrom: null,
        past: [],
        future: [],
        cameraFocusRequest: { nodeId: '__CENTER__', nonce: Date.now() },
      });
      void saveStoredProject(project);
      void savePreferences({
        activeProjectId: project.id,
        uiLang: state.uiLang,
        soundEnabled: state.soundEnabled,
        renderMode: state.renderMode,
      });
    },

    loadTemplate: (templateId, lang) => {
      const tpl = getStarterTemplateById(templateId, lang);
      if (!tpl) return;
      const state = get();
      const ts = nowIso();
      const project: SkillProject = {
        ...cloneProject(tpl),
        id: makeId('proj'),
        createdAt: ts,
        updatedAt: ts,
      };
      playCozySfx('success', state.soundEnabled);
      set({
        activeProject: project,
        projects: upsertProjectInList(state.projects, project),
        validation: validateSkillGraph(project.graph),
        selectedNodeId: null,
        selectedSubStepId: null,
        connectingFrom: null,
        past: [],
        future: [],
        cameraFocusRequest: { nodeId: '__CENTER__', nonce: Date.now() },
      });
      void saveStoredProject(project);
      void savePreferences({
        activeProjectId: project.id,
        uiLang: state.uiLang,
        soundEnabled: state.soundEnabled,
        renderMode: state.renderMode,
      });
    },

    deleteProjectById: (id) => {
      const state = get();
      const remaining = state.projects.filter((p) => p.id !== id);
      void deleteStoredProject(id);

      if (remaining.length === 0) {
        const fresh = createBlankProjectModel(state.uiLang);
        set({
          projects: [fresh],
          activeProject: fresh,
          validation: validateSkillGraph(fresh.graph),
          selectedNodeId: null,
          past: [],
          future: [],
        });
        void saveStoredProject(fresh);
        return;
      }

      const nextActive = state.activeProject.id === id ? remaining[0]! : state.activeProject;
      set({
        projects: remaining,
        activeProject: nextActive,
        validation: validateSkillGraph(nextActive.graph),
        selectedNodeId: state.activeProject.id === id ? null : state.selectedNodeId,
        past: state.activeProject.id === id ? [] : state.past,
        future: state.activeProject.id === id ? [] : state.future,
      });
    },

    importProjectJson: (rawJson) => {
      const parsed = deserializeProjectFromJson(rawJson);
      if (!parsed.ok) {
        playCozySfx('error', get().soundEnabled);
        return parsed;
      }
      const state = get();
      const ts = nowIso();
      const imported: SkillProject = {
        ...parsed.project,
        id: makeId('proj'),
        updatedAt: ts,
      };
      playCozySfx('success', state.soundEnabled);
      set({
        activeProject: imported,
        projects: upsertProjectInList(state.projects, imported),
        validation: validateSkillGraph(imported.graph),
        selectedNodeId: null,
        selectedSubStepId: null,
        connectingFrom: null,
        past: [],
        future: [],
        cameraFocusRequest: { nodeId: '__CENTER__', nonce: Date.now() },
      });
      void saveStoredProject(imported);
      return { ok: true };
    },

    updateProjectMeta: (patch) => {
      const state = get();
      const updated: SkillProject = {
        ...state.activeProject,
        ...patch,
        updatedAt: nowIso(),
      };
      set({
        activeProject: updated,
        projects: upsertProjectInList(state.projects, updated),
      });
      scheduleSaveProject(updated);
    },

    updateSettings: (patch) => {
      const state = get();
      const updated: SkillProject = {
        ...state.activeProject,
        settings: {
          ...state.activeProject.settings,
          ...patch,
        },
        updatedAt: nowIso(),
      };
      set({
        activeProject: updated,
        projects: upsertProjectInList(state.projects, updated),
      });
      scheduleSaveProject(updated);
    },

    selectNode: (nodeId, subStepId = null) => {
      const state = get();
      set({
        selectedNodeId: nodeId,
        selectedSubStepId: subStepId,
        activePanel: nodeId
          ? 'inspector'
          : state.activePanel === 'inspector'
            ? null
            : state.activePanel,
      });
    },

    focusNode: (nodeId) => {
      set((state) => ({
        selectedNodeId: nodeId,
        activePanel: 'inspector',
        cameraFocusRequest: {
          nodeId,
          nonce: (state.cameraFocusRequest?.nonce ?? 0) + 1,
        },
      }));
    },

    requestCenterCamera: () => {
      set((state) => ({
        cameraFocusRequest: {
          nodeId: '__CENTER__',
          nonce: (state.cameraFocusRequest?.nonce ?? 0) + 1,
        },
      }));
    },

    addNode: (type, afterNodeId, sourceHandle) => {
      const state = get();
      const { graph } = state.activeProject;

      // Prevent duplicate start nodes via quick palette
      if (type === 'start' && graph.nodes.some((n) => n.type === 'start')) {
        const existingStart = graph.nodes.find((n) => n.type === 'start');
        if (existingStart) {
          get().focusNode(existingStart.id);
        }
        return null;
      }

      let position = { x: 0, z: 0 };
      const anchor = afterNodeId ? graph.nodes.find((n) => n.id === afterNodeId) : undefined;
      if (anchor) {
        position = {
          x: snapToGrid(anchor.position.x + 4),
          z: snapToGrid(anchor.position.z + (sourceHandle ? 1.5 : 0)),
        };
      } else {
        const offset = (graph.nodes.length % 5) * 1.5;
        const maxX = graph.nodes.reduce((m, n) => Math.max(m, n.position.x), -4);
        position = {
          x: snapToGrid(Math.min(maxX + 3.5, 12)),
          z: snapToGrid(-1.5 + offset),
        };
      }

      // Avoid exact coordinate overlap
      while (
        graph.nodes.some(
          (n) =>
            Math.abs(n.position.x - position.x) < 1 && Math.abs(n.position.z - position.z) < 0.8,
        )
      ) {
        position = { x: position.x, z: snapToGrid(position.z + 2) };
      }

      const newNode = createNodeByType(type, position, state.uiLang);
      const nextEdges = [...graph.edges];
      if (anchor && anchor.type !== 'end' && newNode.type !== 'start') {
        const edgeHandle =
          sourceHandle ?? (anchor.type === 'condition' ? anchor.data.branches[0]?.id : undefined);
        nextEdges.push({
          id: makeId('edge'),
          source: anchor.id,
          target: newNode.id,
          ...(edgeHandle ? { sourceHandle: edgeHandle } : {}),
        });
      }

      applyGraphChange({
        nodes: [...graph.nodes, newNode],
        edges: nextEdges,
      });
      playCozySfx('pop', state.soundEnabled);
      set({
        selectedNodeId: newNode.id,
        selectedSubStepId: null,
        activePanel: 'inspector',
      });
      return newNode.id;
    },

    updateNode: (nodeId, updater) => {
      const { graph } = get().activeProject;
      let changed = false;
      const nodes = graph.nodes.map((node) => {
        if (node.id !== nodeId) return node;
        changed = true;
        return updater(node);
      });
      if (!changed) return;
      applyGraphChange({ ...graph, nodes }, true);
    },

    moveNode: (nodeId, position, recordHistory = true) => {
      const state = get();
      const { graph } = state.activeProject;
      const snapped = { x: snapToGrid(position.x), z: snapToGrid(position.z) };
      const existing = graph.nodes.find((n) => n.id === nodeId);
      if (!existing) return;

      const updatedNodes = graph.nodes.map((node) =>
        node.id === nodeId ? { ...node, position: snapped } : node,
      );

      if (!recordHistory) {
        // Save the initial pre-drag snapshot once so pointer-up creates 1 clean undo entry
        const dragSnapshot = state.dragSnapshot ?? cloneGraph(graph);
        const updatedProject: SkillProject = {
          ...state.activeProject,
          graph: { ...graph, nodes: updatedNodes },
          updatedAt: nowIso(),
        };
        set({
          dragSnapshot,
          activeProject: updatedProject,
          projects: upsertProjectInList(state.projects, updatedProject),
        });
        return;
      }

      const historyBase = state.dragSnapshot ?? cloneGraph(graph);
      const updatedProject: SkillProject = {
        ...state.activeProject,
        graph: { ...graph, nodes: updatedNodes },
        updatedAt: nowIso(),
      };
      set({
        dragSnapshot: null,
        activeProject: updatedProject,
        projects: upsertProjectInList(state.projects, updatedProject),
        validation: validateSkillGraph(updatedProject.graph),
        past: [...state.past.slice(-(MAX_HISTORY - 1)), historyBase],
        future: [],
      });
      scheduleSaveProject(updatedProject);
    },

    deleteNode: (nodeId) => {
      const state = get();
      const { graph } = state.activeProject;
      const target = graph.nodes.find((n) => n.id === nodeId);
      if (!target) return;
      if (target.type === 'start' && graph.nodes.filter((n) => n.type === 'start').length <= 1) {
        playCozySfx('error', state.soundEnabled);
        return;
      }
      applyGraphChange({
        nodes: graph.nodes.filter((n) => n.id !== nodeId),
        edges: graph.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
      });
      set({
        selectedNodeId: state.selectedNodeId === nodeId ? null : state.selectedNodeId,
        selectedSubStepId: null,
        connectingFrom: state.connectingFrom?.nodeId === nodeId ? null : state.connectingFrom,
      });
      playCozySfx('undo', state.soundEnabled);
    },

    startConnecting: (nodeId, sourceHandle) => {
      const source = get().activeProject.graph.nodes.find((n) => n.id === nodeId);
      if (!source || source.type === 'end') return;
      set({
        connectingFrom: {
          nodeId,
          ...(sourceHandle ? { sourceHandle } : {}),
        },
      });
    },

    cancelConnecting: () => {
      set({ connectingFrom: null });
    },

    connectNodes: (sourceId, targetId, sourceHandle) => {
      const state = get();
      const { graph } = state.activeProject;
      const source = graph.nodes.find((n) => n.id === sourceId);
      const target = graph.nodes.find((n) => n.id === targetId);
      if (
        !source ||
        !target ||
        sourceId === targetId ||
        source.type === 'end' ||
        target.type === 'start'
      ) {
        playCozySfx('error', state.soundEnabled);
        set({ connectingFrom: null });
        return;
      }

      const handle =
        sourceHandle ?? (source.type === 'condition' ? source.data.branches[0]?.id : undefined);

      // Avoid duplicates; for non-condition nodes or specific condition handle, replace existing wire
      const filteredEdges = graph.edges.filter((e) => {
        if (e.source !== sourceId) return true;
        if (source.type === 'condition') {
          return e.sourceHandle !== handle;
        }
        return false;
      });

      const newEdge = {
        id: makeId('edge'),
        source: sourceId,
        target: targetId,
        ...(handle ? { sourceHandle: handle } : {}),
      };

      applyGraphChange({
        ...graph,
        edges: [...filteredEdges, newEdge],
      });
      playCozySfx('connect', state.soundEnabled);
      set({ connectingFrom: null });
    },

    deleteEdge: (edgeId) => {
      const state = get();
      const { graph } = state.activeProject;
      applyGraphChange({
        ...graph,
        edges: graph.edges.filter((e) => e.id !== edgeId),
      });
      playCozySfx('undo', state.soundEnabled);
    },

    addLoopSubStep: (loopNodeId, type) => {
      const state = get();
      const newSub: LoopSubStep =
        type === 'ask_input'
          ? {
              id: makeId('sub'),
              type: 'ask_input',
              title: state.uiLang === 'vi' ? 'Hỏi thông tin lặp' : 'Loop Ask Step',
              question:
                state.uiLang === 'vi'
                  ? 'Bạn muốn chỉnh sửa điểm nào tiếp?'
                  : 'What would you like to update next?',
              inputFields: [
                {
                  id: makeId('field'),
                  label: state.uiLang === 'vi' ? 'Góp ý mới' : 'New Notes',
                  required: true,
                },
              ],
            }
          : {
              id: makeId('sub'),
              type: 'ai_action',
              title: state.uiLang === 'vi' ? 'AI xử lý lặp' : 'Loop AI Step',
              instruction:
                state.uiLang === 'vi'
                  ? 'Cập nhật kết quả dựa trên thông tin mới.'
                  : 'Update the result based on the latest input.',
              requireApproval: false,
            };

      get().updateNode(loopNodeId, (node) =>
        node.type === 'loop'
          ? { ...node, data: { ...node.data, steps: [...node.data.steps, newSub] } }
          : node,
      );
      playCozySfx('pop', state.soundEnabled);
    },

    updateLoopSubStep: (loopNodeId, subStepId, patch) => {
      get().updateNode(loopNodeId, (node) => {
        if (node.type !== 'loop') return node;
        return {
          ...node,
          data: {
            ...node.data,
            steps: node.data.steps.map((step) =>
              step.id === subStepId ? ({ ...step, ...patch } as LoopSubStep) : step,
            ),
          },
        };
      });
    },

    deleteLoopSubStep: (loopNodeId, subStepId) => {
      get().updateNode(loopNodeId, (node) => {
        if (node.type !== 'loop') return node;
        return {
          ...node,
          data: {
            ...node.data,
            steps: node.data.steps.filter((s) => s.id !== subStepId),
          },
        };
      });
      playCozySfx('undo', get().soundEnabled);
    },

    moveLoopSubStep: (loopNodeId, subStepId, direction) => {
      get().updateNode(loopNodeId, (node) => {
        if (node.type !== 'loop') return node;
        const idx = node.data.steps.findIndex((s) => s.id === subStepId);
        if (idx < 0) return node;
        const nextIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (nextIdx < 0 || nextIdx >= node.data.steps.length) return node;
        const copy = [...node.data.steps];
        const [moved] = copy.splice(idx, 1);
        if (!moved) return node;
        copy.splice(nextIdx, 0, moved);
        return {
          ...node,
          data: {
            ...node.data,
            steps: copy,
          },
        };
      });
    },

    addConditionBranch: (conditionNodeId) => {
      const state = get();
      const target = state.activeProject.graph.nodes.find((n) => n.id === conditionNodeId);
      if (!target || target.type !== 'condition' || target.data.branches.length >= 5) return;
      const letter = String.fromCharCode(65 + target.data.branches.length);
      const newBranch: ConditionBranch = {
        id: makeId('br'),
        label: state.uiLang === 'vi' ? `Nhánh ${letter}` : `Branch ${letter}`,
        conditionText:
          state.uiLang === 'vi'
            ? `Điều kiện cho nhánh ${letter}`
            : `Condition for branch ${letter}`,
        isDefault: false,
      };
      get().updateNode(conditionNodeId, (node) =>
        node.type === 'condition'
          ? { ...node, data: { ...node.data, branches: [...node.data.branches, newBranch] } }
          : node,
      );
      playCozySfx('pop', state.soundEnabled);
    },

    updateConditionBranch: (conditionNodeId, branchId, patch) => {
      get().updateNode(conditionNodeId, (node) => {
        if (node.type !== 'condition') return node;
        return {
          ...node,
          data: {
            ...node.data,
            branches: node.data.branches.map((branch) => {
              if (branch.id === branchId) {
                return { ...branch, ...patch };
              }
              // Only one branch should be marked Default at a time
              if (patch.isDefault === true) {
                return { ...branch, isDefault: false };
              }
              return branch;
            }),
          },
        };
      });
    },

    deleteConditionBranch: (conditionNodeId, branchId) => {
      const state = get();
      const { graph } = state.activeProject;
      const target = graph.nodes.find((n) => n.id === conditionNodeId);
      if (!target || target.type !== 'condition' || target.data.branches.length <= 2) return;
      const nextNodes = graph.nodes.map((node) =>
        node.id === conditionNodeId && node.type === 'condition'
          ? {
              ...node,
              data: {
                ...node.data,
                branches: node.data.branches.filter((b) => b.id !== branchId),
              },
            }
          : node,
      );
      const nextEdges = graph.edges.filter(
        (e) => !(e.source === conditionNodeId && e.sourceHandle === branchId),
      );
      applyGraphChange({ nodes: nextNodes, edges: nextEdges });
      playCozySfx('undo', state.soundEnabled);
    },

    undo: () => {
      const state = get();
      if (state.past.length === 0) return;
      const previous = state.past[state.past.length - 1];
      if (!previous) return;
      const updatedProject: SkillProject = {
        ...state.activeProject,
        graph: previous,
        updatedAt: nowIso(),
      };
      set({
        activeProject: updatedProject,
        projects: upsertProjectInList(state.projects, updatedProject),
        validation: validateSkillGraph(previous),
        past: state.past.slice(0, -1),
        future: [cloneGraph(state.activeProject.graph), ...state.future.slice(0, MAX_HISTORY - 1)],
      });
      scheduleSaveProject(updatedProject);
      playCozySfx('undo', state.soundEnabled);
    },

    redo: () => {
      const state = get();
      if (state.future.length === 0) return;
      const next = state.future[0];
      if (!next) return;
      const updatedProject: SkillProject = {
        ...state.activeProject,
        graph: next,
        updatedAt: nowIso(),
      };
      set({
        activeProject: updatedProject,
        projects: upsertProjectInList(state.projects, updatedProject),
        validation: validateSkillGraph(next),
        past: [...state.past.slice(-(MAX_HISTORY - 1)), cloneGraph(state.activeProject.graph)],
        future: state.future.slice(1),
      });
      scheduleSaveProject(updatedProject);
      playCozySfx('pop', state.soundEnabled);
    },

    setUiLang: (lang) => {
      const state = get();
      set({ uiLang: lang });
      void savePreferences({
        activeProjectId: state.activeProject.id,
        uiLang: lang,
        soundEnabled: state.soundEnabled,
        renderMode: state.renderMode,
        onboardingSeen: state.onboardingSeen,
        unlockedBadges: state.unlockedBadges,
      });
    },

    setRenderMode: (mode, fallbackReason = null) => {
      const state = get();
      set({
        renderMode: mode,
        webglFallbackReason: fallbackReason,
      });
      void savePreferences({
        activeProjectId: state.activeProject.id,
        uiLang: state.uiLang,
        soundEnabled: state.soundEnabled,
        renderMode: mode,
        onboardingSeen: state.onboardingSeen,
        unlockedBadges: state.unlockedBadges,
      });
    },

    toggleSound: () => {
      const state = get();
      const next = !state.soundEnabled;
      set({ soundEnabled: next });
      playCozySfx('pop', next);
      void savePreferences({
        activeProjectId: state.activeProject.id,
        uiLang: state.uiLang,
        soundEnabled: next,
        renderMode: state.renderMode,
        onboardingSeen: state.onboardingSeen,
        unlockedBadges: state.unlockedBadges,
      });
    },

    setActivePanel: (panel) => {
      set({ activePanel: panel });
    },

    startPlaytest: () => {
      const state = get();
      const session = createPlaytestSession(state.activeProject);
      playCozySfx(session.status === 'invalid' ? 'error' : 'pop', state.soundEnabled);
      set({
        playtest: session,
        activePanel: null,
        connectingFrom: null,
        cameraFocusRequest: session.currentNodeId
          ? {
              nodeId: session.currentNodeId,
              nonce: (state.cameraFocusRequest?.nonce ?? 0) + 1,
            }
          : state.cameraFocusRequest,
      });
    },

    dispatchPlaytest: (action) => {
      const state = get();
      if (!state.playtest) return;
      const next = stepPlaytest(state.activeProject, state.playtest, action);
      let unlockedBadges = state.unlockedBadges;
      let recentBadgeToast = state.recentBadgeToast;

      if (next.status === 'completed' && state.playtest.status !== 'completed') {
        playCozySfx('success', state.soundEnabled);
        const earned = evaluateNewBadges(unlockedBadges, {
          event: 'playtest_completed',
          project: state.activeProject,
          uiLang: state.uiLang,
          isValid: state.validation.valid,
        });
        if (earned.length > 0) {
          unlockedBadges = [...unlockedBadges, ...earned];
          recentBadgeToast = earned[earned.length - 1] ?? null;
          void savePreferences({
            activeProjectId: state.activeProject.id,
            uiLang: state.uiLang,
            soundEnabled: state.soundEnabled,
            renderMode: state.renderMode,
            onboardingSeen: state.onboardingSeen,
            unlockedBadges,
          });
        }
      } else {
        playCozySfx('pop', state.soundEnabled);
      }

      set({
        playtest: next,
        unlockedBadges,
        recentBadgeToast,
        cameraFocusRequest: next.currentNodeId
          ? {
              nodeId: next.currentNodeId,
              nonce: (state.cameraFocusRequest?.nonce ?? 0) + 1,
            }
          : state.cameraFocusRequest,
      });
    },

    stopPlaytest: () => {
      set({ playtest: null });
    },

    startGenerateFlow: () => {
      const state = get();
      set({ activePanel: null, connectingFrom: null });
      if (prefersReducedMotion()) {
        get().finishGenerateFlow();
        return;
      }
      playCozySfx('pop', state.soundEnabled);
      set({ isForging: true });
      setTimeout(() => {
        if (get().isForging) {
          get().finishGenerateFlow();
        }
      }, 1150);
    },

    finishGenerateFlow: () => {
      const state = get();
      const earned = evaluateNewBadges(state.unlockedBadges, {
        event: 'generate',
        project: state.activeProject,
        uiLang: state.uiLang,
        isValid: state.validation.valid,
      });
      const unlockedBadges =
        earned.length > 0 ? [...state.unlockedBadges, ...earned] : state.unlockedBadges;
      const recentBadgeToast = earned.length > 0 ? (earned[0] ?? null) : state.recentBadgeToast;
      if (earned.length > 0) {
        void savePreferences({
          activeProjectId: state.activeProject.id,
          uiLang: state.uiLang,
          soundEnabled: state.soundEnabled,
          renderMode: state.renderMode,
          onboardingSeen: state.onboardingSeen,
          unlockedBadges,
        });
      }
      playCozySfx('success', state.soundEnabled);
      set({
        isForging: false,
        handoffOpen: true,
        unlockedBadges,
        recentBadgeToast,
      });
    },

    closeHandoff: () => {
      set({ handoffOpen: false });
    },

    setTemplateGalleryOpen: (open) => {
      set({ templateGalleryOpen: open });
    },

    setBadgesOpen: (open) => {
      set({ badgesOpen: open });
    },

    setOnboardingOpen: (open) => {
      set({ onboardingOpen: open });
    },

    markOnboardingSeen: () => {
      const state = get();
      set({ onboardingOpen: false, onboardingSeen: true });
      void savePreferences({
        activeProjectId: state.activeProject.id,
        uiLang: state.uiLang,
        soundEnabled: state.soundEnabled,
        renderMode: state.renderMode,
        onboardingSeen: true,
        unlockedBadges: state.unlockedBadges,
      });
    },

    dismissBadgeToast: () => {
      set({ recentBadgeToast: null });
    },

    setMobileViewMode: (mode) => {
      set({ mobileViewMode: mode });
    },
  };
});
