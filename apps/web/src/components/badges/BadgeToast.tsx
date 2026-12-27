import { useEffect } from 'react';
import { Trophy, X } from 'lucide-react';
import { BADGE_DEFINITIONS } from '../../badges/badges.js';
import { brandConfig } from '../../config/brand.config.js';
import { getDictionary } from '../../i18n/index.js';
import { useStudioStore } from '../../store/useStudioStore.js';

export function BadgeToast() {
  const recentBadgeToast = useStudioStore((s) => s.recentBadgeToast);
  const uiLang = useStudioStore((s) => s.uiLang);
  const dismissBadgeToast = useStudioStore((s) => s.dismissBadgeToast);

  useEffect(() => {
    if (!recentBadgeToast) return;
    const timer = setTimeout(() => dismissBadgeToast(), 3800);
    return () => clearTimeout(timer);
  }, [recentBadgeToast, dismissBadgeToast]);

  if (!recentBadgeToast) return null;

  const dict = getDictionary(uiLang);
  const def = BADGE_DEFINITIONS.find((b) => b.code === recentBadgeToast);
  const copy = dict.badges.items[recentBadgeToast];

  return (
    <div
      role="status"
      className="fixed top-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-2xl border px-4 py-2.5 shadow-lg"
      style={{
        backgroundColor: def?.tint ?? '#FEF08A',
        borderColor: '#FFFFFF',
        color: brandConfig.palette.light.inkPrimary,
      }}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/85">
        <Trophy className="h-4 w-4 text-amber-700" />
      </span>
      <div className="min-w-0">
        <div className="text-[10px] font-bold uppercase tracking-wide opacity-80">
          {dict.badges.unlockedToast}
        </div>
        <div className="text-xs font-extrabold">{copy.name}</div>
      </div>
      <button
        type="button"
        onClick={dismissBadgeToast}
        aria-label={dict.inspector.close}
        className="rounded-lg p-1 hover:bg-white/60"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
