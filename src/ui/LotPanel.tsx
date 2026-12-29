import { dispatch, useGame } from '../app/game';
import { buildingSvg, svgUrl } from '../art/sources';
import { BUILDING_TYPE_IDS, buildingDef, type BuildingTypeId } from '../content/buildings';
import { lotDef, TERRAINS, type LotId } from '../content/islands';
import type { IslandState } from '../engine/core/state';
import { STEP_SECONDS } from '../engine/core/units';
import { buildingOn, buildProblem, clearProblem, currentWork, isOvergrown, type WorkProblem } from '../engine/systems/construction';
import { recipeOf } from '../engine/systems/production';
import { BuildingPanel } from './BuildingPanel';
import { formatDuration } from './format';
import { Button, Meter } from './kit';
import { openLot } from './navigation';
import { Cost } from './ResourceIcon';
import { Sheet } from './Sheet';
import { describeRecipe, stepsToTime } from './status';
import { strings } from './strings';

const t = strings.lot;

function BusyNotice({ island }: { island: IslandState }) {
  const work = currentWork(island);
  if (!work) return null;
  return (
    <div className="space-y-2">
      <p className="font-bold">{t.busy}</p>
      <Button className="w-full" onClick={() => openLot(work)}>{t.seeWork}</Button>
    </div>
  );
}

const MissingNotice = ({ problem }: { problem: WorkProblem | null }) =>
  problem === 'cost' ? <p className="text-sm font-bold">{t.missing}</p> : null;

function BuildOption({ island, lot, type }: { island: IslandState; lot: LotId; type: BuildingTypeId }) {
  const def = buildingDef(type);
  const problem = buildProblem(island, lot, type);
  return (
    <li className="space-y-2 rounded-2xl border-2 border-sand p-3">
      <div className="flex items-center gap-3">
        <img src={svgUrl(buildingSvg(type))} alt="" className="size-22 shrink-0" />
        <div>
          <h3 className="font-title text-lg leading-tight font-bold">{def.name}</h3>
          <p className="leading-snug">{def.description}</p>
          {def.kind === 'producer' && <p className="text-sm">{describeRecipe(recipeOf(def))}</p>}
          <p className="text-sm">{t.time(formatDuration(def.buildSeconds))}</p>
        </div>
      </div>
      <Cost cost={def.cost} island={island} />
      <MissingNotice problem={problem} />
      <Button variant="primary" className="w-full" disabled={problem !== null} onClick={() => dispatch({ type: 'build', lot, building: type })}>
        {t.build(def.name)}
      </Button>
    </li>
  );
}

function OvergrownLot({ island, lot }: { island: IslandState; lot: LotId }) {
  const clearing = lotDef(lot).clearing!;
  const left = island.clearing[lot];
  const total = clearing.seconds / STEP_SECONDS;
  if (left !== undefined) {
    return (
      <>
        <p className="font-bold">{t.clearing(stepsToTime(left))}</p>
        <Meter value={total - left} max={total} label="Progresso da limpeza" />
      </>
    );
  }
  const problem = clearProblem(island, lot);
  return (
    <>
      <p>{t.clearTitle}</p>
      <p className="text-sm">{t.time(formatDuration(clearing.seconds))}</p>
      <Cost cost={clearing.cost} island={island} />
      <MissingNotice problem={problem} />
      <BusyNotice island={island} />
      <Button variant="primary" className="w-full" disabled={problem !== null} onClick={() => dispatch({ type: 'clearLot', lot })}>{t.clear}</Button>
    </>
  );
}

export function LotPanel({ lot }: { lot: LotId }) {
  const island = useGame((s) => s.game.islands[0]!);
  const building = buildingOn(island, lot);
  const { terrain } = lotDef(lot);
  if (building) {
    return (
      <Sheet title={buildingDef(building.type).name}>
        <BuildingPanel key={building.id} island={island} building={building} />
      </Sheet>
    );
  }
  return (
    <Sheet title={t.title(TERRAINS[terrain].name)}>
      {isOvergrown(island, lot) ? (
        <OvergrownLot island={island} lot={lot} />
      ) : (
        <>
          <BusyNotice island={island} />
          <ul className="space-y-3">
            {BUILDING_TYPE_IDS.filter((type) => buildingDef(type).terrains.includes(terrain)).map((type) => (
              <BuildOption key={type} island={island} lot={lot} type={type} />
            ))}
          </ul>
        </>
      )}
    </Sheet>
  );
}
