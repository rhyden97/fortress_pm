export const splitCodes = (value: string): string[] =>
  value
    .split(/\r?\n|,/)
    .map((code) => code.trim())
    .filter(Boolean);

export const normalizeCodes = (value: string): string =>
  splitCodes(value).join("\n");
