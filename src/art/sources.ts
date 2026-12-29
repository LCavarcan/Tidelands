import type { BuildingTypeId } from '../content/buildings';
import type { ResourceId } from '../content/resources';
import home from '../assets/map/home.svg?raw';
import driftwood from '../assets/map/driftwood.svg?raw';

const load = (files: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(files).map(([path, svg]) => [path.match(/(\w+)\.svg$/)![1]!, svg as string]));

/** Um arquivo por prédio, com o mesmo id usado em `content`. */
const buildings = load(import.meta.glob('../assets/buildings/*.svg', { eager: true, query: '?raw', import: 'default' }));
const icons = load(import.meta.glob('../assets/icons/*.svg', { eager: true, query: '?raw', import: 'default' }));

const ui = load(import.meta.glob('../assets/ui/*.svg', { eager: true, query: '?raw', import: 'default' }));
const walkers = load(import.meta.glob('../assets/map/walker*.svg', { eager: true, query: '?raw', import: 'default' }));

export type BuildingArt = BuildingTypeId | 'scaffold' | 'overgrown';
export const buildingSvg = (id: BuildingArt) => buildings[id]!;
export const mapSvg = { home, driftwood };
export const walkerSvgs = Object.values(walkers);
export type UiArt = 'coin' | 'people' | 'heart' | 'market';
export const uiSvg = (id: UiArt) => ui[id]!;
export const iconSvg = (id: ResourceId) => icons[id]!;

const urls = new Map<string, string>();
/** Endereço da imagem para usar em <img>. */
export function svgUrl(svg: string): string {
  let url = urls.get(svg);
  if (!url) urls.set(svg, (url = `data:image/svg+xml,${encodeURIComponent(svg)}`));
  return url;
}
