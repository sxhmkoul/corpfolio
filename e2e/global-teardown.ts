import { rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

/** Removes the throwaway data folder the test server wrote to. */
export default function globalTeardown() {
  rmSync(path.join(os.tmpdir(), `corpfolio-e2e-${process.pid}`), { recursive: true, force: true });
}
