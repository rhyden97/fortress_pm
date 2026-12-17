import { describe, expect, it } from "vitest";
import { DEFAULT_PASSWORD_OPTIONS } from "./password";
import {
  hasSelectedGroup,
  normalizePasswordOptions,
} from "./usePasswordOptions";

describe("password generator options", () => {
  it("falls back to defaults for invalid stored values", () => {
    expect(normalizePasswordOptions(null)).toEqual(DEFAULT_PASSWORD_OPTIONS);
    expect(normalizePasswordOptions({ length: 999 })).toEqual({
      ...DEFAULT_PASSWORD_OPTIONS,
      length: 64,
    });
  });

  it("restores defaults when every character group is disabled", () => {
    expect(
      normalizePasswordOptions({
        length: 24,
        uppercase: false,
        lowercase: false,
        numbers: false,
        symbols: false,
      }),
    ).toEqual(DEFAULT_PASSWORD_OPTIONS);
  });

  it("keeps valid custom options", () => {
    const options = {
      length: 32,
      uppercase: true,
      lowercase: false,
      numbers: true,
      symbols: false,
    };
    expect(normalizePasswordOptions(options)).toEqual(options);
    expect(hasSelectedGroup(options)).toBe(true);
    expect(
      hasSelectedGroup({
        length: 20,
        uppercase: false,
        lowercase: false,
        numbers: false,
        symbols: false,
      }),
    ).toBe(false);
  });
});
