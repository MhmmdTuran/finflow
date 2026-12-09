import { ArrowUpRight, Plus, Sparkles } from "lucide-react";
import { Link } from "react-router";

export function DashboardWelcome() {
  return (
    <section className="relative isolate overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/15 via-surface to-surface p-6 shadow-sm sm:p-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-24 -z-10 size-72 rounded-full bg-primary/10 blur-3xl"
      />
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
            <Sparkles aria-hidden="true" className="size-3.5" />
            Workspace overview
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Welcome back
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
            Keep your market workflows, recent runs, and watchlist in view.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/workflows"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary/90"
          >
            <Plus aria-hidden="true" className="size-4" />
            Create workflow
          </Link>
          <Link
            to="/workflows"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:bg-surface-raised"
          >
            All workflows
            <ArrowUpRight aria-hidden="true" className="size-4 text-muted" />
          </Link>
        </div>
      </div>
    </section>
  );
}
