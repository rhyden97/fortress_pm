import { useState } from "react";
import { Download, KeyRound, LogOut, Smartphone } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { useAuth } from "@/features/auth/useAuth";
import { useVault } from "@/features/vault/useVault";
import { isValidPin, PIN_MAX_LENGTH, PIN_MIN_LENGTH } from "@/lib/crypto/pin";
import { useInstallPrompt } from "./useInstallPrompt";

const AUTO_LOCK_KEY = "fortress-autolock-minutes";

export function SettingsPage() {
  const { user, signOut } = useAuth();
  const {
    hasPin,
    changeMasterPassword,
    enablePin,
    disablePin,
  } = useVault();
  const [nextPassword, setNextPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isChanging, setIsChanging] = useState(false);
  const [pinDialogOpen, setPinDialogOpen] = useState(false);
  const [pinValue, setPinValue] = useState("");
  const [pinConfirm, setPinConfirm] = useState("");
  const [isSavingPin, setIsSavingPin] = useState(false);
  const [autoLock, setAutoLock] = useState(
    () => localStorage.getItem(AUTO_LOCK_KEY) ?? "5",
  );
  const { canInstall, installed, install } = useInstallPrompt();

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (nextPassword.length < 12) {
      toast.error("Use at least 12 characters.");
      return;
    }
    if (nextPassword !== confirmPassword) {
      toast.error("The master passwords do not match.");
      return;
    }
    setIsChanging(true);
    try {
      await changeMasterPassword(nextPassword);
      setNextPassword("");
      setConfirmPassword("");
      toast.success("Master password changed", {
        description: "The vault key was re-wrapped; your entries are unchanged.",
      });
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "The password was not changed.",
      );
    } finally {
      setIsChanging(false);
    }
  };

  const openPinDialog = () => {
    setPinValue("");
    setPinConfirm("");
    setPinDialogOpen(true);
  };

  const savePin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isValidPin(pinValue)) {
      toast.error(`Use between ${PIN_MIN_LENGTH} and ${PIN_MAX_LENGTH} digits.`);
      return;
    }
    if (pinValue !== pinConfirm) {
      toast.error("The PINs do not match.");
      return;
    }

    setIsSavingPin(true);
    try {
      await enablePin(pinValue);
      setPinDialogOpen(false);
      setPinValue("");
      setPinConfirm("");
      toast.success(hasPin ? "PIN updated" : "PIN enabled", {
        description: "Your master password still unlocks the vault.",
      });
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "The PIN was not saved.",
      );
    } finally {
      setIsSavingPin(false);
    }
  };

  const removePin = () => {
    disablePin();
    toast.success("PIN removed from this device");
  };

  const handleInstall = async () => {
    const accepted = await install();
    if (accepted) toast.success("Fortress installed");
  };

  const updateAutoLock = (value: string) => {
    setAutoLock(value);
    localStorage.setItem(AUTO_LOCK_KEY, value);
  };

  const updatePinValue = (value: string, setter: (next: string) => void) => {
    setter(value.replace(/\D/g, "").slice(0, PIN_MAX_LENGTH));
  };

  return (
    <div className="w-full max-w-3xl space-y-7">
      <PageHeader
        title="Settings"
        meta="Account, unlock methods and local vault behavior"
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Account</CardTitle>
          <CardDescription>This is the Supabase login, separate from the master password.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium">{user?.email}</p>
            <p className="text-xs text-muted-foreground">
              Vault key wrapped and stored in Supabase
            </p>
          </div>
          <Button variant="outline" onClick={() => void signOut()}>
            <LogOut />
            Sign out
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">App</CardTitle>
          <CardDescription>
            Install Fortress on this device for a full-screen, app-like launch.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium">Install on this device</p>
            <p className="text-xs text-muted-foreground">
              {installed
                ? "Fortress is already installed. Open it from your home screen."
                : canInstall
                  ? "Adds an icon to your home screen and opens without browser chrome."
                  : "Use the browser menu: Install app, or Add to Home screen."}
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => void handleInstall()}
            disabled={!canInstall}
          >
            <Download />
            {installed ? "Installed" : "Install"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Unlock methods</CardTitle>
          <CardDescription>
            The master password is always the fallback.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Smartphone className="mt-0.5 size-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Quick unlock PIN</p>
                <p className="text-xs text-muted-foreground">
                  {hasPin
                    ? `A ${PIN_MIN_LENGTH}–${PIN_MAX_LENGTH} digit PIN unlocks this vault on this device.`
                    : `Unlock this device with a ${PIN_MIN_LENGTH}–${PIN_MAX_LENGTH} digit PIN instead of the master password.`}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 pl-7 sm:pl-0">
              {hasPin ? (
                <>
                  <Button variant="outline" size="sm" onClick={openPinDialog}>
                    Change
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={removePin}
                  >
                    Remove
                  </Button>
                </>
              ) : (
                <Button variant="outline" size="sm" onClick={openPinDialog}>
                  Set up
                </Button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
            <div>
              <p className="text-sm font-medium">Auto-lock</p>
              <p className="text-xs text-muted-foreground">
                Locks the vault after inactivity on this device.
              </p>
            </div>
            <select
              value={autoLock}
              onChange={(event) => updateAutoLock(event.target.value)}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="1">1 minute</option>
              <option value="5">5 minutes</option>
              <option value="15">15 minutes</option>
              <option value="never">Never</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Change master password</CardTitle>
          <CardDescription>
            Re-wraps the vault key. Existing credentials do not need to be
            re-encrypted.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={changePassword} className="space-y-4" noValidate>
            <Input
              type="password"
              autoComplete="new-password"
              placeholder="New master password"
              value={nextPassword}
              onChange={(event) => setNextPassword(event.target.value)}
            />
            <Input
              type="password"
              autoComplete="new-password"
              placeholder="Confirm new master password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
            <Button type="submit" loading={isChanging}>
              <KeyRound />
              Change master password
            </Button>
          </form>
        </CardContent>
      </Card>

      <Dialog open={pinDialogOpen} onOpenChange={setPinDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {hasPin ? "Change your PIN" : "Set a quick unlock PIN"}
            </DialogTitle>
            <DialogDescription>
              {PIN_MIN_LENGTH} to {PIN_MAX_LENGTH} digits, stored only in this
              browser. Your master password still unlocks the vault.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={savePin} noValidate>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="pin-new">New PIN</FieldLabel>
                <Input
                  id="pin-new"
                  type="password"
                  inputMode="numeric"
                  autoComplete="new-password"
                  autoFocus
                  maxLength={PIN_MAX_LENGTH}
                  value={pinValue}
                  onChange={(event) =>
                    updatePinValue(event.target.value, setPinValue)
                  }
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="pin-confirm">Confirm PIN</FieldLabel>
                <Input
                  id="pin-confirm"
                  type="password"
                  inputMode="numeric"
                  autoComplete="new-password"
                  maxLength={PIN_MAX_LENGTH}
                  value={pinConfirm}
                  onChange={(event) =>
                    updatePinValue(event.target.value, setPinConfirm)
                  }
                />
              </Field>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPinDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" loading={isSavingPin}>
                  Save PIN
                </Button>
              </DialogFooter>
            </FieldGroup>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
