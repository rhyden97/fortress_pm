import { Delete, LockKeyhole } from "lucide-react";
import { BackgroundPattern } from "@/components/blocks/backgrounds/background-pattern";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "delete"];

export function PinLockScreen({
  digits,
  pinLength,
  error,
  cooldownSeconds,
  isBusy,
  onDigit,
  onBackspace,
  onUsePassword,
}: {
  digits: number;
  pinLength: number;
  error: string;
  cooldownSeconds: number;
  isBusy: boolean;
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onUsePassword: () => void;
}) {
  const isLocked = cooldownSeconds > 0;

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-background pt-[var(--safe-top)] text-foreground">
      <BackgroundPattern
        variant="topographic"
        tone="primary"
        mask="edges"
        opacity={0.14}
      />

      <header className="relative z-10 flex h-16 items-center justify-between px-5 sm:px-8">
        <Brand />
        <ThemeToggle />
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-10">
        <div className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <LockKeyhole className="size-6" />
        </div>

        <h1 className="mt-5 text-2xl font-semibold tracking-[-0.03em]">
          Enter your PIN
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Unlock Fortress on this device
        </p>

        <div
          className="mt-8 flex gap-3"
          role="status"
          aria-label={`${digits} of ${pinLength} digits entered`}
        >
          {Array.from({ length: pinLength }).map((_, index) => (
            <span
              key={index}
              className={cn(
                "size-3 rounded-full transition-transform motion-safe:duration-150",
                index < digits
                  ? "scale-110 bg-foreground"
                  : "bg-border",
              )}
            />
          ))}
        </div>

        <p
          role="alert"
          aria-live="polite"
          className="mt-4 flex h-5 items-center text-sm text-destructive"
        >
          {isLocked
            ? `Too many attempts. Try again in ${cooldownSeconds}s.`
            : error}
        </p>

        <div className="mt-10 grid w-full max-w-xs grid-cols-3 gap-3">
          {KEYS.map((key) => {
            if (key === "") {
              return <span key="blank" aria-hidden="true" />;
            }

            if (key === "delete") {
              return (
                <Button
                  key={key}
                  type="button"
                  variant="ghost"
                  className="mx-auto size-16 rounded-full text-muted-foreground sm:size-[4.25rem]"
                  onClick={onBackspace}
                  disabled={isBusy || digits === 0}
                  aria-label="Delete last digit"
                >
                  <Delete className="size-5" />
                </Button>
              );
            }

            return (
              <Button
                key={key}
                type="button"
                variant="secondary"
                className="mx-auto size-16 rounded-full text-xl font-medium sm:size-[4.25rem]"
                onClick={() => onDigit(key)}
                disabled={isBusy || isLocked || digits >= pinLength}
                aria-label={`Digit ${key}`}
              >
                {key}
              </Button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onUsePassword}
          className="mt-8 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
        >
          Use master password instead
        </button>
      </main>
    </div>
  );
}
