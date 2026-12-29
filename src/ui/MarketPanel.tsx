import { useState } from 'react';
import { dispatch, useGame } from '../app/game';
import { RESOURCES, RESOURCE_IDS, type ResourceId } from '../content/resources';
import type { ContractState, GameState } from '../engine/core/state';
import { UNIT } from '../engine/core/units';
import { canDeliver } from '../engine/systems/contracts';
import { autoSellSlots, buyCost, buyProblem, marketOf, priceOf, sellValue } from '../engine/systems/market';
import { formatCoins, formatQty } from './format';
import { Button } from './kit';
import { ResourceIcon } from './ResourceIcon';
import { Sheet } from './Sheet';
import { listAmounts, stepsToTime } from './status';
import { strings } from './strings';

const t = strings.market;
const LOTS = [1, 10];
const KEEP_START = 50;
const KEEP_STEP = 10;
/** Quanto o preço precisa se afastar do habitual para virar notícia. */
const NOTABLE = 0.15;

function Contract({ game, contract }: { game: GameState; contract: ContractState }) {
  const island = game.islands[0]!;
  const { id, resource, amount, reward, stepsLeft } = contract;
  return (
    <li className="space-y-2 rounded-2xl border-2 border-sand p-3">
      <div className="flex items-center gap-3">
        <ResourceIcon id={resource} className="size-11" />
        <div>
          <p className="font-bold">{t.wanted(listAmounts({ [resource]: amount }))}</p>
          <p className="text-sm">{t.have(formatQty(island.stock[resource] ?? 0))} · {t.expires(stepsToTime(stepsLeft))}</p>
        </div>
      </div>
      <div className="flex gap-2">
        <Button variant="primary" className="flex-1" disabled={!canDeliver(island, contract)} onClick={() => dispatch({ type: 'deliver', contractId: id })}>
          {t.deliver(formatCoins(reward))}
        </Button>
        <Button onClick={() => dispatch({ type: 'dismissContract', contractId: id })}>{t.dismiss}</Button>
      </div>
    </li>
  );
}

function AutoSell({ game, id }: { game: GameState; id: ResourceId }) {
  const keep = game.trade.autoSell[id];
  const slots = autoSellSlots(game.islands[0]!);
  const set = (value: number | null) => dispatch({ type: 'setAutoSell', resource: id, keep: value });
  if (keep === undefined) {
    const full = Object.keys(game.trade.autoSell).length >= slots;
    return (
      <div className="space-y-2">
        <p className="text-sm">{full ? t.autoFull(slots) : `${t.auto}. ${t.autoCut}`}</p>
        {!full && <Button className="w-full" onClick={() => set(KEEP_START)}>{t.autoOn}</Button>}
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <p className="text-sm">{t.auto}. {t.autoCut}</p>
      <div className="flex items-center gap-2">
        <Button aria-label={t.keepLess} disabled={keep === 0} onClick={() => set(Math.max(0, keep - KEEP_STEP))}>−</Button>
        <strong className="flex-1 text-center tabular-nums">{t.keep(keep)}</strong>
        <Button aria-label={t.keepMore} onClick={() => set(keep + KEEP_STEP)}>+</Button>
        <Button onClick={() => set(null)}>{t.autoOff}</Button>
      </div>
    </div>
  );
}

function Trade({ game, id, share }: { game: GameState; id: ResourceId; share: number }) {
  const island = game.islands[0]!;
  const have = Math.floor((island.stock[id] ?? 0) / UNIT);
  const amounts = [...new Set([...LOTS.filter((n) => n <= have), have])].filter((n) => n > 0);
  const problem = buyProblem(game, island, id, LOTS[0]!);
  return (
    <div className="space-y-3 px-1 pt-1 pb-3">
      <div className="flex flex-wrap gap-2">
        {amounts.length === 0 && <p className="text-sm">{t.nothing}</p>}
        {amounts.map((units) => (
          <Button key={units} variant="primary" className="flex-1" onClick={() => dispatch({ type: 'sell', resource: id, units })}>
            {t.sell(units, formatCoins(sellValue(game, id, units, share)))}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {LOTS.map((units) => (
          <Button key={units} className="flex-1" disabled={buyProblem(game, island, id, units) !== null} onClick={() => dispatch({ type: 'buy', resource: id, units })}>
            {t.buy(units, formatCoins(buyCost(game, id, units)))}
          </Button>
        ))}
      </div>
      {problem && <p className="text-sm font-bold">{t.problems[problem]}</p>}
      <AutoSell game={game} id={id} />
    </div>
  );
}

function trendOf(game: GameState, id: ResourceId): keyof typeof t.trend {
  const ratio = priceOf(game, id) / (RESOURCES[id].price * UNIT);
  return ratio >= 1 + NOTABLE ? 'high' : ratio <= 1 - NOTABLE ? 'low' : 'normal';
}
const ARROWS = { high: '▲', low: '▼', normal: '' };

export function MarketPanel() {
  const game = useGame((s) => s.game);
  const [selected, setSelected] = useState<ResourceId | null>(null);
  const island = game.islands[0]!;
  const market = marketOf(island);
  if (!market) {
    return (
      <Sheet title={t.title}>
        <p>{t.none}</p>
        <p className="font-bold">{t.noneHow}</p>
      </Sheet>
    );
  }
  const share = market.def.sellShare[market.level - 1]!;
  return (
    <Sheet title={t.title}>
      <h3 className="font-title text-xl font-bold">{t.contracts}</h3>
      {game.trade.contracts.length === 0 && <p>{t.noContracts}</p>}
      <ul className="space-y-2">
        {game.trade.contracts.map((c) => <Contract key={c.id} game={game} contract={c} />)}
      </ul>
      <h3 className="font-title text-xl font-bold">{t.prices}</h3>
      <p className="text-sm">{t.pricesHint}</p>
      <ul className="divide-y-2 divide-sand">
        {RESOURCE_IDS.map((id) => {
          const open = selected === id;
          const trend = trendOf(game, id);
          return (
            <li key={id}>
              <button type="button" aria-expanded={open} onClick={() => setSelected(open ? null : id)} className="flex min-h-14 w-full items-center gap-3 py-1 text-left active:bg-sand">
                <ResourceIcon id={id} className="size-9" />
                <span className="flex-1">
                  <span className="block font-bold">{RESOURCES[id].name}</span>
                  <span className="block text-sm">{t.stock(formatQty(island.stock[id] ?? 0))}</span>
                </span>
                <span className="text-right">
                  <span className="block font-bold tabular-nums">{t.price(formatCoins(priceOf(game, id)))}</span>
                  <span className="block text-sm"><span aria-hidden="true">{ARROWS[trend]} </span>{t.trend[trend]}</span>
                </span>
              </button>
              {open && <Trade game={game} id={id} share={share} />}
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
