import { Suspense, lazy, useEffect, useMemo } from 'react';
import { brandConfig } from './config/brand.config.js';
import { useIsMobile } from './hooks/useViewport.js';
import { formatTemplate, getDictionary } from './i18n/index.js';
import { detectWebGLSupport } from './scene3d/sceneUtils.js';
import { WebGLErrorBoundary } from './scene3d/WebGLErrorBoundary.js';
import { WebGLFallback2D } from './scene3d/WebGLFallback2D.js';
import { BadgeToast } from './components/badges/BadgeToast.js';
import { BadgesModal } from './components/badges/BadgesModal.js';
import { InspectorDrawer } from './components/desktop/InspectorDrawer.js';
import { NodePaletteDock } from './components/desktop/NodePaletteDock.js';
import { SettingsPanel } from './components/desktop/SettingsPanel.js';
import { TopToolbar } from './components/desktop/TopToolbar.js';
import { ValidatorBanner } from './components/desktop/ValidatorBanner.js';
import { PlaytestOverlay } from './components/gameplay/PlaytestOverlay.js';
import { HandoffModal } from './components/handoff/HandoffModal.js';
import { MobileNodeSheet } from './components/mobile/MobileNodeSheet.js';
import { MobileStepCardBuilder } from './components/mobile/MobileStepCardBuilder.js';
import { OnboardingModal } from './components/onboarding/OnboardingModal.js';
import { TemplateGalleryModal } from './components/onboarding/TemplateGalleryModal.js';
import { useStudioStore } from './store/useStudioStore.js';

const IsometricStage = lazy(() => import('./scene3d/IsometricStage.js'));

export function App() {
  const hydrateFromStorage = useStudioStore((s) => s.hydrateFromStorage);
  const renderMode = useStudioStore((s) => s.renderMode);
  const setRenderMode = useStudioStore((s) => s.setRenderMode);
  const activePanel = useStudioStore((s) => s.activePanel);
  const connectingFrom = useStudioStore((s) => s.connectingFrom);
  const cancelConnecting = useStudioStore((s) => s.cancelConnecting);
  const activeProject = useStudioStore((s) => s.activeProject);
  const uiLang = useStudioStore((s) => s.uiLang);
  const mobileViewMode = useStudioStore((s) => s.mobileViewMode);
  const setMobileViewMode = useStudioStore((s) => s.setMobileViewMode);
  const playtest = useStudioStore((s) => s.playtest);

  const isMobile = useIsMobile(768);
  const dict = getDictionary(uiLang);
  const webglSupported = useMemo(() => detectWebGLSupport(), []);

  useEffect(() => {
    void hydrateFromStorage();
  }, [hydrateFromStorage]);

  useEffect(() => {
    if (!webglSupported && renderMode === '3d') {
      setRenderMode('2d', 'webgl_unsupported');
    }
  }, [webglSupported, renderMode, setRenderMode]);

  const connectingNodeTitle = connectingFrom
    ? (activeProject.graph.nodes.find((n) => n.id === connectingFrom.nodeId)?.title ?? '')
    : '';

  const showMobileCards = isMobile && mobileViewMode === 'cards';

  return (
    <main
      className="relative h-full w-full overflow-hidden"
      style={{
        backgroundColor: brandConfig.palette.light.bgCanvas,
        color: brandConfig.palette.light.inkPrimary,
      }}
    >
      <h1 className="sr-only">
        {brandConfig.appName} — {brandConfig.tagline[uiLang]}
      </h1>

      {showMobileCards ? (
        <>
          <MobileStepCardBuilder />
          <MobileNodeSheet />
          {activePanel === 'settings' && <SettingsPanel />}
        </>
      ) : (
        <>
          {/* 3D Isometric Stage or Lightweight 2D Fallback */}
          <div className="h-full w-full">
            {renderMode === '3d' && webglSupported ? (
              <WebGLErrorBoundary onFallback={(reason) => setRenderMode('2d', reason)}>
                <Suspense
                  fallback={
                    <div className="flex h-full w-full items-center justify-center text-sm font-bold">
                      {dict.canvas.loading3d}
                    </div>
                  }
                >
                  <IsometricStage />
                </Suspense>
              </WebGLErrorBoundary>
            ) : (
              <WebGLFallback2D />
            )}
          </div>

          {/* Mobile back-to-cards pill when viewing Full 3D Map on phone */}
          {isMobile && mobileViewMode === 'map' ? (
            <button
              type="button"
              onClick={() => setMobileViewMode('cards')}
              className="fixed top-3 left-3 z-40 rounded-2xl border bg-white px-3.5 py-2 text-xs font-extrabold shadow-md"
              style={{ borderColor: brandConfig.palette.light.borderSubtle }}
            >
              {dict.mobile.backToCards}
            </button>
          ) : (
            <>
              <TopToolbar />
              <NodePaletteDock />
              <ValidatorBanner />
            </>
          )}

          {/* Connecting Mode Banner */}
          {connectingFrom && (
            <div
              className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-2xl border px-4 py-2 text-xs font-extrabold shadow-md"
              style={{
                backgroundColor: '#EDE9FE',
                borderColor: brandConfig.palette.light.accentPrimary,
                color: brandConfig.palette.light.inkPrimary,
              }}
            >
              <span>
                {formatTemplate(dict.canvas.connectingPrompt, { title: connectingNodeTitle })}
              </span>
              <button
                type="button"
                onClick={cancelConnecting}
                className="rounded-lg bg-white px-2 py-1 text-[11px] font-bold"
              >
                {dict.canvas.cancel}
              </button>
            </div>
          )}

          {/* Subtle desktop canvas tip */}
          {!connectingFrom && !playtest && !isMobile && (
            <div
              className="pointer-events-none fixed right-3 bottom-3 z-10 hidden rounded-full border px-3 py-1 text-[11px] font-semibold opacity-80 lg:block"
              style={{
                backgroundColor: 'rgba(255,255,255,0.85)',
                borderColor: brandConfig.palette.light.borderSubtle,
                color: brandConfig.palette.light.inkSecondary,
              }}
            >
              {dict.canvas.dragHint}
            </div>
          )}

          {/* Active Right-Hand Drawer */}
          {activePanel === 'inspector' && <InspectorDrawer />}
          {activePanel === 'settings' && <SettingsPanel />}
        </>
      )}

      {/* Global Wave 3 Overlays & Modals */}
      <PlaytestOverlay />
      <HandoffModal />
      <OnboardingModal />
      <TemplateGalleryModal />
      <BadgesModal />
      <BadgeToast />
    </main>
  );
}
