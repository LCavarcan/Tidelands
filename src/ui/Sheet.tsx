import type { ReactNode } from 'react';
import { closePanel } from './navigation';
import { strings } from './strings';

/** Painel sobre o mapa: embaixo no celular, à direita em telas largas. */
export function Sheet({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section
      aria-label={title}
      className="pointer-events-auto flex max-h-[54dvh] min-h-0 flex-col rounded-t-3xl bg-paper shadow-[0_-6px_24px_#0004] lg:absolute lg:top-24 lg:right-4 lg:bottom-24 lg:max-h-none lg:w-96 lg:rounded-3xl"
    >
      <header className="flex items-center justify-between gap-2 pt-2 pr-2 pl-5">
        <h2 className="font-title text-2xl font-bold">{title}</h2>
        <button type="button" onClick={closePanel} aria-label={strings.close} className="grid size-12 place-items-center rounded-full text-3xl font-bold active:bg-sand">
          <span aria-hidden="true">×</span>
        </button>
      </header>
      <div className="space-y-3 overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>
    </section>
  );
}
