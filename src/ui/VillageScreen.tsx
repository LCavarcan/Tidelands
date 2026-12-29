import type { ReactNode } from 'react';
import { dismissRecovery, useGame } from '../app/game';
import type { usePwa } from '../app/usePwa';
import { AbsenceDialog } from './AbsenceDialog';
import { GoalCard, GoalToast } from './Goal';
import { BuildHint, NavBar, TopBar } from './Hud';
import { Button, Dialog } from './kit';
import { LotPanel } from './LotPanel';
import { MarketPanel } from './MarketPanel';
import { usePanel } from './navigation';
import { PeoplePanel } from './PeoplePanel';
import { PwaPanel } from './PwaPanel';
import { SavePanel } from './SavePanel';
import { Sheet } from './Sheet';
import { StockPanel } from './StockPanel';
import { strings } from './strings';
import { VillagePanel } from './VillagePanel';
import { WorldMap } from './WorldMap';

function CurrentPanel({ pwa }: { pwa: ReturnType<typeof usePwa> }): ReactNode {
  const panel = usePanel((s) => s.panel);
  switch (panel?.kind) {
    case 'lot':
      return <LotPanel key={panel.lot} lot={panel.lot} />;
    case 'village':
      return <VillagePanel />;
    case 'people':
      return <PeoplePanel />;
    case 'market':
      return <MarketPanel />;
    case 'stock':
      return <StockPanel />;
    case 'settings':
      return (
        <Sheet title={strings.nav.settings}>
          <SavePanel />
          <PwaPanel pwa={pwa} />
        </Sheet>
      );
    default:
      return null;
  }
}

export function VillageScreen({ pwa }: { pwa: ReturnType<typeof usePwa> }) {
  const absence = useGame((s) => s.absence);
  const recovered = useGame((s) => s.recoveredFromBackup);
  const saving = useGame((s) => s.saving);

  return (
    <main className="fixed inset-0 overflow-hidden select-none">
      <h1 className="sr-only">{strings.title}</h1>
      <WorldMap />
      <div className="pointer-events-none absolute inset-0 flex flex-col">
        {pwa.updateReady && (
          <div className="pointer-events-auto flex items-center justify-between gap-3 bg-paper px-4 pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-2 shadow-md">
            <p>{strings.update.message}</p>
            <Button variant="primary" onClick={() => void pwa.applyUpdate()}>{strings.update.button}</Button>
          </div>
        )}
        <TopBar />
        <GoalCard />
        <GoalToast />
        {!saving && <p role="alert" className="mx-3 mt-2 rounded-2xl bg-coral px-4 py-2 font-bold">{strings.save.failing}</p>}
        <div className="mt-auto flex min-h-0 flex-col justify-end">
          <BuildHint />
          <CurrentPanel pwa={pwa} />
        </div>
        <NavBar />
      </div>
      {absence && <AbsenceDialog absence={absence} />}
      {recovered && !absence && (
        <Dialog title={strings.save.title} onClose={dismissRecovery}>
          <p>{strings.save.recovered}</p>
          <Button variant="primary" className="w-full" onClick={dismissRecovery}>{strings.ok}</Button>
        </Dialog>
      )}
    </main>
  );
}
