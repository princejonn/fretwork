import { useStatic } from "@lindorm/pylon";
import { resolve } from "path";
import { config } from "../pylon/config.js";

// Self-hosted image CDN — our own images (e.g. setlist cover art) served at /cdn/*. The root is
// configured (`cdn.rootDir`, CDN__ROOT_DIR): relative → resolved against cwd (apps/proxy); absolute →
// a mounted volume in the container. e.g. `setlists/<slug>.jpg` → `/cdn/setlists/<slug>.jpg`. Long-
// cached, public. See assets/cdn/README.md.
export const STATIC = useStatic({
  root: resolve(config.cdn.rootDir),
  maxAge: "7d",
  visibility: "public",
});
