import {
  Bell,
  LayoutDashboard,
  ListTree,
  Settings,
  ShoppingBasket,
  ScrollText,
  Workflow,
} from "lucide-react";
import type { NavigationItem } from "../types/navigation";

export const navigationItems: NavigationItem[] = [
  { label: "Dashboard", to: "/", icon: LayoutDashboard, section: "Workspace" },
  { label: "Workflows", to: "/workflows", icon: Workflow, section: "Workspace" },
  { label: "Templates", to: "/templates", icon: ListTree, section: "Workspace" },
  { label: "Execution History", to: "/history", icon: ScrollText, section: "Workspace" },
  { label: "Watchlist", to: "/markets", icon: ShoppingBasket, section: "Markets" },
  { label: "Notifications", to: "/notifications", icon: Bell, section: "General" },
  { label: "Settings", to: "/settings", icon: Settings, section: "General" },
];

export function getPageTitle(pathname: string): string {
  if (pathname === "/workflows/new") return "Workflow Builder";
  return navigationItems.find((item) => item.to === pathname)?.label ?? "Page";
}
