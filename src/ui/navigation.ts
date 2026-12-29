import { create } from 'zustand';
import type { LotId } from '../content/islands';

export type Panel = { kind: 'lot'; lot: LotId } | { kind: 'village' } | { kind: 'people' } | { kind: 'market' } | { kind: 'stock' } | { kind: 'settings' };

export const usePanel = create<{ panel: Panel | null }>(() => ({ panel: null }));
export const openPanel = (panel: Panel) => usePanel.setState({ panel });
export const closePanel = () => usePanel.setState({ panel: null });
export const openLot = (lot: LotId | null) => (lot ? openPanel({ kind: 'lot', lot }) : closePanel());
