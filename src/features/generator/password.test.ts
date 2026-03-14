import { describe, expect, it } from "vitest";
import {
  DEFAULT_PASSWORD_OPTIONS,
  generatePassword,
  passwordStrength,
} from "./password";

describe("password generator", () => {
  it("honors length and character groups", () => {
    const value = generatePassword({ ...DEFAULT_PASSWORD_OPTIONS, length: 24 });

    expect(value).toHaveLength(24);
    expect(value).toMatch(/[A-Z]/);
    expect(value).toMatch(/[a-z]/);
    expect(value).toMatch(/\d/);
    expect(value).toMatch(/[^a-zA-Z0-9]/);
  });

  it("rejects an empty character selection", () => {
    expect(() =>
      generatePassword({
        length: 20,
        uppercase: false,
        lowercase: false,
        numbers: false,
        symbols: false,
      }),
    ).toThrow(/character group/);
  });

  it("scores a long mixed password higher than a short one", () => {
    expect(passwordStrength("abc")).toBeLessThan(
      passwordStrength("V7!mQ2#pL9@xR4$k"),
    );
  });
});
