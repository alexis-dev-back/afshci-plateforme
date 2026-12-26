import { useState } from "react";
import { NavLink } from "react-router-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { navGroups } from "@/data/navigation";
import { useApp } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/cn";
import { Logo } from "@/components/ui/Logo";

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { applications } = useApp();
  const { user } = useAuth();
  // État d'affichage uniquement (aucune persistance navigateur).
  const [collapsed, setCollapsed] = useState<boolean>(false);
  // Masquage indicatif : les droits réels sont contrôlés par le serveur à chaque requête.
  const permissions = user?.permissions;
  const visibleGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.module || permissions?.[item.module]?.view === true),
    }))
    .filter((group) => group.items.length > 0);
  const pendingCount = permissions?.applications?.view
    ? applications.items.filter((item) => item.status === "pending").length
    : 0;

  return (
    <>
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-brand-950/55 backdrop-blur-[2px] animate-fade-in lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      ) : null}

      <aside
        className={cn(
          "group/sidebar fixed inset-y-0 left-0 z-50 flex h-[100dvh] w-[308px] shrink-0 flex-col bg-sidebar text-white transition-[width,transform] duration-200",
          "lg:sticky lg:top-0 lg:z-30 lg:h-screen lg:translate-x-0",
          collapsed ? "lg:w-[88px]" : "lg:w-[308px]",
          mobileOpen ? "translate-x-0 shadow-sidebar" : "-translate-x-full",
        )}
        aria-label="Navigation principale"
      >
        <div
          className={cn(
            "relative flex h-[102px] shrink-0 items-center border-b border-white/10 pl-6 pr-12 lg:pl-9 lg:pr-3",
            collapsed ? "lg:justify-center lg:px-3" : "justify-between",
          )}
        >
          <NavLink
            to="/admin"
            onClick={onCloseMobile}
            className="min-w-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300/80"
            aria-label="AFSHCI — Tableau de bord"
          >
            <Logo collapsed={collapsed} className="hidden lg:flex" />
            <Logo className="flex lg:hidden" />
          </NavLink>

          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white/70 transition hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Fermer le menu"
          >
            <X className="h-4 w-4" />
          </button>

          {!collapsed ? (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="absolute right-2 top-1/2 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-white/45 opacity-0 transition hover:bg-white/10 hover:text-white group-hover/sidebar:opacity-100 lg:flex"
              aria-label="Réduire le menu"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        <nav className="no-scrollbar flex-1 overflow-y-auto px-4 py-2.5">
          {visibleGroups.map((group, groupIndex) => {
            const isPrincipal = groupIndex === 0;
            return (
              <div
                key={group.label}
                className={cn(
                  !isPrincipal && "mt-1.5 border-t border-white/10 pt-2",
                )}
              >
                {!isPrincipal ? (
                  <p
                    className={cn(
                      "mb-1 px-3 text-[10px] font-semibold uppercase leading-[14px] tracking-[0.12em] text-white/55",
                      collapsed && "lg:hidden",
                    )}
                  >
                    {group.label}
                  </p>
                ) : null}
                {isPrincipal && collapsed ? (
                  <div className="mb-4 border-t border-white/10 lg:block" />
                ) : null}
                <ul>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const badge =
                      item.badge === "applications" && pendingCount > 0 ? pendingCount : null;
                    return (
                      <li key={item.to}>
                        <NavLink
                          to={item.to}
                          end={item.to === "/admin"}
                          onClick={onCloseMobile}
                          title={collapsed ? `${item.label}${badge ? ` (${badge})` : ""}` : undefined}
                          className={({ isActive }) =>
                            cn(
                              "group relative flex items-center gap-3 rounded-[10px] text-[14px] font-medium transition-colors duration-150",
                              isActive ? "h-11" : "h-[38px]",
                              collapsed ? "lg:justify-center lg:px-0 px-3" : "px-3",
                              isActive
                                ? "bg-[#82318E] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_7px_16px_-12px_rgba(15,0,25,0.9)]"
                                : "text-white/80 hover:bg-white/[0.08] hover:text-white",
                            )
                          }
                        >
                          <Icon
                            className="h-[19px] w-[19px] shrink-0 stroke-[1.8]"
                            aria-hidden="true"
                          />
                          <span className={cn("truncate", collapsed && "lg:hidden")}>
                            {item.label}
                          </span>
                          {badge ? (
                            <span
                              className={cn(
                                "ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-400 px-1 text-[10px] font-bold text-brand-950",
                                collapsed && "lg:hidden",
                              )}
                            >
                              {badge}
                            </span>
                          ) : null}
                          {badge && collapsed ? (
                            <span className="absolute right-1.5 top-1.5 hidden h-2 w-2 rounded-full bg-gold-400 lg:block" />
                          ) : null}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {collapsed ? (
          <div className="hidden shrink-0 border-t border-white/10 px-3 py-4 lg:block">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="flex h-10 w-full items-center justify-center rounded-xl text-white/55 transition hover:bg-white/10 hover:text-white"
              aria-label="Déplier le menu"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </aside>
    </>
  );
}
