import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import type { Match, StandingRow } from "../api/types";
import { formGuide } from "../lib/football";
import { Crest } from "./Crest";
import { FormPills } from "./FormPills";

export function StandingsTable({ rows, matches }: { rows: StandingRow[]; matches: Match[] }) {
  const { t } = useTranslation();
  const head = (key: string) => ({ title: t(`table.${key}_title`), children: t(`table.${key}`) });
  return (
    <div className="overflow-x-auto rounded-box border border-line bg-white">
      <table className="tabular w-full sm:min-w-[40rem] text-sm">
        <caption className="sr-only">{t("table.caption")}</caption>
        <thead>
          <tr className="border-b border-line text-left text-muted">
            <th scope="col" className="w-12 py-3 pl-4 font-medium">#</th>
            <th scope="col" className="py-3 font-medium">{t("table.team")}</th>
            <th scope="col" className="w-11 py-3 text-center font-medium" {...head("P")} />
            <th scope="col" className="hidden w-11 py-3 text-center font-medium sm:table-cell" {...head("W")} />
            <th scope="col" className="hidden w-11 py-3 text-center font-medium sm:table-cell" {...head("D")} />
            <th scope="col" className="hidden w-11 py-3 text-center font-medium sm:table-cell" {...head("L")} />
            <th scope="col" className="hidden w-11 py-3 text-center font-medium sm:table-cell" {...head("goals")} />
            <th scope="col" className="w-11 py-3 text-center font-medium" {...head("GD")} />
            <th scope="col" className="hidden py-3 font-medium sm:table-cell">{t("table.form")}</th>
            <th scope="col" className="py-3 pr-4 text-right font-medium">{t("table.points")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.team.id} className="border-b border-line/70 last:border-0">
              <td className="relative py-3 pl-4 font-display font-bold">
                {index === 0 && (
                  <span
                    className="absolute top-2 bottom-2 left-0 w-1.5 rounded-r bg-card-yellow"
                    aria-hidden="true"
                  />
                )}
                {index + 1}
              </td>
              <td className="py-2">
                <Link
                  to={`/teams/${row.team.slug}`}
                  className="flex items-center gap-3 font-medium hover:text-turf"
                >
                  <Crest team={row.team} size="sm" />
                  {row.team.name}
                </Link>
              </td>
              <td className="text-center">{row.played}</td>
              <td className="hidden text-center sm:table-cell">{row.won}</td>
              <td className="hidden text-center sm:table-cell">{row.drawn}</td>
              <td className="hidden text-center sm:table-cell">{row.lost}</td>
              <td className="hidden whitespace-nowrap text-center text-muted sm:table-cell">
                {row.goals_for}–{row.goals_against}
              </td>
              <td className="text-center">
                {row.goal_difference > 0 ? `+${row.goal_difference}` : row.goal_difference}
              </td>
              <td className="hidden sm:table-cell">
                <FormPills results={formGuide(matches, row.team.id)} />
              </td>
              <td className="pr-4 text-right font-display text-base font-bold">{row.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
