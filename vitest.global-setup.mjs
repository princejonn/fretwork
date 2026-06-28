// Pin the timezone so date-sensitive logic (ingest cursors, festival rotation,
// modifiedAfter deltas) is deterministic across machines and CI.
export default () => {
  process.env.TZ = "UTC";
};
