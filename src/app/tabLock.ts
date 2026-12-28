/** Duas abas salvando ao mesmo tempo apagariam o progresso uma da outra. */
export function acquireTabLock(steal: boolean, onLost: () => void): Promise<boolean> {
  if (!navigator.locks) return Promise.resolve(true);
  return new Promise((resolve) => {
    navigator.locks
      .request('tidelands-game', steal ? { steal: true } : { ifAvailable: true }, (lock) => {
        resolve(lock !== null);
        return lock ? new Promise<void>(() => {}) : undefined; // mantém até a aba fechar
      })
      .catch(onLost); // rejeita quando outra aba assume
  });
}
