import { version } from '../../package.json';
import type { usePwa } from '../app/usePwa';
import { Button, Card } from './kit';
import { strings } from './strings';

export function PwaPanel({ pwa }: { pwa: ReturnType<typeof usePwa> }) {
  return (
    <Card>
      <p role="status" className="font-bold">
        {pwa.offline === 'ready' && <span aria-hidden="true">✓ </span>}
        {strings.offline[pwa.offline]}
      </p>
      {pwa.install === 'promptable' && (
        <Button variant="primary" className="w-full" onClick={() => void pwa.promptInstall()}>{strings.install.button}</Button>
      )}
      {pwa.install === 'ios' && <p>{strings.install.ios}</p>}
      {pwa.install === 'installed' && <p>{strings.install.done}</p>}
      <p className="text-sm opacity-80">{strings.version(version)}</p>
    </Card>
  );
}
