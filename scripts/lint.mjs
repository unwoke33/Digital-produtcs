import { spawnSync } from "node:child_process";
import { extractInlineScripts } from "./extract-html-scripts.mjs";

const extracted = extractInlineScripts("standalone/Nichefield.html", "standalone/Nichefield.inline.js");
console.log(`Extracted ${extracted.count} inline script block(s) from standalone/Nichefield.html`);

const result = spawnSync(
  "npx",
  ["eslint", "--max-warnings=0", "src/worker.js", "standalone/Nichefield.inline.js", "scripts", "eslint.config.js"],
  { stdio: "inherit" }
);

process.exit(result.status ?? 1);
