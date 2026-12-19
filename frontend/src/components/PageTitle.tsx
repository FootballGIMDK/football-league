import type { ReactNode } from "react";

/** A page heading standing on a painted line, with optional context on the right (the season). */
export function PageTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1 border-b-2 border-asphalt pb-3">
      <h1 className="text-3xl sm:text-4xl">{children}</h1>
      {aside && <p className="text-muted">{aside}</p>}
    </div>
  );
}
