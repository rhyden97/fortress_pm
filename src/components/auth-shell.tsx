import type { ReactNode } from "react";
import { BackgroundPattern } from "@/components/blocks/backgrounds/background-pattern";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-background pt-[var(--safe-top)] text-foreground">
      <BackgroundPattern
        variant="topographic"
        tone="primary"
        mask="edges"
        opacity={0.14}
      />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Brand />
        <ThemeToggle />
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">{children}</div>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-5 text-center text-xs text-muted-foreground sm:px-8">
        Fortress · Local-first encryption · Supabase sync
      </footer>
    </div>
  );
}
