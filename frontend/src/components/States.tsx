import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";

export function Loading({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <div role="status" className="flex items-center gap-3 py-10 text-muted">
      <span className="size-4 animate-spin rounded-full border-2 border-bib border-t-transparent" />
      {label ?? t("common.loading")}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-box border border-card-red/40 bg-card-red/5 px-5 py-4">
      <span className="h-6 w-4 shrink-0 rounded-sm bg-card-red" aria-hidden="true" />
      <p className="flex-1 whitespace-pre-line">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-ghost">
          {t("common.retry")}
        </button>
      )}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-box border-2 border-dashed border-line px-5 py-8 text-muted">
      {children}
    </div>
  );
}
