/**
 * The frame around every logged-in page: dark sidebar with navigation,
 * top bar with the page title and user menu. On phones the sidebar slides in.
 */
import { useState, type ReactNode } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { LogOut, Menu, X } from "lucide-react";
import { useAuth } from "../../features/auth/AuthContext";
import { Logo } from "./Logo";

export interface NavItem { to: string; label: string; icon: ReactNode; end?: boolean }

export function AppShell({ nav, titles }: { nav: NavItem[]; titles: Record<string, string> }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const title = Object.entries(titles).sort((a, b) => b[0].length - a[0].length)
    .find(([p]) => pathname.startsWith(p))?.[1] ?? "";
  const initials = user?.full_name.split(" ").map((p) => p[0]).slice(0, 2).join("") ?? "";

  const sidebar = (
    <div className="flex h-full flex-col bg-brand-900 px-4 py-5 text-white">
      <div className="flex items-center justify-between px-2"><Logo light />
        <button aria-label="Close menu" className="lg:hidden" onClick={() => setOpen(false)}><X className="h-5 w-5" /></button>
      </div>
      <nav className="mt-8 flex flex-col gap-1">
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `relative flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors ${
                isActive ? "bg-brand-800 text-white before:absolute before:left-0 before:top-2 before:h-6 before:w-[3px] before:rounded-full before:bg-accent"
                  : "text-[#B9CEC4] hover:bg-brand-800 hover:text-white"}`}>
            {n.icon}{n.label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto rounded-lg bg-brand-800 p-3">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-accent text-[13px] font-bold text-brand-900">{initials}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user?.full_name}</p>
            <p className="text-xs capitalize text-[#9DB8AC]">{user?.role}</p>
          </div>
          <button aria-label="Log out" title="Log out" onClick={() => { logout(); navigate("/login"); }}
            className="grid h-8 w-8 place-items-center rounded-md text-[#B9CEC4] hover:bg-brand-700 hover:text-white">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:pl-[248px]">
      <aside className="fixed inset-y-0 left-0 hidden w-[248px] lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-brand-900/40" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-[260px]">{sidebar}</aside>
        </div>
      )}
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-bg/90 px-4 backdrop-blur sm:px-8">
        <button aria-label="Open menu" className="grid h-9 w-9 place-items-center rounded-md hover:bg-white lg:hidden" onClick={() => setOpen(true)}>
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-semibold">{title}</h1>
      </header>
      <main className="mx-auto max-w-[1280px] px-4 py-6 sm:px-8 sm:py-8"><Outlet /></main>
    </div>
  );
}
