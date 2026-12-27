import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { SkillProjectSchema, type SkillProject } from '@mochiflow/skill-engine';
import type { UiLanguage } from '../i18n/index.js';
import type { BadgeCode } from '../badges/badges.js';

export interface StudioPreferences {
  activeProjectId?: string;
  uiLang: UiLanguage;
  soundEnabled: boolean;
  renderMode?: '3d' | '2d';
  onboardingSeen?: boolean;
  unlockedBadges?: BadgeCode[];
}

interface MochiFlowDB extends DBSchema {
  projects: {
    key: string;
    value: SkillProject;
  };
  meta: {
    key: string;
    value: unknown;
  };
}

const DB_NAME = 'mochiflow-db';
const DB_VERSION = 1;
const PREFS_KEY = 'studio-preferences';

const DEFAULT_PREFS: StudioPreferences = {
  uiLang: 'vi',
  soundEnabled: false,
};

// Graceful in-memory fallback when IndexedDB is unavailable (jsdom/SSR/private mode)
const memoryProjects = new Map<string, SkillProject>();
let memoryPrefs: StudioPreferences = { ...DEFAULT_PREFS };
let dbPromise: Promise<IDBPDatabase<MochiFlowDB> | null> | null = null;

function hasIndexedDB(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

async function getDb(): Promise<IDBPDatabase<MochiFlowDB> | null> {
  if (!hasIndexedDB()) return null;
  if (!dbPromise) {
    dbPromise = openDB<MochiFlowDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('projects')) {
          db.createObjectStore('projects', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta');
        }
      },
    }).catch(() => null);
  }
  return dbPromise;
}

export async function listProjects(): Promise<SkillProject[]> {
  const db = await getDb();
  if (!db) {
    return [...memoryProjects.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  const all = await db.getAll('projects');
  return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function loadProject(id: string): Promise<SkillProject | undefined> {
  const db = await getDb();
  if (!db) {
    return memoryProjects.get(id);
  }
  return db.get('projects', id);
}

export async function saveProject(project: SkillProject): Promise<void> {
  const db = await getDb();
  if (!db) {
    memoryProjects.set(project.id, project);
    return;
  }
  await db.put('projects', project);
}

export async function deleteProject(id: string): Promise<void> {
  const db = await getDb();
  if (!db) {
    memoryProjects.delete(id);
    return;
  }
  await db.delete('projects', id);
}

export async function loadPreferences(): Promise<StudioPreferences> {
  const db = await getDb();
  if (!db) {
    return { ...memoryPrefs };
  }
  const stored = (await db.get('meta', PREFS_KEY)) as Partial<StudioPreferences> | undefined;
  return {
    ...DEFAULT_PREFS,
    ...(stored ?? {}),
  };
}

export async function savePreferences(prefs: StudioPreferences): Promise<void> {
  const db = await getDb();
  if (!db) {
    memoryPrefs = { ...prefs };
    return;
  }
  await db.put('meta', prefs, PREFS_KEY);
}

export function clearMemoryStorageForTests(): void {
  memoryProjects.clear();
  memoryPrefs = { ...DEFAULT_PREFS };
}

export function serializeProjectToJson(project: SkillProject): string {
  return JSON.stringify(project, null, 2);
}

export function deserializeProjectFromJson(
  rawJson: string,
): { ok: true; project: SkillProject } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid JSON syntax',
    };
  }

  const result = SkillProjectSchema.safeParse(parsed);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const path = firstIssue?.path.join('.') || 'project';
    return {
      ok: false,
      error: `${path}: ${firstIssue?.message ?? 'Invalid project schema'}`,
    };
  }

  return { ok: true, project: result.data };
}
