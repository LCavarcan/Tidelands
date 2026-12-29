import { Application, Color, Container, Graphics, Sprite, Text } from 'pixi.js';
import { LOT_IDS, lotDef, type LotId } from '../content/islands';
import type { GameState } from '../engine/core/state';
import { clampCamera, minScale, panBy, toMap, zoomAt, type Camera, type Point, type Size } from './camera';
import { darkness, gameTime } from './daylight';
import { listenGestures } from './gestures';
import { LotView } from './LotView';
import { TextureStore } from './textures';
import { Walkers } from './Walkers';

export interface WorldEvents {
  selectLot(lot: LotId | null): void;
  /** Toque no balão. Devolve o texto do ganho, ou null se nada foi recolhido. */
  collect(lot: LotId): string | null;
  gatherDriftwood(): string | null;
}

const SEA = 0x1f7a8c;
const NIGHT = new Color(0x5c74b8);
const DRIFTWOOD_SPOTS: Point[] = [{ x: 330, y: 855 }, { x: 752, y: 968 }, { x: 965, y: 868 }];
/** Menor alvo de toque, em pixels da tela. */
const TOUCH_RADIUS = 24;

/** Um pouco menos que 1/30 s, para não perder o quadro por arredondamento. */
const IDLE_FRAME_MS = 31;

const mixWithNight = (amount: number) => {
  const [r, g, b] = NIGHT.toArray() as [number, number, number];
  const blend = (channel: number) => 1 + (channel - 1) * amount;
  return new Color([blend(r), blend(g), blend(b)]).toNumber();
};

/** O mapa. Só lê o estado; toda ação passa pelos eventos. */
export class World {
  private readonly app = new Application();
  private readonly root = new Container();
  /** Tudo que escurece à noite. */
  private readonly scene = new Container();
  private readonly waves = new Container();
  private readonly lots: LotView[];
  private readonly lights = new Container();
  private readonly overlay = new Container();
  private readonly driftwood: Sprite[] = [];
  private walkers!: Walkers;
  private readonly selection = new Graphics();
  private readonly gains: { text: Text; age: number }[] = [];
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private camera: Camera = { x: 700, y: 640, scale: 0.6 };
  private target: Camera | null = null;
  private drift: Point | null = null;
  /** Escuridão na tela, que persegue suavemente a do jogo. */
  private night = 0;
  private nightNow = 0;
  private seconds = 0;
  /** Algo mudou e ainda não foi desenhado. */
  private dirty = true;
  private sinceDrawn = 0;
  private stopListening = () => {};

  private constructor(
    private readonly textures: TextureStore,
    private readonly events: WorldEvents,
  ) {
    this.lots = LOT_IDS.map((id) => new LotView(id, textures, () => (this.dirty = true)));
  }

  static async create(host: HTMLElement, events: WorldEvents, state: GameState): Promise<World> {
    const resolution = Math.min(2, window.devicePixelRatio || 1);
    const world = new World(new TextureStore(resolution), events);
    await world.app.init({ resizeTo: host, background: SEA, antialias: true, resolution, autoDensity: true, preference: 'webgl' });
    try {
      await world.build(host, state);
    } catch (error) {
      world.destroy();
      throw error;
    }
    return world;
  }

  private async build(host: HTMLElement, state: GameState): Promise<void> {
    const [island, driftwood, people] = await Promise.all([this.textures.island(), this.textures.driftwood(), this.textures.walkers()]);
    const buildings = new Container();
    buildings.sortableChildren = true;
    for (const lot of this.lots) {
      buildings.addChild(lot.view);
      this.lights.addChild(lot.lights);
      this.overlay.addChild(lot.overlay);
    }
    this.walkers = new Walkers(buildings, people);
    for (const spot of DRIFTWOOD_SPOTS) {
      const sprite = new Sprite(driftwood);
      sprite.anchor.set(0.5);
      sprite.position.copyFrom(spot);
      this.driftwood.push(sprite);
    }
    this.selection.ellipse(0, 0, 84, 38).stroke({ color: 0xffd873, width: 6 });
    this.selection.visible = false;
    this.drawWaves();
    this.scene.addChild(this.waves, new Sprite(island), this.selection, ...this.driftwood, buildings);
    this.root.addChild(this.scene, this.lights, this.overlay);
    this.app.stage.addChild(this.root);

    const canvas = this.app.canvas;
    canvas.style.touchAction = 'none';
    host.appendChild(canvas);
    this.stopListening = listenGestures(canvas, {
      tap: (at) => this.tap(at),
      pan: (dx, dy) => this.moveTo(panBy(this.camera, this.view, dx, dy)),
      zoom: (at, factor) => this.moveTo(zoomAt(this.camera, this.view, at, factor)),
      release: (vx, vy) => (this.drift = { x: vx, y: vy }),
      press: () => (this.target = this.drift = null),
    });

    const scale = Math.max(minScale(this.view), Math.min(0.85, this.view.width / 640));
    this.camera = clampCamera({ ...this.camera, scale }, this.view);
    this.update(state);
    this.night = this.nightNow;
    // O desenho passa a ser decidido em `frame`, para poupar bateria.
    this.app.ticker.remove(this.app.render, this.app);
    this.app.renderer.on('resize', () => (this.dirty = true));
    this.app.ticker.add((ticker) => this.frame(ticker.deltaMS));
  }

  private get view(): Size {
    return { width: this.app.screen.width, height: this.app.screen.height };
  }

  update(state: GameState): void {
    const island = state.islands[0]!;
    for (const lot of this.lots) lot.update(island);
    this.driftwood.forEach((sprite, i) => (sprite.visible = i < island.driftwood.pieces));
    this.walkers.update(island);
    this.nightNow = darkness(gameTime(state.step).hour);
    this.dirty = true;
  }

  /** Destaca o lote e o traz para a parte do mapa que o painel não cobre. */
  select(lot: LotId | null): void {
    this.selection.visible = lot !== null;
    this.dirty = true;
    if (!lot) return;
    const { x, y } = lotDef(lot);
    this.selection.position.set(x, y);
    const { width, height } = this.view;
    const scale = Math.max(this.camera.scale, 0.65);
    const sidePanel = width >= 1024;
    const center = sidePanel ? { x: x + 200 / scale, y: y - 40 } : { x, y: y - 60 + (height * 0.24) / scale };
    // Sem limitar às bordas: um lote no sul precisa subir acima do painel.
    this.target = { ...center, scale };
    this.drift = null;
  }

  destroy(): void {
    this.stopListening();
    this.app.destroy({ removeView: true }, { children: true, texture: true });
  }

  private moveTo(camera: Camera): void {
    this.target = null;
    this.camera = camera;
    this.dirty = true;
  }

  private tap(at: Point): void {
    const p = toMap(this.camera, this.view, at);
    const reach = TOUCH_RADIUS / this.camera.scale;
    const frontFirst = [...this.lots].sort((a, b) => b.view.y - a.view.y);

    const bubble = frontFirst.find((lot) => lot.hitsBubble(p, reach));
    if (bubble) return this.showGain(this.events.collect(bubble.id), { x: bubble.view.x, y: bubble.view.y - 150 });

    const wood = this.driftwood.find((s) => s.visible && Math.hypot(s.x - p.x, s.y - p.y) < Math.max(42, reach));
    if (wood) return this.showGain(this.events.gatherDriftwood(), wood);

    this.events.selectLot(frontFirst.find((lot) => lot.hits(p))?.id ?? null);
  }

  private showGain(label: string | null, at: Point): void {
    if (!label) return;
    const text = new Text({
      text: label,
      style: { fontFamily: 'Baloo 2 Variable', fontWeight: '800', fontSize: 34, fill: 0xfff8e7, stroke: { color: 0x3a3f45, width: 7, join: 'round' } },
    });
    text.anchor.set(0.5);
    text.position.set(at.x, at.y);
    this.overlay.addChild(text);
    this.gains.push({ text, age: 0 });
  }

  private drawWaves(): void {
    for (let i = 0; i < 90; i++) {
      // Distribuição fixa e irregular ao redor da ilha.
      const x = ((i * 397) % 3000) - 780;
      const y = ((i * 211) % 2500) - 700;
      const wave = new Graphics().moveTo(-28, 0).quadraticCurveTo(-14, -9, 0, 0).quadraticCurveTo(14, 9, 28, 0);
      wave.stroke({ color: 0x7fd1c7, width: 4, alpha: 0.5, cap: 'round' });
      wave.position.set(x, y);
      this.waves.addChild(wave);
    }
  }

  private frame(elapsed: number): void {
    const still = this.reducedMotion.matches;
    this.sinceDrawn += elapsed;
    const active = this.dirty || this.target !== null || this.drift !== null || this.gains.length > 0;
    // Parado, o mapa anima a 30 quadros por segundo; sem animações, só desenha quando algo muda.
    if (!active && (still || this.sinceDrawn < IDLE_FRAME_MS)) return;
    const ms = Math.min(this.sinceDrawn, 100);
    const dt = ms / 1000;
    this.sinceDrawn = 0;
    this.dirty = false;
    this.animate(ms, dt, still);
    this.app.render();
  }

  private animate(ms: number, dt: number, still: boolean): void {
    this.seconds += dt;

    if (this.target) {
      const k = still ? 1 : 1 - Math.exp(-dt * 7);
      const { x, y, scale } = this.target;
      this.camera = {
        x: this.camera.x + (x - this.camera.x) * k,
        y: this.camera.y + (y - this.camera.y) * k,
        scale: this.camera.scale + (scale - this.camera.scale) * k,
      };
      if (Math.hypot(x - this.camera.x, y - this.camera.y) < 0.5) this.target = null;
    } else if (this.drift && !still) {
      this.camera = panBy(this.camera, this.view, this.drift.x * ms, this.drift.y * ms);
      const slow = Math.exp(-dt * 5);
      this.drift = { x: this.drift.x * slow, y: this.drift.y * slow };
      if (Math.hypot(this.drift.x, this.drift.y) < 0.02) this.drift = null;
    }
    const { width, height } = this.view;
    this.root.scale.set(this.camera.scale);
    this.root.position.set(width / 2 - this.camera.x * this.camera.scale, height / 2 - this.camera.y * this.camera.scale);

    this.night += (this.nightNow - this.night) * (still ? 1 : Math.min(1, dt * 0.8));
    this.scene.tint = mixWithNight(this.night);
    this.app.renderer.background.color = new Color(SEA).multiply(mixWithNight(this.night)).toNumber();
    this.lights.alpha = this.night;

    if (!still) {
      this.waves.children.forEach((wave, i) => {
        wave.pivot.x = Math.sin(this.seconds * 0.5 + i) * 10;
        wave.alpha = 0.55 + 0.45 * Math.sin(this.seconds * 0.8 + i * 1.7);
      });
      this.driftwood.forEach((s, i) => (s.rotation = Math.sin(this.seconds * 1.4 + i * 2) * 0.06));
    }
    this.walkers.animate(dt, this.night, still);
    for (const lot of this.lots) lot.animate(this.seconds, dt, still);
    for (const gain of [...this.gains]) {
      gain.age += dt;
      gain.text.y -= dt * 46;
      gain.text.alpha = Math.min(1, (1.3 - gain.age) * 2.5);
      if (gain.age > 1.3) {
        gain.text.destroy();
        this.gains.splice(this.gains.indexOf(gain), 1);
      }
    }
  }
}
