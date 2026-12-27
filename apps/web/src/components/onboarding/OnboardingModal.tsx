import { useState } from 'react';
import { LayoutGrid, Sparkles, X } from 'lucide-react';
import { brandConfig } from '../../config/brand.config.js';
import { getDictionary } from '../../i18n/index.js';
import { useStudioStore } from '../../store/useStudioStore.js';

function MochiAvatarSvg() {
  return (
    <svg viewBox="0 0 120 100" className="h-20 w-24" aria-hidden="true">
      {/* Ears */}
      <path d="M26 38 L36 12 L52 30 Z" fill="#FFFDF9" stroke="#EFE6DA" strokeWidth="3" />
      <path d="M94 38 L84 12 L68 30 Z" fill="#FFFDF9" stroke="#EFE6DA" strokeWidth="3" />
      <path d="M33 34 L39 19 L48 30 Z" fill="#FED7AA" />
      <path d="M87 34 L81 19 L72 30 Z" fill="#FED7AA" />
      {/* Sprout */}
      <path
        d="M60 22 Q60 10 68 8"
        fill="none"
        stroke="#34D399"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <ellipse cx="73" cy="8" rx="7" ry="4" fill="#6EE7B7" transform="rotate(-18 73 8)" />
      {/* Body */}
      <ellipse cx="60" cy="58" rx="44" ry="34" fill="#FFFDF9" stroke="#EFE6DA" strokeWidth="3" />
      {/* Blush */}
      <ellipse cx="36" cy="64" rx="7" ry="4.5" fill="#FDA4AF" opacity="0.7" />
      <ellipse cx="84" cy="64" rx="7" ry="4.5" fill="#FDA4AF" opacity="0.7" />
      {/* Eyes */}
      <circle cx="44" cy="54" r="4.5" fill="#2D2A32" />
      <circle cx="76" cy="54" r="4.5" fill="#2D2A32" />
      {/* Smile */}
      <path
        d="M53 64 Q60 70 67 64"
        fill="none"
        stroke="#2D2A32"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function OnboardingModal() {
  const onboardingOpen = useStudioStore((s) => s.onboardingOpen);
  const uiLang = useStudioStore((s) => s.uiLang);
  const markOnboardingSeen = useStudioStore((s) => s.markOnboardingSeen);
  const setTemplateGalleryOpen = useStudioStore((s) => s.setTemplateGalleryOpen);

  const [step, setStep] = useState<number>(-1); // -1 = welcome screen, 0..3 = tour steps
  const dict = getDictionary(uiLang);

  if (!onboardingOpen) return null;

  const closeAndRemember = () => {
    setStep(-1);
    markOnboardingSeen();
  };

  const currentTourStep = step >= 0 ? dict.onboarding.steps[step] : undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D2A32]/30 p-4 backdrop-blur-[2px]">
      <div
        className="w-full max-w-md rounded-3xl border p-6 shadow-2xl"
        style={{
          backgroundColor: brandConfig.palette.light.surface,
          borderColor: brandConfig.palette.light.borderSubtle,
          color: brandConfig.palette.light.inkPrimary,
        }}
      >
        <div className="flex items-start justify-between">
          <div className="mx-auto">
            <MochiAvatarSvg />
          </div>
          <button
            type="button"
            onClick={closeAndRemember}
            aria-label={dict.onboarding.skip}
            className="rounded-xl p-1.5 hover:bg-[#FFF4E6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step < 0 ? (
          <div className="mt-2 space-y-4 text-center">
            <h2 className="text-xl font-extrabold">{dict.onboarding.welcomeTitle}</h2>
            <p
              className="text-sm leading-relaxed"
              style={{ color: brandConfig.palette.light.inkSecondary }}
            >
              {dict.onboarding.welcomeSubtitle}
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setStep(0)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-extrabold text-white transition hover:brightness-105"
                style={{ backgroundColor: brandConfig.palette.light.accentPrimary }}
              >
                <Sparkles className="h-4 w-4" />
                {dict.onboarding.startTour}
              </button>
              <button
                type="button"
                onClick={() => {
                  closeAndRemember();
                  setTemplateGalleryOpen(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border py-2.5 text-sm font-bold transition hover:bg-[#FFF4E6]"
                style={{ borderColor: brandConfig.palette.light.borderSubtle }}
              >
                <LayoutGrid className="h-4 w-4" />
                {dict.onboarding.pickTemplate}
              </button>
              <button
                type="button"
                onClick={closeAndRemember}
                className="py-1 text-xs font-bold opacity-70 hover:opacity-100"
              >
                {dict.onboarding.skip}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-2 space-y-4">
            <div className="flex justify-center gap-1.5">
              {dict.onboarding.steps.map((_, idx) => (
                <span
                  key={idx}
                  className="h-2 rounded-full transition-all"
                  style={{
                    width: idx === step ? 24 : 8,
                    backgroundColor:
                      idx === step ? brandConfig.palette.light.accentPrimary : '#EFE6DA',
                  }}
                />
              ))}
            </div>
            <div className="text-center">
              <h2 className="text-base font-extrabold">{currentTourStep?.title}</h2>
              <p
                className="mt-1.5 text-sm leading-relaxed"
                style={{ color: brandConfig.palette.light.inkSecondary }}
              >
                {currentTourStep?.desc}
              </p>
            </div>
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="rounded-xl border px-3 py-2 text-xs font-bold hover:bg-[#FFF4E6]"
                style={{ borderColor: brandConfig.palette.light.borderSubtle }}
              >
                {dict.onboarding.back}
              </button>
              {step < dict.onboarding.steps.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => s + 1)}
                  className="rounded-xl px-4 py-2 text-xs font-extrabold text-white"
                  style={{ backgroundColor: brandConfig.palette.light.accentPrimary }}
                >
                  {dict.onboarding.next}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={closeAndRemember}
                  className="rounded-xl px-4 py-2 text-xs font-extrabold text-white"
                  style={{ backgroundColor: '#10B981' }}
                >
                  {dict.onboarding.done}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
