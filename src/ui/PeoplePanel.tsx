import { useGame } from '../app/game';
import { buildingSvg, svgUrl } from '../art/sources';
import { buildingDef } from '../content/buildings';
import { availableFoods, foodSeconds, housingOf, needsOf, NEEDS_MAX, populationTrend } from '../engine/systems/population';
import { assignWorkers, jobsOf, moraleSpeed } from '../engine/systems/workforce';
import { formatDuration, formatPercent } from './format';
import { Meter } from './kit';
import { openLot } from './navigation';
import { Sheet } from './Sheet';
import { strings } from './strings';

const t = strings.people;

function Need({ name, value, max, children }: { name: string; value: number; max: number; children: string }) {
  return (
    <li className="space-y-1">
      <span className="font-bold">{name}</span>
      <Meter value={value} max={max} label={name} />
      <span className="block text-sm">{children}</span>
    </li>
  );
}

export function PeoplePanel() {
  const island = useGame((s) => s.game.islands[0]!);
  const { total, satisfaction } = island.population;
  const homes = housingOf(island);
  const needs = needsOf(island);
  const foods = availableFoods(island).length;

  const workers = assignWorkers(island);
  const open = island.buildings.filter((b) => workers.has(b.id) && jobsOf(b) > 0);
  const jobs = open.reduce((sum, b) => sum + jobsOf(b), 0);
  const busy = open.reduce((sum, b) => sum + workers.get(b.id)!, 0);
  const short = open.filter((b) => workers.get(b.id)! < jobsOf(b));

  return (
    <Sheet title={t.title}>
      <p className="font-bold">{t.housed(total, homes)}</p>
      <p>{t.trend[populationTrend(island)]}</p>
      <div className="space-y-1">
        <p className="flex justify-between font-bold">
          {strings.satisfaction}
          <span className="tabular-nums">{formatPercent(satisfaction)}</span>
        </p>
        <Meter value={satisfaction} max={1000} label={strings.satisfaction} />
        <p className="text-sm">{t.pace(formatPercent(moraleSpeed(island)))}</p>
      </div>
      <ul className="space-y-3">
        <Need name={t.needs.food} value={needs.food} max={NEEDS_MAX.food}>
          {foods === 0 ? t.hungry : t.foodLasts(formatDuration(foodSeconds(island) ?? 0))}
        </Need>
        <Need name={t.needs.variety} value={needs.variety} max={NEEDS_MAX.variety}>{t.variety(foods)}</Need>
        <Need name={t.needs.housing} value={needs.housing} max={NEEDS_MAX.housing}>
          {total <= homes ? t.housingOk : t.housingShort(total - homes)}
        </Need>
      </ul>
      <h3 className="font-title text-xl font-bold">{t.work}</h3>
      <p className="font-bold">{t.jobs(busy, jobs)}</p>
      {total > busy && <p>{t.idle(total - busy)}</p>}
      {short.length > 0 && (
        <>
          <p>{t.short}</p>
          <ul className="space-y-2">
            {short.map((b) => (
              <li key={b.id}>
                <button type="button" onClick={() => openLot(b.lot)} className="flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 border-sand px-3 py-1 text-left active:bg-sand">
                  <img src={svgUrl(buildingSvg(b.type))} alt="" className="size-12 shrink-0" />
                  <span>
                    <span className="block font-bold">{buildingDef(b.type).name}</span>
                    <span className="block text-sm">{t.crew(workers.get(b.id)!, jobsOf(b))}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Sheet>
  );
}
