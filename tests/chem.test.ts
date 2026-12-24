import { describe, expect, it } from 'vitest';
import {
  BOWL_MASS_G,
  INDICATOR_STYLE,
  INITIAL_OIL_TEMP,
  OIL_COOL_TARGET,
  OIL_MASS_G,
  PANEL_BASE_LOAD,
  PANEL_MAX_LOAD,
  PAPER_MASS_G,
  SAFE_FILTER_TEMP,
  addDrop,
  boilZone,
  createBoilSim,
  createSoapSim,
  indicatorFromPh,
  isNeutral,
  isSoapBatchCorrect,
  panelLoad,
  requiredNaoh,
  roundTo,
  stepBoil,
  stepOilCooling,
  stepSoap,
  tripsBreaker,
  weighedNaohMass,
  weighedOilMass,
} from '../src/game/chem';

describe('pH neutralisation', () => {
  it('reaches the neutral window after 7 NaOH drops from pH 2.2', () => {
    let ph = 2.2;
    for (let i = 0; i < 6; i += 1) {
      ph = addDrop(ph, 'naoh');
      expect(isNeutral(ph)).toBe(false);
    }
    ph = addDrop(ph, 'naoh');
    expect(ph).toBe(7.1);
    expect(isNeutral(ph)).toBe(true);
  });

  it('allows correcting an overshoot with one HCl drop', () => {
    let ph = 2.2;
    for (let i = 0; i < 8; i += 1) ph = addDrop(ph, 'naoh');
    expect(ph).toBe(7.8);
    expect(isNeutral(ph)).toBe(false);
    ph = addDrop(ph, 'hcl');
    expect(ph).toBe(7.1);
    expect(isNeutral(ph)).toBe(true);
  });

  it('clamps at the pH scale boundaries', () => {
    expect(addDrop(0.6, 'hcl')).toBe(0.5);
    expect(addDrop(13.2, 'naoh')).toBe(13.5);
  });

  it('maps pH ranges to the cabbage indicator keys and every key has a colour', () => {
    expect(indicatorFromPh(2.2)).toBe('strongAcid');
    expect(indicatorFromPh(3.5)).toBe('strongAcid');
    expect(indicatorFromPh(3.6)).toBe('acid');
    expect(indicatorFromPh(6.4)).toBe('acid');
    expect(indicatorFromPh(6.5)).toBe('neutral');
    expect(indicatorFromPh(7.5)).toBe('neutral');
    expect(indicatorFromPh(7.6)).toBe('base');
    expect(indicatorFromPh(10.5)).toBe('base');
    expect(indicatorFromPh(10.6)).toBe('strongBase');
    for (const style of Object.values(INDICATOR_STYLE)) {
      expect(style.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(style.liquid).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });
});

describe('weighing maths', () => {
  it('uses the 300 g oil mass only when the bowl was tared', () => {
    expect(OIL_MASS_G).toBe(300);
    expect(weighedOilMass(true)).toBe(300);
    expect(weighedOilMass(false)).toBe(BOWL_MASS_G + 300);
    expect(weighedOilMass(false)).toBe(352);
  });

  it('computes the NaOH target from the oil mass', () => {
    expect(requiredNaoh(300)).toBe(40.2);
    expect(requiredNaoh(352)).toBe(47.2);
    expect(weighedNaohMass(300, true)).toBe(40.2);
    expect(weighedNaohMass(300, false)).toBe(roundTo(40.2 + PAPER_MASS_G, 1));
  });

  it('accepts only a batch with both tares done, 300 g oil and 40.2 g NaOH', () => {
    expect(isSoapBatchCorrect(300, 40.2, false, false)).toBe(true);
    expect(isSoapBatchCorrect(300, 40.2, true, false)).toBe(false);
    expect(isSoapBatchCorrect(300, 40.2, false, true)).toBe(false);
    expect(isSoapBatchCorrect(352, 40.2, false, false)).toBe(false);
    expect(isSoapBatchCorrect(300, 41, false, false)).toBe(false);
    expect(isSoapBatchCorrect(null, 40.2, false, false)).toBe(false);
    expect(isSoapBatchCorrect(300, null, false, false)).toBe(false);
  });
});

describe('boiling extract simulation', () => {
  it('classifies the temperature zones', () => {
    expect(boilZone(74.9)).toBe('weak');
    expect(boilZone(75)).toBe('suboptimal');
    expect(boilZone(84.9)).toBe('suboptimal');
    expect(boilZone(85)).toBe('optimal');
    expect(boilZone(100)).toBe('optimal');
    expect(boilZone(100.1)).toBe('overheat');
  });

  it('reaches done after enough time in the optimal zone', () => {
    let sim = createBoilSim(92);
    for (let i = 0; i < 60; i += 1) sim = stepBoil(sim, 'medium', 0.05);
    expect(sim.temp).toBeLessThanOrEqual(100);
    expect(sim.temp).toBeGreaterThanOrEqual(85);
    expect(sim.progress).toBe(1);
    expect(sim.status).toBe('done');
  });

  it('does not progress below 85 °C and decays slightly', () => {
    const sim = createBoilSim(70);
    const next = stepBoil(sim, 'low', 0.1);
    expect(next.temp).toBeLessThan(75);
    expect(next.progress).toBe(0);
    expect(next.status).toBe('weak');
  });

  it('boils over after staying above 100 °C for 1.6 s', () => {
    let sim = createBoilSim(99);
    let status = sim.status;
    for (let i = 0; i < 80 && status !== 'boilover'; i += 1) {
      sim = stepBoil(sim, 'high', 0.05);
      status = sim.status;
    }
    expect(sim.temp).toBeGreaterThan(100);
    expect(status).toBe('boilover');
    expect(sim.progress).toBeLessThan(1);
  });
});

describe('oil cooling and soap simulation', () => {
  it('cools hot oil to the safe filtering target and never overshoots', () => {
    expect(INITIAL_OIL_TEMP).toBeGreaterThan(SAFE_FILTER_TEMP);
    let temp = INITIAL_OIL_TEMP;
    for (let i = 0; i < 100; i += 1) temp = stepOilCooling(temp, OIL_COOL_TARGET, 0.05);
    expect(temp).toBe(OIL_COOL_TARGET);
    expect(stepOilCooling(45.01, 45, 0.05)).toBe(45);
  });

  it('reaches done when held in 45–60 °C while stirring', () => {
    let sim = createSoapSim(50);
    for (let i = 0; i < 100; i += 1) {
      sim = stepSoap(sim, 52, true, 0.05);
      if (sim.status === 'done') break;
    }
    expect(sim.progress).toBe(1);
    expect(sim.status).toBe('done');
  });

  it('does not progress when not stirred', () => {
    let sim = createSoapSim(50);
    for (let i = 0; i < 100; i += 1) sim = stepSoap(sim, 52, false, 0.05);
    expect(sim.progress).toBe(0);
    expect(sim.status).toBe('optimal');
  });

  it('overflows after more than 2 s above 65 °C', () => {
    let sim = createSoapSim(66);
    let status = sim.status;
    for (let i = 0; i < 60 && status !== 'overflow'; i += 1) {
      sim = stepSoap(sim, 90, true, 0.05);
      status = sim.status;
    }
    expect(sim.temp).toBeGreaterThan(65);
    expect(status).toBe('overflow');
  });

  it('flags tooCool and tooHot/overheat zones', () => {
    expect(stepSoap(createSoapSim(30), 30, true, 0.05).status).toBe('tooCool');
    const hot = stepSoap(createSoapSim(63), 63, true, 0.05);
    expect(['tooHot', 'overheat']).toContain(hot.status);
    expect(stepSoap(createSoapSim(66), 66, true, 0.05).status).toBe('overheat');
  });
});

describe('electrical panel load', () => {
  it('base load is safe and adding the extra heater trips the breaker', () => {
    expect(panelLoad(false)).toBe(PANEL_BASE_LOAD);
    expect(panelLoad(true)).toBe(PANEL_BASE_LOAD + 3);
    expect(PANEL_BASE_LOAD).toBeLessThanOrEqual(PANEL_MAX_LOAD);
    expect(panelLoad(true)).toBeGreaterThan(PANEL_MAX_LOAD);
    expect(tripsBreaker(panelLoad(false))).toBe(false);
    expect(tripsBreaker(panelLoad(true))).toBe(true);
    expect(tripsBreaker(PANEL_MAX_LOAD)).toBe(false);
  });
});
