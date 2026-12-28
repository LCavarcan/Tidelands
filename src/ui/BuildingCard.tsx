import { dispatch } from '../app/game';
import { buildingDef, type ProducerDef } from '../content/buildings';
import { NATURAL_STOCKS } from '../content/nature';
import { RESOURCES, type Amounts } from '../content/resources';
import type { BuildingState, IslandState } from '../engine/core/state';
import { entries, FULL_SPEED, STEP_SECONDS } from '../engine/core/units';
import { extractionSpeed } from '../engine/systems/environment';
import { blockReason, cycleLength, recipeOf } from '../engine/systems/production';
import { formatDuration, formatQty } from './format';
import { Button, Meter } from './kit';
import { describeBlock, strings } from './strings';

const t = strings.buildings;
const list = (amounts: Amounts) =>
  entries(amounts).map(([id, qty]) => `${qty} ${qty === 1 ? RESOURCES[id].name.toLowerCase() : RESOURCES[id].counted}`).join(' + ');

function Status({ stopped, children }: { stopped: boolean; children: string }) {
  return (
    <p className="font-bold">
      <span aria-hidden="true">{stopped ? '■ ' : '▶ '}</span>
      {children}
    </p>
  );
}

function ProducerBody({ island, building, def }: { island: IslandState; building: BuildingState; def: ProducerDef }) {
  const recipe = recipeOf(def);
  const reason = blockReason(island, building, def);
  const source = recipe.extracts?.stock;
  const slowed = source && extractionSpeed(island, source) < FULL_SPEED;
  const waiting = entries(building.output).reduce((sum, [, qty]) => sum + qty, 0);
  const inputs = list(recipe.inputs);

  return (
    <>
      <p>
        {inputs && `${inputs} → `}
        {list(recipe.outputs)}, {t.perCycle(formatDuration(recipe.durationSeconds))}
      </p>
      <Status stopped={reason !== null}>
        {reason
          ? `Parado: ${describeBlock(reason)}`
          : slowed
            ? t.slowed(NATURAL_STOCKS[source].name)
            : t.working}
      </Status>
      <Meter value={building.progress ?? 0} max={cycleLength(recipe)} label="Progresso do ciclo" />
      <div className="flex gap-2">
        <Button
          variant="primary"
          className="flex-1"
          disabled={waiting === 0}
          onClick={() => dispatch({ type: 'collect', buildingId: building.id })}
        >
          {waiting > 0 ? t.collect(formatQty(waiting)) : t.nothing}
        </Button>
        <PauseButton building={building} />
      </div>
    </>
  );
}

function PauseButton({ building }: { building: BuildingState }) {
  return (
    <Button onClick={() => dispatch({ type: 'setPaused', buildingId: building.id, paused: !building.paused })}>
      {building.paused ? t.resume : t.pause}
    </Button>
  );
}

export function BuildingCard({ island, building }: { island: IslandState; building: BuildingState }) {
  const def = buildingDef(building.type);
  return (
    <article aria-label={def.name} className="space-y-2 rounded-2xl border-2 border-sand p-3">
      <h3 className="font-title text-lg font-bold">{def.name}</h3>
      {def.kind === 'producer' ? (
        <ProducerBody island={island} building={building} def={def} />
      ) : (
        <>
          <p>{t.hauling((def.haulPerStep * 60) / STEP_SECONDS)}</p>
          <div className="flex items-center justify-between gap-2">
            <Status stopped={building.paused}>
              {building.paused ? `Parado: ${describeBlock('paused')}` : t.haulersWorking}
            </Status>
            <PauseButton building={building} />
          </div>
        </>
      )}
    </article>
  );
}
