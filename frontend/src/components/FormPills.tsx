import { RESULT_LABEL, RESULT_TITLE, type Result } from "../lib/football";

const STYLE: Record<Result, string> = {
  W: "bg-turf text-chalk",
  D: "bg-line text-ink",
  L: "bg-card-red text-chalk",
};

export function FormPills({ results }: { results: Result[] }) {
  if (!results.length) return <span className="text-muted">—</span>;
  return (
    <span className="inline-flex gap-1" aria-label={results.map((r) => RESULT_TITLE[r]).join(", ")}>
      {results.map((r, i) => (
        <span
          key={i}
          title={RESULT_TITLE[r]}
          className={`grid size-5 place-items-center rounded-full text-[10px] font-bold ${STYLE[r]}`}
        >
          {RESULT_LABEL[r]}
        </span>
      ))}
    </span>
  );
}
