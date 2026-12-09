import { ArrowRight, Clock3, Plus, Workflow } from "lucide-react";
import { Link } from "react-router";

const actions = [
  {
    title: "Create workflow",
    description: "Start from a blank workflow",
    to: "/workflows",
    icon: Plus,
  },
  {
    title: "View all workflows",
    description: "Browse your workflow library",
    to: "/workflows",
    icon: Workflow,
  },
  {
    title: "View execution history",
    description: "Review recent runs and results",
    to: "/history",
    icon: Clock3,
  },
];

export function QuickActions() {
  return (
    <section aria-labelledby="quick-actions-title">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="quick-actions-title" className="text-sm font-semibold text-foreground">
          Quick actions
        </h2>
        <span className="text-xs text-muted-foreground">Workspace shortcuts</span>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {actions.map(({ title, description, to, icon: Icon }) => (
          <Link
            key={title}
            to={to}
            className="group flex min-h-[82px] items-center gap-3 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary/40 hover:bg-surface-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-raised text-muted transition-colors group-hover:bg-primary/10 group-hover:text-primary">
              <Icon aria-hidden="true" className="size-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-foreground">{title}</span>
              <span className="mt-1 block truncate text-xs text-muted">{description}</span>
            </span>
            <ArrowRight
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
            />
          </Link>
        ))}
      </div>
    </section>
  );
}
