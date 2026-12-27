import {
  Gamepad2,
  GitBranch,
  Languages,
  Lock,
  Repeat,
  ScrollText,
  Trophy,
  X,
  type LucideIcon,
} from 'lucide-react';
import { BADGE_DEFINITIONS, type BadgeDefinition } from '../../badges/badges.js';
import { brandConfig } from '../../config/brand.config.js';
import { formatTemplate, getDictionary } from '../../i18n/index.js';
import { useStudioStore } from '../../store/useStudioStore.js';

const BADGE_ICONS: Record<BadgeDefinition['icon'], LucideIcon> = {
  scroll: ScrollText,
  branch: GitBranch,
  repeat: Repeat,
  gamepad: Gamepad2,
  languages: Languages,
};

export function BadgesModal() {
  const open = useStudioStore((s) => s.badgesOpen);
  const unlockedBadges = useStudioStore((s) => s.unlockedBadges);
  const uiLang = useStudioStore((s) => s.uiLang);
  const setBadgesOpen = useStudioStore((s) => s.setBadgesOpen);

  const dict = getDictionary(uiLang);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D2A32]/30 p-4 backdrop-blur-[2px]">
      <div
        className="w-full max-w-lg rounded-3xl border p-5 shadow-2xl"
        style={{
          backgroundColor: brandConfig.palette.light.surface,
          borderColor: brandConfig.palette.light.borderSubtle,
          color: brandConfig.palette.light.inkPrimary,
        }}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#FEF08A]">
              <Trophy className="h-4 w-4 text-amber-800" />
            </span>
            <div>
              <h2 className="text-base font-extrabold">{dict.badges.title}</h2>
              <p className="text-xs" style={{ color: brandConfig.palette.light.inkSecondary }}>
                {formatTemplate(dict.badges.progressLabel, {
                  done: unlockedBadges.length,
                  total: BADGE_DEFINITIONS.length,
                })}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setBadgesOpen(false)}
            aria-label={dict.inspector.close}
            className="rounded-xl p-1.5 hover:bg-[#FFF4E6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          {BADGE_DEFINITIONS.map((badge) => {
            const isUnlocked = unlockedBadges.includes(badge.code);
            const Icon = BADGE_ICONS[badge.icon];
            const copy = dict.badges.items[badge.code];
            return (
              <div
                key={badge.code}
                className="flex items-center gap-3 rounded-2xl border p-3 transition"
                style={{
                  backgroundColor: isUnlocked ? badge.tint : '#FAF7F2',
                  borderColor: isUnlocked ? 'rgba(255,255,255,0.9)' : '#EFE6DA',
                  opacity: isUnlocked ? 1 : 0.65,
                }}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/85">
                  {isUnlocked ? (
                    <Icon
                      className="h-5 w-5"
                      style={{ color: brandConfig.palette.light.inkPrimary }}
                    />
                  ) : (
                    <Lock className="h-4 w-4 opacity-50" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold">{copy.name}</span>
                    {!isUnlocked && (
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold opacity-75">
                        {dict.badges.lockedHint}
                      </span>
                    )}
                  </div>
                  <p className="text-xs opacity-85">{copy.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
