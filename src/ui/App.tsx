import type { ReactNode } from 'react';
import { startGame, startNewGame, useGame } from '../app/game';
import { usePwa } from '../app/usePwa';
import { exportJson } from '../persistence/files';
import { Button } from './kit';
import { strings } from './strings';
import { VillageScene } from './VillageScene';
import { VillageScreen } from './VillageScreen';

function MessageScreen({ pwa, children }: { pwa: ReturnType<typeof usePwa>; children: ReactNode }) {
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      <VillageScene />
      <h1 className="relative pt-[calc(env(safe-area-inset-top)+3rem)] text-center font-title text-6xl font-extrabold">
        {strings.title}
      </h1>
      <section className="relative mx-auto mt-auto mb-[calc(env(safe-area-inset-bottom)+1.25rem)] w-[calc(100%-2rem)] max-w-md space-y-3 rounded-3xl bg-paper p-5 text-center shadow-lg">
        {children}
        {pwa.updateReady && (
          <Button variant="primary" className="w-full" onClick={() => void pwa.applyUpdate()}>{strings.update.button}</Button>
        )}
      </section>
    </main>
  );
}

export function App() {
  const pwa = usePwa();
  const phase = useGame((s) => s.phase);
  switch (phase.kind) {
    case 'playing':
      return <VillageScreen pwa={pwa} />;
    case 'loading':
      return <MessageScreen pwa={pwa}><p>{strings.loading}</p></MessageScreen>;
    case 'otherTab':
      return (
        <MessageScreen pwa={pwa}>
          <p>{strings.otherTab.message}</p>
          <Button variant="primary" className="w-full" onClick={() => void startGame(true)}>{strings.otherTab.button}</Button>
        </MessageScreen>
      );
    case 'unusableSave':
      return (
        <MessageScreen pwa={pwa}>
          <p>{strings.unusable[phase.reason]}</p>
          <Button className="w-full" onClick={() => void exportJson(phase.raw, 'tidelands-dados.json')}>{strings.unusable.export}</Button>
          {phase.reason === 'damaged' && (
            <Button className="w-full" onClick={startNewGame}>{strings.unusable.restart}</Button>
          )}
        </MessageScreen>
      );
  }
}
