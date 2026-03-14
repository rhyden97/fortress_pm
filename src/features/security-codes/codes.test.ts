import { describe, expect, it } from "vitest";
import { normalizeCodes, splitCodes } from "./codes";

describe("security codes", () => {
  it("splits one code per line", () => {
    expect(splitCodes("ABCD-EFGH\nIJKL-MNOP")).toEqual([
      "ABCD-EFGH",
      "IJKL-MNOP",
    ]);
  });

  it("splits comma-separated codes and trims blanks", () => {
    expect(splitCodes(" ABCD , EFGH ,, IJKL \n")).toEqual([
      "ABCD",
      "EFGH",
      "IJKL",
    ]);
  });

  it("keeps a single code with internal spaces intact", () => {
    expect(splitCodes("1234 5678")).toEqual(["1234 5678"]);
  });

  it("normalizes storage to one code per line", () => {
    expect(normalizeCodes("A, B\nC")).toBe("A\nB\nC");
  });
});
