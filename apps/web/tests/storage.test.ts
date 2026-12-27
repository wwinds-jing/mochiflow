import { beforeEach, describe, expect, it } from 'vitest';
import { getStarterTemplateById } from '@mochiflow/skill-engine';
import {
  clearMemoryStorageForTests,
  deleteProject,
  deserializeProjectFromJson,
  listProjects,
  loadPreferences,
  loadProject,
  savePreferences,
  saveProject,
  serializeProjectToJson,
} from '../src/storage/projectStorage.js';

describe('projectStorage and JSON serialization', () => {
  beforeEach(() => {
    clearMemoryStorageForTests();
  });

  it('round-trips a starter template cleanly via JSON helpers', () => {
    const tpl = getStarterTemplateById('language-writing-tutor', 'vi');
    if (!tpl) throw new Error('Expected language-writing-tutor');

    const json = serializeProjectToJson(tpl);
    const parsed = deserializeProjectFromJson(json);

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.project.title).toBe(tpl.title);
      expect(parsed.project.graph.nodes).toHaveLength(tpl.graph.nodes.length);
      expect(parsed.project.schemaVersion).toBe(1);
    }
  });

  it('rejects malformed JSON and incompatible schemaVersion', () => {
    const badSyntax = deserializeProjectFromJson('{not valid json');
    expect(badSyntax.ok).toBe(false);

    const badSchema = deserializeProjectFromJson(
      JSON.stringify({ id: 'x', schemaVersion: 99, title: 'Bad' }),
    );
    expect(badSchema.ok).toBe(false);
  });

  it('supports CRUD operations in memory fallback when IndexedDB is absent', async () => {
    const tpl = getStarterTemplateById('social-content-studio', 'en');
    if (!tpl) throw new Error('Expected social-content-studio');

    await saveProject(tpl);
    const loaded = await loadProject(tpl.id);
    expect(loaded?.id).toBe(tpl.id);

    const all = await listProjects();
    expect(all).toHaveLength(1);

    await savePreferences({
      activeProjectId: tpl.id,
      uiLang: 'en',
      soundEnabled: true,
      renderMode: '2d',
    });
    const prefs = await loadPreferences();
    expect(prefs.uiLang).toBe('en');
    expect(prefs.soundEnabled).toBe(true);
    expect(prefs.renderMode).toBe('2d');

    await deleteProject(tpl.id);
    expect(await listProjects()).toHaveLength(0);
  });
});
