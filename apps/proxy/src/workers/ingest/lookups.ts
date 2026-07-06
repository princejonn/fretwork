// Static config lookups (docs/21 §3a). The single source of truth for the
// seeded lookup tables, also served to the client via /config/* — the client
// maps these keys to labels and never hardcodes them. Keys must match the keys
// the transform emits (instrument keys, variant keys, drum-type keys).

export const INSTRUMENTS: Array<{ key: string; label: string; family: string }> = [
  { key: "guitar", label: "Guitar", family: "fiveFret" },
  { key: "rhythm", label: "Rhythm", family: "fiveFret" },
  { key: "bass", label: "Bass", family: "fiveFret" },
  { key: "guitarcoop", label: "Guitar Co-op", family: "fiveFret" },
  { key: "keys", label: "Keys", family: "keys" },
  { key: "drums", label: "Drums", family: "drums" },
  { key: "vocals", label: "Vocals", family: "vocals" },
  { key: "guitarghl", label: "Guitar (GHL)", family: "sixFret" },
  { key: "rhythmghl", label: "Rhythm (GHL)", family: "sixFret" },
  { key: "bassghl", label: "Bass (GHL)", family: "sixFret" },
  { key: "guitarcoopghl", label: "Guitar Co-op (GHL)", family: "sixFret" },
];

export const DIFFICULTIES: Array<{ key: string; label: string }> = [
  { key: "easy", label: "Easy" },
  { key: "medium", label: "Medium" },
  { key: "hard", label: "Hard" },
  { key: "expert", label: "Expert" },
];

export const DRUM_TYPES: Array<{ key: string; label: string }> = [
  { key: "fourLane", label: "4-Lane" },
  { key: "fourLanePro", label: "4-Lane Pro" },
  { key: "fiveLane", label: "5-Lane" },
];

export const VARIANTS: Array<{ key: string; label: string }> = [
  { key: "studio", label: "Studio" },
  { key: "live", label: "Live" },
  { key: "acoustic", label: "Acoustic" },
  { key: "cover", label: "Cover" },
  { key: "remix", label: "Remix" },
  { key: "prototype", label: "Prototype" },
  { key: "other", label: "Other" },
];

// A song's role WITHIN a setlist (the child it sits in). official = wiki on-disc;
// store = we have it but the wiki doesn't list it (downloadable/unverified);
// demo/tutorial/bonus = console-release special lists; track = community pack;
// daily = Fortnite Festival's rotating "free today" subset.
// Order here IS the rank (the seeder writes displayOrder from the array index): it drives the
// role-section headers. Daily leads (the festival "Free Today" rotation on top of the festival page);
// on a game parent `daily` is absent, so games read Official → Bonus → Demo → Tutorial → Store → Track.
export const SETLIST_ROLES: Array<{ key: string; label: string }> = [
  { key: "daily", label: "Free Today" },
  { key: "official", label: "Official" },
  { key: "bonus", label: "Bonus" },
  { key: "demo", label: "Demo" },
  { key: "tutorial", label: "Tutorial" },
  { key: "store", label: "Store" },
  { key: "track", label: "Track" },
];

export const SETLIST_CATEGORIES: Array<{ key: string; label: string }> = [
  { key: "game", label: "Game" },
  { key: "festival", label: "Festival" },
  { key: "movie", label: "Movie" },
  { key: "tv", label: "TV" },
  { key: "custom", label: "Custom" },
];

export const SORT_OPTIONS: Array<{
  key: string;
  label: string;
  defaultDirection: string;
}> = [
  { key: "name", label: "Name", defaultDirection: "asc" },
  { key: "artist", label: "Artist", defaultDirection: "asc" },
  { key: "album", label: "Album", defaultDirection: "asc" },
  { key: "genre", label: "Genre", defaultDirection: "asc" },
  { key: "year", label: "Year", defaultDirection: "asc" },
  { key: "author", label: "Author", defaultDirection: "asc" },
  { key: "length", label: "Length", defaultDirection: "asc" },
  { key: "avgNps", label: "Avg NPS", defaultDirection: "desc" },
  { key: "maxNps", label: "Max NPS", defaultDirection: "desc" },
  { key: "modifiedTime", label: "Recently Updated", defaultDirection: "desc" },
];

export const FILTER_FLAGS: Array<{
  key: string;
  label: string;
  group: string;
  appliesTo: string;
}> = [
  { key: "hasSoloSections", label: "Solo Sections", group: "notes", appliesTo: "any" },
  { key: "hasForcedNotes", label: "Forced Notes", group: "notes", appliesTo: "any" },
  { key: "hasOpenNotes", label: "Open Notes", group: "notes", appliesTo: "any" },
  { key: "hasTapNotes", label: "Tap Notes", group: "notes", appliesTo: "any" },
  { key: "hasFlexLanes", label: "Flex Lanes", group: "notes", appliesTo: "any" },
  { key: "has2xKick", label: "2x Kick", group: "notes", appliesTo: "drums" },
  { key: "hasLyrics", label: "Lyrics", group: "media", appliesTo: "any" },
  { key: "hasVocals", label: "Vocals", group: "media", appliesTo: "any" },
  {
    key: "hasVideoBackground",
    label: "Video Background",
    group: "media",
    appliesTo: "any",
  },
  { key: "modchart", label: "Modchart", group: "quality", appliesTo: "any" },
];
