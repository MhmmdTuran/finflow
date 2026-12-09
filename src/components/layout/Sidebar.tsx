import { Activity, ChevronRight } from "lucide-react";
import { NavLink } from "react-router";
import { navigationItems } from "../../lib/navigation";

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onNavigate: () => void;
}

const sections = ["Workspace", "Markets", "General"] as const;

export function Sidebar({ collapsed, mobileOpen, onNavigate }: SidebarProps) {
  return (
    <aside
      aria-label="Main navigation"
      className={[
        "fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-border bg-surface transition-[width,transform] duration-200",
        mobileOpen ? "translate-x-0" : "-translate-x-full",
        "lg:translate-x-0",
        collapsed ? "lg:w-[76px]" : "lg:w-[260px]",
      ].join(" ")}
    >
      <div
        className={[
          "flex h-16 shrink-0 items-center border-b border-border",
          collapsed ? "justify-center px-3" : "gap-3 px-5",
        ].join(" ")}
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
          <Activity aria-hidden="true" size={20} strokeWidth={2.4} />
        </span>
        <div className={collapsed ? "lg:hidden" : ""}>
          <div className="text-sm font-bold tracking-[0.12em] text-foreground">
            FINFLOW
          </div>
          <div className="mt-0.5 text-[11px] text-muted">Your markets. Your rules.</div>
        </div>
      </div>

      <nav className="flex-1 space-y-7 overflow-y-auto px-3 py-6">
        {sections.map((section) => {
          const items = navigationItems.filter((item) => item.section === section);

          return (
            <section key={section} aria-label={section}>
              <h2
                className={[
                  "mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground",
                  collapsed ? "lg:hidden" : "",
                ].join(" ")}
              >
                {section}
              </h2>
              <div className="space-y-1">
                {items.map(({ label, to, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === "/"}
                    title={collapsed ? label : undefined}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      [
                        "group flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors",
                        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                        collapsed ? "lg:justify-center lg:px-2" : "",
                        isActive
                          ? "bg-primary/10 font-medium text-primary"
                          : "text-muted hover:bg-surface-raised hover:text-foreground",
                      ].join(" ")
                    }
                  >
                    <Icon aria-hidden="true" className="size-[18px] shrink-0" />
                    <span className={collapsed ? "lg:hidden" : ""}>{label}</span>
                    {!collapsed && (
                      <ChevronRight
                        aria-hidden="true"
                        className="ml-auto size-3 opacity-0 transition-opacity group-hover:opacity-60"
                      />
                    )}
                  </NavLink>
                ))}
              </div>
            </section>
          );
        })}
      </nav>

      <div className={["border-t border-border p-4", collapsed ? "lg:px-2" : ""].join(" ")}>
        <div
          className={[
            "rounded-lg bg-surface-raised p-3",
            collapsed ? "lg:hidden" : "",
          ].join(" ")}
        >
          <p className="text-xs font-medium text-foreground">Local workspace</p>
          <p className="mt-1 text-xs leading-5 text-muted">
            Workflows and execution history are stored in this browser.
          </p>
        </div>
      </div>
    </aside>
  );
}
