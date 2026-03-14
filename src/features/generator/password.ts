export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
}

export const DEFAULT_PASSWORD_OPTIONS: PasswordOptions = {
  length: 20,
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
};

const SETS = {
  uppercase: "ABCDEFGHJKLMNPQRSTUVWXYZ",
  lowercase: "abcdefghijkmnopqrstuvwxyz",
  numbers: "23456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?",
};

const randomIndex = (max: number): number => {
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const buffer = new Uint32Array(1);
  let value = 0;
  do {
    crypto.getRandomValues(buffer);
    value = buffer[0] ?? 0;
  } while (value >= limit);
  return value % max;
};

const shuffle = (characters: string[]): string[] => {
  for (let index = characters.length - 1; index > 0; index -= 1) {
    const swap = randomIndex(index + 1);
    const current = characters[index] as string;
    characters[index] = characters[swap] as string;
    characters[swap] = current;
  }
  return characters;
};

export const generatePassword = (options: PasswordOptions): string => {
  const selected = (["uppercase", "lowercase", "numbers", "symbols"] as const)
    .filter((key) => options[key])
    .map((key) => SETS[key]);

  if (selected.length === 0) {
    throw new Error("Select at least one character group.");
  }

  const length = Math.max(selected.length, Math.min(128, Math.floor(options.length)));
  const all = selected.join("");
  const characters: string[] = selected.map(
    (set) => set[randomIndex(set.length)] as string,
  );

  while (characters.length < length) {
    characters.push(all[randomIndex(all.length)] as string);
  }

  return shuffle(characters).join("");
};

export const passwordStrength = (password: string): number => {
  let score = 0;
  if (password.length >= 12) score += 1;
  if (password.length >= 20) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^a-zA-Z0-9]/.test(password)) score += 1;
  return Math.min(5, score);
};
