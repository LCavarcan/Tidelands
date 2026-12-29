import { Sprite, type Container, type Texture } from 'pixi.js';
import { lotDef } from '../content/islands';
import type { IslandState } from '../engine/core/state';
import type { Point } from './camera';

/** Mais que isto polui o mapa e pesa em celulares simples. */
const MAX_WALKERS = 14;
const SPEED = 26;
/** À noite cada um se recolhe, um pouco depois do outro. */
const BEDTIME = 0.45;

interface Walker {
  sprite: Sprite;
  target: Point;
  /** Segundos parado antes de escolher outro destino. */
  rest: number;
  speed: number;
}

/** Moradores passeando entre os prédios. A quantidade acompanha a população. */
export class Walkers {
  private readonly walkers: Walker[] = [];
  private places: Point[] = [];

  constructor(
    private readonly layer: Container,
    private readonly textures: Texture[],
  ) {}

  update(island: IslandState): void {
    // Lotes da costa ficam sobre a água.
    this.places = island.buildings.map((b) => lotDef(b.lot)).filter((lot) => lot.terrain !== 'coast').map(({ x, y }) => ({ x, y: y + 44 }));
    const wanted = this.places.length > 0 ? Math.min(MAX_WALKERS, Math.ceil(island.population.total / 2)) : 0;
    while (this.walkers.length > wanted) this.walkers.pop()!.sprite.destroy();
    while (this.walkers.length < wanted) this.walkers.push(this.arrive(this.walkers.length));
  }

  animate(dt: number, night: number, still: boolean): void {
    this.walkers.forEach((walker, i) => {
      const { sprite, target } = walker;
      const visible = 1 - (night - BEDTIME - i * 0.02) * 8;
      sprite.alpha = Math.max(0, Math.min(1, visible));
      if (still) return;
      if (walker.rest > 0) {
        walker.rest -= dt;
        if (walker.rest <= 0) walker.target = this.somewhere();
        return;
      }
      const dx = target.x - sprite.x;
      const dy = target.y - sprite.y;
      const distance = Math.hypot(dx, dy);
      const stride = walker.speed * dt;
      if (distance <= stride) {
        walker.rest = 1 + Math.random() * 5;
        sprite.rotation = 0;
        return;
      }
      sprite.x += (dx / distance) * stride;
      sprite.y += (dy / distance) * stride;
      sprite.zIndex = sprite.y;
      sprite.rotation = Math.sin(distance * 0.35) * 0.07;
    });
  }

  private arrive(index: number): Walker {
    const sprite = new Sprite(this.textures[index % this.textures.length]);
    sprite.anchor.set(0.5, 0.95);
    const start = this.somewhere();
    sprite.position.copyFrom(start);
    sprite.zIndex = start.y;
    this.layer.addChild(sprite);
    return { sprite, target: this.somewhere(), rest: 0, speed: SPEED * (0.8 + Math.random() * 0.5) };
  }

  /** Só enfeite: não entra na simulação, então pode usar sorte de verdade. */
  private somewhere(): Point {
    const { x, y } = this.places[Math.floor(Math.random() * this.places.length)]!;
    return { x: x + (Math.random() - 0.5) * 90, y: y + Math.random() * 14 };
  }
}
