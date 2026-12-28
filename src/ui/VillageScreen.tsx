import type { ReactNode } from 'react';
import { dismissRecovery, useGame } from '../app/game';
import { NATURAL_STOCKS, NATURAL_STOCK_IDS } from '../content/nature';
import { RESOURCES, RESOURCE_IDS } from '../content/resources';
import type { IslandState } from '../engine/core/state';
import { UNIT } from '../engine/core/units';
import { storageCapacity } from '../engine/systems/storage';
import { AbsenceDialog } from './AbsenceDialog';
import { BuildingCard } from './BuildingCard';
import { formatQty } from './format';
import { Button, Card, Meter } from './kit';
import { SavePanel } from './SavePanel';
import { strings } from './strings';
import { VillageScene } from './VillageScene';

function StockCard({ island }: { island: IslandState }) {
  const capacity = storageCapacity(island);
  return (
    <Card title={strings.stock.title}>
      <dl className="grid grid-cols-2 gap-x-5 gap-y-3 sm:grid-cols-3">
        {RESOURCE_IDS.map((id) => {
          const qty = island.stock[id] ?? 0;
          return (
            <div key={id}>
              <dt>{RESOURCES[id].name}</dt>
              <dd data-testid={`stock-${id}`}>
                <strong className="text-xl tabular-nums">{formatQty(qty)}</strong>{' '}
                <span className="text-sm">{strings.stock.of(formatQty(capacity))}</span>
                <Meter value={qty} max={capacity} label={RESOURCES[id].name} />
              </dd>
            </div>
          );
        })}
      </dl>
      <h3 className="font-bold">{strings.nature.title}</h3>
      <dl className="grid grid-cols-2 gap-x-5">
        {NATURAL_STOCK_IDS.map((id) => {
          const capacityMilli = NATURAL_STOCKS[id].capacity * UNIT;
          return (
            <div key={id}>
              <dt>{NATURAL_STOCKS[id].name}</dt>
              <dd>
                <Meter value={island.nature[id]} max={capacityMilli} label={NATURAL_STOCKS[id].name} />
              </dd>
            </div>
          );
        })}
      </dl>
    </Card>
  );
}

export function VillageScreen({ footer }: { footer: ReactNode }) {
  const island = useGame((s) => s.game.islands[0]!);
  const absence = useGame((s) => s.absence);
  const recovered = useGame((s) => s.recoveredFromBackup);

  return (
    <div className="overflow-hidden pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
      <header className="relative h-72 pt-[calc(env(safe-area-inset-top)+0.75rem)] text-center">
        <VillageScene banner />
        <h1 className="relative font-title text-4xl font-extrabold">{strings.title}</h1>
      </header>
      <main className="relative mx-auto grid max-w-5xl items-start gap-4 px-4 lg:grid-cols-2 lg:grid-rows-[auto_auto_1fr]">
        <div className="space-y-4">
          <Card><p>{strings.stage}</p></Card>
          {recovered && (
            <Card>
              <p role="alert">{strings.save.recovered}</p>
              <Button onClick={dismissRecovery}>{strings.ok}</Button>
            </Card>
          )}
          <StockCard island={island} />
        </div>
        <div className="lg:col-start-2 lg:row-span-3 lg:row-start-1">
          <Card title={strings.buildings.title}>
            {island.buildings.map((building) => (
              <BuildingCard key={building.id} island={island} building={building} />
            ))}
          </Card>
        </div>
        <SavePanel />
        {footer}
      </main>
      {absence && <AbsenceDialog absence={absence} />}
    </div>
  );
}
