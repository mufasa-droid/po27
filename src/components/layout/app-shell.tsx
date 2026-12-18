"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, LogOut, Menu, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { PRIMARY_NAV_ITEMS } from "@/lib/navigation";
import { Badge } from "@/components/ui/badge";
import { NavIcon } from "./nav-icon";

export interface ShellNotification {
  id: string;
  title: string;
  body: string;
  readAt: string | null;
}

const MOBILE_BOTTOM_HREFS = new Set([
  "/",
  "/goals",
  "/planner",
  "/habits",
  "/journal",
]);

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export interface AppShellProps {
  children: ReactNode;
  userEmail?: string | null;
  authEnabled?: boolean;
  signOutAction?: () => Promise<void>;
  notifications?: readonly ShellNotification[];
  markNotificationReadAction?: (notificationId: string) => Promise<void>;
  assistantPanel?: ReactNode;
}

export function AppShell({
  children,
  userEmail,
  authEnabled = false,
  signOutAction,
  notifications = [],
  markNotificationReadAction,
  assistantPanel,
}: AppShellProps) {
  const pathname = usePathname() ?? "/";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [isPendingRead, startReadTransition] = useTransition();
  const unreadCount = notifications.filter((n) => !n.readAt).length;

  useEffect(() => {
    if (!mobileMenuOpen && !assistantOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        setAssistantOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen, assistantOpen]);

  const mobileBottomItems = PRIMARY_NAV_ITEMS.filter((item) =>
    MOBILE_BOTTOM_HREFS.has(item.href),
  );

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[var(--radius-md)] focus:bg-[var(--accent-primary)] focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--text-on-accent)]"
      >
        Skip to content
      </a>

      <div className="flex min-h-dvh">
        {/* Desktop persistent sidebar */}
        <aside
          aria-label="Primary sidebar"
          className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[var(--border-subtle)] lg:bg-[var(--bg-surface)]"
        >
          <div className="flex items-center justify-between px-5 pt-6 pb-5">
            <div>
              <Link
                href="/"
                className="text-sm font-semibold tracking-tight text-[var(--text-primary)]"
              >
                Personal Growth OS
              </Link>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Vision 2027 · Foundation
              </p>
            </div>
          </div>

          <nav aria-label="Primary" className="flex-1 space-y-1 px-3 py-2">
            {PRIMARY_NAV_ITEMS.map((item) => {
              const active = isRouteActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium transition-colors duration-150",
                    active
                      ? "bg-[var(--accent-tint)] text-[var(--accent-primary)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]",
                  )}
                >
                  <NavIcon
                    href={item.href}
                    className={cn(
                      "h-4 w-4 shrink-0",
                      active
                        ? "text-[var(--accent-primary)]"
                        : "text-[var(--text-muted)]",
                    )}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-[var(--border-subtle)] px-5 py-4">
            {authEnabled && userEmail ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                    {userEmail}
                  </p>
                  <button
                    type="button"
                    aria-label={`In-app reminders (${unreadCount} unread)`}
                    aria-expanded={remindersOpen}
                    onClick={() => setRemindersOpen((prev) => !prev)}
                    className="relative inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                  >
                    <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                    {unreadCount > 0 ? (
                      <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent-primary)] px-1 font-mono text-[10px] text-[var(--text-on-accent)]">
                        {unreadCount}
                      </span>
                    ) : null}
                  </button>
                </div>
                {assistantPanel ? (
                  <button
                    type="button"
                    aria-expanded={assistantOpen}
                    onClick={() => setAssistantOpen((prev) => !prev)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--accent-border)] bg-[var(--accent-tint)] px-3 py-1.5 text-xs font-medium text-[var(--accent-primary)] hover:opacity-90"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Assistant Panel
                  </button>
                ) : null}
                {remindersOpen ? (
                  <div
                    role="region"
                    aria-label="In-app reminders"
                    className="max-h-48 space-y-2 overflow-y-auto rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5"
                  >
                    {notifications.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">
                        No reminders yet.
                      </p>
                    ) : (
                      notifications.map((item) => (
                        <div
                          key={item.id}
                          className="space-y-1 border-b border-[var(--border-subtle)] pb-2 last:border-none last:pb-0"
                        >
                          <p className="text-xs font-medium text-[var(--text-primary)]">
                            {item.title}
                          </p>
                          {item.body ? (
                            <p className="text-[11px] text-[var(--text-muted)]">
                              {item.body}
                            </p>
                          ) : null}
                          {!item.readAt && markNotificationReadAction ? (
                            <button
                              type="button"
                              disabled={isPendingRead}
                              onClick={() =>
                                startReadTransition(async () => {
                                  await markNotificationReadAction(item.id);
                                })
                              }
                              className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
                            >
                              Mark read
                            </button>
                          ) : null}
                        </div>
                      ))
                    )}
                  </div>
                ) : null}
                <form action={signOutAction}>
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Sign out
                  </button>
                </form>
              </div>
            ) : (
              <>
                <Badge tone="neutral" className="mb-1.5">
                  Phase 1 Preview
                </Badge>
                <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                  Static sample data only. Configure Supabase to enable auth.
                </p>
              </>
            )}
          </div>
        </aside>

        {/* Main column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile & tablet header */}
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 py-3 backdrop-blur-xs lg:hidden">
            <div className="flex items-center gap-2.5">
              <Link
                href="/"
                className="text-sm font-semibold tracking-tight text-[var(--text-primary)]"
              >
                Personal Growth OS
              </Link>
              <Badge tone="neutral">Preview</Badge>
            </div>
            <button
              type="button"
              aria-label={
                mobileMenuOpen
                  ? "Close navigation menu"
                  : "Open navigation menu"
              }
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </header>

          {/* Mobile & tablet drawer */}
          {mobileMenuOpen ? (
            <div className="fixed inset-0 z-40 lg:hidden">
              <div
                className="fixed inset-0 bg-black/25"
                aria-hidden="true"
                onClick={() => setMobileMenuOpen(false)}
              />
              <div
                id="mobile-navigation-drawer"
                role="dialog"
                aria-modal="true"
                aria-label="Navigation menu"
                className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-lg"
              >
                <div className="flex items-center justify-between pb-4">
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      Personal Growth OS
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Vision 2027 · Phase 1 Preview
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close navigation menu"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <nav aria-label="Mobile drawer" className="flex-1 space-y-1">
                  {PRIMARY_NAV_ITEMS.map((item) => {
                    const active = isRouteActive(pathname, item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setMobileMenuOpen(false)}
                        className={cn(
                          "flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium transition-colors",
                          active
                            ? "bg-[var(--accent-tint)] text-[var(--accent-primary)]"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]",
                        )}
                      >
                        <NavIcon href={item.href} className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>

                {authEnabled && userEmail ? (
                  <div className="border-t border-[var(--border-subtle)] pt-3">
                    <p className="mb-2 truncate text-xs font-medium text-[var(--text-primary)]">
                      {userEmail}
                    </p>
                    <form action={signOutAction}>
                      <button
                        type="submit"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        Sign out
                      </button>
                    </form>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 focus:outline-none sm:px-6 lg:px-8 lg:py-8"
          >
            {children}
          </main>

          {/* Optional collapsible Assistant Side Panel */}
          {assistantPanel && assistantOpen ? (
            <div className="fixed inset-0 z-40">
              <div
                className="fixed inset-0 bg-black/20"
                aria-hidden="true"
                onClick={() => setAssistantOpen(false)}
              />
              <aside
                role="dialog"
                aria-modal="true"
                aria-label="Assistant side panel"
                className="fixed inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-canvas)] shadow-xl"
              >
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4">
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      Assistant
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Drafts schedules &amp; reminders for your approval
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close assistant panel"
                    onClick={() => setAssistantOpen(false)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto p-5">
                  {assistantPanel}
                </div>
              </aside>
            </div>
          ) : null}

          {/* Compact mobile bottom bar */}
          <nav
            aria-label="Mobile quick navigation"
            className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-xs md:hidden"
          >
            {mobileBottomItems.map((item) => {
              const active = isRouteActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium",
                    active
                      ? "text-[var(--accent-primary)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                  )}
                >
                  <NavIcon href={item.href} className="h-4 w-4" />
                  <span>{item.shortLabel}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
}
