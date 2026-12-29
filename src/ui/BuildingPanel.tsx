import { useState } from 'react';
import { dispatch } from '../app/game';
import { buildingSvg, svgUrl } from '../art/sources';
import { buildingDef, type ProducerDef } from '../content/buildings';
import type { ResourceId } from '../content/resources';
import type { BuildingState, IslandState } from '../engine/core/state';
import { entries, STEP_SECONDS } from '../engine/core/units';
import { refundOf } from '../engine/systems/construction';
import { cycleLength, recipeOf } from '../engine/systems/production';
import { formatQty } from './format';
import { Button, Dialog, Meter } from './kit';
import { closePanel, openLot } from './navigation';
import { describeRecipe, listAmounts, sourcesOf, statusOf, stepsToTime, type Status } from './status';
import { strings } from './strings';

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
    return <Button className="w-full" onClick={() => openLot(source.lot)}>{t.seeSource(buildingDef(source.type).name)}</Button>;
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

function ProducerActions({ building, def }: { building: BuildingState; def: ProducerDef }) {
  const waiting = entries(building.output).reduce((sum, [, qty]) => sum + qty, 0);
  return (
    <>
      <Meter value={building.progress ?? 0} max={cycleLength(recipeOf(def))} label="Progresso do ciclo" />
      <div className="flex gap-2">
        <Button variant="primary" className="flex-1" disabled={waiting === 0} onClick={() => dispatch({ type: 'collect', buildingId: building.id })}>
          {waiting > 0 ? t.collect(formatQty(waiting)) : t.nothing}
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

  if (building.construction !== null) {
    const total = def.buildSeconds / STEP_SECONDS;
    return (
      <>
        <p className="font-bold">{strings.lot.building(stepsToTime(building.construction))}</p>
        <Meter value={total - building.construction} max={total} label="Progresso da obra" />
        <Button className="w-full" onClick={() => dispatch({ type: 'demolish', buildingId: building.id })}>{strings.lot.cancelWork}</Button>
      </>
    );
  }
  return (
    <>
      <div className="flex items-center gap-3">
        <img src={svgUrl(buildingSvg(building.type))} alt="" className="size-24 shrink-0" />
        <div className="space-y-1">
          <p>{def.kind === 'producer' ? describeRecipe(recipeOf(def)) : t.storage(def.capacity)}</p>
          {def.kind === 'warehouse' && <p>{t.hauling((def.haulPerStep * 60) / STEP_SECONDS)}</p>}
          <StatusLine status={status} />
        </div>
      </div>
      {status.missing && <MissingHelp island={island} resource={status.missing} />}
      {def.kind === 'producer' ? <ProducerActions building={building} def={def} /> : <PauseButton building={building} />}
      <DemolishButton building={building} />
    </>
  );
}
