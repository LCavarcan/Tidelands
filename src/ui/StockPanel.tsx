import { useGame } from '../app/game';
import { NATURAL_STOCKS, NATURAL_STOCK_IDS } from '../content/nature';
import { RESOURCES, RESOURCE_IDS } from '../content/resources';
import { UNIT } from '../engine/core/units';
import { storageCapacity } from '../engine/systems/storage';
import { formatQty } from './format';
import { Meter } from './kit';
import { ResourceIcon } from './ResourceIcon';
import { Sheet } from './Sheet';
import { strings } from './strings';

export function StockPanel() {
  const island = useGame((s) => s.game.islands[0]!);
  const capacity = storageCapacity(island);
  return (
    <Sheet title={strings.stock.title}>
      <ul className="grid grid-cols-2 gap-x-5 gap-y-3">
        {RESOURCE_IDS.map((id) => {
          const qty = island.stock[id] ?? 0;
          return (
            <li key={id} data-testid={`stock-${id}`}>
              <span className="flex items-center gap-2"><ResourceIcon id={id} />{RESOURCES[id].name}</span>
              <strong className="text-xl tabular-nums">{formatQty(qty)}</strong>{' '}
              <span className="text-sm">{strings.stock.of(formatQty(capacity))}</span>
              <Meter value={qty} max={capacity} label={RESOURCES[id].name} />
            </li>
          );
        })}
      </ul>
      <h3 className="font-bold">{strings.nature.title}</h3>
      <ul className="grid grid-cols-2 gap-x-5">
        {NATURAL_STOCK_IDS.map((id) => (
          <li key={id}>
            {NATURAL_STOCKS[id].name}
            <Meter value={island.nature[id]} max={NATURAL_STOCKS[id].capacity * UNIT} label={NATURAL_STOCKS[id].name} />
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
