import { dispatch, useGame } from '../app/game';
import { buildingSvg, svgUrl } from '../art/sources';
import { BUILDING_TYPE_IDS, buildingDef, type BuildingTypeId } from '../content/buildings';
import { lotDef, TERRAINS, type LotId } from '../content/islands';
import { goalDef, type GoalId } from '../content/goals';
import type { IslandState } from '../engine/core/state';
import { STEP_SECONDS } from '../engine/core/units';
import { buildingOn, buildProblem, clearProblem, isOvergrown } from '../engine/systems/construction';
import { currentGoal } from '../engine/systems/goals';
import { recipeOf } from '../engine/systems/production';
import { BuildingPanel } from './BuildingPanel';
import { formatDuration } from './format';
import { Button, Meter } from './kit';
import { Cost } from './ResourceIcon';
import { Sheet } from './Sheet';
import { describeRecipe, stepsToTime } from './status';
import { strings } from './strings';
import { BusyNotice, MissingNotice } from './WorkNotices';

const t = strings.lot;

/** O prédio que o objetivo atual pede, para aparecer primeiro na lista. */
const wantedBy = (goal: GoalId | null) => {
  const check = goal && goalDef(goal).check;
  return check?.kind === 'building' ? check.type : null;
};

function BuildOption({ island, lot, type, wanted }: { island: IslandState; lot: LotId; type: BuildingTypeId; wanted: boolean }) {
  const def = buildingDef(type);
  const problem = buildProblem(island, lot, type);
  return (
    <li className="space-y-2 rounded-2xl border-2 border-sand p-3">
      <div className="flex items-center gap-3">
        <img src={svgUrl(buildingSvg(type))} alt="" className="size-22 shrink-0" />
        <div>
          {wanted && <p className="w-fit rounded-full bg-coral px-2 text-sm font-bold">{t.goal}</p>}
          <h3 className="font-title text-lg leading-tight font-bold">{def.name}</h3>
          <p className="leading-snug">{def.description}</p>
          {def.kind === 'producer' && <p className="text-sm">{describeRecipe(recipeOf(def))}</p>}
          <p className="text-sm">
            {t.time(formatDuration(def.buildSeconds))}
            {def.jobs > 0 && ` · ${t.jobs(def.jobs)}`}
          </p>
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
  const goal = useGame((s) => currentGoal(s.game));
  const building = buildingOn(island, lot);
  const { terrain } = lotDef(lot);
  if (building) {
    return (
      <Sheet title={buildingDef(building.type).name}>
        <BuildingPanel key={building.id} island={island} building={building} />
      </Sheet>
    );
  }
  const wanted = wantedBy(goal);
  const options = BUILDING_TYPE_IDS.filter((type) => buildingDef(type).terrains.includes(terrain)).sort(
    (a, b) => Number(b === wanted) - Number(a === wanted),
  );
  return (
    <Sheet title={t.title(TERRAINS[terrain].name)}>
      {isOvergrown(island, lot) ? (
        <OvergrownLot island={island} lot={lot} />
      ) : (
        <>
          <BusyNotice island={island} />
          <ul className="space-y-3">
            {options.map((type) => (
              <BuildOption key={type} island={island} lot={lot} type={type} wanted={type === wanted} />
            ))}
          </ul>
        </>
      )}
    </Sheet>
  );
}
