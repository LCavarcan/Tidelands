import { iconSvg, svgUrl, uiSvg, type UiArt } from '../art/sources';
import { RESOURCES, type Amounts, type ResourceId } from '../content/resources';
import type { IslandState } from '../engine/core/state';
import { entries, UNIT } from '../engine/core/units';
import { formatQty } from './format';
import { strings } from './strings';

export const UiIcon = ({ id, className = 'size-6' }: { id: UiArt; className?: string }) => (
  <img src={svgUrl(uiSvg(id))} alt="" className={`shrink-0 ${className}`} />
);

export const ResourceIcon = ({ id, className = 'size-7' }: { id: ResourceId; className?: string }) => (
  <img src={svgUrl(iconSvg(id))} alt={RESOURCES[id].name} className={`shrink-0 ${className}`} />
);

/** Custo com o que há em estoque; o que falta aparece em destaque. */
const chip = (enough: boolean) =>
  `flex items-center gap-1 rounded-xl px-2 py-1 font-bold tabular-nums ${enough ? 'bg-sand' : 'bg-coral/30 ring-2 ring-coral'}`;

export function Cost({ cost, island, coins }: { cost: Amounts; island: IslandState; coins?: { price: number; money: number } }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {entries(cost).map(([id, qty]) => {
        const have = island.stock[id] ?? 0;
        const enough = have >= qty * UNIT;
        return (
          <li key={id} className={chip(enough)}>
            <ResourceIcon id={id} />
            {formatQty(Math.min(have, qty * UNIT))}/{qty}
          </li>
        );
      })}
      {coins && (
        <li className={chip(coins.money >= coins.price * UNIT)}>
          <UiIcon id="coin" className="size-7" />
          <span className="sr-only">{strings.coins}</span>
          {formatQty(Math.min(coins.money, coins.price * UNIT))}/{coins.price}
        </li>
      )}
    </ul>
  );
}
