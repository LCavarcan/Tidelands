import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import type { BuildingArt } from '../art/sources';
import { buildingDef } from '../content/buildings';
import { lotDef, type LotId } from '../content/islands';
import type { ResourceId } from '../content/resources';
import type { IslandState } from '../engine/core/state';
import { entries, STEP_SECONDS, UNIT } from '../engine/core/units';
import { buildingOn, isOvergrown, workSteps } from '../engine/systems/construction';
import { blockReason } from '../engine/systems/production';
import type { Point } from './camera';
import type { TextureStore } from './textures';

/** O terreno de cada ilustração tem o centro neste ponto do quadro de 260 x 260. */
const ANCHOR = { x: 130, y: 198 };
const ART_SCALE = 0.74;
const BUBBLE_Y = -150;
const INK = 0x3a3f45;
const PAPER = 0xfff8e7;

/** Um lote do mapa: terreno vazio, mato, obra ou prédio, com o balão de coleta. */
export class LotView {
  readonly view = new Container();
  /** Janelas acesas, em camada à parte para não escurecerem à noite. */
  readonly lights = new Container();
  /** Balões e barras, sempre por cima dos prédios. */
  readonly overlay = new Container();

  private readonly art = new Container();
  private readonly marker = new Graphics();
  private readonly bubble = new Container();
  private readonly bubbleIcon = new Sprite();
  private readonly alert = new Container();
  private readonly bar = new Graphics();
  private readonly stars = new Graphics();
  private readonly smoke: Graphics[] = [];
  private working = false;
  private level = 1;
  private sails: Sprite | null = null;
  private shown: BuildingArt | 'empty' | null = null;

  constructor(
    readonly id: LotId,
    private readonly textures: TextureStore,
    /** Avisa que uma imagem terminou de carregar. */
    private readonly onLoaded: () => void,
  ) {
    const { x, y } = lotDef(id);
    for (const part of [this.view, this.lights, this.overlay]) part.position.set(x, y);
    this.view.zIndex = y;
    this.view.addChild(this.marker, this.art);
    this.art.scale.set(ART_SCALE);
    this.lights.scale.set(ART_SCALE);

    this.marker.ellipse(0, 0, 68, 30).fill({ color: 0xf4e1b5, alpha: 0.4 }).stroke({ color: PAPER, width: 3, alpha: 0.9 });
    this.marker.roundRect(-13, -3, 26, 6, 3).roundRect(-3, -13, 6, 26, 3).fill({ color: PAPER });

    const balloon = new Graphics().moveTo(-9, 24).lineTo(0, 38).lineTo(9, 24).fill(PAPER).circle(0, 0, 28).fill(PAPER).stroke({ color: 0x9a663f, width: 3 });
    this.bubbleIcon.anchor.set(0.5);
    this.bubbleIcon.scale.set(0.82);
    this.bubble.addChild(balloon, this.bubbleIcon);
    this.alert.addChild(new Graphics().circle(0, 0, 15).fill(0xe8745a).stroke({ color: PAPER, width: 3 }).roundRect(-2.5, -9, 5, 11, 2).circle(0, 6.5, 2.8).fill(PAPER));
    this.overlay.addChild(this.stars, this.bar, this.bubble, this.alert);
  }

  update(island: IslandState): void {
    const building = buildingOn(island, this.id);
    const overgrown = isOvergrown(island, this.id);
    this.show(building ? (building.construction === null || building.upgrading ? building.type : 'scaffold') : overgrown ? 'overgrown' : 'empty');

    const waiting = building ? entries(building.output).find(([, qty]) => qty >= UNIT) : undefined;
    this.bubble.visible = waiting !== undefined;
    if (waiting) void this.setIcon(waiting[0]);

    const def = building && buildingDef(building.type);
    const reason = building?.construction === null && def?.kind === 'producer' ? blockReason(island, building, def) : null;
    this.alert.visible = reason !== null;
    this.alert.position.set(waiting ? 30 : 0, BUBBLE_Y + (waiting ? -22 : 14));
    this.working = building?.construction === null && reason === null;
    this.setLevel(building?.level ?? 1);

    const clearing = island.clearing[this.id];
    if (building?.construction != null) this.setBar(1 - building.construction / workSteps(building));
    else if (clearing) this.setBar(1 - clearing / (lotDef(this.id).clearing!.seconds / STEP_SECONDS));
    else this.bar.visible = false;
  }

  animate(seconds: number, dt: number, still: boolean): void {
    this.bubble.position.set(0, BUBBLE_Y + (still ? 0 : Math.sin(seconds * 2.4 + this.view.x) * 4));
    if (this.sails && this.working && !still) this.sails.rotation += dt * 0.5;
    this.smoke.forEach((puff, i) => {
      puff.visible = this.working && !still;
      const life = (seconds * 0.28 + i / this.smoke.length) % 1;
      puff.pivot.set(-life * 14, life * 52);
      puff.scale.set(0.5 + life);
      puff.alpha = 0.7 * (1 - life);
    });
  }

  hitsBubble(p: Point, minRadius: number): boolean {
    return this.bubble.visible && Math.hypot(p.x - this.view.x, p.y - this.view.y - BUBBLE_Y) < Math.max(34, minRadius);
  }

  hits(p: Point): boolean {
    const dx = (p.x - this.view.x) / 80;
    const dy = p.y - this.view.y;
    if (Math.hypot(dx, dy / 40) < 1) return true;
    return this.shown !== 'empty' && this.shown !== 'overgrown' && Math.abs(dx) < 0.85 && dy < 0 && dy > -115;
  }

  /** Uma estrela por melhoria já feita. */
  private setLevel(level: number): void {
    if (level === this.level) return;
    this.level = level;
    this.stars.clear();
    for (let i = 1; i < level; i++) {
      this.stars.star((i - level / 2) * 26, 42, 5, 12, 6).fill(0xffd873).stroke({ color: 0x8a6420, width: 2.5, join: 'round' });
    }
  }

  private setBar(share: number): void {
    this.bar.visible = true;
    this.bar.clear().roundRect(-46, -112, 92, 14, 7).fill(PAPER).stroke({ color: INK, width: 2.5 });
    if (share > 0) this.bar.roundRect(-43, -109, Math.max(8, 86 * share), 8, 4).fill(0x5e9c59);
  }

  private async setIcon(id: ResourceId): Promise<void> {
    if (this.bubbleIcon.label === id) return;
    this.bubbleIcon.label = id;
    this.bubbleIcon.texture = await this.textures.icon(id);
    this.onLoaded();
  }

  private show(next: BuildingArt | 'empty'): void {
    if (next === this.shown) return;
    this.shown = next;
    this.marker.visible = next === 'empty';
    if (next === 'empty') this.replaceArt([], null);
    else void this.loadArt(next);
  }

  private async loadArt(id: BuildingArt): Promise<void> {
    const { body, light, sails, smoke } = await this.textures.building(id);
    if (this.shown !== id) return; // mudou enquanto carregava
    const place = (texture: Texture) => {
      const sprite = new Sprite(texture);
      sprite.position.set(-ANCHOR.x, -ANCHOR.y);
      return sprite;
    };
    this.replaceArt([place(body)], light && place(light));
    if (sails) {
      this.sails = new Sprite(sails.texture);
      this.sails.anchor.set(0.5);
      this.sails.position.set(sails.hub.x - ANCHOR.x, sails.hub.y - ANCHOR.y);
      this.art.addChild(this.sails);
    }
    for (let i = 0; smoke && i < 3; i++) {
      const puff = new Graphics().circle(0, 0, 9).fill(PAPER);
      puff.position.set(smoke.x - ANCHOR.x, smoke.y - ANCHOR.y);
      puff.visible = false;
      this.smoke.push(puff);
      this.art.addChild(puff);
    }
    this.onLoaded();
  }

  private replaceArt(sprites: Sprite[], light: Sprite | null): void {
    for (const layer of [this.art, this.lights]) layer.removeChildren().forEach((child) => child.destroy());
    this.sails = null;
    this.smoke.length = 0;
    if (sprites.length) this.art.addChild(...sprites);
    if (light) this.lights.addChild(light);
  }
}
