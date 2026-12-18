import type { ReactNode } from "react";

export function AuthCard({ title, aside, children }: { title: string; aside: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-4xl overflow-hidden rounded-panel border border-line bg-white md:grid-cols-[1fr_1.1fr]">
      <div className="relative hidden bg-turf p-10 text-chalk md:grid md:content-end">
        <div
          className="absolute inset-0 opacity-30"
          aria-hidden="true"
          style={{
            backgroundImage:
              "radial-gradient(circle at 50% 50%, transparent 0 64px, rgb(244 247 241 / 0.5) 64px 66px, transparent 66px), linear-gradient(90deg, transparent calc(50% - 1px), rgb(244 247 241 / 0.5) calc(50% - 1px) calc(50% + 1px), transparent calc(50% + 1px))",
          }}
        />
        <div className="relative grid gap-3">{aside}</div>
      </div>
      <div className="grid gap-6 p-6 sm:p-10">
        <h1 className="text-2xl font-bold">{title}</h1>
        {children}
      </div>
    </div>
  );
}
