import { useEffect, useState } from "react";
import { Outlet } from "react-router";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    let stopRuntime: (() => void) | undefined;
    void import("../../services/workflow/workflowRuntime").then(({ startWorkflowRuntime }) => {
      if (mounted) stopRuntime = startWorkflowRuntime();
    });
    return () => {
      mounted = false;
      stopRuntime?.();
    };
  }, []);

  const toggleNavigation = () => {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      setCollapsed((current) => !current);
      return;
    }

    setMobileOpen((current) => !current);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
        />
      )}
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onNavigate={() => setMobileOpen(false)}
      />
      <div className={collapsed ? "lg:pl-[76px]" : "lg:pl-[260px]"}>
        <Topbar collapsed={collapsed} onMenuClick={toggleNavigation} />
        <main className="px-4 py-7 sm:px-6 sm:py-8 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
