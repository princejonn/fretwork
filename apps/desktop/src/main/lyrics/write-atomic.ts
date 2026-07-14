import { rename, rm, writeFile } from "node:fs/promises";

/** Write via a sibling temp file + rename, so a crash mid-write can never leave a half-written chart. */
export const writeAtomic = async (path: string, data: string | Buffer): Promise<void> => {
  const tmp = `${path}.lyrics.tmp`;
  try {
    await writeFile(tmp, data);
    await rename(tmp, path);
  } catch (err) {
    await rm(tmp, { force: true });
    throw err;
  }
};
