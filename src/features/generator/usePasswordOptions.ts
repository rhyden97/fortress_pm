import { useCallback, useState } from "react";
import { DEFAULT_PASSWORD_OPTIONS, type PasswordOptions } from "./password";

const STORAGE_KEY = "fortress-generator-options";

export const hasSelectedGroup = (options: PasswordOptions): boolean =>
  options.uppercase || options.lowercase || options.numbers || options.symbols;

const clampLength = (value: unknown): number => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_PASSWORD_OPTIONS.length;
  }
  return Math.min(64, Math.max(12, Math.floor(value)));
};

export const normalizePasswordOptions = (value: unknown): PasswordOptions => {
  const candidate =
    value && typeof value === "object"
      ? (value as Partial<PasswordOptions>)
      : {};
  const options: PasswordOptions = {
    length: clampLength(candidate.length),
    uppercase:
      typeof candidate.uppercase === "boolean"
        ? candidate.uppercase
        : DEFAULT_PASSWORD_OPTIONS.uppercase,
    lowercase:
      typeof candidate.lowercase === "boolean"
        ? candidate.lowercase
        : DEFAULT_PASSWORD_OPTIONS.lowercase,
    numbers:
      typeof candidate.numbers === "boolean"
        ? candidate.numbers
        : DEFAULT_PASSWORD_OPTIONS.numbers,
    symbols:
      typeof candidate.symbols === "boolean"
        ? candidate.symbols
        : DEFAULT_PASSWORD_OPTIONS.symbols,
  };
  return hasSelectedGroup(options) ? options : { ...DEFAULT_PASSWORD_OPTIONS };
};

export const loadPasswordOptions = (): PasswordOptions => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PASSWORD_OPTIONS };
    return normalizePasswordOptions(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PASSWORD_OPTIONS };
  }
};

const storePasswordOptions = (options: PasswordOptions): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(options));
  } catch {
    // Storage can be unavailable; the options still apply to this session.
  }
};

export function usePasswordOptions() {
  const [options, setOptionsState] = useState<PasswordOptions>(
    loadPasswordOptions,
  );

  const setOptions = useCallback((next: PasswordOptions) => {
    const clean: PasswordOptions = {
      ...next,
      length: clampLength(next.length),
    };
    setOptionsState(clean);
    storePasswordOptions(clean);
  }, []);

  return [options, setOptions] as const;
}
