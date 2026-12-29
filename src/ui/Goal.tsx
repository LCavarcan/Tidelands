import { useEffect, useState } from 'react';
import { dismissGoals, useGame } from '../app/game';
import { goalDef, type GoalDef } from '../content/goals';
import { currentGoal, goalProgress } from '../engine/systems/goals';
import { Meter } from './kit';
import { usePanel } from './navigation';
import { listAmounts } from './status';
import { strings } from './strings';

const t = strings.goal;
const TOAST_MS = 6000;

const rewardText = ({ reward }: GoalDef) =>
  [reward.coins && t.coins(reward.coins), reward.resources && listAmounts(reward.resources)].filter(Boolean).join(' + ');

/** Etiqueta discreta: um toque mostra a dica e a recompensa. */
export function GoalCard() {
  const game = useGame((s) => s.game);
  const covered = usePanel((s) => s.panel !== null);
  const [open, setOpen] = useState(false);
  const id = currentGoal(game);
  if (!id || covered) return null;
  const goal = goalDef(id);
  const { value, target } = goalProgress(game, id);
  return (
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
      className="pointer-events-auto mx-3 mt-2 w-fit max-w-[min(22rem,calc(100%-1.5rem))] space-y-1 self-start rounded-2xl bg-paper/95 px-4 py-2 text-left shadow">
      <span className="block text-xs font-bold">{t.label}</span>
      <span className="flex items-baseline justify-between gap-4 font-title text-lg leading-tight font-bold">
        {goal.title}
        {target > 1 && <span className="shrink-0 tabular-nums">{Math.min(value, target)}/{target}</span>}
      </span>
      {target > 1 && <Meter value={value} max={target} label={goal.title} />}
      {open && (
        <>
          <span className="block">{goal.hint}</span>
          <span className="block text-sm font-bold">{t.reward(rewardText(goal))}</span>
        </>
      )}
    </button>
  );
}

export function GoalToast() {
  const reached = useGame((s) => s.goalsReached);
  useEffect(() => {
    if (reached.length === 0) return;
    const timer = setTimeout(dismissGoals, TOAST_MS);
    return () => clearTimeout(timer);
  }, [reached]);
  return (
    <div role="status" className="mx-3 mt-2 space-y-2 self-start">
      {reached.map((id) => (
        <p key={id} className="w-fit rounded-2xl bg-ink/90 px-4 py-2 font-bold text-paper">
          {t.reached(goalDef(id).title)}
          <span className="block text-sm">{t.reward(rewardText(goalDef(id)))}</span>
        </p>
      ))}
    </div>
  );
}
