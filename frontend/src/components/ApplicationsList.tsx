import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";

import { errorMessage } from "../api/client";
import { rolesApi } from "../api/endpoints";
import type { Application } from "../api/types";
import { playerName } from "../lib/football";
import { Crest } from "./Crest";
import { Empty } from "./States";

/** One pending request: a shirt number to give and two decisions. */
function ApplicationRow({
  application,
  showTeam,
  onDone,
}: {
  application: Application;
  showTeam: boolean;
  onDone: (message: string) => void;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = playerName(application.player);
  const suggested = application.number ?? application.player.preferred_number;

  async function decide(approve: boolean, number: number | null) {
    setBusy(true);
    setError(null);
    try {
      if (approve) {
        const result = await rolesApi.approve(application.id, number);
        onDone(t("roles.approved", { name, number: result.number ?? "–" }));
      } else {
        await rolesApi.reject(application.id);
        onDone(t("roles.rejected", { name }));
      }
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  function onApprove(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("number");
    void decide(true, value ? Number(value) : null);
  }

  return (
    <li className="grid gap-3 px-4 py-4">
      <div className="flex flex-wrap items-center gap-3">
        {showTeam && <Crest team={application.team_detail} size="sm" />}
        <span className="grid flex-1">
          <span className="font-medium">{name}</span>
          <span className="text-sm text-muted">
            {[
              showTeam && application.team_detail.name,
              application.player.position && t(`position.${application.player.position}`),
            ]
              .filter(Boolean)
              .join(", ")}
          </span>
        </span>
      </div>
      <form onSubmit={onApprove} className="flex flex-wrap items-end gap-2">
        <label className="field w-24">
          {t("roles.number")}
          <input name="number" type="number" min={1} max={99} defaultValue={suggested ?? ""} />
        </label>
        <button type="submit" className="btn py-2" disabled={busy}>
          {t("roles.approve")}
        </button>
        <button type="button" className="btn-ghost" disabled={busy} onClick={() => void decide(false, null)}>
          {t("roles.reject")}
        </button>
      </form>
      {error && <p className="whitespace-pre-line text-sm text-card-red">{error}</p>}
    </li>
  );
}

/** Pending requests to join; the server already limits them to what this user may review. */
export function ApplicationsList({
  applications,
  showTeam,
  onChange,
}: {
  applications: Application[];
  showTeam: boolean;
  onChange: () => void;
}) {
  const { t } = useTranslation();
  const [notice, setNotice] = useState<string | null>(null);
  return (
    <div className="grid gap-2">
      {notice && (
        <p role="status" className="bg-paint px-3 py-2 text-sm font-medium text-asphalt">
          {notice}
        </p>
      )}
      {applications.length ? (
        <ul className="panel divide-y divide-line">
          {applications.map((application) => (
            <ApplicationRow
              key={application.id}
              application={application}
              showTeam={showTeam}
              onDone={(message) => {
                setNotice(message);
                onChange();
              }}
            />
          ))}
        </ul>
      ) : (
        <Empty>{t("roles.noApplications")}</Empty>
      )}
    </div>
  );
}
