import { useToasts, dismiss } from './toast';

const TONE: Record<string, string> = {
  default: 'border-line bg-white text-ink',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-950',
  danger: 'border-red-200 bg-red-50 text-red-950',
};

export default function Toaster({ closeLabel = 'بستن', label = 'اعلان‌ها' }: { label?: string; closeLabel?: string }) {
  const toasts = useToasts();

  return (
    <div
      aria-live="polite"
      aria-label={label}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-4 sm:inset-x-auto sm:end-4 sm:items-end"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.tone === 'danger' ? 'alert' : 'status'}
          className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-md border p-3 shadow-lg shadow-ink/5 ${TONE[t.tone ?? 'default']}`}
        >
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{t.title}</p>
            {t.body && <p className="mt-0.5 text-xs opacity-75">{t.body}</p>}
            {t.action && (
              <a href={t.action.href} className="mt-1.5 inline-block text-xs font-semibold underline underline-offset-2">
                {t.action.label}
              </a>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            aria-label={closeLabel}
            className="-m-1 shrink-0 cursor-pointer rounded-xs p-1 text-xs opacity-50 transition hover:opacity-100"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
