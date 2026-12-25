import { describe, expect, it } from 'vitest';
import { PROCESSES, PROCESS_IDS, PROCESS_UI, type ProcessId } from '../src/game/processes';
import type { Loc } from '../src/game/types';

const REQUIRED_IDS: ProcessId[] = [
  'cut',
  'boil',
  'indicator',
  'neutralize',
  'dispose',
  'filter',
  'weigh-oil',
  'weigh-naoh',
  'dissolve',
  'saponify',
  'read-labels',
  'store-bottles',
  'label-leftover',
  'hood',
];

const INDONESIAN_WORDS = /\b(yang|dan|tidak|dengan|untuk|jangan|harus|agar|atau|pada|dari|serta|bisa|dapat|adalah)\b/;

const expectLoc = (pair: Loc, where: string): void => {
  expect(pair.id.trim().length, `${where}.id`).toBeGreaterThan(0);
  expect(pair.en.trim().length, `${where}.en`).toBeGreaterThan(0);
  expect(pair.en, `${where} en should differ from id`).not.toBe(pair.id);
  expect(pair.en, `${where}.en looks untranslated`).not.toMatch(INDONESIAN_WORDS);
  expect(pair.id, `${where}.id looks like English`).not.toMatch(/\b(the|and|with|never|always)\b/i);
};

describe('process definitions', () => {
  it('covers exactly the 14 hands-on processes', () => {
    expect(PROCESS_IDS).toEqual(REQUIRED_IDS);
    expect(new Set(PROCESS_IDS).size).toBe(14);
    expect(Object.keys(PROCESSES).sort()).toEqual([...REQUIRED_IDS].sort());
  });

  it('gives every process bilingual title, how, why and K3 copy', () => {
    for (const id of REQUIRED_IDS) {
      const def = PROCESSES[id];
      expect(def, id).toBeDefined();
      expect(def.id, `${id}.id`).toBe(id);
      expectLoc(def.title, `${id}.title`);
      expectLoc(def.how, `${id}.how`);
      expectLoc(def.why, `${id}.why`);
      expectLoc(def.k3, `${id}.k3`);
      expect(def.how.en, `${id}.how.en should be a full sentence`).toMatch(/[.!?]$/);
      expect(def.why.en, `${id}.why.en should be a full sentence`).toMatch(/[.!?]$/);
      expect(def.k3.en, `${id}.k3.en should be a full sentence`).toMatch(/[.!?]$/);
    }
  });

  it('carries an icon and a matching animation key', () => {
    for (const id of REQUIRED_IDS) {
      const def = PROCESSES[id];
      expect(def.icon.trim().length, `${id}.icon`).toBeGreaterThan(0);
      expect(def.anim, `${id}.anim`).toBe(id);
    }
  });

  it('only includes equations when they are non-empty formulas', () => {
    const withEquation = REQUIRED_IDS.filter((id) => PROCESSES[id].equation !== undefined);
    expect(withEquation).toEqual(expect.arrayContaining(['neutralize', 'saponify', 'read-labels']));
    for (const id of withEquation) {
      const eq = PROCESSES[id].equation ?? '';
      expect(eq.trim().length, `${id}.equation`).toBeGreaterThan(0);
      expect(eq, `${id}.equation should show a reaction arrow`).toContain('→');
    }
  });
});

describe('process modal copy', () => {
  it('defines bilingual chrome for the popup', () => {
    for (const [key, pair] of Object.entries(PROCESS_UI)) {
      expectLoc(pair, `PROCESS_UI.${key}`);
    }
  });
});
