/** The notes files of one chart folder — either, both, or neither may be present. */
export interface ChartFiles {
  chart: string | null;
  midi: string | null;
}

/** `notes.chart` / `notes.mid` (case-insensitive), falling back to any `.chart` / `.mid` in the folder
 *  — Bridge-renamed libraries do carry the odd `song.chart`. Names are returned as they are on disk. */
export const findChartFiles = (names: string[]): ChartFiles => {
  const lower = names.map((name) => name.toLowerCase());
  const pick = (exact: string, ext: string): string | null => {
    const named = lower.indexOf(exact);
    if (named !== -1) return names[named];
    const any = lower.findIndex((name) => name.endsWith(ext));
    return any === -1 ? null : names[any];
  };

  return { chart: pick("notes.chart", ".chart"), midi: pick("notes.mid", ".mid") };
};
