import { Amphora } from "@lindorm/amphora";
import { logger } from "../logger/index.js";

// Pylon requires a key vault, but v1 is a public service with no encrypted
// cookies/sessions (kryptos disabled), so it holds no KEK.
export const amphora = new Amphora({ logger });
