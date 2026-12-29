import { useGame } from '../app/game';
import { buildingSvg, iconSvg, svgUrl, uiSvg, type UiArt } from '../art/sources';
import { RESOURCE_IDS } from '../content/resources';
import { UNIT } from '../engine/core/units';
import { currentWork } from '../engine/systems/construction';
import { housingOf } from '../engine/systems/population';
import { gameTime } from '../world/daylight';
import { canDeliver } from '../engine/systems/contracts';
import { formatPercent, formatQty } from './format';
import { closePanel, openPanel, usePanel, type Panel } from './navigation';
import { ResourceIcon, UiIcon } from './ResourceIcon';
import { strings } from './strings';

const chip = 'flex items-center gap-1 rounded-full bg-paper/95 py-0.5 pr-2.5 pl-1.5 font-bold tabular-nums shadow';

const Figure = ({ icon, label, value }: { icon: UiArt; label: string; value: string }) => (
  <li className={chip}>
    <UiIcon id={icon} />
    <span className="sr-only">{label}</span>
    {value}
  </li>
);

export function TopBar() {
  const island = useGame((s) => s.game.islands[0]!);
  const step = useGame((s) => s.game.step);
  const money = useGame((s) => s.game.money);
  const { day, hour } = gameTime(step);
  const owned = RESOURCE_IDS.filter((id) => (island.stock[id] ?? 0) >= UNIT);
  return (
    <div className="space-y-1.5 px-3 pt-[calc(env(safe-area-inset-top)+0.5rem)]">
      <div className="flex items-start justify-between gap-2">
        <ul className="flex flex-wrap gap-1.5">
          <Figure icon="coin" label={strings.coins} value={formatQty(money)} />
          <Figure icon="people" label={strings.residents} value={`${island.population.total}/${housingOf(island)}`} />
          <Figure icon="heart" label={strings.satisfaction} value={formatPercent(island.population.satisfaction)} />
        </ul>
        <p className="shrink-0 rounded-full bg-paper/95 px-3 py-0.5 font-bold shadow">{strings.clock(day, Math.floor(hour))}</p>
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {owned.map((id) => (
          <li key={id} className={chip}>
            <ResourceIcon id={id} className="size-6" />
            {formatQty(island.stock[id]!)}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BuildHint() {
  const show = useGame(({ game }) => game.islands[0]!.buildings.length === 1 && currentWork(game.islands[0]!) === null);
  const panel = usePanel((s) => s.panel);
  if (!show || panel) return null;
  return <p className="mx-auto mb-3 w-fit rounded-full bg-ink/85 px-5 py-2 text-center font-bold text-paper">{strings.map.hint}</p>;
}

const gear = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M24 5v38M5 24h38M10.5 10.5l27 27M37.5 10.5l-27 27" stroke="#434f5b" stroke-width="9" stroke-linecap="round"/><circle cx="24" cy="24" r="13" fill="#a1aeb7" stroke="#434f5b" stroke-width="3"/><circle cx="24" cy="24" r="5" fill="#fff8e7" stroke="#434f5b" stroke-width="3"/></svg>`;
const tabs: { kind: Exclude<Panel['kind'], 'lot'>; label: string; art: string }[] = [
  { kind: 'village', label: strings.nav.village, art: buildingSvg('hut') },
  { kind: 'people', label: strings.nav.people, art: uiSvg('people') },
  { kind: 'market', label: strings.nav.market, art: uiSvg('market') },
  { kind: 'stock', label: strings.nav.stock, art: iconSvg('planks') },
  { kind: 'settings', label: strings.nav.settings, art: gear },
];

export function NavBar() {
  const panel = usePanel((s) => s.panel);
  const orderReady = useGame(({ game }) => game.trade.contracts.some((c) => canDeliver(game.islands[0]!, c)));
  return (
    <nav aria-label={strings.nav.label} className="pointer-events-auto flex justify-center gap-1 bg-paper px-2 pt-1 pb-[calc(env(safe-area-inset-bottom)+0.25rem)] shadow-[0_-2px_10px_#0002]">
      {tabs.map(({ kind, label, art }) => {
        const active = panel?.kind === kind;
        return (
          <button key={kind} type="button" aria-pressed={active} onClick={() => (active ? closePanel() : openPanel({ kind }))}
            className={`relative flex min-h-14 max-w-36 flex-1 flex-col items-center justify-center rounded-2xl text-sm font-bold ${active ? 'bg-sand' : ''}`}>
            <img src={svgUrl(art)} alt="" className="size-8" />
            {kind === 'market' && orderReady && <span aria-hidden="true" className="absolute top-1 left-1/2 ml-3 size-3.5 rounded-full border-2 border-paper bg-coral" />}
            {label}
          </button>
        );
      })}
    </nav>
  );
}
