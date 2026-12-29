import { useEffect, useRef, useState } from 'react';
import { dispatch, useGame } from '../app/game';
import type { LotId } from '../content/islands';
import { buildingOn } from '../engine/systems/construction';
import type { World } from '../world/World';
import { formatQty } from './format';
import { openLot, usePanel } from './navigation';
import { strings } from './strings';

const home = () => useGame.getState().game.islands[0]!;
const waitingOn = (lot: LotId) => Object.values(buildingOn(home(), lot)?.output ?? {}).reduce((sum, qty) => sum + qty, 0);

function collect(lot: LotId): string | null {
  const building = buildingOn(home(), lot);
  if (!building) return null;
  const before = waitingOn(lot);
  return dispatch({ type: 'collect', buildingId: building.id }) ? `+${formatQty(before - waitingOn(lot))}` : strings.map.full;
}

function gatherDriftwood(): string {
  const before = home().stock.wood ?? 0;
  return dispatch({ type: 'gatherDriftwood' }) ? `+${formatQty((home().stock.wood ?? 0) - before)}` : strings.map.full;
}

export function WorldMap() {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let world: World | undefined;
    let unmounted = false;
    let stops: (() => void)[] = [];
    const lotOf = ({ panel }: ReturnType<typeof usePanel.getState>) => (panel?.kind === 'lot' ? panel.lot : null);

    // Carregado à parte: as telas aparecem antes do motor gráfico terminar de baixar.
    void import('../world/World')
      .then(({ World }) => World.create(host.current!, { selectLot: openLot, collect, gatherDriftwood }, useGame.getState().game))
      .then((created) => {
        if (unmounted) return created.destroy();
        world = created;
        world.update(useGame.getState().game);
        world.select(lotOf(usePanel.getState()));
        stops = [
          useGame.subscribe((now, before) => now.game !== before.game && created.update(now.game)),
          usePanel.subscribe((now, before) => lotOf(now) !== lotOf(before) && created.select(lotOf(now))),
        ];
        host.current!.dataset.ready = 'true';
      })
      .catch((error: unknown) => {
        console.error('Mapa indisponível', error);
        if (!unmounted) setFailed(true);
      });
    return () => {
      unmounted = true;
      stops.forEach((stop) => stop());
      world?.destroy();
    };
  }, []);

  if (failed) return <p role="alert" className="absolute inset-x-6 top-1/3 rounded-3xl bg-paper p-5 text-center font-bold">{strings.map.failed}</p>;
  return <div ref={host} data-testid="map" role="img" aria-label={strings.map.label} className="absolute inset-0 overflow-hidden" />;
}
