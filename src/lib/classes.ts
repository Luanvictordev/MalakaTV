export type ClassGroup = {
  label: string;
  ascendancies: string[];
};

export const POE1_CLASSES: ClassGroup[] = [
  { label: "Witch", ascendancies: ["Elementalist", "Necromancer", "Occultist"] },
  { label: "Shadow", ascendancies: ["Assassin", "Saboteur", "Trickster"] },
  { label: "Ranger", ascendancies: ["Deadeye", "Pathfinder", "Warden"] },
  { label: "Duelist", ascendancies: ["Champion", "Gladiator", "Slayer"] },
  { label: "Marauder", ascendancies: ["Berserker", "Chieftain", "Juggernaut"] },
  { label: "Templar", ascendancies: ["Guardian", "Hierophant", "Inquisitor"] },
  { label: "Scion", ascendancies: ["Ascendant"] },
];

export const POE2_CLASSES: ClassGroup[] = [
  { label: "Warrior", ascendancies: ["Titan", "Warbringer", "Smith of Kitava"] },
  { label: "Ranger", ascendancies: ["Deadeye", "Pathfinder"] },
  { label: "Huntress", ascendancies: ["Amazon", "Spirit Walker", "Ritualist"] },
  { label: "Witch", ascendancies: ["Infernalist", "Blood Mage", "Lich", "Abyssal Lich"] },
  { label: "Sorceress", ascendancies: ["Stormweaver", "Chronomancer", "Disciple of Varashta"] },
  { label: "Mercenary", ascendancies: ["Tactician", "Witchhunter", "Gemling Legionnaire"] },
  { label: "Druid", ascendancies: ["Oracle", "Shaman"] },
  { label: "Monk", ascendancies: ["Martial Artist", "Invoker", "Acolyte of Chayula"] },
  { label: "Duelist", ascendancies: ["Knight", "Master-at-Arms"] },
  { label: "Shadow", ascendancies: ["Assassin", "Infiltrator"] },
];

export const GAME_CLASSES: Record<string, ClassGroup[]> = {
  poe1: POE1_CLASSES,
  poe2: POE2_CLASSES,
};

const POE1_PORTRAITS = new Set([
  "assassin",
  "berserker",
  "champion",
  "chieftain",
  "deadeye",
  "elementalist",
  "gladiator",
  "guardian",
  "hierophant",
  "inquisitor",
  "juggernaut",
  "necromancer",
  "occultist",
  "pathfinder",
  "saboteur",
  "slayer",
  "trickster",
  "warden",
  "ascendant",
]);

const POE2_PORTRAITS = new Set([
  "abyssal-lich",
  "acolyte-of-chayula",
  "amazon",
  "blood-mage",
  "chronomancer",
  "deadeye",
  "disciple-of-varashta",
  "gemling-legionnaire",
  "infernalist",
  "invoker",
  "lich",
  "martial-artist",
  "oracle",
  "pathfinder",
  "ritualist",
  "shaman",
  "smith-of-kitava",
  "spirit-walker",
  "stormweaver",
  "tactician",
  "titan",
  "warbringer",
  "witchhunter",
]);

const SHARED_TAGS = [
  "League Starter",
  "Melee",
  "Spell",
  "Bow",
  "Minion",
  "Tank",
  "Boss",
  "Mapa",
  "DOT",
  "Ignite",
  "Cold",
  "Barata",
  "Iniciante",
];

export const GAME_QUICK_TAGS: Record<string, string[]> = {
  poe1: [...SHARED_TAGS, "3.30"],
  poe2: [
    ...SHARED_TAGS,
    "Crossbow",
    "Spear",
    "Sword",
    "Dagger",
    "Trap",
    "Shapeshift",
    "1.0",
  ],
};

export function ascendancyKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getClassGroupsForGame(game?: string): ClassGroup[] {
  if (game && GAME_CLASSES[game]) {
    return GAME_CLASSES[game];
  }
  return POE1_CLASSES;
}

export function getAscendancyOptionsForGame(game?: string): { value: string; label: string }[] {
  const groups = game && GAME_CLASSES[game] ? GAME_CLASSES[game] : [...POE1_CLASSES, ...POE2_CLASSES];
  const seen = new Set<string>();
  const options: { value: string; label: string }[] = [];

  for (const group of groups) {
    for (const asc of group.ascendancies) {
      if (seen.has(asc)) continue;
      seen.add(asc);
      options.push({ value: asc, label: `${asc} — ${group.label}` });
    }
  }

  return options;
}

export function getQuickTagsForGame(game?: string): string[] {
  if (game && GAME_QUICK_TAGS[game]) {
    return GAME_QUICK_TAGS[game];
  }
  return SHARED_TAGS;
}

export function getAscendancyPortrait(name: string, game?: string): string | null {
  const key = ascendancyKey(name);
  if (!key) return null;

  if (game === "poe2") {
    if (POE2_PORTRAITS.has(key)) return `/ascendancies/poe2/${key}.webp`;
    if (POE1_PORTRAITS.has(key)) return `/ascendancies/${key}.png`;
    return null;
  }

  if (POE1_PORTRAITS.has(key)) return `/ascendancies/${key}.png`;
  if (POE2_PORTRAITS.has(key)) return `/ascendancies/poe2/${key}.webp`;
  return null;
}

export function gameShortLabel(game?: string): string {
  switch (game) {
    case "poe1":
      return "PoE 1";
    case "poe2":
      return "PoE 2";
    case "hero-siege":
      return "Hero Siege";
    default:
      return game ? game.toUpperCase() : "PoE 1";
  }
}
