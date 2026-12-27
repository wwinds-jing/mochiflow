import {
  Flag,
  GitBranch,
  MessageCircleQuestion,
  Play,
  Repeat,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { CORE_NODE_TYPES, type CoreNodeType } from '@mochiflow/skill-engine';
import { brandConfig } from '../../config/brand.config.js';
import { getDictionary } from '../../i18n/index.js';
import { useStudioStore } from '../../store/useStudioStore.js';

const NODE_ICONS: Record<CoreNodeType, LucideIcon> = {
  start: Play,
  ask_input: MessageCircleQuestion,
  ai_action: Sparkles,
  condition: GitBranch,
  loop: Repeat,
  end: Flag,
};

export function NodePaletteDock() {
  const uiLang = useStudioStore((s) => s.uiLang);
  const selectedNodeId = useStudioStore((s) => s.selectedNodeId);
  const addNode = useStudioStore((s) => s.addNode);
  const dict = getDictionary(uiLang);

  return (
    <aside
      aria-label={dict.palette.title}
      className="fixed top-22 left-3 z-20 hidden w-48 rounded-3xl border p-3 shadow-sm sm:block"
      style={{
        backgroundColor: brandConfig.palette.light.surface,
        borderColor: brandConfig.palette.light.borderSubtle,
        color: brandConfig.palette.light.inkPrimary,
      }}
    >
      <div className="mb-2 px-1 text-xs font-extrabold">{dict.palette.title}</div>
      <div className="flex flex-col gap-1.5">
        {CORE_NODE_TYPES.map((nodeType) => {
          const Icon = NODE_ICONS[nodeType];
          const copy = dict.nodes[nodeType];
          return (
            <button
              key={nodeType}
              type="button"
              title={dict.palette.clickToAdd}
              onClick={() => addNode(nodeType, selectedNodeId ?? undefined)}
              className="flex items-start gap-2.5 rounded-2xl border p-2 text-left transition hover:-translate-y-0.5 hover:shadow-xs"
              style={{
                backgroundColor: brandConfig.palette.light.nodes[nodeType],
                borderColor: 'rgba(255,255,255,0.8)',
                color: brandConfig.palette.light.inkPrimary,
              }}
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/80">
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-extrabold">{copy.name}</span>
                <span className="block text-[10px] leading-tight opacity-85">{copy.hint}</span>
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
