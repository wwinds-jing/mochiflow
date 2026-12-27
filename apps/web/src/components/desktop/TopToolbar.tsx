import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Download,
  FileCode2,
  FilePlus2,
  FolderOpen,
  HelpCircle,
  LayoutGrid,
  LocateFixed,
  Play,
  Redo2,
  Settings,
  Sparkles,
  Trophy,
  Undo2,
  Upload,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { STARTER_TEMPLATES_META } from '@mochiflow/skill-engine';
import { brandConfig } from '../../config/brand.config.js';
import { usePwaStatus } from '../../hooks/usePwaStatus.js';
import { getDictionary } from '../../i18n/index.js';
import { serializeProjectToJson } from '../../storage/projectStorage.js';
import { useStudioStore } from '../../store/useStudioStore.js';

export function TopToolbar() {
  const activeProject = useStudioStore((s) => s.activeProject);
  const projects = useStudioStore((s) => s.projects);
  const pastLen = useStudioStore((s) => s.past.length);
  const futureLen = useStudioStore((s) => s.future.length);
  const uiLang = useStudioStore((s) => s.uiLang);
  const renderMode = useStudioStore((s) => s.renderMode);
  const soundEnabled = useStudioStore((s) => s.soundEnabled);
  const activePanel = useStudioStore((s) => s.activePanel);
  const unlockedBadgesCount = useStudioStore((s) => s.unlockedBadges.length);

  const updateProjectMeta = useStudioStore((s) => s.updateProjectMeta);
  const createBlankProject = useStudioStore((s) => s.createBlankProject);
  const loadTemplate = useStudioStore((s) => s.loadTemplate);
  const selectProject = useStudioStore((s) => s.selectProject);
  const importProjectJson = useStudioStore((s) => s.importProjectJson);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);
  const cancelConnecting = useStudioStore((s) => s.cancelConnecting);
  const setRenderMode = useStudioStore((s) => s.setRenderMode);
  const requestCenterCamera = useStudioStore((s) => s.requestCenterCamera);
  const setUiLang = useStudioStore((s) => s.setUiLang);
  const toggleSound = useStudioStore((s) => s.toggleSound);
  const setActivePanel = useStudioStore((s) => s.setActivePanel);
  const startPlaytest = useStudioStore((s) => s.startPlaytest);
  const startGenerateFlow = useStudioStore((s) => s.startGenerateFlow);
  const setBadgesOpen = useStudioStore((s) => s.setBadgesOpen);
  const setOnboardingOpen = useStudioStore((s) => s.setOnboardingOpen);
  const setTemplateGalleryOpen = useStudioStore((s) => s.setTemplateGalleryOpen);

  const { isOnline, canInstall, promptInstall } = usePwaStatus();
  const dict = getDictionary(uiLang);
  const [menuOpen, setMenuOpen] = useState<'templates' | 'projects' | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Global keyboard shortcuts (Undo/Redo/Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if (e.key === 'Escape') {
        cancelConnecting();
        setMenuOpen(null);
        return;
      }

      if (isEditingText) return;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (
        (mod && e.key.toLowerCase() === 'z' && e.shiftKey) ||
        (mod && e.key.toLowerCase() === 'y')
      ) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, cancelConnecting]);

  const handleExportJson = () => {
    const json = serializeProjectToJson(activeProject);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject.id}.mochiflow.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const res = importProjectJson(text);
    if (!res.ok) {
      setImportError(`${dict.toolbar.importErrorPrefix}: ${res.error}`);
      setTimeout(() => setImportError(null), 5000);
    } else {
      setImportError(null);
    }
  };

  return (
    <header className="pointer-events-none fixed top-3 right-3 left-3 z-30 flex flex-wrap items-center justify-between gap-2">
      {/* Left: Brand + Active Title + Project / Template Menus */}
      <div
        className="pointer-events-auto relative flex items-center gap-2 rounded-2xl border px-3 py-2 shadow-sm"
        style={{
          backgroundColor: brandConfig.palette.light.surface,
          borderColor: brandConfig.palette.light.borderSubtle,
          color: brandConfig.palette.light.inkPrimary,
        }}
      >
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: brandConfig.palette.light.surfaceSoft }}
        >
          <Sparkles
            className="h-4 w-4"
            style={{ color: brandConfig.palette.light.accentPrimary }}
          />
        </div>
        <div className="hidden sm:block">
          <div className="text-sm leading-tight font-extrabold">{brandConfig.appName}</div>
          <div
            className="text-[10px] leading-tight font-medium"
            style={{ color: brandConfig.palette.light.inkSecondary }}
          >
            {dict.brand.subtitle}
          </div>
        </div>

        <div className="mx-1 h-5 w-px bg-[#EFE6DA]" />

        <input
          type="text"
          aria-label={dict.toolbar.projectTitlePlaceholder}
          value={activeProject.title}
          onChange={(e) => updateProjectMeta({ title: e.target.value })}
          placeholder={dict.toolbar.projectTitlePlaceholder}
          className="w-36 rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm font-bold outline-none focus:border-[#DDD6FE] focus:bg-[#FFFBF5] sm:w-48"
        />

        <button
          type="button"
          onClick={() => createBlankProject()}
          title={dict.toolbar.newProject}
          className="flex items-center gap-1 rounded-xl border px-2 py-1 text-xs font-bold transition hover:bg-[#FFF4E6]"
          style={{ borderColor: brandConfig.palette.light.borderSubtle }}
        >
          <FilePlus2 className="h-3.5 w-3.5" />
          <span className="hidden md:inline">{dict.toolbar.newProject}</span>
        </button>

        <button
          type="button"
          onClick={() => setMenuOpen(menuOpen === 'templates' ? null : 'templates')}
          className="flex items-center gap-1 rounded-xl border px-2 py-1 text-xs font-bold transition hover:bg-[#FFF4E6]"
          style={{
            borderColor: brandConfig.palette.light.borderSubtle,
            backgroundColor: menuOpen === 'templates' ? '#FFF4E6' : 'transparent',
          }}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          <span className="hidden md:inline">{dict.toolbar.templates}</span>
        </button>

        <button
          type="button"
          onClick={() => setMenuOpen(menuOpen === 'projects' ? null : 'projects')}
          title={dict.toolbar.savedProjects}
          className="flex items-center gap-1 rounded-xl border px-2 py-1 text-xs font-bold transition hover:bg-[#FFF4E6]"
          style={{
            borderColor: brandConfig.palette.light.borderSubtle,
            backgroundColor: menuOpen === 'projects' ? '#FFF4E6' : 'transparent',
          }}
        >
          <FolderOpen className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title={dict.toolbar.importJson}
          className="hidden rounded-xl border p-1.5 transition hover:bg-[#FFF4E6] lg:inline-flex"
          style={{ borderColor: brandConfig.palette.light.borderSubtle }}
        >
          <Upload className="h-3.5 w-3.5" />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            void handleImportFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <button
          type="button"
          onClick={handleExportJson}
          title={dict.toolbar.exportJson}
          className="hidden rounded-xl border p-1.5 transition hover:bg-[#FFF4E6] lg:inline-flex"
          style={{ borderColor: brandConfig.palette.light.borderSubtle }}
        >
          <Download className="h-3.5 w-3.5" />
        </button>

        {/* Templates dropdown */}
        {menuOpen === 'templates' && (
          <div
            className="absolute top-14 left-0 z-40 w-80 rounded-2xl border p-2 shadow-lg"
            style={{
              backgroundColor: brandConfig.palette.light.surface,
              borderColor: brandConfig.palette.light.borderSubtle,
            }}
          >
            <div className="px-2 py-1 text-xs font-extrabold">{dict.toolbar.templatesTitle}</div>
            <div className="max-h-80 space-y-1 overflow-y-auto">
              {STARTER_TEMPLATES_META.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    loadTemplate(tpl.id, activeProject.settings.outputLanguage);
                    setMenuOpen(null);
                  }}
                  className="w-full rounded-xl px-2.5 py-2 text-left transition hover:bg-[#FFF4E6]"
                >
                  <div className="text-xs font-extrabold">{tpl.title[uiLang]}</div>
                  <div
                    className="line-clamp-2 text-[11px]"
                    style={{ color: brandConfig.palette.light.inkSecondary }}
                  >
                    {tpl.summary[uiLang]}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Saved projects dropdown */}
        {menuOpen === 'projects' && (
          <div
            className="absolute top-14 left-0 z-40 w-72 rounded-2xl border p-2 shadow-lg"
            style={{
              backgroundColor: brandConfig.palette.light.surface,
              borderColor: brandConfig.palette.light.borderSubtle,
            }}
          >
            <div className="px-2 py-1 text-xs font-extrabold">{dict.toolbar.savedProjects}</div>
            <div className="max-h-72 space-y-1 overflow-y-auto">
              {projects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    selectProject(p.id);
                    setMenuOpen(null);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-bold transition hover:bg-[#FFF4E6]"
                  style={{
                    backgroundColor: p.id === activeProject.id ? '#FFF4E6' : 'transparent',
                  }}
                >
                  <span className="truncate">{p.title}</span>
                  <span
                    className="ml-2 shrink-0 text-[10px]"
                    style={{ color: brandConfig.palette.light.inkSecondary }}
                  >
                    {p.graph.nodes.length} nodes
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right: Undo/Redo, View Mode, Lang, SFX, Settings, Preview .md */}
      <div
        className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border px-2.5 py-2 shadow-sm"
        style={{
          backgroundColor: brandConfig.palette.light.surface,
          borderColor: brandConfig.palette.light.borderSubtle,
          color: brandConfig.palette.light.inkPrimary,
        }}
      >
        <button
          type="button"
          onClick={undo}
          disabled={pastLen === 0}
          title={dict.toolbar.undo}
          className="rounded-xl p-1.5 transition hover:bg-[#FFF4E6] disabled:opacity-35"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={futureLen === 0}
          title={dict.toolbar.redo}
          className="rounded-xl p-1.5 transition hover:bg-[#FFF4E6] disabled:opacity-35"
        >
          <Redo2 className="h-4 w-4" />
        </button>

        <div className="mx-0.5 h-5 w-px bg-[#EFE6DA]" />

        <div className="flex rounded-xl bg-[#FFF4E6] p-0.5">
          <button
            type="button"
            onClick={() => setRenderMode('3d', null)}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold transition"
            style={{
              backgroundColor: renderMode === '3d' ? '#FFFFFF' : 'transparent',
              color: brandConfig.palette.light.inkPrimary,
            }}
          >
            <Box className="h-3.5 w-3.5" />
            {dict.toolbar.view3d}
          </button>
          <button
            type="button"
            onClick={() => setRenderMode('2d', null)}
            className="rounded-lg px-2 py-1 text-xs font-bold transition"
            style={{
              backgroundColor: renderMode === '2d' ? '#FFFFFF' : 'transparent',
              color: brandConfig.palette.light.inkPrimary,
            }}
          >
            {dict.toolbar.view2d}
          </button>
        </div>

        <button
          type="button"
          onClick={requestCenterCamera}
          title={dict.toolbar.centerView}
          className="rounded-xl p-1.5 transition hover:bg-[#FFF4E6]"
        >
          <LocateFixed className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setUiLang(uiLang === 'vi' ? 'en' : 'vi')}
          title={dict.toolbar.uiLang}
          className="rounded-xl border px-2 py-1 text-xs font-extrabold transition hover:bg-[#FFF4E6]"
          style={{ borderColor: brandConfig.palette.light.borderSubtle }}
        >
          {uiLang.toUpperCase()}
        </button>

        <button
          type="button"
          onClick={toggleSound}
          title={soundEnabled ? dict.toolbar.soundOn : dict.toolbar.soundOff}
          className="rounded-xl p-1.5 transition hover:bg-[#FFF4E6]"
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4" />
          ) : (
            <VolumeX className="h-4 w-4 opacity-60" />
          )}
        </button>

        <div className="mx-0.5 h-5 w-px bg-[#EFE6DA]" />

        <button
          type="button"
          onClick={() => setTemplateGalleryOpen(true)}
          title={dict.gallery.title}
          className="hidden rounded-xl p-1.5 transition hover:bg-[#FFF4E6] xl:inline-flex"
        >
          <LayoutGrid className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setBadgesOpen(true)}
          title={dict.badges.title}
          className="relative rounded-xl p-1.5 transition hover:bg-[#FFF4E6]"
        >
          <Trophy className="h-4 w-4 text-amber-600" />
          {unlockedBadgesCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 rounded-full bg-amber-300 px-1 text-[9px] font-extrabold text-amber-950">
              {unlockedBadgesCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setOnboardingOpen(true)}
          title={dict.onboarding.tourBtn}
          className="rounded-xl p-1.5 transition hover:bg-[#FFF4E6]"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        {!isOnline && (
          <span
            title={dict.mobile.offlineBadge}
            className="flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-900"
          >
            <WifiOff className="h-3 w-3" />
          </span>
        )}

        {canInstall && (
          <button
            type="button"
            onClick={() => void promptInstall()}
            className="hidden items-center gap-1 rounded-xl border border-violet-200 bg-violet-50 px-2 py-1 text-[11px] font-bold text-violet-950 sm:inline-flex"
          >
            <Download className="h-3 w-3" />
            {dict.mobile.installPwa}
          </button>
        )}

        <div className="mx-0.5 h-5 w-px bg-[#EFE6DA]" />

        <button
          type="button"
          onClick={() => setActivePanel(activePanel === 'settings' ? null : 'settings')}
          className="flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition hover:bg-[#FFF4E6]"
          style={{
            borderColor: brandConfig.palette.light.borderSubtle,
            backgroundColor: activePanel === 'settings' ? '#FFF4E6' : 'transparent',
          }}
        >
          <Settings className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{dict.toolbar.settings}</span>
        </button>

        <button
          type="button"
          onClick={startPlaytest}
          className="flex items-center gap-1 rounded-xl border border-emerald-300 bg-[#ECFDF5] px-2.5 py-1.5 text-xs font-extrabold text-emerald-900 transition hover:brightness-95"
        >
          <Play className="h-3.5 w-3.5" />
          <span className="hidden md:inline">{dict.playtest.playtestBtn}</span>
        </button>

        <button
          type="button"
          onClick={startGenerateFlow}
          className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:brightness-105"
          style={{ backgroundColor: brandConfig.palette.light.accentPrimary }}
        >
          <FileCode2 className="h-3.5 w-3.5" />
          {dict.handoff.generateBtn}
        </button>
      </div>

      {importError && (
        <div className="pointer-events-auto fixed top-20 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-800 shadow-md">
          {importError}
        </div>
      )}
    </header>
  );
}
