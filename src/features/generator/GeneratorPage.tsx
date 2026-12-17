import { useState } from "react";
import { Copy, KeyRound } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { CredentialDialog } from "@/features/credentials/CredentialDialog";
import { useCredentials } from "@/features/credentials/useCredentials";
import { PasswordGeneratorOptions } from "./PasswordGeneratorOptions";
import { generatePassword, passwordStrength } from "./password";
import { loadPasswordOptions, usePasswordOptions } from "./usePasswordOptions";

export function GeneratorPage() {
  const [options, setOptions] = usePasswordOptions();
  const [password, setPassword] = useState(() =>
    generatePassword(loadPasswordOptions()),
  );
  const [saveOpen, setSaveOpen] = useState(false);
  const { save } = useCredentials();

  const generate = () => setPassword(generatePassword(options));

  const strength = passwordStrength(password);
  const strengthLabel = [
    "Very weak",
    "Weak",
    "Fair",
    "Good",
    "Strong",
    "Excellent",
  ][strength];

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
              className="h-14 min-w-0 flex-1 font-mono text-base tracking-wide sm:text-lg"
            />
            <Button
              variant="outline"
              size="icon"
              onClick={() => void copy()}
              aria-label="Copy password"
              title="Copy password"
            >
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

          <Button
            variant="outline"
            className="w-full"
            onClick={() => setSaveOpen(true)}
          >
            <KeyRound />
            Save to vault
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Options</CardTitle>
        </CardHeader>
        <CardContent>
          <PasswordGeneratorOptions
            idPrefix="generator"
            options={options}
            onChange={setOptions}
            onGenerate={generate}
          />
        </CardContent>
      </Card>

      <CredentialDialog
        open={saveOpen}
        onOpenChange={setSaveOpen}
        credential={null}
        initialPassword={password}
        onSave={async (payload) => {
          await save(payload);
          toast.success("Credential saved");
        }}
      />
    </div>
  );
}
