import { useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { saveNow } from './game';
import { isIos } from './platform';

export type OfflineStatus = 'preparing' | 'ready' | 'unavailable';
export type InstallStatus = 'installed' | 'promptable' | 'ios' | 'none';

/** Evento do Chromium, ausente dos tipos padrão do DOM. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
}

const STANDALONE = '(display-mode: standalone)';

export function usePwa() {
  const supported = 'serviceWorker' in navigator;
  const [offline, setOffline] = useState<OfflineStatus>(supported ? 'preparing' : 'unavailable');
  const [updateReady, setUpdateReady] = useState(false);
  const [installed, setInstalled] = useState(() => matchMedia(STANDALONE).matches);
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const applyUpdate = useRef<() => void>(() => {});

  useEffect(() => {
    if (!supported) return;
    const update = registerSW({
      immediate: true,
      onNeedRefresh: () => setUpdateReady(true),
      onRegisterError: () => setOffline('unavailable'),
    });
    applyUpdate.current = () => void update(true);
    // "ready" só resolve com um worker ativo, ou seja, com todos os arquivos já guardados.
    void navigator.serviceWorker.ready.then(() => setOffline('ready'));
  }, [supported]);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install: InstallStatus = installed
    ? 'installed'
    : promptEvent
      ? 'promptable'
      : isIos(navigator)
        ? 'ios'
        : 'none';

  return {
    offline,
    updateReady,
    install,
    applyUpdate: async () => {
      await saveNow();
      applyUpdate.current();
    },
    promptInstall: async () => {
      await promptEvent?.prompt();
      setPromptEvent(null); // o navegador só aceita usar cada evento uma vez
    },
  };
}
