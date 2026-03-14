import { useEffect, useState } from "react";
import { KeyRound, LifeBuoy } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { pinCooldownSeconds } from "@/lib/crypto/pin";
import { PinLockScreen } from "./PinLockScreen";
import { useVault } from "./useVault";

export function UnlockVaultPage() {
  const {
    unlock,
    unlockWithPin,
    unlockWithRecovery,
    hasPin,
    pinLength,
    pinLockedUntil,
    error,
  } = useVault();
  const [masterPassword, setMasterPassword] = useState("");
  const [recoveryKey, setRecoveryKey] = useState("");
  const [pin, setPin] = useState("");
  const [mode, setMode] = useState<"pin" | "password" | "recovery">(
    hasPin ? "pin" : "password",
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [now, setNow] = useState(() => Date.now());

  const cooldownSeconds = pinLockedUntil
    ? pinCooldownSeconds({ lockedUntil: pinLockedUntil }, now)
    : 0;

  useEffect(() => {
    if (!pinLockedUntil || pinLockedUntil <= Date.now()) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [pinLockedUntil]);

  useEffect(() => {
    if (!hasPin && mode === "pin") setMode("password");
  }, [hasPin, mode]);

  const submitPin = async (value: string) => {
    setFormError("");
    setIsSubmitting(true);
    try {
      await unlockWithPin(value);
    } catch (cause) {
      setPin("");
      setFormError(
        cause instanceof Error ? cause.message : "PIN unlock failed.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const addDigit = (digit: string) => {
    if (isSubmitting || cooldownSeconds > 0 || pinLength === 0) return;
    const next = `${pin}${digit}`.slice(0, pinLength);
    setPin(next);
    if (next.length === pinLength) void submitPin(next);
  };

  useEffect(() => {
    if (mode !== "pin") return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (/^\d$/.test(event.key)) {
        event.preventDefault();
        addDigit(event.key);
      } else if (event.key === "Backspace") {
        event.preventDefault();
        setPin((current) => current.slice(0, -1));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const submitPassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError("");
    setIsSubmitting(true);
    try {
      await unlock(masterPassword);
      setMasterPassword("");
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : "The vault could not be unlocked.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitRecovery = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError("");
    setIsSubmitting(true);
    try {
      await unlockWithRecovery(recoveryKey);
      setRecoveryKey("");
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : "Recovery key failed.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (hasPin && mode === "pin") {
    return (
      <PinLockScreen
        digits={pin.length}
        pinLength={pinLength}
        error={formError}
        cooldownSeconds={cooldownSeconds}
        isBusy={isSubmitting}
        onDigit={addDigit}
        onBackspace={() => setPin((current) => current.slice(0, -1))}
        onUsePassword={() => {
          setPin("");
          setFormError("");
          setMode("password");
        }}
      />
    );
  }

  return (
    <AuthShell>
      <Card className="gap-0">
        <CardHeader className="border-b border-border pb-5">
          <CardTitle className="text-2xl">Unlock your vault</CardTitle>
          <CardDescription>
            Your master password never leaves this device. It unwraps the vault
            key stored in Supabase.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pt-5">
          {mode === "password" ? (
            <form onSubmit={submitPassword} noValidate>
              <FieldGroup>
                {formError || error ? (
                  <p role="alert" className="text-sm text-destructive">
                    {formError || error}
                  </p>
                ) : null}

                <Field>
                  <FieldLabel htmlFor="unlock-password">Master password</FieldLabel>
                  <Input
                    id="unlock-password"
                    type="password"
                    autoComplete="current-password"
                    autoFocus
                    value={masterPassword}
                    onChange={(event) => setMasterPassword(event.target.value)}
                  />
                </Field>

                <Button type="submit" className="w-full" loading={isSubmitting}>
                  <KeyRound />
                  Unlock vault
                </Button>
              </FieldGroup>
            </form>
          ) : (
            <form onSubmit={submitRecovery} noValidate>
              <FieldGroup>
                {formError || error ? (
                  <p role="alert" className="text-sm text-destructive">
                    {formError || error}
                  </p>
                ) : null}

                <Field>
                  <FieldLabel htmlFor="recovery-key">Recovery key</FieldLabel>
                  <Input
                    id="recovery-key"
                    autoComplete="off"
                    placeholder="Paste the recovery key"
                    value={recoveryKey}
                    onChange={(event) => setRecoveryKey(event.target.value)}
                  />
                </Field>

                <Button type="submit" className="w-full" loading={isSubmitting}>
                  <LifeBuoy />
                  Unlock with recovery key
                </Button>
              </FieldGroup>
            </form>
          )}

          {hasPin && mode === "password" ? (
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => {
                setFormError("");
                setMode("pin");
              }}
            >
              <KeyRound />
              Use your PIN instead
            </Button>
          ) : null}

          <Button
            variant="link"
            className="w-full text-muted-foreground"
            onClick={() => {
              setMode(mode === "recovery" ? "password" : "recovery");
              setFormError("");
            }}
          >
            {mode === "recovery"
              ? "Back to master password"
              : "Use a recovery key instead"}
          </Button>
        </CardContent>
      </Card>
    </AuthShell>
  );
}
