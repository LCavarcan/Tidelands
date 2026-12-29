import type { Point } from './camera';

interface Handlers {
  tap(at: Point): void;
  pan(dx: number, dy: number): void;
  zoom(at: Point, factor: number): void;
  /** Velocidade em pixels por milissegundo ao soltar o dedo. */
  release(vx: number, vy: number): void;
  press(): void;
}

const TAP_SLOP = 9;
const TAP_MS = 500;

/** Traduz mouse, toque e roda em gestos. Devolve a função que desfaz as ligações. */
export function listenGestures(element: HTMLElement, on: Handlers): () => void {
  const pointers = new Map<number, Point>();
  let start: Point & { time: number } = { x: 0, y: 0, time: 0 };
  let dragging = false;
  let multi = false;
  let velocity = { x: 0, y: 0, time: 0 };

  const local = (e: MouseEvent): Point => {
    const box = element.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };
  const pair = () => {
    const [a, b] = [...pointers.values()] as [Point, Point];
    return { center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, distance: Math.hypot(a.x - b.x, a.y - b.y) };
  };

  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    element.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, local(e));
    on.press();
    if (pointers.size === 1) {
      start = { ...local(e), time: e.timeStamp };
      dragging = multi = false;
      velocity = { x: 0, y: 0, time: e.timeStamp };
    } else multi = true;
  };

  const move = (e: PointerEvent) => {
    const before = pointers.get(e.pointerId);
    if (!before) return;
    const now = local(e);
    if (pointers.size === 2) {
      const old = pair();
      pointers.set(e.pointerId, now);
      const next = pair();
      on.pan(next.center.x - old.center.x, next.center.y - old.center.y);
      if (old.distance > 0) on.zoom(next.center, next.distance / old.distance);
      return;
    }
    if (!dragging && !multi && Math.hypot(now.x - start.x, now.y - start.y) < TAP_SLOP) return;
    dragging = true;
    pointers.set(e.pointerId, now);
    on.pan(now.x - before.x, now.y - before.y);
    const dt = Math.max(1, e.timeStamp - velocity.time);
    velocity = { x: (now.x - before.x) / dt, y: (now.y - before.y) / dt, time: e.timeStamp };
  };

  const up = (e: PointerEvent) => {
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size > 0) return;
    if (e.type === 'pointercancel' || multi) return;
    if (!dragging) {
      if (e.timeStamp - start.time < TAP_MS) on.tap(start);
    } else if (e.timeStamp - velocity.time < 60) on.release(velocity.x, velocity.y);
  };

  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    on.zoom(local(e), Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.04 : 0.0015)));
  };

  element.addEventListener('pointerdown', down);
  element.addEventListener('pointermove', move);
  element.addEventListener('pointerup', up);
  element.addEventListener('pointercancel', up);
  element.addEventListener('wheel', wheel, { passive: false });
  return () => {
    element.removeEventListener('pointerdown', down);
    element.removeEventListener('pointermove', move);
    element.removeEventListener('pointerup', up);
    element.removeEventListener('pointercancel', up);
    element.removeEventListener('wheel', wheel);
  };
}
