import { useTranslation } from "react-i18next";
import type { Result } from "../lib/football";

const STYLE: Record<Result, string> = {
  W: "bg-grass text-chalk",
  D: "bg-line text-ink",
  L: "bg-card-red text-chalk",
};

/** Last results as small square tags, like the result boxes on a printed league table. */
export function FormPills({ results }: { results: Result[] }) {
  const { t } = useTranslation();
  if (!results.length) return <span className="text-muted">—</span>;
  return (
    <span className="inline-flex gap-0.5" aria-label={results.map((r) => t(`result.${r}_title`)).join(", ")}>
      {results.map((r, i) => (
        <span
          key={i}
          title={t(`result.${r}_title`)}
          className={`grid h-5 w-4.5 place-items-center rounded-[2px] font-display text-[10px] font-bold ${STYLE[r]}`}
        >
          {t(`result.${r}`)}
        </span>
      ))}
    </span>
  );
}
