import { useMemo, useState } from 'react';
import { Check, Copy, Download, Share2, Sparkles, X } from 'lucide-react';
import { compileSkill } from '@mochiflow/skill-engine';
import { brandConfig } from '../../config/brand.config.js';
import { formatTemplate, getDictionary } from '../../i18n/index.js';
import { useStudioStore } from '../../store/useStudioStore.js';
import { parsePlaybookBlocks, type PlaybookBlock } from './renderMarkdownBlocks.js';

function RenderedBlockCard({ block }: { block: PlaybookBlock }) {
  const indentStyle =
    block.depth > 0 ? { marginLeft: `${Math.min(block.depth, 3) * 14}px` } : undefined;

  if (block.kind === 'divider') {
    return <hr className="my-2 border-[#EFE6DA]" />;
  }
  if (block.kind === 'heading') {
    const cls =
      block.label === 'h1'
        ? 'text-base font-extrabold'
        : block.label === 'h2'
          ? 'mt-2 text-sm font-extrabold'
          : 'mt-1.5 text-xs font-extrabold';
    return <div className={cls}>{block.content}</div>;
  }
  if (block.kind === 'meta') {
    return (
      <div
        className="rounded-xl px-2.5 py-1 text-[11px] font-semibold"
        style={{ backgroundColor: '#FFF4E6', color: brandConfig.palette.light.inkSecondary }}
      >
        {block.content}
      </div>
    );
  }
  if (block.kind === 'loop') {
    return (
      <div
        style={indentStyle}
        className="mt-2 rounded-t-2xl border-2 border-dashed border-amber-300 bg-[#FEF08A]/70 px-3 py-1.5 text-xs font-extrabold"
      >
        &lt;loop&gt; {block.label}
      </div>
    );
  }
  if (block.kind === 'condition') {
    return (
      <div
        style={indentStyle}
        className="mt-2 rounded-t-2xl border border-orange-300 bg-[#FED7AA]/75 px-3 py-1.5 text-xs font-extrabold"
      >
        &lt;condition&gt; {block.label}
      </div>
    );
  }
  if (block.kind === 'branch') {
    return (
      <div
        style={indentStyle}
        className="rounded-xl border border-orange-200 bg-white px-3 py-1.5 text-[11px]"
      >
        <span className="mr-1.5 rounded bg-[#FED7AA] px-1.5 py-0.5 font-extrabold">
          {block.label}
        </span>
        <span>{block.content}</span>
      </div>
    );
  }
  if (block.kind === 'break_condition' || block.kind === 'on_max_iterations') {
    return (
      <div
        style={indentStyle}
        className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px]"
      >
        <span className="mr-1.5 rounded bg-[#FEF08A] px-1.5 py-0.5 font-mono text-[10px] font-bold">
          &lt;{block.tagName}&gt;
        </span>
        <span>{block.content}</span>
      </div>
    );
  }
  if (block.kind === 'step') {
    const isCp = block.attrs?.checkpoint === 'true';
    const stepType = block.attrs?.type ?? 'step';
    const bg = stepType === 'ask_input' ? '#BAE6FD' : stepType === 'end' ? '#FECDD3' : '#DDD6FE';
    return (
      <div
        style={indentStyle}
        className="rounded-2xl border border-[#EFE6DA] bg-white p-2.5 shadow-2xs"
      >
        <div className="mb-1 flex flex-wrap items-center gap-1.5">
          <span
            className="rounded-md px-1.5 py-0.5 text-[10px] font-extrabold"
            style={{ backgroundColor: bg }}
          >
            &lt;step&gt; {block.label}
          </span>
          {isCp && (
            <span className="rounded-md bg-yellow-100 px-1.5 py-0.5 text-[10px] font-bold text-yellow-900">
              ★ checkpoint
            </span>
          )}
        </div>
        <div className="whitespace-pre-wrap text-[11px] leading-relaxed">{block.content}</div>
      </div>
    );
  }
  if (block.kind === 'tag_section') {
    return (
      <div style={indentStyle} className="rounded-2xl border border-[#EFE6DA] bg-white p-2.5">
        <span className="mb-1 inline-block rounded-md bg-[#EDE9FE] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#5B21B6]">
          &lt;{block.tagName}&gt;
        </span>
        {block.content && (
          <div className="mt-1 whitespace-pre-wrap text-[11px] leading-relaxed">
            {block.content}
          </div>
        )}
      </div>
    );
  }
  return (
    <div style={indentStyle} className="whitespace-pre-wrap text-[11px] leading-relaxed">
      {block.content}
    </div>
  );
}

export function HandoffModal() {
  const activeProject = useStudioStore((s) => s.activeProject);
  const uiLang = useStudioStore((s) => s.uiLang);
  const isForging = useStudioStore((s) => s.isForging);
  const handoffOpen = useStudioStore((s) => s.handoffOpen);
  const finishGenerateFlow = useStudioStore((s) => s.finishGenerateFlow);
  const closeHandoff = useStudioStore((s) => s.closeHandoff);

  const [tab, setTab] = useState<'rendered' | 'raw' | 'polish'>('rendered');
  const [aiTab, setAiTab] = useState<'gemini' | 'claude' | 'chatgpt'>('gemini');
  const [includeStarter, setIncludeStarter] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const dict = getDictionary(uiLang);
  const compiled = useMemo(() => compileSkill(activeProject), [activeProject]);
  const blocks = useMemo(() => parsePlaybookBlocks(compiled.markdown), [compiled.markdown]);

  if (isForging) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#2D2A32]/25 p-4 backdrop-blur-[2px]">
        <div
          className="flex flex-col items-center gap-3 rounded-3xl border px-8 py-6 text-center shadow-2xl"
          style={{
            backgroundColor: brandConfig.palette.light.surface,
            borderColor: brandConfig.palette.light.borderSubtle,
            color: brandConfig.palette.light.inkPrimary,
          }}
        >
          <span className="flex h-14 w-14 animate-bounce items-center justify-center rounded-2xl bg-[#EDE9FE]">
            <Sparkles
              className="h-7 w-7"
              style={{ color: brandConfig.palette.light.accentPrimary }}
            />
          </span>
          <div className="text-sm font-extrabold">{dict.handoff.forgingTitle}</div>
          <button
            type="button"
            onClick={finishGenerateFlow}
            className="rounded-xl border px-3 py-1 text-xs font-bold hover:bg-[#FFF4E6]"
            style={{ borderColor: brandConfig.palette.light.borderSubtle }}
          >
            {dict.handoff.skipAnimation}
          </button>
        </div>
      </div>
    );
  }

  if (!handoffOpen) return null;

  const markCopied = (key: string) => {
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      markCopied(key);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const copyPayload =
    tab === 'polish'
      ? compiled.selfPolishPrompt
      : includeStarter && tab === 'raw'
        ? `${dict.handoff.starterPromptText}\n\n---\n\n${compiled.markdown}`
        : includeStarter
          ? `${dict.handoff.starterPromptText}\n\n---\n\n${compiled.markdown}`
          : compiled.markdown;

  const handleDownload = () => {
    const blob = new Blob([compiled.markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = compiled.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    try {
      const file = new File([compiled.markdown], compiled.filename, { type: 'text/markdown' });
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: activeProject.title,
            text: dict.handoff.starterPromptText,
            files: [file],
          });
          markCopied('share');
          return;
        }
        await navigator.share({
          title: activeProject.title,
          text: copyPayload,
        });
        markCopied('share');
        return;
      }
      await handleCopy('share', copyPayload);
    } catch {
      // User cancelled share sheet
    }
  };

  const activeGuide = dict.handoff.guideTabs[aiTab];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D2A32]/30 p-3 backdrop-blur-[2px]">
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col rounded-3xl border shadow-2xl"
        style={{
          backgroundColor: brandConfig.palette.light.surface,
          borderColor: brandConfig.palette.light.borderSubtle,
          color: brandConfig.palette.light.inkPrimary,
        }}
      >
        {/* Header */}
        <div
          className="flex items-start justify-between gap-2 border-b px-5 py-3.5"
          style={{ borderColor: brandConfig.palette.light.borderSubtle }}
        >
          <div>
            <h2 className="text-base font-extrabold">{activeProject.title}</h2>
            <p className="text-xs" style={{ color: brandConfig.palette.light.inkSecondary }}>
              {compiled.filename} ·{' '}
              {formatTemplate(dict.preview.statsSteps, {
                steps: compiled.stats.totalSteps,
                subSteps: compiled.stats.totalSubSteps,
                conditions: compiled.stats.conditionCount,
                loops: compiled.stats.loopCount,
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={closeHandoff}
            aria-label={dict.inspector.close}
            className="rounded-xl p-1.5 hover:bg-[#FFF4E6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!compiled.validation.valid && (
          <div className="mx-5 mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
            {formatTemplate(dict.preview.validationWarn, {
              count: compiled.validation.errors.length,
            })}
          </div>
        )}

        {/* Main 2-column Handoff Body */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-hidden p-4 lg:grid-cols-3">
          {/* Left 2 cols: Playbook Tabs */}
          <div className="flex min-h-0 flex-col lg:col-span-2">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {(
                [
                  ['rendered', dict.handoff.tabRendered],
                  ['raw', dict.handoff.tabRaw],
                  ['polish', dict.handoff.tabSelfPolish],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className="rounded-xl px-3 py-1.5 text-xs font-extrabold transition"
                  style={{
                    backgroundColor: tab === key ? '#DDD6FE' : '#FFF4E6',
                    color: brandConfig.palette.light.inkPrimary,
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            <div
              className="min-h-0 flex-1 overflow-y-auto rounded-2xl border p-3"
              style={{
                backgroundColor: brandConfig.palette.light.bgCanvas,
                borderColor: brandConfig.palette.light.borderSubtle,
              }}
            >
              {tab === 'rendered' ? (
                <div className="space-y-1.5">
                  {blocks.map((block, idx) => (
                    <RenderedBlockCard key={idx} block={block} />
                  ))}
                </div>
              ) : (
                <pre className="font-mono text-[11px] leading-relaxed whitespace-pre-wrap">
                  {tab === 'raw' ? compiled.markdown : compiled.selfPolishPrompt}
                </pre>
              )}
            </div>
          </div>

          {/* Right col: 3-step Web AI Handoff Guide */}
          <div
            className="flex min-h-0 flex-col rounded-2xl border p-3.5"
            style={{
              backgroundColor: brandConfig.palette.light.bgCanvas,
              borderColor: brandConfig.palette.light.borderSubtle,
            }}
          >
            <h3 className="mb-2 text-xs font-extrabold">{dict.handoff.guideTitle}</h3>
            <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-white p-1">
              {(['gemini', 'claude', 'chatgpt'] as const).map((ai) => (
                <button
                  key={ai}
                  type="button"
                  onClick={() => setAiTab(ai)}
                  className="rounded-lg py-1.5 text-xs font-extrabold transition"
                  style={{
                    backgroundColor:
                      aiTab === ai ? brandConfig.palette.light.surfaceSoft : 'transparent',
                    color: brandConfig.palette.light.inkPrimary,
                  }}
                >
                  {dict.handoff.guideTabs[ai].name}
                </button>
              ))}
            </div>

            <div className="mb-2 rounded-xl border border-violet-200 bg-violet-50 px-2.5 py-2 text-[11px] font-bold text-violet-950">
              {activeGuide.modelTip}
            </div>

            <ol className="flex-1 space-y-2 overflow-y-auto text-xs">
              {activeGuide.steps.map((stepText, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 rounded-xl bg-white p-2.5 shadow-2xs"
                >
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold text-white"
                    style={{ backgroundColor: brandConfig.palette.light.accentPrimary }}
                  >
                    {idx + 1}
                  </span>
                  <span className="leading-snug">{stepText}</span>
                </li>
              ))}
            </ol>

            <button
              type="button"
              onClick={() => void handleCopy('activation', dict.handoff.activationSentence)}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border bg-white py-2 text-xs font-bold transition hover:bg-[#FFF4E6]"
              style={{ borderColor: brandConfig.palette.light.borderSubtle }}
            >
              {copiedKey === 'activation' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedKey === 'activation' ? dict.handoff.copied : dict.handoff.copyActivation}
            </button>
          </div>
        </div>

        {/* Footer Handoff Actions */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3"
          style={{ borderColor: brandConfig.palette.light.borderSubtle }}
        >
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold">
            <input
              type="checkbox"
              checked={includeStarter}
              onChange={(e) => setIncludeStarter(e.target.checked)}
              className="h-4 w-4 accent-[#7C6AE6]"
            />
            {dict.handoff.includeStarterPrompt}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleShare()}
              className="flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition hover:bg-[#FFF4E6]"
              style={{ borderColor: brandConfig.palette.light.borderSubtle }}
            >
              <Share2 className="h-3.5 w-3.5" />
              {copiedKey === 'share' ? dict.handoff.sharedSuccess : dict.handoff.shareBtn}
            </button>
            <button
              type="button"
              onClick={() => void handleCopy('main', copyPayload)}
              className="flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition hover:bg-[#FFF4E6]"
              style={{ borderColor: brandConfig.palette.light.borderSubtle }}
            >
              {copiedKey === 'main' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedKey === 'main' ? dict.handoff.copied : dict.handoff.copyOneTap}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white transition hover:brightness-105"
              style={{ backgroundColor: brandConfig.palette.light.accentPrimary }}
            >
              <Download className="h-3.5 w-3.5" />
              {dict.handoff.downloadMd}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
