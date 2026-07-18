import {
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  ClipboardCheck,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  Settings,
  UserCog,
  UsersRound,
  X,
} from "lucide-react";
import { Button } from "../ui/button";
import { cn } from "../../lib/utils";
import type { PageKey, Role } from "../../lib/types";

type NavItem = {
  page: PageKey;
  label: string;
  icon: typeof LayoutDashboard;
  roles: Role[];
};

const navItems: NavItem[] = [
  { page: "dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["Admin", "Mentor"] },
  { page: "candidates", label: "Candidates", icon: UsersRound, roles: ["Admin", "Mentor"] },
  { page: "groups", label: "Groups", icon: BriefcaseBusiness, roles: ["Admin", "Mentor"] },
  { page: "tasks", label: "Tasks", icon: ClipboardList, roles: ["Admin", "Mentor"] },
  { page: "reports", label: "Reports", icon: BarChart3, roles: ["Admin", "Mentor"] },
  { page: "attendance", label: "Attendance", icon: ClipboardCheck, roles: ["Admin", "Teacher"] },
  { page: "results", label: "Results", icon: GraduationCap, roles: ["Admin", "Student"] },
  { page: "semesters", label: "Semesters", icon: BookOpen, roles: ["Admin"] },
  { page: "subjects", label: "Subjects", icon: BookOpen, roles: ["Admin"] },
  { page: "user-management", label: "User Management", icon: UserCog, roles: ["SuperAdmin"] },
  { page: "settings", label: "Settings", icon: Settings, roles: ["Admin" ,"SuperAdmin"] },
];

type SidebarProps = {
  activePage: PageKey;
  role: Role;
  mobileOpen: boolean;
  onClose: () => void;
  onNavigate: (page: PageKey) => void;
};

export function Sidebar({ activePage, role, mobileOpen, onClose, onNavigate }: SidebarProps) {
  const visibleItems = navItems.filter((item) => item.roles.includes(role));

  return (
    <>
      <button
        type="button"
        aria-label="Close navigation"
        className={cn(
          "fixed inset-0 z-40 bg-black/35 transition-opacity lg:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
      />
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-charcoal text-white transition-transform lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-white p-1">
              <img src="/safex-logo.png" alt="SafeX Solutions logo" className="h-full w-full object-contain" />
            </div>
            <div>
              <p className="text-sm font-semibold">SafeX</p>
              <p className="text-xs text-white/55">Internship OS</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 hover:text-white lg:hidden" onClick={onClose} aria-label="Close navigation">
            <X className="h-4 w-4" />
          </Button>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-5">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.page;
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => onNavigate(item.page)}
                className={cn(
                  "flex h-11 w-full items-center gap-3 rounded-md px-3 text-left text-sm font-medium transition",
                  active ? "bg-white text-charcoal shadow" : "text-white/72 hover:bg-white/10 hover:text-white",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-4">
          <div className="rounded-md bg-white/8 p-3">
            <p className="text-sm font-semibold">Live workspace</p>
            <p className="mt-1 text-xs leading-5 text-white/60">Synced with SafeX backend and MongoDB Atlas.</p>
          </div>
        </div>
      </aside>
    </>
  );
}
