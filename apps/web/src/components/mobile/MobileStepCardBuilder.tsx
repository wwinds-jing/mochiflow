import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileCode2,
  GitBranch,
  HelpCircle,
  LayoutGrid,
  Map as MapIcon,
  Play,
  Plus,
  Repeat,
  Settings,
  Sparkles,
  Trophy,
  WifiOff,
} from 'lucide-react';
import { type CoreNodeType } from '@mochiflow/skill-engine';
import { brandConfig } from '../../config/brand.config.js';
import { usePwaStatus } from '../../hooks/usePwaStatus.js';
import { formatTemplate, getDictionary } from '../../i18n/index.js';
import { useStudioStore } from '../../store/useStudioStore.js';
import { buildMobileCardOrder } from './mobileGraphUtils.js';
import { MobileMiniStage } from './MobileMiniStage.js';

const ADDABLE_TYPES: CoreNodeType[] = ['ask_input', 'ai_action', 'condition', 'loop', 'end'];

export function MobileStepCardBuilder() {
  const activeProject = useStudioStore((s) => s.activeProject);
  const selectedNodeId = useStudioStore((s) => s.selectedNodeId);
  const validation = useStudioStore((s) => s.validation);
  const uiLang = useStudioStore((s) => s.uiLang);
  const unlockedBadges = useStudioStore((s) => s.unlockedBadges);

  const updateProjectMeta = useStudioStore((s) => s.updateProjectMeta);
  const selectNode = useStudioStore((s) => s.selectNode);
  const addNode = useStudioStore((s) => s.addNode);
  const addLoopSubStep = useStudioStore((s) => s.addLoopSubStep);
  const setUiLang = useStudioStore((s) => s.setUiLang);
  const setActivePanel = useStudioStore((s) => s.setActivePanel);
  const setTemplateGalleryOpen = useStudioStore((s) => s.setTemplateGalleryOpen);
  const setBadgesOpen = useStudioStore((s) => s.setBadgesOpen);
  const setOnboardingOpen = useStudioStore((s) => s.setOnboardingOpen);
  const startPlaytest = useStudioStore((s) => s.startPlaytest);
  const startGenerateFlow = useStudioStore((s) => s.startGenerateFlow);
  const setMobileViewMode = useStudioStore((s) => s.setMobileViewMode);

  const [addMenuAfterId, setAddMenuAfterId] = useState<string | null>(null);
  const { isOnline, canInstall, promptInstall } = usePwaStatus();
  const dict = getDictionary(uiLang);

  const cards = useMemo(() => buildMobileCardOrder(activeProject.graph), [activeProject.graph]);
  const errorNodeIds = useMemo(
    () => new Set(validation.errors.map((e) => e.nodeId).filter((id): id is string => Boolean(id))),
    [validation.errors],
  );

  return (
    <div
      className="flex h-full flex-col"
      style={{
        backgroundColor: brandConfig.palette.light.bgCanvas,
        color: brandConfig.palette.light.inkPrimary,
      }}
    >
      {/* Sticky Mobile Top Header */}
      <header
        className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b px-3 py-2.5 shadow-2xs"
        style={{
          backgroundColor: brandConfig.palette.light.surface,
          borderColor: brandConfig.palette.light.borderSubtle,
        }}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: brandConfig.palette.light.surfaceSoft }}
          >
            <Sparkles
              className="h-4 w-4"
              style={{ color: brandConfig.palette.light.accentPrimary }}
            />
          </span>
          <input
            type="text"
            aria-label={dict.toolbar.projectTitlePlaceholder}
            value={activeProject.title}
            onChange={(e) => updateProjectMeta({ title: e.target.value })}
            className="min-w-0 flex-1 truncate rounded-lg bg-transparent px-1 py-1 text-sm font-extrabold outline-none focus:bg-[#FFFBF5]"
          />
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setTemplateGalleryOpen(true)}
            aria-label={dict.toolbar.templates}
            className="flex h-9 w-9 items-center justify-center rounded-xl border"
            style={{ borderColor: brandConfig.palette.light.borderSubtle }}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setBadgesOpen(true)}
            aria-label={dict.badges.title}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border"
            style={{ borderColor: brandConfig.palette.light.borderSubtle }}
          >
            <Trophy className="h-4 w-4 text-amber-600" />
            {unlockedBadges.length > 0 && (
              <span className="absolute -top-1 -right-1 rounded-full bg-amber-300 px-1 text-[9px] font-extrabold text-amber-950">
                {unlockedBadges.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setUiLang(uiLang === 'vi' ? 'en' : 'vi')}
            className="h-9 rounded-xl border px-2 text-xs font-extrabold"
            style={{ borderColor: brandConfig.palette.light.borderSubtle }}
          >
            {uiLang.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={() => setActivePanel('settings')}
            aria-label={dict.toolbar.settings}
            className="flex h-9 w-9 items-center justify-center rounded-xl border"
            style={{ borderColor: brandConfig.palette.light.borderSubtle }}
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Scrollable Vertical Step-Cards */}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 pt-3 pb-24">
        {!isOnline && (
          <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>{dict.mobile.offlineBadge}</span>
          </div>
        )}

        {canInstall && (
          <button
            type="button"
            onClick={() => void promptInstall()}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-violet-200 bg-violet-50 py-2.5 text-xs font-extrabold text-violet-950"
          >
            <Download className="h-4 w-4" />
            {dict.mobile.installPwa}
          </button>
        )}

        <MobileMiniStage />

        <div className="space-y-2.5">
          {cards.map((item) => {
            const { node, stepCode, incomingBranchLabel, branchTargets } = item;
            const hasErr = errorNodeIds.has(node.id);
            const isSelected = selectedNodeId === node.id;
            const bg = brandConfig.palette.light.nodes[node.type];

            return (
              <div key={node.id} className="space-y-2">
                {incomingBranchLabel && (
                  <div className="ml-4 flex items-center gap-1 text-[11px] font-bold text-orange-800">
                    <GitBranch className="h-3 w-3" />
                    <span>{incomingBranchLabel}</span>
                  </div>
                )}

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => selectNode(node.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') selectNode(node.id);
                  }}
                  className="min-h-[68px] rounded-3xl border-2 p-3.5 shadow-xs transition active:scale-[0.99]"
                  style={{
                    backgroundColor: bg,
                    borderStyle: node.type === 'loop' ? 'dashed' : 'solid',
                    borderColor: hasErr
                      ? '#E11D48'
                      : isSelected
                        ? brandConfig.palette.light.inkPrimary
                        : '#FFFFFF',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-lg bg-white/85 px-2 py-0.5 text-[10px] font-extrabold">
                        {stepCode}
                      </span>
                      <span className="text-[11px] font-bold opacity-80">
                        {dict.nodes[node.type].name}
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold opacity-70">
                      {dict.mobile.tapToEdit}
                    </span>
                  </div>

                  <div className="mt-1.5 text-sm font-extrabold">{node.title}</div>

                  {node.type === 'condition' && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {branchTargets.map((b) => (
                        <button
                          key={b.branchId}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (b.targetNodeId) selectNode(b.targetNodeId);
                          }}
                          className="rounded-xl bg-white/85 px-2.5 py-1 text-[11px] font-bold"
                        >
                          {b.label} → {b.targetStepCode ?? '?'}
                        </button>
                      ))}
                    </div>
                  )}

                  {node.type === 'loop' && (
                    <div className="mt-2.5 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-extrabold">
                        <Repeat className="h-3.5 w-3.5" />
                        <span>
                          {dict.canvas.maxPrefix} {node.data.maxIterations} ·{' '}
                          {formatTemplate(dict.mobile.loopSubStepsCount, {
                            count: node.data.steps.length,
                          })}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {node.data.steps.map((sub, i) => (
                          <div
                            key={sub.id}
                            className="rounded-xl border border-white/90 px-2.5 py-1.5 text-xs font-bold"
                            style={{ backgroundColor: brandConfig.palette.light.nodes[sub.type] }}
                          >
                            {i + 1}. {sub.title}
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            addLoopSubStep(node.id, 'ask_input');
                          }}
                          className="rounded-lg bg-white/85 px-2 py-1 text-[11px] font-bold"
                        >
                          + {dict.inspector.addLoopAsk}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            addLoopSubStep(node.id, 'ai_action');
                          }}
                          className="rounded-lg bg-white/85 px-2 py-1 text-[11px] font-bold"
                        >
                          + {dict.inspector.addLoopAction}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Add Step Insert Trigger */}
                {node.type !== 'end' && (
                  <div className="flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() =>
                        setAddMenuAfterId((prev) => (prev === node.id ? null : node.id))
                      }
                      className="flex min-h-[32px] items-center gap-1 rounded-full border border-dashed bg-white px-3 py-1 text-[11px] font-bold transition hover:bg-[#FFF4E6]"
                      style={{
                        borderColor: '#D6C7B7',
                        color: brandConfig.palette.light.inkSecondary,
                      }}
                    >
                      <Plus className="h-3 w-3" />
                      {dict.mobile.addStepBelow}
                    </button>

                    {addMenuAfterId === node.id && (
                      <div className="mt-1.5 flex flex-wrap justify-center gap-1.5">
                        {ADDABLE_TYPES.map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => {
                              addNode(type, node.id);
                              setAddMenuAfterId(null);
                            }}
                            className="min-h-[36px] rounded-xl px-2.5 py-1 text-[11px] font-extrabold shadow-2xs"
                            style={{ backgroundColor: brandConfig.palette.light.nodes[type] }}
                          >
                            + {dict.nodes[type].name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setOnboardingOpen(true)}
          className="mx-auto flex items-center gap-1.5 py-2 text-xs font-bold opacity-75"
        >
          <HelpCircle className="h-3.5 w-3.5" />
          {dict.onboarding.tourBtn}
        </button>
      </div>

      {/* Sticky Bottom Action Bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-2 border-t px-3 py-2.5 shadow-lg"
        style={{
          backgroundColor: brandConfig.palette.light.surface,
          borderColor: brandConfig.palette.light.borderSubtle,
        }}
      >
        <div className="flex items-center gap-1.5 text-[11px] font-extrabold">
          {validation.valid ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-600" />
          )}
          <button
            type="button"
            onClick={() => setMobileViewMode('map')}
            className="flex h-10 items-center gap-1 rounded-xl border px-2.5 font-bold"
            style={{ borderColor: brandConfig.palette.light.borderSubtle }}
          >
            <MapIcon className="h-4 w-4" />
            {dict.mobile.map3dTab}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={startPlaytest}
            className="flex h-11 items-center gap-1.5 rounded-xl border bg-[#ECFDF5] px-3 text-xs font-extrabold text-emerald-900"
            style={{ borderColor: '#6EE7B7' }}
          >
            <Play className="h-4 w-4" />
            {dict.playtest.playtestBtn}
          </button>
          <button
            type="button"
            onClick={startGenerateFlow}
            className="flex h-11 items-center gap-1.5 rounded-xl px-4 text-xs font-extrabold text-white shadow-sm"
            style={{ backgroundColor: brandConfig.palette.light.accentPrimary }}
          >
            <FileCode2 className="h-4 w-4" />
            {dict.handoff.generateBtn}
          </button>
        </div>
      </nav>
    </div>
  );
}
