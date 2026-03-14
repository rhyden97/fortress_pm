import { useState } from "react";
import { Copy, RefreshCw, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import {
  DEFAULT_PASSWORD_OPTIONS,
  generatePassword,
  passwordStrength,
  type PasswordOptions,
} from "./password";

const OPTION_LABELS: Array<{
  key: keyof Omit<PasswordOptions, "length">;
  label: string;
}> = [
  { key: "uppercase", label: "Uppercase" },
  { key: "lowercase", label: "Lowercase" },
  { key: "numbers", label: "Numbers" },
  { key: "symbols", label: "Symbols" },
];

export function GeneratorPage() {
  const [options, setOptions] = useState<PasswordOptions>(DEFAULT_PASSWORD_OPTIONS);
  const [password, setPassword] = useState(() =>
    generatePassword(DEFAULT_PASSWORD_OPTIONS),
  );

  const regenerate = () => setPassword(generatePassword(options));

  const toggle = (key: keyof Omit<PasswordOptions, "length">, value: boolean) => {
    setOptions((current) => ({ ...current, [key]: value }));
  };

  const strength = passwordStrength(password);
  const strengthLabel = ["Very weak", "Weak", "Fair", "Good", "Strong", "Excellent"][strength];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password);
      toast.success("Password copied");
    } catch {
      toast.error("Clipboard access was blocked by the browser.");
    }
  };

  return (
    <div className="w-full max-w-2xl space-y-7">
      <PageHeader
        title="Generator"
        meta="Random passwords from the browser's cryptographic source"
      />

      <Card>
        <CardContent className="space-y-4 pt-[var(--space-card)]">
          <div className="flex items-center gap-2">
            <Input
              readOnly
              value={password}
              aria-label="Generated password"
              className="h-14 font-mono text-lg tracking-wide"
            />
            <Button variant="outline" size="icon" onClick={regenerate} aria-label="Regenerate">
              <RefreshCw />
            </Button>
            <Button variant="outline" size="icon" onClick={() => void copy()} aria-label="Copy password">
              <Copy />
            </Button>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Strength</span>
              <span className="font-medium">{strengthLabel}</span>
            </div>
            <div className="mt-2 grid grid-cols-5 gap-1">
              {Array.from({ length: 5 }, (_, index) => (
                <span
                  key={index}
                  className={cn(
                    "h-1.5 rounded-full",
                    index < strength
                      ? strength >= 4
                        ? "bg-success"
                        : strength >= 3
                          ? "bg-warning"
                          : "bg-destructive"
                      : "bg-muted",
                  )}
                />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Options</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <label className="block space-y-2">
            <span className="flex items-center justify-between text-sm">
              <span>Length</span>
              <span className="font-mono text-muted-foreground">{options.length}</span>
            </span>
            <input
              type="range"
              min={12}
              max={64}
              value={options.length}
              onChange={(event) =>
                setOptions((current) => ({
                  ...current,
                  length: Number(event.target.value),
                }))
              }
              className="w-full accent-[var(--primary)]"
            />
          </label>

          <div className="divide-y divide-border">
            {OPTION_LABELS.map(({ key, label }) => (
              <div key={key} className="flex items-center justify-between py-3">
                <span className="text-sm">{label}</span>
                <Switch
                  checked={options[key]}
                  onCheckedChange={(value) => toggle(key, value)}
                />
              </div>
            ))}
          </div>

          <Button className="w-full" onClick={regenerate}>
            <Sparkles />
            Generate with these options
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
