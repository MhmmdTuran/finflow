import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useLocation } from "react-router";
import { getPageTitle } from "../../lib/navigation";
import { useAppStore, type ThemePreference } from "../../stores/app.store";

interface TopbarProps {
  collapsed: boolean;
  onMenuClick: () => void;
}

export function Topbar({ collapsed, onMenuClick }: TopbarProps) {
  const { pathname } = useLocation();
  const theme = useAppStore((state) => state.theme);
  const setTheme = useAppStore((state) => state.setTheme);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Toggle navigation"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-raised hover:text-foreground"
        >
          <Menu className="size-5 lg:hidden" aria-hidden="true" />
          {collapsed ? (
            <PanelLeftOpen className="hidden size-5 lg:block" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="hidden size-5 lg:block" aria-hidden="true" />
          )}
        </button>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">
            {getPageTitle(pathname)}
          </p>
          <p className="hidden text-xs text-muted sm:block">Market workflow workspace</p>
        </div>
      </div>

      <label className="flex items-center gap-2 text-xs text-muted">
        <span className="hidden sm:inline">Theme</span>
        <select
          aria-label="Theme"
          value={theme}
          onChange={(event) => setTheme(event.target.value as ThemePreference)}
          className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium capitalize text-foreground"
        >
          <option value="dark">Dark</option>
          <option value="light">Light</option>
          <option value="system">System</option>
        </select>
      </label>
    </header>
  );
}
