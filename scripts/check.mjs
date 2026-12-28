import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { extractInlineScripts } from "./extract-html-scripts.mjs";

const failures = [];

function run(command, args, label) {
  const result = spawnSync(command, args, { encoding: "utf8" });
  if (result.status !== 0) {
    failures.push(`${label} failed:\n${result.stderr || result.stdout || `exit ${result.status}`}`);
  }
}

function check(condition, message) {
  if (!condition) failures.push(message);
}

run(process.execPath, ["--check", "src/worker.js"], "src/worker.js syntax");

const extracted = extractInlineScripts("standalone/Nichefield.html", "standalone/Nichefield.inline.js");
run(process.execPath, ["--check", "standalone/Nichefield.inline.js"], "standalone/Nichefield.html inline scripts syntax");
console.log(`Checked syntax of ${extracted.count} inline script block(s).`);

for (const file of ["package.json", "package-lock.json"]) {
  try {
    JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    failures.push(`${file} is not valid JSON: ${error.message}`);
  }
}

const wrangler = readFileSync("wrangler.toml", "utf8");
check(/^\s*name\s*=\s*"nichefield"\s*$/m.test(wrangler), "wrangler.toml must set name = \"nichefield\"");
check(/^\s*main\s*=\s*"src\/worker\.js"\s*$/m.test(wrangler), "wrangler.toml must point main at src/worker.js");
check(/^\s*compatibility_date\s*=\s*"\d{4}-\d{2}-\d{2}"\s*$/m.test(wrangler), "wrangler.toml must set a compatibility_date");
check(/\[assets\]/.test(wrangler) && /directory\s*=\s*"\.\/public"/.test(wrangler), "wrangler.toml must bind public assets");
check(/\[\[d1_databases\]\]/.test(wrangler) && /binding\s*=\s*"USAGE"/.test(wrangler), "wrangler.toml must bind the USAGE D1 database");
check(existsSync("src/worker.js"), "src/worker.js is missing");
check(existsSync("public"), "public/ assets directory is missing");
check(!/(api[_-]?key|secret|token|password)\s*=\s*"(?!YOUR_|nichefield)/i.test(wrangler), "wrangler.toml must not contain secret values");

const schema = readFileSync("schema.sql", "utf8");
check(/CREATE TABLE app_keys/i.test(schema), "schema.sql must define app_keys");
check(/CREATE TABLE daily_use/i.test(schema), "schema.sql must define daily_use");
check(/CREATE TABLE trials/i.test(schema), "schema.sql must define trials");
check(!/INSERT\s+INTO/i.test(schema), "schema.sql must stay schema-only, with no row dumps");

const sqlite = spawnSync("python3", ["-c", `
import sqlite3, pathlib, sys
sql = pathlib.Path("schema.sql").read_text()
con = sqlite3.connect(":memory:")
try:
    con.executescript(sql)
except Exception as exc:
    print(exc)
    sys.exit(1)
`], { encoding: "utf8" });
if (sqlite.status !== 0) {
  failures.push(`schema.sql failed to apply in SQLite:\n${sqlite.stderr || sqlite.stdout}`);
}

if (failures.length) {
  console.error(failures.join("\n\n"));
  process.exit(1);
}

console.log("Syntax and coherence checks passed.");
