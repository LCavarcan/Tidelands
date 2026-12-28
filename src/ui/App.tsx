import type { ReactNode } from 'react';
import { startGame, startNewGame, useGame } from '../app/game';
import { usePwa } from '../app/usePwa';
import { exportJson } from '../persistence/files';
import { Button } from './kit';
import { PwaPanel } from './PwaPanel';
import { strings } from './strings';
import { VillageScene } from './VillageScene';
import { VillageScreen } from './VillageScreen';

function MessageScreen({ children }: { children: ReactNode }) {
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      <VillageScene />
      <h1 className="relative pt-[calc(env(safe-area-inset-top)+3rem)] text-center font-title text-6xl font-extrabold">
        {strings.title}
      </h1>
      <section className="relative mx-auto mt-auto mb-[calc(env(safe-area-inset-bottom)+1.25rem)] w-[calc(100%-2rem)] max-w-md space-y-3 rounded-3xl bg-paper p-5 text-center shadow-lg">
        {children}
      </section>
    </main>
  );
}

function CurrentScreen({ footer }: { footer: ReactNode }) {
  const phase = useGame((s) => s.phase);
  switch (phase.kind) {
    case 'playing':
      return <VillageScreen footer={footer} />;
    case 'loading':
      return <MessageScreen><p>{strings.loading}</p></MessageScreen>;
    case 'otherTab':
      return (
        <MessageScreen>
          <p>{strings.otherTab.message}</p>
          <Button variant="primary" className="w-full" onClick={() => void startGame(true)}>{strings.otherTab.button}</Button>
        </MessageScreen>
      );
    case 'unusableSave':
      return (
        <MessageScreen>
          <p>{strings.unusable[phase.reason]}</p>
          <Button className="w-full" onClick={() => void exportJson(phase.raw, 'tidelands-dados.json')}>{strings.unusable.export}</Button>
          {phase.reason === 'damaged' && (
            <Button className="w-full" onClick={startNewGame}>{strings.unusable.restart}</Button>
          )}
        </MessageScreen>
      );
  }
}

export function App() {
  const pwa = usePwa();
  return (
    <>
      {pwa.updateReady && (
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-paper px-4 pt-[calc(env(safe-area-inset-top)+0.5rem)] pb-2 shadow-md">
          <p>{strings.update.message}</p>
          <Button variant="primary" onClick={() => void pwa.applyUpdate()}>{strings.update.button}</Button>
        </div>
      )}
      <CurrentScreen footer={<PwaPanel pwa={pwa} />} />
    </>
  );
}
