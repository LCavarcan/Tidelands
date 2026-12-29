export interface Size {
  width: number;
  height: number;
}
/** Ponto do mapa no centro da tela e ampliação. */
export interface Camera {
  x: number;
  y: number;
  scale: number;
}
export interface Point {
  x: number;
  y: number;
}

export const MAP: Size = { width: 1440, height: 1080 };
const MAX_SCALE = 1.6;

/** Até onde dá para afastar: a ilha inteira cabe na tela. */
export const minScale = (view: Size) => Math.min(0.8, Math.max(view.width / MAP.width, 0.75 * (view.height / MAP.height) * 0.5));

export function clampCamera(camera: Camera, view: Size): Camera {
  const scale = Math.min(MAX_SCALE, Math.max(minScale(view), camera.scale));
  // O centro da tela nunca sai da região da ilha, então ela não se perde de vista.
  return {
    x: Math.min(MAP.width * 0.88, Math.max(MAP.width * 0.12, camera.x)),
    y: Math.min(MAP.height * 0.95, Math.max(MAP.height * 0.1, camera.y)),
    scale,
  };
}

export const toMap = (camera: Camera, view: Size, p: Point): Point => ({
  x: camera.x + (p.x - view.width / 2) / camera.scale,
  y: camera.y + (p.y - view.height / 2) / camera.scale,
});

/** Amplia mantendo sob o dedo o mesmo ponto do mapa. */
export function zoomAt(camera: Camera, view: Size, at: Point, factor: number): Camera {
  const scale = Math.min(MAX_SCALE, Math.max(minScale(view), camera.scale * factor));
  const anchor = toMap(camera, view, at);
  return clampCamera(
    { x: anchor.x - (at.x - view.width / 2) / scale, y: anchor.y - (at.y - view.height / 2) / scale, scale },
    view,
  );
}

export const panBy = (camera: Camera, view: Size, dx: number, dy: number) =>
  clampCamera({ ...camera, x: camera.x - dx / camera.scale, y: camera.y - dy / camera.scale }, view);
