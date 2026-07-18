import { Menu, Moon, Search, Sun } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Button } from "../ui/button";
import { Sidebar } from "./Sidebar";
import type { PageKey, Role } from "../../lib/types";
import type { Theme } from "../../hooks/useTheme";

type SearchItem = {
  type: "Candidates" | "Groups" | "Tasks" | "Mentors";
  label: string;
  detail: string;
  page: PageKey;
};

type AppLayoutProps = {
  activePage: PageKey;
  onNavigate: (page: PageKey) => void;
  role: Role;
  isAdmin: boolean;
  theme: Theme;
  searchItems?: SearchItem[];
  onToggleTheme: () => void;
  onSignOut: () => void;
  children: ReactNode;
};

const pageTitles: Record<PageKey, string> = {
  dashboard: "Dashboard",
  candidates: "Candidates",
  groups: "Groups",
  tasks: "Tasks",
  reports: "Reports",
  settings: "Settings",
  attendance: "Attendance",
  results: "Results",
  semesters: "Semesters",
  subjects: "Subjects",
  "user-management": "User Management",
};

export function AppLayout({
  activePage,
  onNavigate,
  role,
  theme,
  searchItems = [],
  onToggleTheme,
  onSignOut,
  children,
}: AppLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");

  const navigate = (page: PageKey) => {
    onNavigate(page);
    setMobileOpen(false);
    setQuery("");
  };

  const matches = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return [];
    return searchItems.filter((item) => `${item.label} ${item.detail} ${item.type}`.toLowerCase().includes(normalized)).slice(0, 8);
  }, [query, searchItems]);

  const showSearch = role === "SuperAdmin" || role === "Admin" || role === "Mentor";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Sidebar activePage={activePage} role={role} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} onNavigate={navigate} />
      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
          <div className="flex min-h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
              <Menu className="h-5 w-5" />
            </Button>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">SafeX Solutions</p>
              <h1 className="truncate text-lg font-semibold sm:text-xl">{pageTitles[activePage]}</h1>
            </div>
            {showSearch ? (
              <div className="relative hidden md:block">
                <div className="flex h-10 w-72 items-center gap-2 rounded-md border bg-card px-3 text-sm text-muted-foreground">
                  <Search className="h-4 w-4" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search workspace"
                    className="w-full bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
                  />
                </div>
                {matches.length ? (
                  <div className="absolute right-0 top-12 z-50 w-96 rounded-lg border bg-card p-2 shadow-xl">
                    {matches.map((item) => (
                      <button key={`${item.type}-${item.label}-${item.detail}`} type="button" onClick={() => navigate(item.page)} className="block w-full rounded-md px-3 py-2 text-left hover:bg-muted">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold">{item.label}</p>
                          <span className="text-xs text-muted-foreground">{item.type}</span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{item.detail}</p>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
            <div className="hidden rounded-md border bg-card px-3 py-2 text-sm font-medium sm:block">{role}</div>
            <Button variant="secondary" size="icon" onClick={onToggleTheme} aria-label="Toggle theme">
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button variant="ghost" onClick={onSignOut}>Sign out</Button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
