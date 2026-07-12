/** Fill the user's download naming template (`Settings.chartFolderName`, e.g.
 *  `{artist} - {name} ({charter})`) from a chart's fields. The host sanitizes the result for the
 *  filesystem. Missing fields fall back to a readable placeholder so we never write "- () ". */
export const resolveChartFolderName = (
  template: string,
  fields: { artist: string; name: string; charter: string },
): string =>
  template
    .replaceAll("{artist}", fields.artist.trim() || "Unknown Artist")
    .replaceAll("{name}", fields.name.trim() || "Unknown")
    .replaceAll("{charter}", fields.charter.trim() || "Unknown Charter")
    .trim();
