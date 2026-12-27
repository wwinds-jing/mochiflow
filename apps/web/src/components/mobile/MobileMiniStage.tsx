import { Suspense, Component, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { Map as MapIcon, Play } from 'lucide-react';
import type { MascotMood } from '@mochiflow/skill-engine';
import { brandConfig } from '../../config/brand.config.js';
import { formatTemplate, getDictionary } from '../../i18n/index.js';
import { MochiMascot3D } from '../../scene3d/MochiMascot3D.js';
import { detectWebGLSupport } from '../../scene3d/sceneUtils.js';
import { useStudioStore } from '../../store/useStudioStore.js';

class MiniStageBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { err: boolean }
> {
  state = { err: false };
  static getDerivedStateFromError() {
    return { err: true };
  }
  render() {
    return this.state.err ? this.props.fallback : this.props.children;
  }
}

function SvgMochiFallback({ mood }: { mood: MascotMood }) {
  return (
    <svg viewBox="0 0 100 84" className="h-16 w-20" aria-hidden="true">
      <path d="M22 32 L30 10 L44 26 Z" fill="#FFFDF9" stroke="#EFE6DA" strokeWidth="3" />
      <path d="M78 32 L70 10 L56 26 Z" fill="#FFFDF9" stroke="#EFE6DA" strokeWidth="3" />
      <ellipse cx="50" cy="48" rx="36" ry="28" fill="#FFFDF9" stroke="#EFE6DA" strokeWidth="3" />
      <ellipse cx="30" cy="54" rx="6" ry="3.8" fill="#FDA4AF" opacity="0.7" />
      <ellipse cx="70" cy="54" rx="6" ry="3.8" fill="#FDA4AF" opacity="0.7" />
      <circle cx="38" cy="46" r="4" fill={mood === 'warning' ? '#BE123C' : '#2D2A32'} />
      <circle cx="62" cy="46" r="4" fill={mood === 'warning' ? '#BE123C' : '#2D2A32'} />
      <path
        d={mood === 'warning' ? 'M43 58 Q50 53 57 58' : 'M43 55 Q50 61 57 55'}
        fill="none"
        stroke="#2D2A32"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MobileMiniStage() {
  const validation = useStudioStore((s) => s.validation);
  const playtest = useStudioStore((s) => s.playtest);
  const uiLang = useStudioStore((s) => s.uiLang);
  const startPlaytest = useStudioStore((s) => s.startPlaytest);
  const setMobileViewMode = useStudioStore((s) => s.setMobileViewMode);

  const dict = getDictionary(uiLang);
  const webglOk = detectWebGLSupport();

  const mood: MascotMood = playtest ? playtest.mascotMood : validation.valid ? 'happy' : 'warning';

  const speech = playtest
    ? dict.mobile.mochiPlaytesting
    : validation.valid
      ? dict.mobile.mochiReady
      : formatTemplate(dict.mobile.mochiNeedsFix, { count: validation.errors.length });

  return (
    <section
      className="flex h-28 items-center gap-2.5 rounded-3xl border px-3 shadow-xs"
      style={{
        backgroundColor: brandConfig.palette.light.surfaceSoft,
        borderColor: brandConfig.palette.light.borderSubtle,
        color: brandConfig.palette.light.inkPrimary,
      }}
    >
      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-[#FFFBF5]">
        {webglOk ? (
          <MiniStageBoundary
            fallback={
              <div className="flex h-full items-center justify-center">
                <SvgMochiFallback mood={mood} />
              </div>
            }
          >
            <Suspense
              fallback={
                <div className="flex h-full items-center justify-center">
                  <SvgMochiFallback mood={mood} />
                </div>
              }
            >
              <Canvas
                dpr={[1, 1.5]}
                frameloop={playtest ? 'always' : 'demand'}
                camera={{ position: [0, 1.2, 3.2], fov: 35 }}
              >
                <color attach="background" args={['#FFFBF5']} />
                <ambientLight intensity={0.9} />
                <directionalLight position={[3, 5, 4]} intensity={0.8} />
                <MochiMascot3D
                  mood={mood}
                  targetPosition={[0, -0.35, 0]}
                  scale={1.1}
                  animate={playtest !== null}
                />
              </Canvas>
            </Suspense>
          </MiniStageBoundary>
        ) : (
          <div className="flex h-full items-center justify-center">
            <SvgMochiFallback mood={mood} />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <p className="line-clamp-2 text-xs leading-snug font-bold">{speech}</p>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={startPlaytest}
            className="flex min-h-[36px] items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-extrabold text-white"
            style={{ backgroundColor: '#10B981' }}
          >
            <Play className="h-3 w-3" />
            {dict.playtest.playtestBtn}
          </button>
          <button
            type="button"
            onClick={() => setMobileViewMode('map')}
            className="flex min-h-[36px] items-center gap-1 rounded-xl border bg-white px-2.5 py-1 text-[11px] font-extrabold"
            style={{ borderColor: brandConfig.palette.light.borderSubtle }}
          >
            <MapIcon className="h-3 w-3" />
            {dict.mobile.map3dTab}
          </button>
        </div>
      </div>
    </section>
  );
}
