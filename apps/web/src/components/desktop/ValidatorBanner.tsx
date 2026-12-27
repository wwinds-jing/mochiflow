import { useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { brandConfig } from '../../config/brand.config.js';
import { formatTemplate, getDictionary } from '../../i18n/index.js';
import { useStudioStore } from '../../store/useStudioStore.js';

export function ValidatorBanner() {
  const validation = useStudioStore((s) => s.validation);
  const uiLang = useStudioStore((s) => s.uiLang);
  const focusNode = useStudioStore((s) => s.focusNode);
  const [expanded, setExpanded] = useState(false);

  const dict = getDictionary(uiLang);
  const hasErrors = validation.errors.length > 0;
  const hasWarnings = validation.warnings.length > 0;

  return (
    <div className="fixed bottom-3 left-3 z-20 flex max-w-sm flex-col gap-2">
      {expanded && (
        <div
          className="max-h-72 overflow-y-auto rounded-2xl border p-3 shadow-lg"
          style={{
            backgroundColor: brandConfig.palette.light.surface,
            borderColor: brandConfig.palette.light.borderSubtle,
            color: brandConfig.palette.light.inkPrimary,
          }}
        >
          {validation.issues.length === 0 ? (
            <div className="flex items-start gap-2 text-xs font-semibold text-emerald-800">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{dict.validator.noIssues}</span>
            </div>
          ) : (
            <div className="space-y-2">
              <div
                className="text-[11px] font-semibold"
                style={{ color: brandConfig.palette.light.inkSecondary }}
              >
                {dict.validator.clickToFocus}
              </div>
              {validation.issues.map((issue, idx) => (
                <button
                  key={`${issue.code}-${issue.nodeId ?? 'g'}-${idx}`}
                  type="button"
                  onClick={() => {
                    if (issue.nodeId) focusNode(issue.nodeId);
                  }}
                  className="w-full rounded-xl border p-2 text-left transition hover:bg-[#FFFBF5]"
                  style={{
                    borderColor: issue.severity === 'error' ? '#FECDD3' : '#FDE68A',
                    backgroundColor: issue.severity === 'error' ? '#FFF1F2' : '#FFFBEB',
                  }}
                >
                  <div className="text-xs font-extrabold">{issue.message[uiLang]}</div>
                  <div
                    className="mt-0.5 text-[11px]"
                    style={{ color: brandConfig.palette.light.inkSecondary }}
                  >
                    {issue.suggestion[uiLang]}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-extrabold shadow-sm transition hover:shadow-md"
        style={{
          backgroundColor: hasErrors ? '#FFF1F2' : hasWarnings ? '#FFFBEB' : '#ECFDF5',
          borderColor: hasErrors ? '#FDA4AF' : hasWarnings ? '#FCD34D' : '#6EE7B7',
          color: brandConfig.palette.light.inkPrimary,
        }}
      >
        {hasErrors ? (
          <AlertCircle className="h-4 w-4 text-rose-600" />
        ) : (
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        )}
        <span>
          {hasErrors
            ? formatTemplate(dict.validator.errorCount, { count: validation.errors.length })
            : dict.validator.validTitle}
          {hasWarnings
            ? ` · ${formatTemplate(dict.validator.warningCount, { count: validation.warnings.length })}`
            : ''}
        </span>
        {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}
