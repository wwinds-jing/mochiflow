import { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ClipboardList,
  Mail,
  MapPin,
  MessageSquare,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react';
import { STARTER_TEMPLATES_META, type StarterTemplateMeta } from '@mochiflow/skill-engine';
import { brandConfig } from '../../config/brand.config.js';
import { getDictionary } from '../../i18n/index.js';
import { useStudioStore } from '../../store/useStudioStore.js';

const ICON_MAP: Record<string, LucideIcon> = {
  sparkles: Sparkles,
  'clipboard-list': ClipboardList,
  'message-square': MessageSquare,
  mail: Mail,
  'map-pin': MapPin,
  'book-open': BookOpen,
  'bar-chart-3': BarChart3,
};

const CATEGORIES: Array<'all' | StarterTemplateMeta['category']> = [
  'all',
  'content',
  'productivity',
  'career',
  'support',
  'lifestyle',
  'learning',
];

export function TemplateGalleryModal() {
  const open = useStudioStore((s) => s.templateGalleryOpen);
  const uiLang = useStudioStore((s) => s.uiLang);
  const outputLanguage = useStudioStore((s) => s.activeProject.settings.outputLanguage);
  const loadTemplate = useStudioStore((s) => s.loadTemplate);
  const setTemplateGalleryOpen = useStudioStore((s) => s.setTemplateGalleryOpen);

  const [category, setCategory] = useState<'all' | StarterTemplateMeta['category']>('all');
  const dict = getDictionary(uiLang);

  if (!open) return null;

  const filtered =
    category === 'all'
      ? STARTER_TEMPLATES_META
      : STARTER_TEMPLATES_META.filter((tpl) => tpl.category === category);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D2A32]/30 p-4 backdrop-blur-[2px]">
      <div
        className="flex max-h-[86vh] w-full max-w-3xl flex-col rounded-3xl border shadow-2xl"
        style={{
          backgroundColor: brandConfig.palette.light.surface,
          borderColor: brandConfig.palette.light.borderSubtle,
          color: brandConfig.palette.light.inkPrimary,
        }}
      >
        <div
          className="flex items-start justify-between border-b px-5 py-4"
          style={{ borderColor: brandConfig.palette.light.borderSubtle }}
        >
          <div>
            <h2 className="text-lg font-extrabold">{dict.gallery.title}</h2>
            <p className="text-xs" style={{ color: brandConfig.palette.light.inkSecondary }}>
              {dict.gallery.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTemplateGalleryOpen(false)}
            aria-label={dict.inspector.close}
            className="rounded-xl p-1.5 hover:bg-[#FFF4E6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 px-5 pt-3">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className="rounded-full border px-3 py-1 text-xs font-bold transition"
              style={{
                borderColor:
                  category === cat
                    ? brandConfig.palette.light.accentPrimary
                    : brandConfig.palette.light.borderSubtle,
                backgroundColor: category === cat ? '#EDE9FE' : '#FFFBF5',
              }}
            >
              {cat === 'all' ? dict.gallery.allCategories : dict.gallery.categories[cat]}
            </button>
          ))}
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2">
          {filtered.map((tpl) => {
            const Icon = ICON_MAP[tpl.icon] ?? Sparkles;
            return (
              <div
                key={tpl.id}
                className="flex flex-col justify-between rounded-2xl border p-4 transition hover:shadow-sm"
                style={{
                  backgroundColor: brandConfig.palette.light.bgCanvas,
                  borderColor: brandConfig.palette.light.borderSubtle,
                }}
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-xs">
                      <Icon
                        className="h-4 w-4"
                        style={{ color: brandConfig.palette.light.accentPrimary }}
                      />
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold">
                      {dict.gallery.difficulty[tpl.difficulty]}
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold">{tpl.title[uiLang]}</h3>
                  <p
                    className="mt-1 text-xs leading-relaxed"
                    style={{ color: brandConfig.palette.light.inkSecondary }}
                  >
                    {tpl.summary[uiLang]}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {tpl.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-[#EFE6DA]/70 px-1.5 py-0.5 text-[10px] font-semibold"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    loadTemplate(tpl.id, outputLanguage);
                    setTemplateGalleryOpen(false);
                  }}
                  className="mt-3 w-full rounded-xl py-2 text-xs font-extrabold text-white transition hover:brightness-105"
                  style={{ backgroundColor: brandConfig.palette.light.accentPrimary }}
                >
                  {dict.gallery.useTemplate}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
