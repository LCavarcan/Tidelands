import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react';

const base = 'min-h-12 rounded-2xl px-4 font-bold disabled:opacity-50';
const variants = {
  primary: 'bg-coral text-ink shadow-[0_4px_0_#b9523b] enabled:active:translate-y-1 enabled:active:shadow-none',
  quiet: 'bg-sand text-ink enabled:active:brightness-95',
};

export function Button({
  variant = 'quiet',
  className = '',
  ...props
}: ComponentProps<'button'> & { variant?: keyof typeof variants }) {
  return <button type="button" className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-3xl bg-paper p-4 shadow-md">
      {title && <h2 className="font-title text-xl font-bold">{title}</h2>}
      {children}
    </section>
  );
}

export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const percent = Math.min(100, (100 * value) / max);
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)} className="h-2.5 overflow-hidden rounded-full bg-sand">
      <div className="h-full rounded-full bg-leaf" style={{ width: `${percent}%` }} />
    </div>
  );
}

/** Usa o <dialog> nativo, que já cuida de foco e da tecla Esc. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-md space-y-3 overflow-y-auto rounded-3xl bg-paper p-5 text-ink backdrop:bg-ink/60"
    >
      <h2 className="font-title text-2xl font-bold">{title}</h2>
      {children}
    </dialog>
  );
}
