import type { IslandState } from '../engine/core/state';
import { currentWork, type WorkProblem } from '../engine/systems/construction';
import { Button } from './kit';
import { openLot } from './navigation';
import { strings } from './strings';

const t = strings.lot;

export function BusyNotice({ island }: { island: IslandState }) {
  const work = currentWork(island);
  if (!work) return null;
  return (
    <div className="space-y-2">
      <p className="font-bold">{t.busy}</p>
      <Button className="w-full" onClick={() => openLot(work)}>{t.seeWork}</Button>
    </div>
  );
}

export function MissingNotice({ problem }: { problem: WorkProblem | null }) {
  if (problem !== 'cost' && problem !== 'coins') return null;
  return <p className="text-sm font-bold">{problem === 'cost' ? t.missing : t.missingCoins}</p>;
}
