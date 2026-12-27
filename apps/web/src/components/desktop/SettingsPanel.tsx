import { X } from 'lucide-react';
import {
  APPROVAL_MODES,
  OUTPUT_FORMATS,
  TARGET_AI_PROFILES,
  TONE_PRESETS,
} from '@mochiflow/skill-engine';
import { brandConfig } from '../../config/brand.config.js';
import { getDictionary } from '../../i18n/index.js';
import { useStudioStore } from '../../store/useStudioStore.js';

export function SettingsPanel() {
  const settings = useStudioStore((s) => s.activeProject.settings);
  const uiLang = useStudioStore((s) => s.uiLang);
  const updateSettings = useStudioStore((s) => s.updateSettings);
  const setActivePanel = useStudioStore((s) => s.setActivePanel);

  const dict = getDictionary(uiLang);

  return (
    <aside
      className="fixed top-20 right-3 bottom-3 z-30 flex w-[360px] max-w-[94vw] flex-col rounded-3xl border shadow-lg"
      style={{
        backgroundColor: brandConfig.palette.light.surface,
        borderColor: brandConfig.palette.light.borderSubtle,
        color: brandConfig.palette.light.inkPrimary,
      }}
    >
      <div
        className="flex items-start justify-between border-b px-4 py-3"
        style={{ borderColor: brandConfig.palette.light.borderSubtle }}
      >
        <div>
          <h2 className="text-sm font-extrabold">{dict.settings.title}</h2>
          <p className="text-[11px]" style={{ color: brandConfig.palette.light.inkSecondary }}>
            {dict.settings.subtitle}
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

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 text-xs">
        {/* Layer 1: Independent Output Language */}
        <section className="space-y-1.5">
          <label className="block font-extrabold">{dict.settings.outputLanguage}</label>
          <p className="text-[11px]" style={{ color: brandConfig.palette.light.inkSecondary }}>
            {dict.settings.outputLanguageNote}
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {(['vi', 'en'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => updateSettings({ outputLanguage: lang })}
                className="rounded-xl border px-3 py-2 font-bold transition"
                style={{
                  borderColor:
                    settings.outputLanguage === lang
                      ? brandConfig.palette.light.accentPrimary
                      : brandConfig.palette.light.borderSubtle,
                  backgroundColor: settings.outputLanguage === lang ? '#EDE9FE' : '#FFFBF5',
                }}
              >
                {lang === 'vi' ? dict.settings.langVi : dict.settings.langEn}
              </button>
            ))}
          </div>
        </section>

        {/* Markup Style: Hybrid Semantic XML vs Pure Markdown */}
        <section className="space-y-1.5">
          <label className="block font-extrabold">{dict.settings.markupStyle}</label>
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => updateSettings({ markupStyle: 'hybrid_xml' })}
              className="w-full rounded-xl border p-2.5 text-left transition"
              style={{
                borderColor:
                  settings.markupStyle === 'hybrid_xml'
                    ? brandConfig.palette.light.accentPrimary
                    : brandConfig.palette.light.borderSubtle,
                backgroundColor: settings.markupStyle === 'hybrid_xml' ? '#EDE9FE' : '#FFFBF5',
              }}
            >
              <div className="font-extrabold">{dict.settings.markupHybrid}</div>
              <div
                className="mt-0.5 text-[11px]"
                style={{ color: brandConfig.palette.light.inkSecondary }}
              >
                {dict.settings.markupHybridHint}
              </div>
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ markupStyle: 'pure_markdown' })}
              className="w-full rounded-xl border p-2.5 text-left transition"
              style={{
                borderColor:
                  settings.markupStyle === 'pure_markdown'
                    ? brandConfig.palette.light.accentPrimary
                    : brandConfig.palette.light.borderSubtle,
                backgroundColor: settings.markupStyle === 'pure_markdown' ? '#EDE9FE' : '#FFFBF5',
              }}
            >
              <div className="font-extrabold">{dict.settings.markupPure}</div>
              <div
                className="mt-0.5 text-[11px]"
                style={{ color: brandConfig.palette.light.inkSecondary }}
              >
                {dict.settings.markupPureHint}
              </div>
            </button>
          </div>
        </section>

        {/* Target AI Profile */}
        <section className="space-y-1.5">
          <label className="block font-extrabold">{dict.settings.targetAi}</label>
          <div className="grid grid-cols-2 gap-1.5">
            {TARGET_AI_PROFILES.map((profile) => (
              <button
                key={profile}
                type="button"
                onClick={() => updateSettings({ targetAi: profile })}
                className="rounded-xl border px-3 py-1.5 font-bold capitalize transition"
                style={{
                  borderColor:
                    settings.targetAi === profile
                      ? brandConfig.palette.light.accentPrimary
                      : brandConfig.palette.light.borderSubtle,
                  backgroundColor: settings.targetAi === profile ? '#EDE9FE' : '#FFFBF5',
                }}
              >
                {profile}
              </button>
            ))}
          </div>
        </section>

        {/* Tone Preset */}
        <section className="space-y-1.5">
          <label htmlFor="mf-tone" className="block font-extrabold">
            {dict.settings.tone}
          </label>
          <select
            id="mf-tone"
            value={settings.tone}
            onChange={(e) => updateSettings({ tone: e.target.value as typeof settings.tone })}
            className="w-full rounded-xl border bg-[#FFFBF5] px-3 py-2 font-semibold outline-none focus:border-[#7C6AE6]"
            style={{ borderColor: brandConfig.palette.light.borderSubtle }}
          >
            {TONE_PRESETS.map((tone) => (
              <option key={tone} value={tone}>
                {dict.settings.tones[tone]}
              </option>
            ))}
          </select>
        </section>

        {/* Strict Handshake Protocol */}
        <section
          className="rounded-2xl border bg-[#FFFBF5] p-3"
          style={{ borderColor: brandConfig.palette.light.borderSubtle }}
        >
          <label className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={settings.strictHandshake}
              onChange={(e) => updateSettings({ strictHandshake: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-[#7C6AE6]"
            />
            <span>
              <span className="block font-extrabold">{dict.settings.strictHandshake}</span>
              <span
                className="block text-[11px]"
                style={{ color: brandConfig.palette.light.inkSecondary }}
              >
                {dict.settings.strictHandshakeHint}
              </span>
            </span>
          </label>
        </section>

        {/* Approval Mode */}
        <section className="space-y-1.5">
          <label htmlFor="mf-approval" className="block font-extrabold">
            {dict.settings.approvalMode}
          </label>
          <select
            id="mf-approval"
            value={settings.approvalMode}
            onChange={(e) =>
              updateSettings({ approvalMode: e.target.value as typeof settings.approvalMode })
            }
            className="w-full rounded-xl border bg-[#FFFBF5] px-3 py-2 font-semibold outline-none focus:border-[#7C6AE6]"
            style={{ borderColor: brandConfig.palette.light.borderSubtle }}
          >
            {APPROVAL_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {dict.settings.approvalModes[mode]}
              </option>
            ))}
          </select>
        </section>

        {/* Output Format */}
        <section className="space-y-1.5">
          <label htmlFor="mf-format" className="block font-extrabold">
            {dict.settings.outputFormat}
          </label>
          <select
            id="mf-format"
            value={settings.outputFormat}
            onChange={(e) =>
              updateSettings({ outputFormat: e.target.value as typeof settings.outputFormat })
            }
            className="w-full rounded-xl border bg-[#FFFBF5] px-3 py-2 font-semibold outline-none focus:border-[#7C6AE6]"
            style={{ borderColor: brandConfig.palette.light.borderSubtle }}
          >
            {OUTPUT_FORMATS.map((fmt) => (
              <option key={fmt} value={fmt}>
                {dict.settings.outputFormats[fmt]}
              </option>
            ))}
          </select>
          {settings.outputFormat === 'custom' && (
            <input
              type="text"
              value={settings.customOutputFormat ?? ''}
              onChange={(e) => updateSettings({ customOutputFormat: e.target.value })}
              placeholder={dict.settings.customOutputFormat}
              className="w-full rounded-xl border bg-[#FFFBF5] px-3 py-2 outline-none focus:border-[#7C6AE6]"
              style={{ borderColor: brandConfig.palette.light.borderSubtle }}
            />
          )}
        </section>

        {/* Metadata Header & Quick Start */}
        <section
          className="space-y-2 rounded-2xl border bg-[#FFFBF5] p-3"
          style={{ borderColor: brandConfig.palette.light.borderSubtle }}
        >
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={settings.includeMetadataHeader}
              onChange={(e) => updateSettings({ includeMetadataHeader: e.target.checked })}
              className="h-4 w-4 accent-[#7C6AE6]"
            />
            <span className="font-bold">{dict.settings.includeMetadataHeader}</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={settings.includeQuickStartGuide}
              onChange={(e) => updateSettings({ includeQuickStartGuide: e.target.checked })}
              className="h-4 w-4 accent-[#7C6AE6]"
            />
            <span className="font-bold">{dict.settings.includeQuickStartGuide}</span>
          </label>
        </section>

        {/* Author, Version, Model Hint */}
        <section className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="mf-author" className="mb-1 block font-bold">
              {dict.settings.author}
            </label>
            <input
              id="mf-author"
              type="text"
              value={settings.author ?? ''}
              onChange={(e) => updateSettings({ author: e.target.value })}
              className="w-full rounded-xl border bg-[#FFFBF5] px-2.5 py-1.5 outline-none focus:border-[#7C6AE6]"
              style={{ borderColor: brandConfig.palette.light.borderSubtle }}
            />
          </div>
          <div>
            <label htmlFor="mf-version" className="mb-1 block font-bold">
              {dict.settings.version}
            </label>
            <input
              id="mf-version"
              type="text"
              value={settings.version}
              onChange={(e) => updateSettings({ version: e.target.value })}
              className="w-full rounded-xl border bg-[#FFFBF5] px-2.5 py-1.5 outline-none focus:border-[#7C6AE6]"
              style={{ borderColor: brandConfig.palette.light.borderSubtle }}
            />
          </div>
        </section>

        <section>
          <label htmlFor="mf-model-hint" className="mb-1 block font-bold">
            {dict.settings.recommendedModelHint}
          </label>
          <input
            id="mf-model-hint"
            type="text"
            value={settings.recommendedModelHint ?? ''}
            onChange={(e) => updateSettings({ recommendedModelHint: e.target.value })}
            className="w-full rounded-xl border bg-[#FFFBF5] px-2.5 py-1.5 outline-none focus:border-[#7C6AE6]"
            style={{ borderColor: brandConfig.palette.light.borderSubtle }}
          />
        </section>
      </div>
    </aside>
  );
}
