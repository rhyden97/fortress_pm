import { describe, expect, it } from "vitest";
import {
  digitsOnly,
  formatCardNumber,
  formatExpiry,
  isValidCardNumber,
  isValidExpiry,
  last4,
  maskedCardNumber,
} from "./cards";

describe("credit cards", () => {
  it("validates card numbers with the Luhn checksum", () => {
    expect(isValidCardNumber("4242 4242 4242 4242")).toBe(true);
    expect(isValidCardNumber("378282246310005")).toBe(true);
    expect(isValidCardNumber("4242 4242 4242 4241")).toBe(false);
    expect(isValidCardNumber("1234")).toBe(false);
  });

  it("keeps only digits and masks all but the last four", () => {
    expect(digitsOnly("4242-4242 4242 4242")).toBe("4242424242424242");
    expect(last4("4242 4242 4242 4242")).toBe("4242");
    expect(maskedCardNumber("4242 4242 4242 4242")).toBe(
      "•••• •••• •••• 4242",
    );
  });

  it("formats card numbers in groups of four and Amex groups", () => {
    expect(formatCardNumber("4242424242424242")).toBe("4242 4242 4242 4242");
    expect(formatCardNumber("378282246310005")).toBe("3782 822463 10005");
    expect(formatCardNumber("42424242424242429999")).toHaveLength(23);
  });

  it("formats and validates expiry dates", () => {
    expect(formatExpiry("1229")).toBe("12/29");
    expect(formatExpiry("1")).toBe("1");
    expect(isValidExpiry("12/99")).toBe(true);
    expect(isValidExpiry(" 05/30 ")).toBe(true);
    expect(isValidExpiry("13/30")).toBe(false);
    expect(isValidExpiry("1/30")).toBe(false);
    expect(isValidExpiry("01/20")).toBe(false);
  });
});
