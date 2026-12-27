import { useMemo, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { compileSkill } from '@mochiflow/skill-engine';
import { brandConfig } from '../../config/brand.config.js';
import { formatTemplate, getDictionary } from '../../i18n/index.js';
import { useStudioStore } from '../../store/useStudioStore.js';

export function QuickPreviewDrawer() {
  const activeProject = useStudioStore((s) => s.activeProject);
  const uiLang = useStudioStore((s) => s.uiLang);
  const setActivePanel = useStudioStore((s) => s.setActivePanel);

  const dict = getDictionary(uiLang);
  const [tab, setTab] = useState<'markdown' | 'polish'>('markdown');
  const [copied, setCopied] = useState(false);

  const compiled = useMemo(() => compileSkill(activeProject), [activeProject]);
  const content = tab === 'markdown' ? compiled.markdown : compiled.selfPolishPrompt;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked in non-HTTPS test context
    }
  };

  const handleDownload = () => {
    const blob = new Blob([compiled.markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = compiled.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <aside
      className="fixed top-20 right-3 bottom-3 z-30 flex w-[460px] max-w-[94vw] flex-col rounded-3xl border shadow-lg"
      style={{
        backgroundColor: brandConfig.palette.light.surface,
        borderColor: brandConfig.palette.light.borderSubtle,
        color: brandConfig.palette.light.inkPrimary,
      }}
    >
      <div
        className="flex items-center justify-between border-b px-4 py-3"
        style={{ borderColor: brandConfig.palette.light.borderSubtle }}
      >
        <div>
          <h2 className="text-sm font-extrabold">{dict.preview.title}</h2>
          <p className="text-[11px]" style={{ color: brandConfig.palette.light.inkSecondary }}>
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
          onClick={() => setActivePanel(null)}
          aria-label={dict.inspector.close}
          className="rounded-xl p-1.5 transition hover:bg-[#FFF4E6]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {!compiled.validation.valid && (
        <div className="mx-4 mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-900">
          {formatTemplate(dict.preview.validationWarn, {
            count: compiled.validation.errors.length,
          })}
        </div>
      )}

      <div className="flex gap-1 px-4 pt-3">
        <button
          type="button"
          onClick={() => setTab('markdown')}
          className="rounded-xl px-3 py-1.5 text-xs font-bold transition"
          style={{
            backgroundColor: tab === 'markdown' ? '#DDD6FE' : '#FFF4E6',
            color: brandConfig.palette.light.inkPrimary,
          }}
        >
          {dict.preview.tabMarkdown}
        </button>
        <button
          type="button"
          onClick={() => setTab('polish')}
          className="rounded-xl px-3 py-1.5 text-xs font-bold transition"
          style={{
            backgroundColor: tab === 'polish' ? '#DDD6FE' : '#FFF4E6',
            color: brandConfig.palette.light.inkPrimary,
          }}
        >
          {dict.preview.tabSelfPolish}
        </button>
      </div>

      <div className="min-h-0 flex-1 p-4">
        <pre
          className="h-full overflow-auto rounded-2xl border p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap"
          style={{
            backgroundColor: brandConfig.palette.light.bgCanvas,
            borderColor: brandConfig.palette.light.borderSubtle,
            color: brandConfig.palette.light.inkPrimary,
          }}
        >
          {content}
        </pre>
      </div>

      <div
        className="flex items-center justify-end gap-2 border-t px-4 py-3"
        style={{ borderColor: brandConfig.palette.light.borderSubtle }}
      >
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition hover:bg-[#FFF4E6]"
          style={{ borderColor: brandConfig.palette.light.borderSubtle }}
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          {copied ? dict.preview.copied : dict.preview.copy}
        </button>
        <button
          type="button"
          onClick={handleDownload}
          className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold text-white transition hover:brightness-105"
          style={{ backgroundColor: brandConfig.palette.light.accentPrimary }}
        >
          <Download className="h-3.5 w-3.5" />
          {dict.preview.download}
        </button>
      </div>
    </aside>
  );
}
