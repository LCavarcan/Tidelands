import { OFFLINE_LIMIT_MS, type CatchUp } from '../app/clock';
import { dismissAbsence } from '../app/game';
import { buildingDef } from '../content/buildings';
import { goalDef } from '../content/goals';
import { RESOURCES, type Amounts } from '../content/resources';
import type { BlockReason } from '../engine/core/report';
import { entries, STEP_SECONDS } from '../engine/core/units';
import { formatCoins, formatDuration, formatQty } from './format';
import { Button, Dialog } from './kit';
import { describeBlock, strings } from './strings';

const t = strings.absence;
/** Paradas curtas são normais entre ciclos e só poluiriam o resumo. */
const RELEVANT_SHARE = 0.1;

function AmountList({ title, amounts }: { title: string; amounts: Amounts }) {
  const items = entries(amounts);
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="font-bold">{title}</h3>
      <ul>
        {items.map(([id, qty]) => (
          <li key={id} className="flex justify-between">
            <span>{RESOURCES[id].name}</span>
            <span className="tabular-nums">{formatQty(qty)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AbsenceDialog({ absence }: { absence: CatchUp }) {
  const { report } = absence;
  const stopped = absence.timeline.state.islands
    .flatMap((island) => island.buildings)
    .flatMap((building) => {
      const reasons = Object.entries(report.idle[building.id] ?? {}) as [BlockReason, number][];
      const [reason, steps] = reasons.sort((a, b) => b[1] - a[1])[0] ?? [];
      return reason && steps && steps >= report.steps * RELEVANT_SHARE ? [{ building, reason, steps }] : [];
    });

  return (
    <Dialog title={t.title} onClose={dismissAbsence}>
      <p>{t.away(formatDuration(absence.elapsedMs / 1000))}</p>
      {absence.discardedMs > 0 && <p>{t.capped(formatDuration(OFFLINE_LIMIT_MS / 1000))}</p>}
      {entries(report.produced).length === 0 && <p>{t.nothing}</p>}
      {report.built.length > 0 && (
        <p>
          <strong>{t.built}:</strong> {report.built.map((type) => buildingDef(type).name).join(', ')}
        </p>
      )}
      {report.goals.length > 0 && (
        <p>
          <strong>{t.goals}:</strong> {report.goals.map((id) => goalDef(id).title).join('; ')}
        </p>
      )}
      {report.residents > 0 && <p className="font-bold">{t.arrived(report.residents)}</p>}
      {report.earned > 0 && <p className="font-bold">{t.earned(formatCoins(report.earned))}</p>}
      <AmountList title={t.produced} amounts={report.produced} />
      <AmountList title={t.consumed} amounts={report.consumed} />
      <AmountList title={t.eaten} amounts={report.eaten} />
      <AmountList title={t.sold} amounts={report.sold} />
      {stopped.length > 0 && (
        <div>
          <h3 className="font-bold">{t.stopped}</h3>
          <ul>
            {stopped.map(({ building, reason, steps }) => (
              <li key={building.id}>
                {t.stoppedLine(buildingDef(building.type).name, formatDuration(steps * STEP_SECONDS), describeBlock(reason))}
              </li>
            ))}
          </ul>
        </div>
      )}
      <Button variant="primary" className="w-full" onClick={dismissAbsence}>{strings.ok}</Button>
    </Dialog>
  );
}
