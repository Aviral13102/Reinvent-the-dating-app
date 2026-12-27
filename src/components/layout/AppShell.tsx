"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  CalendarHeart,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  UserCircle2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { BackButton } from "@/components/shared/BackButton";
import { DropCountdown } from "@/components/shared/DropCountdown";
import { StickyRail } from "@/components/shared/StickyRail";
import { useToast } from "@/components/ui/Toast";
import { getCached, invalidateCache, setCached } from "@/lib/clientCache";
import { cn, formatDateTimeIST, formatINR } from "@/lib/utils";
import type { AppNotification, SelfProfile } from "@/types/domain";

interface MeSummary {
  user: SelfProfile;
  activeChats: number;
  maxActiveChats: number;
  ratio: {
    city: string;
    effectiveWomenPct: number;
    waitlistActive: boolean;
    womenCount: number;
    menCount: number;
  };
  notifications: AppNotification[];
  unreadCount: number;
  upcomingDate: {
    id: string;
    status: string;
    confirmed_slot: string | null;
    venue_name: string;
    other_name: string;
  } | null;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const [me, setMe] = React.useState<MeSummary | null>(() => getCached<MeSummary>("me"));
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);

  const loadMe = React.useCallback(async () => {
    try {
      const res = await fetch("/api/me");
      if (res.status === 401) {
        invalidateCache();
        router.replace("/login");
        return;
      }
      if (res.ok) {
        const fresh = (await res.json()) as MeSummary;
        setCached("me", fresh);
        setMe(fresh);
      }
    } catch {
      // silent
    }
  }, [router]);

  React.useEffect(() => {
    // Only fetch once on mount + on explicit mutation events (never on every tab click!)
    void loadMe();
    const onMeChanged = () => void loadMe();
    window.addEventListener("ct:me-changed", onMeChanged);
    const timer = window.setInterval(loadMe, 30000);
    return () => {
      window.removeEventListener("ct:me-changed", onMeChanged);
      window.clearInterval(timer);
    };
  }, [loadMe]);

  async function markAllRead() {
    await fetch("/api/notifications", { method: "POST" });
    setMe((prev) =>
      prev
        ? {
            ...prev,
            unreadCount: 0,
            notifications: prev.notifications.map((n) => ({ ...n, read: true })),
          }
        : null
    );
  }

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    showToast("Signed out safely.", "info");
    router.push("/");
    router.refresh();
  }

  const navItems = [
    { href: "/drop", label: "Thursday Drop", short: "Drop", icon: Sparkles },
    { href: "/tables", label: "Group Tables", short: "Tables", icon: Users },
    { href: "/dates", label: "My Dates", short: "Dates", icon: CalendarHeart },
    {
      href: "/chats",
      label: "Messages",
      short: "Chats",
      icon: MessageCircle,
      badge: me ? `${me.activeChats}/${me.maxActiveChats}` : undefined,
    },
    { href: "/profile", label: "Profile & Privacy", short: "Profile", icon: UserCircle2 },
  ];

  const isChatRoom = pathname.startsWith("/chats");
  const isActiveChatThread = pathname.startsWith("/chats/");

  return (
    <div className="min-h-screen w-full mesh-canvas">
      {/* Mobile-only Sticky Header */}
      <header className="lg:hidden sticky top-0 z-30 border-b border-[#E6DBCC] glass-panel">
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <BackButton
              fallbackHref={isActiveChatThread ? "/chats" : "/"}
              label=""
              className="px-2 py-1.5"
            />
            <Link href="/drop" className="flex items-center gap-2 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl btn-gradient-primary font-editorial text-xs font-bold text-white">
                CT
              </span>
              <span className="font-editorial text-base font-semibold text-[#1C1613] truncate">
                Common Table
              </span>
            </Link>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {me && me.user.commitment_credit_inr > 0 && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[#E6F2EC] border border-[#CFE3D7] px-2.5 py-1 text-[11px] font-semibold text-[#275840]">
                <Wallet className="h-3 w-3" />
                {formatINR(me.user.commitment_credit_inr)}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setNotifOpen((prev) => !prev);
                if (!notifOpen && me?.unreadCount) void markAllRead();
              }}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6DBCC] bg-white text-[#1C1613] cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {me && me.unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 h-4 min-w-4 rounded-full bg-[#C85A32] px-1 text-[9px] font-bold text-white flex items-center justify-center">
                  {me.unreadCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setNotifOpen(false);
                setMenuOpen((prev) => !prev);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6DBCC] bg-white overflow-hidden text-[#1C1613] cursor-pointer"
              aria-label="Account and menu"
            >
              {me?.user.avatar_url ? (
                <img
                  src={me.user.avatar_url}
                  alt={me.user.full_name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Notification Backdrop + Drawer */}
      {notifOpen && me && (
        <>
          <div
            className="lg:hidden fixed inset-0 z-30 bg-[#1C1613]/25"
            onClick={() => setNotifOpen(false)}
            aria-hidden="true"
          />
          <div className="lg:hidden fixed inset-x-3 top-15 z-40 rounded-2xl border border-[#E6DBCC] bg-white shadow-xl p-3 max-h-[70dvh] overflow-y-auto animate-fade-up">
            <div className="flex items-center justify-between px-2 pb-2">
              <p className="text-xs font-semibold text-[#1C1613]">Notifications</p>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="rounded-lg p-1 text-[#685E56] hover:bg-[#FAF6F0]"
                aria-label="Close notifications"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {me.notifications.length === 0 ? (
              <p className="text-xs text-[#685E56] p-2">All caught up!</p>
            ) : (
              <div className="space-y-1.5">
                {me.notifications.map((n) => (
                  <Link
                    key={n.id}
                    href={n.href}
                    onClick={() => setNotifOpen(false)}
                    className="block rounded-xl p-2.5 hover:bg-[#FAF6F0]"
                  >
                    <p className="text-xs font-semibold text-[#1C1613]">{n.title}</p>
                    <p className="text-[11px] text-[#685E56]">{n.body}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Mobile Account & Quick Overview Sheet */}
      {menuOpen && (
        <>
          <div
            className="lg:hidden fixed inset-0 z-40 bg-[#1C1613]/40 backdrop-blur-[2px]"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="lg:hidden fixed inset-y-0 right-0 z-50 w-[min(86vw,320px)] bg-[#FAF6F0] border-l border-[#E6DBCC] shadow-2xl flex flex-col overflow-y-auto p-5 pb-safe animate-fade-up">
            <div className="flex items-center justify-between mb-4">
              <span className="font-editorial text-lg font-semibold text-[#1C1613]">
                Your Account
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl p-2 text-[#685E56] hover:bg-[#F4ECE1]"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {me && (
              <div className="space-y-3.5 flex-1">
                <div className="flex items-center gap-3 rounded-2xl border border-[#E6DBCC] bg-white p-3.5">
                  <img
                    src={me.user.avatar_url}
                    alt={me.user.full_name}
                    className="h-12 w-12 rounded-xl object-cover border border-[#E6DBCC] shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#1C1613]">
                      {me.user.full_name}
                    </p>
                    <p className="flex items-center gap-1 text-[11px] font-medium text-[#275840]">
                      <ShieldCheck className="h-3 w-3 shrink-0" />
                      {me.user.neighbourhood}
                    </p>
                  </div>
                </div>

                <DropCountdown />

                {me.upcomingDate && (
                  <Link
                    href={`/dates/${me.upcomingDate.id}`}
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-2xl border border-[#CFE3D7] bg-gradient-to-br from-[#E6F2EC] to-white p-3.5"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#275840]">
                      Upcoming Date
                    </p>
                    <p className="mt-0.5 font-editorial text-base font-semibold text-[#1C1613]">
                      Coffee with {me.upcomingDate.other_name}
                    </p>
                    <p className="text-[11px] text-[#685E56]">
                      {me.upcomingDate.venue_name}
                    </p>
                    {me.upcomingDate.confirmed_slot && (
                      <p className="mt-1 text-[11px] font-semibold text-[#275840]">
                        {formatDateTimeIST(me.upcomingDate.confirmed_slot)}
                      </p>
                    )}
                  </Link>
                )}

                <div className="rounded-2xl border border-[#E6DBCC] bg-white p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#685E56] flex items-center gap-1.5">
                      <Wallet className="h-3.5 w-3.5 text-[#275840]" />
                      Credit Wallet
                    </span>
                    <span className="font-editorial text-lg font-semibold text-[#275840]">
                      {formatINR(me.user.commitment_credit_inr)}
                    </span>
                  </div>
                  <div className="border-t border-[#E6DBCC]/70 pt-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#1C1613]">
                        {me.ratio.city} Pool
                      </span>
                      <span className="font-bold text-[#275840]">
                        {me.ratio.effectiveWomenPct}% Women
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E6DBCC]">
                      <div
                        className="h-full rounded-full btn-gradient-sage"
                        style={{ width: `${me.ratio.effectiveWomenPct}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[10px] text-[#685E56]">
                      {me.ratio.womenCount}W / {me.ratio.menCount}M verified active
                    </p>
                  </div>
                </div>

                {me.user.role === "admin" && (
                  <Link
                    href="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl border border-[#E6DBCC] bg-white px-3.5 py-3 text-sm font-medium text-[#1C1613]"
                  >
                    <LayoutDashboard className="h-4 w-4 text-[#C85A32]" />
                    Operations Console
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void handleSignOut();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E6DBCC] bg-white py-2.5 text-xs font-semibold text-[#685E56] hover:text-[#1C1613] cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Full-Viewport 2-Zone Desktop Workspace: Sticky Left Rail + Scrollable Right Canvas */}
      <div className="mx-auto flex w-full max-w-[1600px] min-h-screen items-start">
        {/* Unified Left Sticky Rail (scrolls to its last element, then sticks while right side scrolls) */}
        <aside className="hidden lg:block lg:w-64 xl:w-72 shrink-0">
          <StickyRail
            topOffset={0}
            bottomOffset={0}
            className="flex flex-col gap-4 glass-panel border-r border-b border-[#E6DBCC] rounded-br-3xl p-4 xl:p-5"
          >
            <div className="space-y-4">
              <Link href="/drop" className="flex items-center gap-3 px-1">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl btn-gradient-primary font-editorial text-sm font-bold text-white">
                  CT
                </span>
                <div>
                  <p className="font-editorial text-lg font-semibold leading-none text-[#1C1613]">
                    Common Table
                  </p>
                  <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-[#685E56]">
                    Bengaluru · Verified
                  </p>
                </div>
              </Link>

              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      prefetch
                      onMouseEnter={() => router.prefetch(item.href)}
                      className={cn(
                        "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all",
                        active
                          ? "btn-gradient-primary text-white shadow-sm"
                          : "text-[#685E56] hover:bg-[#F4ECE1] hover:text-[#1C1613]"
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4" />
                        {item.label}
                      </span>
                      {item.badge && (
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-bold",
                            active ? "bg-white/25 text-white" : "bg-[#1C1613] text-white"
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}

                {me?.user.role === "admin" && (
                  <Link
                    href="/admin"
                    className="mt-2 flex items-center gap-3 rounded-xl border border-[#E6DBCC] bg-[#FAF6F0] px-3.5 py-2.5 text-sm font-medium text-[#1C1613] hover:bg-white"
                  >
                    <LayoutDashboard className="h-4 w-4 text-[#C85A32]" />
                    Operations Console
                  </Link>
                )}
              </nav>

              <DropCountdown />
            </div>

            {/* Integrated Contextual Summary (Upcoming Date, Wallet & Ratio, Activity Feed) */}
            {me && !isChatRoom && (
              <div className="space-y-3">
                {me.upcomingDate && (
                  <Link
                    href={`/dates/${me.upcomingDate.id}`}
                    className="block rounded-2xl border border-[#CFE3D7] bg-gradient-to-br from-[#E6F2EC] to-white p-3.5 card-interactive"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#275840]">
                      Upcoming Date
                    </p>
                    <p className="mt-0.5 font-editorial text-base font-semibold text-[#1C1613]">
                      Coffee with {me.upcomingDate.other_name}
                    </p>
                    <p className="text-[11px] text-[#685E56]">
                      {me.upcomingDate.venue_name}
                    </p>
                    {me.upcomingDate.confirmed_slot && (
                      <p className="mt-1 text-[11px] font-semibold text-[#275840]">
                        {formatDateTimeIST(me.upcomingDate.confirmed_slot)}
                      </p>
                    )}
                  </Link>
                )}

                <div className="rounded-2xl border border-[#E6DBCC] bg-white p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[#685E56] flex items-center gap-1.5">
                      <Wallet className="h-3.5 w-3.5 text-[#275840]" />
                      Credit Wallet
                    </span>
                    <span className="font-editorial text-lg font-semibold text-[#275840]">
                      {formatINR(me.user.commitment_credit_inr)}
                    </span>
                  </div>
                  <div className="border-t border-[#E6DBCC]/70 pt-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#1C1613]">
                        {me.ratio.city} Pool
                      </span>
                      <span className="font-bold text-[#275840]">
                        {me.ratio.effectiveWomenPct}% W
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E6DBCC]">
                      <div
                        className="h-full rounded-full btn-gradient-sage animate-bar-grow"
                        style={{ width: `${me.ratio.effectiveWomenPct}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[10px] text-[#685E56]">
                      {me.ratio.womenCount}W / {me.ratio.menCount}M verified active
                    </p>
                  </div>
                </div>

                {me.notifications.length > 0 && (
                  <div className="rounded-2xl border border-[#E6DBCC] bg-white p-3.5">
                    <div className="flex items-center justify-between mb-2">
                      <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1C1613]">
                        <Bell className="h-3.5 w-3.5 text-[#C85A32]" />
                        Activity
                      </span>
                      {me.unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="text-[10px] font-semibold text-[#C85A32] hover:underline cursor-pointer"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      {me.notifications.slice(0, 3).map((n) => (
                        <Link
                          key={n.id}
                          href={n.href}
                          className={`block rounded-xl p-2 transition-colors hover:bg-[#FAF6F0] ${
                            !n.read ? "bg-[#FCEBE4]/50 border border-[#F0D1C5]" : ""
                          }`}
                        >
                          <p className="text-[11px] font-semibold text-[#1C1613] leading-snug">
                            {n.title}
                          </p>
                          <p className="mt-0.5 text-[10px] text-[#685E56] leading-snug line-clamp-2">
                            {n.body}
                          </p>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Member Card & Sign Out (Bottom Anchor of Sticky Rail) */}
            {me && (
              <div className="rounded-2xl border border-[#E6DBCC] bg-white p-3.5">
                <div className="flex items-center gap-3">
                  <img
                    src={me.user.avatar_url}
                    alt={me.user.full_name}
                    className="h-10 w-10 rounded-xl object-cover border border-[#E6DBCC]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#1C1613]">
                      {me.user.full_name}
                    </p>
                    <p className="flex items-center gap-1 text-[10px] font-medium text-[#275840]">
                      <ShieldCheck className="h-3 w-3" />
                      {me.user.neighbourhood}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E6DBCC] py-1.5 text-xs font-medium text-[#685E56] hover:bg-[#FAF6F0] hover:text-[#1C1613] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            )}
          </StickyRail>
        </aside>

        {/* Scrollable Right Workspace */}
        <main
          className={cn(
            "flex-1 min-w-0",
            isActiveChatThread
              ? "p-0 lg:min-h-screen lg:px-8 lg:py-6 lg:pb-12"
              : "min-h-screen px-4 py-5 pb-24 lg:px-8 lg:py-6 lg:pb-12"
          )}
        >
          {!pathname.startsWith("/dates/") && !pathname.startsWith("/chats/") && (
            <div className="mb-4 hidden lg:flex items-center justify-between">
              <BackButton
                fallbackHref={pathname === "/drop" ? "/" : "/drop"}
                label={pathname === "/drop" ? "Back to Home" : "Back"}
              />
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav (auto-hidden inside active 1:1 / table chat thread so composer sits cleanly above keyboard) */}
      {!isActiveChatThread && (
        <nav
          aria-label="Primary navigation"
          className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-[#E6DBCC] bg-white/95 backdrop-blur pb-safe"
        >
          <div className="grid grid-cols-5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex min-h-[54px] flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium",
                    active ? "text-[#C85A32]" : "text-[#685E56]"
                  )}
                >
                  <div className="relative">
                    <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.75} />
                    {item.badge && (
                      <span className="absolute -right-4 -top-1 rounded-full bg-[#1C1613] px-1.5 text-[9px] font-semibold text-white">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span>{item.short}</span>
                  {active && (
                    <span className="absolute top-0 h-0.5 w-10 rounded-full bg-[#C85A32]" />
                  )}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
