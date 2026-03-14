import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
} from "lucide-react";
import {
  DEFAULT_PASSWORD_OPTIONS,
  generatePassword,
} from "@/features/generator/password";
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
import { toast } from "@/components/ui/toast";
import { useVault } from "./useVault";

const makeSuggestion = () =>
  generatePassword({ ...DEFAULT_PASSWORD_OPTIONS, length: 20 });

export function SetupVaultPage() {
  const { setupVault, completeSetup } = useVault();
  const navigate = useNavigate();
  const [masterPassword, setMasterPassword] = useState(makeSuggestion);
  const [confirmPassword, setConfirmPassword] = useState(masterPassword);
  const [showPassword, setShowPassword] = useState(true);
  const [recoveryKey, setRecoveryKey] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const regenerateSuggestion = () => {
    const next = makeSuggestion();
    setMasterPassword(next);
    setConfirmPassword(next);
    setShowPassword(true);
    setError("");
    toast.success("New master password generated");
  };

  const copyMasterPassword = async () => {
    try {
      await navigator.clipboard.writeText(masterPassword);
      toast.success("Master password copied", {
        description: "Save it now. Fortress cannot recover it.",
      });
    } catch {
      toast.error("Clipboard access was blocked by the browser.");
    }
  };

  const updateMasterPassword = (value: string) => {
    const wasSynced = confirmPassword === masterPassword;
    setMasterPassword(value);
    if (wasSynced) setConfirmPassword(value);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    if (masterPassword.length < 12) {
      setError("Use at least 12 characters for the master password.");
      return;
    }
    if (masterPassword !== confirmPassword) {
      setError("The master passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const key = await setupVault(masterPassword);
      setRecoveryKey(key);
      setMasterPassword("");
      setConfirmPassword("");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "The vault could not be created.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyRecovery = async () => {
    if (!recoveryKey) return;
    await navigator.clipboard.writeText(recoveryKey);
    setCopied(true);
    toast.success("Recovery key copied");
  };

  const downloadRecovery = () => {
    if (!recoveryKey) return;
    const blob = new Blob(
      [
        "Fortress v3 recovery key\n",
        "Keep this file offline. Anyone with this key can unwrap your vault.\n\n",
        recoveryKey,
        "\n",
      ],
      { type: "text/plain" },
    );
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "fortress-recovery-key.txt";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  if (recoveryKey) {
    return (
      <AuthShell>
        <Card className="gap-0">
          <CardHeader className="border-b border-border pb-5">
            <CardTitle className="text-2xl">Save your recovery key</CardTitle>
            <CardDescription>
              This is the only time Fortress shows it. It is not stored in
              Supabase and cannot be recovered later.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 pt-5">
            <div className="flex items-center justify-center rounded-xl border border-border bg-muted/50 p-5">
              <code className="break-all text-center font-mono text-sm text-foreground">
                {recoveryKey}
              </code>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" className="flex-1" onClick={() => void copyRecovery()}>
                {copied ? <Check /> : <Copy />}
                {copied ? "Copied" : "Copy key"}
              </Button>
              <Button variant="outline" className="flex-1" onClick={downloadRecovery}>
                <Download />
                Download .txt
              </Button>
            </div>

            <div className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm text-warning">
              Do not email this key. Store it in a password manager you already
              control, or print it and keep it offline.
            </div>

            <Button
              className="w-full"
              onClick={() => {
                completeSetup();
                navigate("/app/vault", { replace: true });
              }}
            >
              I saved the recovery key
            </Button>
          </CardContent>
        </Card>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <Card className="gap-0">
        <CardHeader className="border-b border-border pb-5">
          <CardTitle className="text-2xl">Create your vault key</CardTitle>
          <CardDescription>
            Your master password never leaves this device. It derives the key
            that wraps a random vault key stored in Supabase.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          <form onSubmit={submit} noValidate>
            <FieldGroup>
              {error ? (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              ) : null}

              <div className="rounded-xl border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
                We generated one for you. Keep it or write your own, but save it
                now: Fortress cannot recover it later.
              </div>

              <Field>
                <div className="flex items-baseline justify-between gap-2">
                  <FieldLabel htmlFor="master-password">
                    Master password
                  </FieldLabel>
                  <span className="text-xs text-muted-foreground">
                    {confirmPassword === masterPassword
                      ? "Generated · editable"
                      : "Custom"}
                  </span>
                </div>
                <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
                  <Input
                    id="master-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="At least 12 characters"
                    className="font-mono"
                    value={masterPassword}
                    onChange={(event) =>
                      updateMasterPassword(event.target.value)
                    }
                  />
                  <div className="flex gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={
                        showPassword
                          ? "Hide master password"
                          : "Show master password"
                      }
                    >
                      {showPassword ? <EyeOff /> : <Eye />}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => void copyMasterPassword()}
                      aria-label="Copy master password"
                    >
                      <Copy />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={regenerateSuggestion}
                      aria-label="Generate another master password"
                      title="Generate another"
                    >
                      <RefreshCw />
                    </Button>
                  </div>
                </div>
              </Field>

              <Field>
                <FieldLabel htmlFor="confirm-password">
                  Confirm master password
                </FieldLabel>
                <Input
                  id="confirm-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  className="font-mono"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
              </Field>

              <Button type="submit" className="w-full" loading={isSubmitting}>
                <KeyRound />
                Create encrypted vault
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </AuthShell>
  );
}
