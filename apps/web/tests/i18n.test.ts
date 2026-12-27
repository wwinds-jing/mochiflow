import { describe, expect, it } from 'vitest';
import { dictionaries, formatTemplate } from '../src/i18n/index.js';

function collectLeafPaths(obj: Record<string, unknown>, prefix = ''): Array<[string, string]> {
  const entries: Array<[string, string]> = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      entries.push(...collectLeafPaths(value as Record<string, unknown>, path));
    } else {
      entries.push([path, String(value)]);
    }
  }
  return entries;
}

describe('bilingual i18n dictionaries', () => {
  it('keeps identical key sets and non-empty strings in vi.json and en.json', () => {
    const viLeaves = collectLeafPaths(dictionaries.vi as unknown as Record<string, unknown>);
    const enLeaves = collectLeafPaths(dictionaries.en as unknown as Record<string, unknown>);

    const viKeys = viLeaves.map(([k]) => k).sort();
    const enKeys = enLeaves.map(([k]) => k).sort();

    expect(enKeys).toEqual(viKeys);

    for (const [key, val] of viLeaves) {
      expect(val.trim().length, `Empty vi string at "${key}"`).toBeGreaterThan(0);
    }
    for (const [key, val] of enLeaves) {
      expect(val.trim().length, `Empty en string at "${key}"`).toBeGreaterThan(0);
    }
  });

  it('interpolates template placeholders cleanly', () => {
    expect(formatTemplate('{count} lỗi cần sửa', { count: 3 })).toBe('3 lỗi cần sửa');
    expect(formatTemplate('Hello {missing}', {})).toBe('Hello {missing}');
  });
});
