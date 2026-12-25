import { room1PanelRenderers } from './panelsRoom1';
import { room2PanelRenderers } from './panelsRoom2';
import { room2ExtraPanelRenderers } from './panelsRoom2B';
import { room3PanelRenderers } from './panelsRoom3';
import type { ModalRenderer } from './types';

/** Station id → panel renderer. Direct-action stations (locker, door, mizou…) are routed by App. */
export const STATION_PANELS: Record<string, ModalRenderer> = {
  ...room1PanelRenderers,
  ...room2PanelRenderers,
  ...room2ExtraPanelRenderers,
  ...room3PanelRenderers,
};

export const getStationPanel = (stationId: string): ModalRenderer | null =>
  STATION_PANELS[stationId] ?? null;
