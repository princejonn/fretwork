/** Small, valid `notes.chart` fixtures. All lyric text in the tests is invented placeholder text. */

export interface ChartFixture {
  /** `[SyncTrack]` `B` events as `[tick, bpm * 1000]`. Default: 120 bpm from tick 0. */
  tempos?: [number, number][];
  resolution?: number;
  /** Extra `[Events]` lines (verbatim). Omit for a chart with no `[Events]` section at all. */
  events?: string[];
  eol?: string;
}

export const buildChart = ({
  tempos = [[0, 120_000]],
  resolution = 192,
  events,
  eol = "\n",
}: ChartFixture = {}): string => {
  const lines = [
    "[Song]",
    "{",
    '  Name = "Fixture Song"',
    '  Artist = "Fixture Artist"',
    `  Resolution = ${resolution}`,
    "}",
    "[SyncTrack]",
    "{",
    "  0 = TS 4",
    ...tempos.map(([tick, bpm]) => `  ${tick} = B ${bpm}`),
    "}",
  ];

  if (events) lines.push("[Events]", "{", ...events, "}");

  lines.push("[ExpertSingle]", "{", "  0 = N 0 0", "  192 = N 1 0", "}", "");

  return lines.join(eol);
};
