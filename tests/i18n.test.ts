import { afterEach, describe, expect, it } from 'vitest';
import {
  UI,
  escapeHtml,
  getI18nLang,
  localizedHtml,
  localizedText,
  setI18nLang,
  t,
  th,
  tr,
  type UiKey,
} from '../src/game/i18n';
import type { Loc } from '../src/game/types';

const placeholders = (s: string): string[] => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();

const keys = Object.keys(UI) as UiKey[];

afterEach(() => {
  setI18nLang('id');
});

describe('UI dictionary', () => {
  it('has a substantial dictionary', () => {
    expect(keys.length).toBeGreaterThan(250);
  });

  it('every key has non-empty Indonesian and English strings with balanced placeholders', () => {
    for (const key of keys) {
      const pair = UI[key] as Loc;
      expect(pair.id.trim().length, `${key}.id`).toBeGreaterThan(0);
      expect(pair.en.trim().length, `${key}.en`).toBeGreaterThan(0);
      expect(placeholders(pair.id), `${key} placeholders`).toEqual(placeholders(pair.en));
    }
  });

  it('does not leave untranslated Indonesian-only text in English values', () => {
    const allow = new Set<string>([
      'brandTitle',
      'introTitle',
      'vaultTitle',
      'langId',
      'langBoth',
    ]);
    for (const key of keys) {
      if (allow.has(key)) continue;
      const pair = UI[key] as Loc;
      // A few proper nouns are fine; flag common Indonesian function words left in English copy.
      expect(pair.en, `${key}.en looks untranslated`).not.toMatch(/\b(yang|dan|tidak|dengan|untuk|jangan|harus)\b/);
    }
  });
});

describe('localisation helpers', () => {
  const pair: Loc = { id: 'Halo {name}', en: 'Hello {name}' };

  it('renders each language mode', () => {
    expect(localizedText(pair, 'id', { name: 'A' })).toBe('Halo A');
    expect(localizedText(pair, 'en', { name: 'A' })).toBe('Hello A');
    expect(localizedText(pair, 'both', { name: 'A' })).toBe('Halo A / Hello A');
  });

  it('leaves unknown placeholders untouched', () => {
    expect(localizedText(pair, 'id')).toBe('Halo {name}');
  });

  it('uses the active language for t/th/tr', () => {
    setI18nLang('en');
    expect(getI18nLang()).toBe('en');
    expect(t('handEmpty')).toBe(UI.handEmpty.en);
    expect(th('handEmpty')).toBe(escapeHtml(UI.handEmpty.en));
    expect(tr(pair, { name: 'B' })).toBe('Hello B');
    setI18nLang('both');
    expect(th('handEmpty')).toContain('class="tr-id"');
    expect(th('handEmpty')).toContain('class="tr-en"');
  });

  it('escapes HTML in both modes', () => {
    const hostile: Loc = { id: '<img src=x onerror=1>', en: '"&\'' };
    expect(escapeHtml(hostile.id)).toBe('&lt;img src=x onerror=1&gt;');
    expect(localizedHtml(hostile, 'id')).not.toContain('<img');
    expect(localizedHtml(hostile, 'en')).toBe('&quot;&amp;&#39;');
    const both = localizedHtml(hostile, 'both');
    expect(both).not.toContain('<img');
    expect(both).not.toContain('"&');
    expect(both.match(/<span/g)).toHaveLength(2);
  });
});
