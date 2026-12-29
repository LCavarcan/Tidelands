import { dispatch } from '../app/game';
import { buildingDef, LEVEL_SPEED, MAX_LEVEL, upgradeOf, type BuildingDef } from '../content/buildings';
import type { BuildingState, IslandState } from '../engine/core/state';
import { upgradeProblem } from '../engine/systems/construction';
import { formatDuration, formatPercent } from './format';
import { Button } from './kit';
import { BusyNotice, MissingNotice } from './WorkNotices';
import { Cost } from './ResourceIcon';
import { strings } from './strings';

const t = strings.upgrade;

function benefitOf(def: BuildingDef, level: number): string {
  const pace = (at: number) => LEVEL_SPEED[at - 1]!;
  switch (def.kind) {
    case 'producer':
      return t.pace(formatPercent(pace(level)), formatPercent(pace(level + 1)));
    case 'house':
      return t.house(def.residents[level - 1]!, def.residents[level]!);
    case 'warehouse':
      return t.warehouse((def.capacity * pace(level)) / 1000, (def.capacity * pace(level + 1)) / 1000);
    case 'market':
      return t.market(formatPercent(def.sellShare[level - 1]!), formatPercent(def.sellShare[level]!), def.autoSellSlots[level]!);
  }
}

export function UpgradeSection({ island, building, money }: { island: IslandState; building: BuildingState; money: number }) {
  const def = buildingDef(building.type);
  const { level } = building;
  if (level >= MAX_LEVEL) return <p className="text-sm font-bold">{t.max}</p>;
  const { cost, coins, seconds } = upgradeOf(def, level);
  const problem = upgradeProblem(money, island, building);
  return (
    <section className="space-y-2 rounded-2xl border-2 border-sand p-3">
      <h3 className="font-title text-lg leading-tight font-bold">{t.title(level + 1)}</h3>
      <p>{benefitOf(def, level)}</p>
      <p className="text-sm">
        {strings.lot.time(formatDuration(seconds))}
        {def.jobs > 0 && `. ${t.stops}`}
      </p>
      <Cost cost={cost} island={island} coins={{ price: coins, money }} />
      <MissingNotice problem={problem} />
      {problem === 'busy' && <BusyNotice island={island} />}
      <Button variant="primary" className="w-full" disabled={problem !== null} onClick={() => dispatch({ type: 'upgrade', buildingId: building.id })}>
        {t.title(level + 1)}
      </Button>
    </section>
  );
}
