import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  CreditCard,
  Download,
  Ellipsis,
  KeyRound,
  LockKeyhole,
  LogOut,
  Settings,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/menu";
import { useAuth } from "@/features/auth/useAuth";
import { useVault } from "@/features/vault/useVault";
import { cn } from "@/lib/utils";

const PRIMARY_ITEMS = [
  { to: "/app/vault", label: "Vault", icon: KeyRound },
  { to: "/app/cards", label: "Cards", icon: CreditCard },
  { to: "/app/codes", label: "Codes", icon: ShieldCheck },
  { to: "/app/generator", label: "Generator", icon: Sparkles },
  { to: "/app/backups", label: "Backups", icon: Download },
];

const MOBILE_ITEMS = PRIMARY_ITEMS.filter((item) => item.to !== "/app/backups");

const AUTO_LOCK_KEY = "fortress-autolock-minutes";

function NavItem({
  to,
  label,
  icon: Icon,
}: {
  to: string;
  label: string;
  icon: typeof KeyRound;
}) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors",
          isActive
            ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
            : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
        )
      }
    >
      <Icon className="size-4" />
      {label}
    </NavLink>
  );
}

export function AppShell() {
  const { user, signOut } = useAuth();
  const { lock, status } = useVault();
  const navigate = useNavigate();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const isUnlocked = status === "unlocked";
  const initial = user?.email?.charAt(0).toUpperCase() ?? "F";
  const isMoreActive =
    location.pathname === "/app/backups" ||
    location.pathname === "/app/settings";

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const minutes = Number(localStorage.getItem(AUTO_LOCK_KEY) ?? "5");

    const reset = () => {
      if (timeout) clearTimeout(timeout);
      if (!Number.isFinite(minutes) || minutes <= 0) return;
      timeout = setTimeout(() => lock(), minutes * 60_000);
    };

    const events = ["mousedown", "keydown", "scroll", "touchstart"];
    reset();
    events.forEach((event) =>
      document.addEventListener(event, reset, true),
    );

    return () => {
      if (timeout) clearTimeout(timeout);
      events.forEach((event) =>
        document.removeEventListener(event, reset, true),
      );
    };
  }, [lock]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <div className="flex h-16 items-center px-5">
          <Brand />
        </div>

        <nav
          aria-label="Primary"
          className="flex flex-1 flex-col overflow-y-auto px-3 py-2"
        >
          <div className="flex flex-col gap-0.5">
            {PRIMARY_ITEMS.map((item) => (
              <NavItem key={item.to} {...item} />
            ))}
          </div>
        </nav>

        <div className="px-3 pb-4">
          <p
            className="flex items-center gap-1.5 px-3 pb-2 text-[11px] text-muted-foreground"
            aria-live="polite"
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                isUnlocked ? "bg-success" : "bg-warning",
              )}
            />
            {isUnlocked ? "Unlocked" : "Locked"}
          </p>

          <div className="flex items-center gap-1">
            <Menu>
              <MenuTrigger
                render={
                  <button
                    type="button"
                    aria-label="Account menu"
                    className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors outline-none hover:bg-sidebar-accent/70 focus-visible:ring-3 focus-visible:ring-sidebar-ring/40"
                  />
                }
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-xs font-semibold text-sidebar-accent-foreground">
                  {initial}
                </span>
                <span className="min-w-0 flex-1 truncate text-xs font-medium">
                  {user?.email ?? "Fortress user"}
                </span>
              </MenuTrigger>

              <MenuContent side="top" align="start" className="w-56">
                <MenuItem onClick={() => lock()}>
                  <LockKeyhole />
                  Lock vault
                </MenuItem>
                <MenuItem onClick={() => navigate("/app/settings")}>
                  <Settings />
                  Settings
                </MenuItem>
                <MenuSeparator />
                <MenuItem
                  variant="destructive"
                  onClick={() => void handleSignOut()}
                >
                  <LogOut />
                  Sign out
                </MenuItem>
              </MenuContent>
            </Menu>

            <ThemeToggle />
          </div>
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col lg:pl-60">
        <header className="sticky top-0 z-30 bg-background/85 px-4 pt-[var(--safe-top)] backdrop-blur-xl sm:px-6 lg:hidden">
          <div className="flex h-14 items-center justify-between">
            <Brand compact />

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => lock()}
                aria-label="Lock vault"
                title="Lock vault"
              >
                <LockKeyhole />
              </Button>
              <ThemeToggle />
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-7 pb-24 sm:px-6 lg:px-10 lg:py-10 lg:pb-10">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden"
      >
        <div className="grid grid-cols-5 gap-1">
          {MOBILE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    "flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[10px] transition-colors",
                    isActive
                      ? "bg-accent font-medium text-accent-foreground"
                      : "text-muted-foreground hover:bg-accent/60 hover:text-accent-foreground",
                  )
                }
              >
                <Icon className="size-4" />
                {item.label}
              </NavLink>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={moreOpen}
            className={cn(
              "flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[10px] transition-colors",
              isMoreActive
                ? "bg-accent font-medium text-accent-foreground"
                : "text-muted-foreground hover:bg-accent/60 hover:text-accent-foreground",
            )}
          >
            <Ellipsis className="size-4" />
            More
          </button>
        </div>
      </nav>

      <Dialog open={moreOpen} onOpenChange={setMoreOpen}>
        <DialogContent mobileSheet>
          <DialogHeader>
            <DialogTitle>More</DialogTitle>
          </DialogHeader>
          <nav aria-label="More" className="flex flex-col gap-1">
            <NavLink
              to="/app/backups"
              onClick={() => setMoreOpen(false)}
              className={({ isActive }) =>
                cn(
                  "flex min-h-12 items-center gap-3 rounded-xl px-3 py-3 text-sm transition-colors",
                  isActive
                    ? "bg-accent font-medium text-accent-foreground"
                    : "text-foreground hover:bg-accent/60",
                )
              }
            >
              <Download className="size-4" />
              Backups
            </NavLink>
            <NavLink
              to="/app/settings"
              onClick={() => setMoreOpen(false)}
              className={({ isActive }) =>
                cn(
                  "flex min-h-12 items-center gap-3 rounded-xl px-3 py-3 text-sm transition-colors",
                  isActive
                    ? "bg-accent font-medium text-accent-foreground"
                    : "text-foreground hover:bg-accent/60",
                )
              }
            >
              <Settings className="size-4" />
              Settings
            </NavLink>
          </nav>
        </DialogContent>
      </Dialog>
    </div>
  );
}
