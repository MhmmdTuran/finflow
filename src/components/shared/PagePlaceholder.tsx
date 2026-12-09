import type { ReactNode } from "react";
import { PanelsTopLeft } from "lucide-react";

interface PagePlaceholderProps {
  title: string;
  description: string;
  children?: ReactNode;
}

export function PagePlaceholder({
  title,
  description,
  children,
}: PagePlaceholderProps) {
  return (
    <section className="mx-auto w-full max-w-[1440px]">
      <header className="mb-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          FINFLOW workspace
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          {description}
        </p>
      </header>

      {children ?? (
        <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <span className="mb-4 flex size-12 items-center justify-center rounded-xl bg-surface-raised text-muted">
            <PanelsTopLeft aria-hidden="true" size={22} />
          </span>
          <h2 className="text-sm font-medium text-foreground">
            Page scaffold is ready
          </h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-muted">
            Navigation is connected. This module will be built in its planned
            development phase.
          </p>
        </div>
      )}
    </section>
  );
}
