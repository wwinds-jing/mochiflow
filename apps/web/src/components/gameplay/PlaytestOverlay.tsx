import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  FastForward,
  FileCode2,
  GitBranch,
  Repeat,
  RotateCcw,
  Star,
  X,
} from 'lucide-react';
import { brandConfig } from '../../config/brand.config.js';
import { formatTemplate, getDictionary } from '../../i18n/index.js';
import { useStudioStore } from '../../store/useStudioStore.js';

export function PlaytestOverlay() {
  const playtest = useStudioStore((s) => s.playtest);
  const uiLang = useStudioStore((s) => s.uiLang);
  const dispatchPlaytest = useStudioStore((s) => s.dispatchPlaytest);
  const stopPlaytest = useStudioStore((s) => s.stopPlaytest);
  const startGenerateFlow = useStudioStore((s) => s.startGenerateFlow);

  const [showLog, setShowLog] = useState(false);
  const dict = getDictionary(uiLang);

  if (!playtest) return null;

  const latest = playtest.history[playtest.history.length - 1];
  const moodLabel = dict.playtest.mood[playtest.mascotMood];

  return (
    <section
      aria-label={dict.playtest.playtestTitle}
      className="fixed bottom-4 left-1/2 z-40 w-[440px] max-w-[94vw] -translate-x-1/2 rounded-3xl border p-4 shadow-xl"
      style={{
        backgroundColor: brandConfig.palette.light.surface,
        borderColor: brandConfig.palette.light.borderSubtle,
        color: brandConfig.palette.light.inkPrimary,
      }}
    >
      {/* Header */}
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
            style={{
              backgroundColor:
                playtest.mascotMood === 'warning'
                  ? '#FECDD3'
                  : playtest.mascotMood === 'celebrate'
                    ? '#A7F3D0'
                    : '#DDD6FE',
            }}
          >
            {brandConfig.mascotName}: {moodLabel}
          </span>
          {playtest.loopState && (
            <span className="flex items-center gap-1 rounded-full bg-[#FEF08A] px-2 py-0.5 text-[11px] font-extrabold">
              <Repeat className="h-3 w-3" />
              {formatTemplate(dict.playtest.iterationLabel, {
                current: playtest.loopState.iteration,
                max: playtest.loopState.maxIterations,
              })}
            </span>
          )}
          {playtest.requiresApprovalAtCurrentStep && (
            <span className="flex items-center gap-1 rounded-full bg-yellow-100 px-2 py-0.5 text-[10px] font-extrabold text-yellow-900">
              <Star className="h-3 w-3 fill-yellow-400 text-yellow-600" />
              {dict.playtest.checkpointPause}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={stopPlaytest}
          aria-label={dict.playtest.exitPlaytest}
          className="rounded-xl p-1 transition hover:bg-[#FFF4E6]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      {playtest.status === 'invalid' ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
          {dict.playtest.invalidPlaytest}
        </div>
      ) : (
        <div className="space-y-2.5">
          <div
            className="rounded-2xl border p-3"
            style={{
              backgroundColor: brandConfig.palette.light.bgCanvas,
              borderColor: brandConfig.palette.light.borderSubtle,
            }}
          >
            <div className="text-xs font-extrabold">
              {latest?.title ?? dict.playtest.playtestTitle}
            </div>
            {latest?.detail && (
              <p
                className="mt-1 line-clamp-3 text-xs leading-relaxed"
                style={{ color: brandConfig.palette.light.inkSecondary }}
              >
                {latest.detail}
              </p>
            )}
          </div>

          {playtest.status === 'waiting_branch' && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1 text-[11px] font-extrabold">
                <GitBranch className="h-3.5 w-3.5 text-orange-500" />
                {dict.playtest.chooseBranch}
              </div>
              <div className="grid gap-1.5">
                {playtest.availableBranches.map((branch) => (
                  <button
                    key={branch.branchId}
                    type="button"
                    onClick={() =>
                      dispatchPlaytest({ type: 'CHOOSE_BRANCH', branchId: branch.branchId })
                    }
                    className="rounded-xl border px-3 py-2 text-left text-xs font-bold transition hover:brightness-95"
                    style={{
                      backgroundColor: '#FED7AA',
                      borderColor: '#FDBA74',
                      color: brandConfig.palette.light.inkPrimary,
                    }}
                  >
                    {branch.label}
                    {branch.conditionText ? ` — ${branch.conditionText}` : ''}
                  </button>
                ))}
              </div>
            </div>
          )}

          {playtest.status === 'waiting_loop_decision' && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => dispatchPlaytest({ type: 'LOOP_CONTINUE' })}
                className="rounded-xl border border-amber-300 bg-[#FEF08A] px-3 py-2 text-xs font-extrabold transition hover:brightness-95"
              >
                {dict.playtest.loopContinue}
              </button>
              <button
                type="button"
                onClick={() => dispatchPlaytest({ type: 'LOOP_BREAK' })}
                className="rounded-xl border border-emerald-300 bg-[#A7F3D0] px-3 py-2 text-xs font-extrabold transition hover:brightness-95"
              >
                {dict.playtest.loopBreak}
              </button>
            </div>
          )}

          {playtest.status === 'completed' && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs font-extrabold text-emerald-900">
              {dict.playtest.completedBanner}
            </div>
          )}

          {/* Primary Footer Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => dispatchPlaytest({ type: 'RESET' })}
                className="flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold hover:bg-[#FFF4E6]"
                style={{ borderColor: brandConfig.palette.light.borderSubtle }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {dict.playtest.replay}
              </button>
              <button
                type="button"
                onClick={() => setShowLog((v) => !v)}
                className="flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold hover:bg-[#FFF4E6]"
                style={{ borderColor: brandConfig.palette.light.borderSubtle }}
              >
                {formatTemplate(dict.playtest.historyToggle, { count: playtest.history.length })}
                {showLog ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
              </button>
            </div>

            {playtest.status === 'completed' ? (
              <button
                type="button"
                onClick={() => {
                  stopPlaytest();
                  startGenerateFlow();
                }}
                className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold text-white transition hover:brightness-105"
                style={{ backgroundColor: brandConfig.palette.light.accentPrimary }}
              >
                <FileCode2 className="h-3.5 w-3.5" />
                {dict.handoff.generateBtn}
              </button>
            ) : playtest.status === 'ready' || playtest.status === 'running' ? (
              <button
                type="button"
                onClick={() => dispatchPlaytest({ type: 'NEXT' })}
                className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold text-white transition hover:brightness-105"
                style={{ backgroundColor: brandConfig.palette.light.accentPrimary }}
              >
                <FastForward className="h-3.5 w-3.5" />
                {dict.playtest.nextStep}
              </button>
            ) : null}
          </div>

          {showLog && (
            <div
              className="max-h-36 space-y-1 overflow-y-auto rounded-2xl border p-2 text-[11px]"
              style={{
                backgroundColor: brandConfig.palette.light.bgCanvas,
                borderColor: brandConfig.palette.light.borderSubtle,
              }}
            >
              {playtest.history.map((entry) => (
                <div key={entry.stepIndex} className="flex items-start justify-between gap-2">
                  <span className="font-bold">
                    {entry.stepIndex + 1}. {entry.title}
                  </span>
                  {entry.loopIteration && entry.maxIterations && (
                    <span className="shrink-0 text-[10px] opacity-75">
                      [{entry.loopIteration}/{entry.maxIterations}]
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
