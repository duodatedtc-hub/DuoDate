import { MOCK_COUPLES } from "@/data/mockData";

function normalize(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

const CURATED_TAKEN: string[] = [
  "The Avengers",
  "The Powerpuff Girls",
  "So Solid Crew",
  "Mr & Mrs Smith",
  "The Jetsons",
  "Kimye",
  "OutKast",
  "Gilmore Girls",
  "Mary Mary",
  "Wham",
  "The Brixton Two",
  "Clapham Crew",
  "The Power Couple",
  "Date Night Duo",
  "South London Lovers",
];

function buildTakenSet(): Set<string> {
  const taken = new Set<string>();
  for (const name of CURATED_TAKEN) taken.add(normalize(name));
  for (const couple of MOCK_COUPLES) {
    taken.add(normalize(`${couple.names[0]} & ${couple.names[1]}`));
    taken.add(normalize(`${couple.names[0]} and ${couple.names[1]}`));
  }
  return taken;
}

const TAKEN_ACCOUNT_NAMES = buildTakenSet();

export function isAccountNameTaken(name: string, exclude?: string): boolean {
  const normalized = normalize(name);
  if (!normalized) return false;
  if (exclude && normalize(exclude) === normalized) return false;
  return TAKEN_ACCOUNT_NAMES.has(normalized);
}

export function suggestAccountName(name: string, exclude?: string): string {
  const base = name.trim().replace(/\s+/g, " ");
  if (!base) return base;

  const isTaken = (candidate: string) => {
    const normalized = normalize(candidate);
    if (exclude && normalize(exclude) === normalized) return false;
    return TAKEN_ACCOUNT_NAMES.has(normalized);
  };

  const candidates: string[] = [];
  if (!/^the\b/i.test(base)) candidates.push(`The ${base}`);
  candidates.push(`${base} Crew`, `${base} Squad`, `Team ${base}`, `${base} & Co`);
  for (let i = 2; i <= 99; i++) candidates.push(`${base} ${i}`);

  for (const candidate of candidates) {
    if (!isTaken(candidate)) return candidate;
  }
  let suffix = 100;
  while (isTaken(`${base} ${suffix}`)) suffix++;
  return `${base} ${suffix}`;
}
