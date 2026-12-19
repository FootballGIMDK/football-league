import type { ReactNode } from "react";

import { BibMark } from "./BibMark";

export function AuthCard({ title, aside, children }: { title: string; aside: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-4xl overflow-hidden panel md:grid-cols-[1fr_1.1fr]">
      <div className="relative hidden overflow-hidden bg-asphalt p-10 text-chalk md:grid md:content-end">
        <div className="fence absolute inset-x-0 top-0 h-24 border-b-2 border-chalk/15" aria-hidden="true" />
        <div className="absolute -right-16 bottom-10 size-48 rounded-full border-[5px] border-chalk/15" aria-hidden="true" />
        <BibMark number="7" className="absolute top-16 left-10 h-24 w-20 -rotate-6" />
        <div className="relative grid gap-3">{aside}</div>
      </div>
      <div className="grid gap-6 p-6 sm:p-10">
        <h1 className="text-3xl">{title}</h1>
        {children}
      </div>
    </div>
  );
}
