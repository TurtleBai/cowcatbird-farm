export const ANIMALS = ["cow", "cat", "bird", "dog", "bunny", "frog", "penguin", "fox"] as const;
export type Animal = (typeof ANIMALS)[number];

const PICKED_KEY = "cowcatbird:animals";
/** A file only your own build has, so a group can agree on who is what. See the readme. */
const CREW_FILE = "/farm/crew.json";

const isAnimal = (value: unknown): value is Animal => ANIMALS.includes(value as Animal);

function onlyAnimals(value: unknown): Record<string, Animal> {
  if (typeof value !== "object" || value === null) return {};
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, Animal] => isAnimal(entry[1])),
  );
}

/** What was picked on this computer, by environment. */
export function readPicked(): Record<string, Animal> {
  try {
    return onlyAnimals(JSON.parse(localStorage.getItem(PICKED_KEY) ?? "{}"));
  } catch {
    return {};
  }
}

export function pickAnimal(environmentId: string, animal: Animal) {
  localStorage.setItem(PICKED_KEY, JSON.stringify({ ...readPicked(), [environmentId]: animal }));
}

export const crewName = (label: string) => label.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export interface Crew {
  /** By `crewName` of the computer. */
  readonly animals: Readonly<Record<string, Animal>>;
  /** Who lives where, so a home stands ready before its computer connects. */
  readonly homes: Readonly<Partial<Record<Animal, ReadonlyArray<string>>>>;
}

let crew: Promise<Crew> | null = null;

/** Computers that already have an animal. */
export function loadCrew(): Promise<Crew> {
  crew ??= fetch(CREW_FILE)
    .then((response) => (response.ok ? response.json() : {}))
    .then((file: unknown) => {
      const entries = Object.entries(onlyAnimals(file));
      const homes: Partial<Record<Animal, string[]>> = {};
      for (const [name, animal] of entries) (homes[animal] ??= []).push(name);
      return {
        animals: Object.fromEntries(entries.map(([name, animal]) => [crewName(name), animal])),
        homes,
      };
    })
    // Without the file the app's own page comes back instead, which is no JSON.
    .catch(() => ({ animals: {}, homes: {} }));
  return crew;
}
