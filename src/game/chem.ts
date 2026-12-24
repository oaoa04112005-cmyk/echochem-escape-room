import type { IndicatorKey } from './types';

/** Pure chemistry and simulation helpers (no DOM, no store). All numbers are game-scale. */

export const WATER_MASS_G = 100;
export const OIL_MASS_G = 300;
export const BOWL_MASS_G = 52;
export const PAPER_MASS_G = 0.8;
/** Asumsi minyak sawit; hanya untuk simulasi game. */
export const SAP_VALUE = 0.141;
export const SUPERFAT = 0.05;

export const WASTE_START_PH = 2.2;
export const PH_TARGET_MIN = 6.5;
export const PH_TARGET_MAX = 7.5;
export const PH_DROP_STEP = 0.7;
export const PH_MIN = 0.5;
export const PH_MAX = 13.5;

export const INITIAL_OIL_TEMP = 150;
export const SAFE_FILTER_TEMP = 60;
export const OIL_COOL_TARGET = 45;

export const BOIL_ZONE = { weakMax: 75, suboptimalMax: 85, optimalMax: 100 } as const;
export const HEAT_TARGETS = { off: 25, low: 62, medium: 92, high: 108 } as const;
export type HeatLevel = keyof typeof HEAT_TARGETS;

export const SOAP_RANGE = { min: 45, max: 60, overheat: 65, overflowAfter: 2 } as const;

export const PANEL_BASE_LOAD = 2;
export const PANEL_MAX_LOAD = 4;
export const EXTRA_HEATER_LOAD = 3;

export const roundTo = (value: number, digits = 1): number => {
  const f = 10 ** digits;
  return Math.round((value + Number.EPSILON) * f) / f;
};

export const isNeutral = (ph: number): boolean => ph >= PH_TARGET_MIN && ph <= PH_TARGET_MAX;

export const indicatorFromPh = (ph: number): IndicatorKey => {
  if (ph <= 3.5) return 'strongAcid';
  if (ph < PH_TARGET_MIN) return 'acid';
  if (ph <= PH_TARGET_MAX) return 'neutral';
  if (ph <= 10.5) return 'base';
  return 'strongBase';
};

/** Cabbage indicator colours; label keys live in the UI copy. */
export const INDICATOR_STYLE: Record<IndicatorKey, { color: string; liquid: string }> = {
  strongAcid: { color: '#D6453D', liquid: '#C93B32' },
  acid: { color: '#E58B7B', liquid: '#E07A6B' },
  neutral: { color: '#7A4FA3', liquid: '#6B3F99' },
  base: { color: '#3A9B7A', liquid: '#2E8C82' },
  strongBase: { color: '#E0B63C', liquid: '#D4B22E' },
};

export type Reagent = 'naoh' | 'hcl';

/** One drop of neutraliser shifts pH by 0.7; overshoot can be corrected. */
export const addDrop = (ph: number, reagent: Reagent): number => {
  const next = reagent === 'naoh' ? ph + PH_DROP_STEP : ph - PH_DROP_STEP;
  return roundTo(Math.min(PH_MAX, Math.max(PH_MIN, next)), 2);
};

/** m(NaOH) = m(oil) × SV × (1 − superfat). */
export const requiredNaoh = (oilMassG: number): number =>
  roundTo(oilMassG * SAP_VALUE * (1 - SUPERFAT), 1);

export const weighedOilMass = (tared: boolean): number => (tared ? OIL_MASS_G : BOWL_MASS_G + OIL_MASS_G);

export const weighedNaohMass = (oilMassG: number, tared: boolean): number =>
  roundTo(requiredNaoh(oilMassG) + (tared ? 0 : PAPER_MASS_G), 1);

export type BoilZone = 'weak' | 'suboptimal' | 'optimal' | 'overheat';

export const boilZone = (temp: number): BoilZone => {
  if (temp > BOIL_ZONE.optimalMax) return 'overheat';
  if (temp >= BOIL_ZONE.suboptimalMax) return 'optimal';
  if (temp >= BOIL_ZONE.weakMax) return 'suboptimal';
  return 'weak';
};

export type BoilStatus = 'weak' | 'suboptimal' | 'optimal' | 'overheat' | 'boilover' | 'done';

export interface BoilSim {
  temp: number;
  progress: number;
  overheatFor: number;
  status: BoilStatus;
}

export const createBoilSim = (temp = 25): BoilSim => ({
  temp,
  progress: 0,
  overheatFor: 0,
  status: 'weak',
});

/** Advance the stove model. Below 75 °C is weak, 75–85 °C suboptimal, 85–100 °C optimal, >100 °C boils over. */
export const stepBoil = (sim: BoilSim, level: HeatLevel, dt: number): BoilSim => {
  if (sim.status === 'done') return sim;
  const target = HEAT_TARGETS[level];
  const rate = target > sim.temp ? 18 : 10;
  const delta = target - sim.temp;
  const temp = roundTo(sim.temp + Math.sign(delta) * Math.min(Math.abs(delta), rate * dt), 2);
  const zone = boilZone(temp);
  let { progress, overheatFor } = sim;

  if (zone === 'optimal') {
    progress = Math.min(1, progress + dt / 2.2);
    overheatFor = 0;
  } else if (zone === 'overheat') {
    overheatFor += dt;
  } else {
    overheatFor = 0;
    progress = Math.max(0, progress - dt * 0.1);
  }

  let status: BoilStatus;
  if (progress >= 1) status = 'done';
  else if (overheatFor >= 1.6) status = 'boilover';
  else status = zone;

  return { temp, progress: roundTo(progress, 3), overheatFor: roundTo(overheatFor, 2), status };
};

/** Active cooling used for the used-cooking-oil fryer. */
export const stepOilCooling = (temp: number, target: number, dt: number): number => {
  const delta = target - temp;
  if (Math.abs(delta) < 0.05) return roundTo(target, 1);
  const rate = target < temp ? 32 : 4;
  return roundTo(temp + Math.sign(delta) * Math.min(Math.abs(delta), rate * dt), 1);
};

export type SoapStatus = 'idle' | 'tooCool' | 'optimal' | 'tooHot' | 'overheat' | 'overflow' | 'done';

export interface SoapSim {
  temp: number;
  progress: number;
  overheatFor: number;
  status: SoapStatus;
}

export const createSoapSim = (temp = 25): SoapSim => ({
  temp,
  progress: 0,
  overheatFor: 0,
  status: 'idle',
});

/** Saponification: keep 45–60 °C while stirring. Above 65 °C for 2 s the batch overflows. */
export const stepSoap = (sim: SoapSim, knobTemp: number, stirring: boolean, dt: number): SoapSim => {
  if (sim.status === 'done' || sim.status === 'overflow') return sim;
  const target = Math.min(90, Math.max(25, knobTemp));
  const delta = target - sim.temp;
  const rate = target > sim.temp ? 12 : 8;
  const temp = roundTo(sim.temp + Math.sign(delta) * Math.min(Math.abs(delta), rate * dt), 2);
  let { progress, overheatFor } = sim;

  const inRange = temp >= SOAP_RANGE.min && temp <= SOAP_RANGE.max;
  if (inRange) {
    overheatFor = 0;
    if (stirring) progress = Math.min(1, progress + dt / 4);
  } else if (temp > SOAP_RANGE.max) {
    overheatFor += dt;
  } else {
    overheatFor = 0;
  }

  let status: SoapStatus;
  if (progress >= 1) status = 'done';
  else if (overheatFor >= SOAP_RANGE.overflowAfter) status = 'overflow';
  else if (temp < SOAP_RANGE.min) status = 'tooCool';
  else if (temp > SOAP_RANGE.overheat) status = 'overheat';
  else if (temp > SOAP_RANGE.max) status = 'tooHot';
  else status = 'optimal';

  return { temp, progress: roundTo(progress, 3), overheatFor: roundTo(overheatFor, 2), status };
};

export const panelLoad = (extraHeaterOn: boolean): number =>
  PANEL_BASE_LOAD + (extraHeaterOn ? EXTRA_HEATER_LOAD : 0);

export const tripsBreaker = (load: number): boolean => load > PANEL_MAX_LOAD;

/** A batch is only correct when TARE was used for both weighings and the oil was 300 g. */
export const isSoapBatchCorrect = (
  oilMass: number | null,
  naohMass: number | null,
  tareSkipped: boolean,
  paperTareSkipped: boolean,
): boolean => {
  if (oilMass === null || naohMass === null) return false;
  if (tareSkipped || paperTareSkipped) return false;
  return oilMass === OIL_MASS_G && naohMass === requiredNaoh(OIL_MASS_G);
};
