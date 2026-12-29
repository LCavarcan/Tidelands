import type { ReactNode } from 'react';
import { dispatch, useGame } from '../app/game';
import { buildingSvg, svgUrl } from '../art/sources';
import { buildingDef } from '../content/buildings';
import { LOT_IDS, lotDef, TERRAINS, type LotId } from '../content/islands';
import { UNIT } from '../engine/core/units';
import { buildingOn, isOvergrown } from '../engine/systems/construction';
import { Button } from './kit';
import { openLot } from './navigation';
import { Sheet } from './Sheet';
import { statusOf, stepsToTime } from './status';
import { strings } from './strings';

const t = strings.village;

function LotRow({ lot, art, title, children }: { lot: LotId; art?: string; title: string; children: ReactNode }) {
  return (
    <li>
      <button type="button" onClick={() => openLot(lot)} className="flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 border-sand px-3 py-1 text-left active:bg-sand">
        {art && <img src={svgUrl(art)} alt="" className="size-14 shrink-0" />}
        <span>
          <span className="block font-title text-lg leading-tight font-bold">{title}</span>
          <span className="block text-sm">{children}</span>
        </span>
      </button>
    </li>
  );
}

/** A vila em lista: tudo que se faz no mapa também se faz por aqui. */
export function VillagePanel() {
  const island = useGame((s) => s.game.islands[0]!);
  const waiting = island.buildings.some((b) => Object.values(b.output).some((qty) => qty >= UNIT));
  const free = LOT_IDS.filter((lot) => !buildingOn(island, lot));
  return (
    <Sheet title={strings.nav.village}>
      <p className="text-sm">{strings.stage}</p>
      <Button variant="primary" className="w-full" disabled={!waiting} onClick={() => dispatch({ type: 'collectAll' })}>
        {waiting ? t.collectAll : t.collectNone}
      </Button>
      {island.driftwood.pieces > 0 && (
        <Button className="w-full" onClick={() => dispatch({ type: 'gatherDriftwood' })}>{t.driftwood(island.driftwood.pieces)}</Button>
      )}
      <h3 className="font-bold">{t.buildings}</h3>
      <ul className="space-y-2">
        {island.buildings.map((building) => (
          <LotRow key={building.id} lot={building.lot} art={buildingSvg(building.type)} title={buildingDef(building.type).name}>
            {statusOf(island, building).text}
          </LotRow>
        ))}
      </ul>
      <h3 className="font-bold">{t.lots}</h3>
      <ul className="space-y-2">
        {free.map((lot) => {
          const clearing = island.clearing[lot];
          return (
            <LotRow key={lot} lot={lot} title={TERRAINS[lotDef(lot).terrain].name}>
              {clearing ? strings.lot.clearing(stepsToTime(clearing)) : isOvergrown(island, lot) ? strings.lot.overgrown : strings.lot.empty}
            </LotRow>
          );
        })}
      </ul>
    </Sheet>
  );
}
