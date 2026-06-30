/**
 * Curated official chart sources (games + their DLC) and the enchor `icon`
 * tokens that identify them — ported from Bridge's chart-sources. Each source
 * seeds a Setlist; a chart's `icon` links it to its source (Chart.sourceSetlistId).
 * Icons containing "dlc" are DLC (dlcIcons); the rest are on-disc (officialIcons).
 * Names match enchor's reported packName, harvested from the live API.
 */
export type SourceDefinition = { name: string; icons: string[] };

export const CHART_SOURCES: SourceDefinition[] = [
  { name: "Rock Band 1", icons: ["rb1", "rb1dlc"] },
  { name: "Rock Band 2", icons: ["rb2", "rb2dlc"] },
  { name: "Rock Band 3", icons: ["rb3", "rb3dlc"] },
  { name: "Rock Band 4", icons: ["rb4"] },
  { name: "Rock Band Blitz", icons: ["rbb"] },
  { name: "Rock Band AC/DC Live", icons: ["rbacdc"] },
  { name: "Rock Band Network", icons: ["rbn"] },
  { name: "The Beatles: Rock Band", icons: ["tbrb", "tbrbdlc"] },
  { name: "Green Day: Rock Band", icons: ["gdrb", "gdrbold"] },
  { name: "Lego Rock Band", icons: ["lrb"] },
  { name: "Guitar Hero I", icons: ["gh1"] },
  { name: "Guitar Hero II", icons: ["gh2", "gh2dlc"] },
  { name: "Guitar Hero III", icons: ["gh3", "gh3dlc"] },
  { name: "Guitar Hero World Tour", icons: ["ghwt", "ghwtdlc"] },
  { name: "Guitar Hero 5", icons: ["gh5", "gh5dlc"] },
  { name: "Guitar Hero: Warriors of Rock", icons: ["ghwor"] },
  { name: "Guitar Hero: Smash Hits", icons: ["ghsh"] },
  { name: "Guitar Hero: Metallica", icons: ["ghm", "ghmdlc"] },
  { name: "Guitar Hero: Aerosmith", icons: ["gha"] },
  { name: "Guitar Hero: Van Halen", icons: ["ghvh"] },
  { name: "Guitar Hero On Tour", icons: ["ghotd"] },
  { name: "Guitar Hero Live", icons: ["ghl"] },
  { name: "Guitar Hero TV", icons: ["ghtv"] },
];

const isDlcIcon = (icon: string): boolean => icon.toLowerCase().includes("dlc");

/** A setlist seed derived from a source: a stable slug + official/dlc icon split. */
export type SetlistSeed = {
  slug: string;
  name: string;
  officialIcons: string[];
  dlcIcons: string[];
};

/** One seed per source; slug is the first on-disc icon (e.g. "rb3", "gh2"). */
export const setlistSeeds = (): SetlistSeed[] =>
  CHART_SOURCES.map((src) => {
    const officialIcons = src.icons.filter((icon) => !isDlcIcon(icon));
    const dlcIcons = src.icons.filter(isDlcIcon);
    return {
      slug: (officialIcons[0] ?? src.icons[0]).toLowerCase(),
      name: src.name,
      officialIcons,
      dlcIcons,
    };
  });

/** Lowercased `icon` -> setlist slug, for the chart -> setlist link. */
export const iconToSlug = (): Map<string, string> => {
  const map = new Map<string, string>();
  for (const seed of setlistSeeds())
    for (const icon of [...seed.officialIcons, ...seed.dlcIcons])
      map.set(icon.toLowerCase(), seed.slug);
  return map;
};
