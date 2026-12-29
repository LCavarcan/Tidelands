import { useState } from 'react';
import { dispatch, useGame } from '../app/game';
import { buildingSvg, svgUrl } from '../art/sources';
import { buildingDef, LEVEL_SPEED, type ProducerDef } from '../content/buildings';
import { RESOURCES, type ResourceId } from '../content/resources';
import type { BuildingState, IslandState } from '../engine/core/state';
import { entries, STEP_SECONDS, UNIT } from '../engine/core/units';
import { refundOf, workSteps } from '../engine/systems/construction';
import { currentSpeed, cycleLength, flowOf, recipeOf } from '../engine/systems/production';
import { assignWorkers, jobsOf } from '../engine/systems/workforce';
import { formatCoins, formatPercent, formatQty } from './format';
import { Button, Dialog, Meter } from './kit';
import { closePanel, openLot, openPanel } from './navigation';
import { describeRecipe, listAmounts, sourcesOf, statusOf, type Status } from './status';
import { strings } from './strings';
import { UpgradeSection } from './UpgradeSection';

const t = strings.buildings;

export const StatusLine = ({ status }: { status: Status }) => (
  <p className="font-bold">
    <span aria-hidden="true">{status.stopped ? '■ ' : '▶ '}</span>
    {status.text}
  </p>
);

/** Leva do problema à causa: o prédio que produz o que falta, ou o que construir. */
function MissingHelp({ island, resource }: { island: IslandState; resource: ResourceId }) {
  const types = sourcesOf(resource);
  const source = island.buildings.find((b) => types.includes(b.type));
  if (source) {
    const { made, used } = flowOf(island, resource);
    return (
      <>
        <p className="text-sm">{t.flow(RESOURCES[resource].name, formatCoins(made), formatCoins(used))}</p>
        <Button className="w-full" onClick={() => openLot(source.lot)}>{t.seeSource(buildingDef(source.type).name)}</Button>
      </>
    );
  }
  return <p>{t.needSource(types.map((type) => buildingDef(type).name).join(', '))}</p>;
}

function PauseButton({ building }: { building: BuildingState }) {
  return (
    <Button onClick={() => dispatch({ type: 'setPaused', buildingId: building.id, paused: !building.paused })}>
      {building.paused ? t.resume : t.pause}
    </Button>
  );
}

function Crew({ island, building }: { island: IslandState; building: BuildingState }) {
  const jobs = jobsOf(building);
  const busy = assignWorkers(island).get(building.id) ?? 0;
  return (
    <div className="flex items-center justify-between gap-2">
      <p className="font-bold">{strings.people.crew(busy, jobs)}</p>
      <Button aria-pressed={building.priority} onClick={() => dispatch({ type: 'setPriority', buildingId: building.id, priority: !building.priority })}>
        {building.priority ? `★ ${strings.people.prioritized}` : strings.people.prioritize}
      </Button>
    </div>
  );
}

function Summary({ island, building }: { island: IslandState; building: BuildingState }) {
  const def = buildingDef(building.type);
  const at = building.level - 1;
  switch (def.kind) {
    case 'producer':
      return <p>{describeRecipe(recipeOf(def), currentSpeed(island, building, def, assignWorkers(island).get(building.id) ?? 0))}</p>;
    case 'house':
      return <p>{t.residents(def.residents[at]!)}</p>;
    case 'market':
      return <p>{t.share(formatPercent(def.sellShare[at]!))}</p>;
    case 'warehouse': {
      const pace = LEVEL_SPEED[at]! / 1000;
      return (
        <>
          <p>{t.storage(def.capacity * pace)}</p>
          <p>{t.hauling((def.haulPerStep * pace * 60) / STEP_SECONDS)}</p>
        </>
      );
    }
  }
}

function ProducerActions({ building, def }: { building: BuildingState; def: ProducerDef }) {
  const waiting = entries(building.output).reduce((sum, [, qty]) => sum + qty, 0);
  return (
    <>
      <Meter value={building.progress ?? 0} max={cycleLength(recipeOf(def))} label="Progresso do ciclo" />
      <div className="flex gap-2">
        <Button variant="primary" className="flex-1" disabled={waiting < UNIT} onClick={() => dispatch({ type: 'collect', buildingId: building.id })}>
          {waiting >= UNIT ? t.collect(formatQty(waiting)) : t.nothing}
        </Button>
        <PauseButton building={building} />
      </div>
    </>
  );
}

function DemolishButton({ building }: { building: BuildingState }) {
  const [asking, setAsking] = useState(false);
  const { name } = buildingDef(building.type);
  const confirm = () => {
    dispatch({ type: 'demolish', buildingId: building.id });
    closePanel();
  };
  return (
    <>
      <Button className="w-full" onClick={() => setAsking(true)}>{strings.demolish.open}</Button>
      {asking && (
        <Dialog title={strings.demolish.title(name)} onClose={() => setAsking(false)}>
          <p>{strings.demolish.refund(listAmounts(refundOf(building)))}</p>
          <Button variant="primary" className="w-full" onClick={confirm}>{strings.demolish.confirm}</Button>
          <Button className="w-full" onClick={() => setAsking(false)}>{strings.cancel}</Button>
        </Dialog>
      )}
    </>
  );
}

export function BuildingPanel({ island, building }: { island: IslandState; building: BuildingState }) {
  const def = buildingDef(building.type);
  const status = statusOf(island, building);
  const money = useGame((s) => s.game.money);

  if (building.construction !== null) {
    const total = workSteps(building);
    return (
      <>
        <p className="font-bold">{status.text}</p>
        <Meter value={total - building.construction} max={total} label="Progresso da obra" />
        <Button className="w-full" onClick={() => dispatch({ type: building.upgrading ? 'cancelUpgrade' : 'demolish', buildingId: building.id })}>
          {building.upgrading ? strings.upgrade.cancel : strings.lot.cancelWork}
        </Button>
      </>
    );
  }
  return (
    <>
      <div className="flex items-center gap-3">
        <img src={svgUrl(buildingSvg(building.type))} alt="" className="size-24 shrink-0" />
        <div className="space-y-1">
          <p className="text-sm font-bold">{strings.upgrade.level(building.level)}</p>
          <Summary island={island} building={building} />
          <StatusLine status={status} />
        </div>
      </div>
      {status.missing && <MissingHelp island={island} resource={status.missing} />}
      {status.noWorkers && <Button className="w-full" onClick={() => openPanel({ kind: 'people' })}>{strings.people.see}</Button>}
      {def.kind === 'producer' && <ProducerActions building={building} def={def} />}
      {def.kind === 'warehouse' && <PauseButton building={building} />}
      {def.kind === 'market' && <Button variant="primary" className="w-full" onClick={() => openPanel({ kind: 'market' })}>{strings.market.open}</Button>}
      {def.jobs > 0 && <Crew island={island} building={building} />}
      <UpgradeSection island={island} building={building} money={money} />
      <DemolishButton building={building} />
    </>
  );
}
