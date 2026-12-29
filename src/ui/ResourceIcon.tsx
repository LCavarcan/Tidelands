import { iconSvg, svgUrl } from '../art/sources';
import { RESOURCES, type Amounts, type ResourceId } from '../content/resources';
import type { IslandState } from '../engine/core/state';
import { entries, UNIT } from '../engine/core/units';
import { formatQty } from './format';

export const ResourceIcon = ({ id, className = 'size-7' }: { id: ResourceId; className?: string }) => (
  <img src={svgUrl(iconSvg(id))} alt={RESOURCES[id].name} className={`shrink-0 ${className}`} />
);

/** Custo com o que há em estoque; o que falta aparece em destaque. */
export function Cost({ cost, island }: { cost: Amounts; island: IslandState }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {entries(cost).map(([id, qty]) => {
        const have = island.stock[id] ?? 0;
        const enough = have >= qty * UNIT;
        return (
          <li key={id} className={`flex items-center gap-1 rounded-xl px-2 py-1 font-bold tabular-nums ${enough ? 'bg-sand' : 'bg-coral/30 ring-2 ring-coral'}`}>
            <ResourceIcon id={id} />
            {formatQty(Math.min(have, qty * UNIT))}/{qty}
          </li>
        );
      })}
    </ul>
  );
}
