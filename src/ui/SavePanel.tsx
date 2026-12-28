import { useRef, useState, type ChangeEvent } from 'react';
import { exportSave, importSave, undoImport, useGame } from '../app/game';
import { STEP_SECONDS } from '../engine/core/units';
import { parseSaveText, type SaveFile } from '../persistence/format';
import { formatDate, formatDuration } from './format';
import { Button, Card, Dialog } from './kit';
import { strings } from './strings';

const t = strings.save;

export function SavePanel() {
  const saving = useGame((s) => s.saving);
  const canUndo = useGame((s) => s.canUndoImport);
  const input = useRef<HTMLInputElement>(null);
  const [candidate, setCandidate] = useState<SaveFile | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ''; // permite escolher o mesmo arquivo de novo
    if (!file) return;
    const parsed = parseSaveText(await file.text());
    setError(parsed.ok ? null : t.errors[parsed.error]);
    setCandidate(parsed.ok ? parsed.save : null);
  }

  async function replaceGame(action: () => Promise<void>) {
    setCandidate(null);
    try {
      await action();
      setError(null);
    } catch {
      setError(t.importFailed);
    }
  }

  return (
    <Card title={t.title}>
      <p>{saving ? t.auto : <strong>{t.failing}</strong>}</p>
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={() => void exportSave()}>{t.export}</Button>
        <Button onClick={() => input.current?.click()}>{t.import}</Button>
      </div>
      <input ref={input} type="file" accept=".json,application/json" className="hidden" aria-label={t.import} onChange={(e) => void onFile(e)} />
      {canUndo && <Button className="w-full" onClick={() => void replaceGame(undoImport)}>{t.undo}</Button>}
      {error && <p role="alert" className="font-bold">{error}</p>}
      {candidate && (
        <Dialog title={t.confirmTitle} onClose={() => setCandidate(null)}>
          <p>{t.confirmDate(formatDate(candidate.savedAt))}</p>
          <p>{t.confirmTime(formatDuration(candidate.state.step * STEP_SECONDS))}</p>
          <p>{t.confirmKeep}</p>
          <Button variant="primary" className="w-full" onClick={() => void replaceGame(() => importSave(candidate))}>{t.confirm}</Button>
          <Button className="w-full" onClick={() => setCandidate(null)}>{strings.cancel}</Button>
        </Dialog>
      )}
    </Card>
  );
}
