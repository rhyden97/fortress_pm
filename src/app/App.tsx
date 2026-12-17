import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Toaster } from "@/components/ui/toast";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { BackupsPage } from "@/features/backup/BackupsPage";
import { LoginPage } from "@/features/auth/LoginPage";
import { RegisterPage } from "@/features/auth/RegisterPage";
import { useAuth } from "@/features/auth/useAuth";
import { CredentialsPage } from "@/features/credentials/CredentialsPage";
import { CreditCardsPage } from "@/features/credit-cards/CreditCardsPage";
import { GeneratorPage } from "@/features/generator/GeneratorPage";
import { SecurityCodesPage } from "@/features/security-codes/SecurityCodesPage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { SetupVaultPage } from "@/features/vault/SetupVaultPage";
import { UnlockVaultPage } from "@/features/vault/UnlockVaultPage";
import { VaultProvider } from "@/features/vault/VaultProvider";
import { useVault } from "@/features/vault/useVault";

function FullPageSpinner({ label }: { label: string }) {
  return (
    <div className="flex min-h-dvh items-center justify-center gap-2 bg-background pt-[var(--safe-top)] text-sm text-muted-foreground">
      <Spinner />
      {label}
    </div>
  );
}

function GuestOnly() {
  const { session, isLoading } = useAuth();
  if (isLoading) return <FullPageSpinner label="Checking session…" />;
  if (session) return <Navigate to="/app" replace />;
  return <Outlet />;
}

function RequireAuth() {
  const { session, isLoading } = useAuth();
  if (isLoading) return <FullPageSpinner label="Checking session…" />;
  if (!session) return <Navigate to="/login" replace />;
  return <Outlet />;
}

function VaultGate() {
  const { status, error, refreshVault, lock } = useVault();

  if (status === "loading") return <FullPageSpinner label="Opening vault…" />;
  if (status === "signedOut") return <Navigate to="/login" replace />;
  if (status === "noVault" || status === "setup") return <SetupVaultPage />;
  if (status === "locked") return <UnlockVaultPage />;

  if (status === "error") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-6 pt-[calc(1.5rem+var(--safe-top))]">
        <div className="w-full max-w-md space-y-4 rounded-xl border border-destructive/30 bg-card p-6 text-center shadow-sm">
          <h1 className="font-display text-xl font-semibold">
            The vault could not be opened
          </h1>
          <p className="text-sm text-muted-foreground">
            {error ?? "Unknown vault error."}
          </p>
          <div className="flex justify-center gap-2">
            <Button onClick={() => void refreshVault()}>Retry</Button>
            <Button variant="outline" onClick={() => lock()}>
              Lock
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <Outlet />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route path="/app" element={<VaultGate />}>
          <Route element={<AppShell />}>
            <Route index element={<Navigate to="vault" replace />} />
            <Route path="vault" element={<CredentialsPage />} />
            <Route path="cards" element={<CreditCardsPage />} />
            <Route path="codes" element={<SecurityCodesPage />} />
            <Route path="generator" element={<GeneratorPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="backups" element={<BackupsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/app" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <VaultProvider>
          <Toaster>
            <AppRoutes />
          </Toaster>
        </VaultProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
