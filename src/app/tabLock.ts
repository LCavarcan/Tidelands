/** Uma página recém-fechada ou recarregada ainda segura a trava por um instante, sobretudo em aparelhos lentos. */
const WAIT_MS = 2500;

/** Duas abas salvando ao mesmo tempo apagariam o progresso uma da outra. */
export function acquireTabLock(steal: boolean, onLost: () => void): Promise<boolean> {
  if (!navigator.locks) return Promise.resolve(true);
  return new Promise((resolve) => {
    let held = false;
    navigator.locks
      .request('tidelands-game', steal ? { steal: true } : { signal: AbortSignal.timeout(WAIT_MS) }, () => {
        held = true;
        resolve(true);
        return new Promise<void>(() => {}); // mantém até a aba fechar
      })
      // Depois de obtida, só é rejeitada quando outra aba assume; antes, quando a espera acaba.
      .catch(() => (held ? onLost() : resolve(false)));
  });
}
