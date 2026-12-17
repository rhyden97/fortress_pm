import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import type { PasswordOptions } from "./password";
import { hasSelectedGroup } from "./usePasswordOptions";

const OPTION_LABELS: Array<{
  key: keyof Omit<PasswordOptions, "length">;
  label: string;
}> = [
  { key: "uppercase", label: "Uppercase" },
  { key: "lowercase", label: "Lowercase" },
  { key: "numbers", label: "Numbers" },
  { key: "symbols", label: "Symbols" },
];

export function PasswordGeneratorOptions({
  idPrefix,
  options,
  onChange,
  onGenerate,
}: {
  idPrefix: string;
  options: PasswordOptions;
  onChange: (next: PasswordOptions) => void;
  onGenerate: () => void;
}) {
  const update = (patch: Partial<PasswordOptions>) => {
    const next: PasswordOptions = { ...options, ...patch };
    if (!hasSelectedGroup(next)) return;
    onChange(next);
  };

  const toggle = (
    key: keyof Omit<PasswordOptions, "length">,
    value: boolean,
  ) => {
    const next: PasswordOptions = { ...options, [key]: value };
    if (!hasSelectedGroup(next)) return;
    onChange(next);
  };

  return (
    <div className="space-y-5">
      <label className="block space-y-2" htmlFor={`${idPrefix}-length`}>
        <span className="flex items-center justify-between text-sm">
          <span>Length</span>
          <span className="font-mono text-muted-foreground tabular-nums">
            {options.length}
          </span>
        </span>
        <input
          id={`${idPrefix}-length`}
          type="range"
          min={12}
          max={64}
          value={options.length}
          onChange={(event) => update({ length: Number(event.target.value) })}
          className="w-full accent-[var(--primary)]"
        />
      </label>

      <div className="divide-y divide-border">
        {OPTION_LABELS.map(({ key, label }) => (
          <div key={key} className="flex items-center justify-between py-3">
            <label htmlFor={`${idPrefix}-${key}`} className="text-sm">
              {label}
            </label>
            <Switch
              id={`${idPrefix}-${key}`}
              checked={options[key]}
              onCheckedChange={(value) => toggle(key, value)}
            />
          </div>
        ))}
      </div>

      <Button className="w-full" onClick={onGenerate}>
        <Sparkles />
        Generate password
      </Button>
    </div>
  );
}
