import { usePwa } from '../app/usePwa';
import { version } from '../../package.json';
import { strings } from './strings';
import { VillageScene } from './VillageScene';

const button =
  'min-h-12 w-full rounded-2xl bg-coral px-5 font-title text-lg font-bold text-ink shadow-[0_4px_0_#b9523b] active:translate-y-1 active:shadow-none';

export function TitleScreen() {
  const { offline, updateReady, install, applyUpdate, promptInstall } = usePwa();

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      <VillageScene />
      <header className="relative px-6 pt-[calc(env(safe-area-inset-top)+3rem)] text-center">
        <h1 className="font-title text-6xl font-extrabold text-ink">{strings.title}</h1>
        <p className="mx-auto max-w-xs text-lg font-semibold">{strings.tagline}</p>
      </header>

      <section className="relative mx-auto mt-auto mb-[calc(env(safe-area-inset-bottom)+1.25rem)] w-[calc(100%-2rem)] max-w-md space-y-3 rounded-3xl bg-paper p-5 text-center shadow-lg">
        <p>{strings.stage}</p>
        <p role="status" className="font-bold">
          {offline === 'ready' && <span aria-hidden="true">✓ </span>}
          {strings.offline[offline]}
        </p>
        {install === 'promptable' && (
          <button className={button} onClick={() => void promptInstall()}>{strings.install.button}</button>
        )}
        {install === 'ios' && <p>{strings.install.ios}</p>}
        {install === 'installed' && <p>{strings.install.done}</p>}
        {updateReady && (
          <div className="space-y-2">
            <p>{strings.update.message}</p>
            <button className={button} onClick={applyUpdate}>{strings.update.button}</button>
          </div>
        )}
        <p className="text-sm opacity-80">{strings.version(version)}</p>
      </section>
    </main>
  );
}
