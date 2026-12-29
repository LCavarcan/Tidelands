import { CanvasSource, Texture } from 'pixi.js';
import { buildingSvg, iconSvg, mapSvg, walkerSvgs, type BuildingArt } from '../art/sources';
import type { Point } from './camera';

/** Desenhar o SVG em um canvas funciona igual em todos os navegadores, ao contrário de enviá-lo direto à placa. */
async function rasterize(svg: string, resolution: number): Promise<Texture> {
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.width * resolution;
  canvas.height = image.height * resolution;
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  // A resolução precisa vir na criação: é dela que sai o tamanho da imagem no mapa.
  return new Texture({
    source: new CanvasSource({ resource: canvas, resolution, autoGenerateMipmaps: true, scaleMode: 'linear' }),
  });
}

export interface BuildingTextures {
  body: Texture;
  /** Só as janelas acesas. */
  light: Texture | null;
  sails: { texture: Texture; hub: Point } | null;
  /** Boca da chaminé. */
  smoke: Point | null;
}

const SAILS_SIZE = 180;

async function loadBuilding(id: BuildingArt, resolution: number): Promise<BuildingTextures> {
  const root = new DOMParser().parseFromString(buildingSvg(id), 'image/svg+xml').documentElement;
  const wrap = (content: string, viewBox: string, size: number) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${viewBox}">${content}</svg>`;
  const lights = [...root.querySelectorAll('[data-part=light]')].map((el) => el.innerHTML).join('');
  const sails = root.querySelector('[data-part=sails]');
  const hub = sails?.getAttribute('data-hub')?.split(' ').map(Number);
  const smoke = root.querySelector('[data-smoke]')?.getAttribute('data-smoke')?.split(' ').map(Number);
  const sailsBody = sails?.innerHTML;
  sails?.remove();
  const half = SAILS_SIZE / 2;
  return {
    smoke: smoke ? { x: smoke[0]!, y: smoke[1]! } : null,
    body: await rasterize(root.outerHTML, resolution),
    light: lights ? await rasterize(wrap(lights, '0 0 260 260', 260), 1) : null,
    sails:
      sailsBody && hub
        ? {
            texture: await rasterize(wrap(sailsBody, `${-half} ${-half} ${SAILS_SIZE} ${SAILS_SIZE}`, SAILS_SIZE), resolution),
            hub: { x: hub[0]!, y: hub[1]! },
          }
        : null,
  };
}

export class TextureStore {
  private readonly buildings = new Map<BuildingArt, Promise<BuildingTextures>>();
  private readonly icons = new Map<string, Promise<Texture>>();

  constructor(private readonly resolution: number) {}

  /** Cada prédio só é desenhado quando aparece no mapa pela primeira vez. */
  building(id: BuildingArt): Promise<BuildingTextures> {
    return remember(this.buildings, id, () => loadBuilding(id, this.resolution));
  }
  icon(id: Parameters<typeof iconSvg>[0]): Promise<Texture> {
    return remember(this.icons, id, () => rasterize(iconSvg(id), 2));
  }
  island = () => rasterize(mapSvg.home, 1.5);
  walkers = () => Promise.all(walkerSvgs.map((svg) => rasterize(svg, 2)));
  driftwood = () => rasterize(mapSvg.driftwood, 2);
}

function remember<K, V>(cache: Map<K, V>, key: K, load: () => V): V {
  let value = cache.get(key);
  if (!value) cache.set(key, (value = load()));
  return value;
}
