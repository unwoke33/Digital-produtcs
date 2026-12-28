import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const SCRIPT_RE = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi;

export function extractInlineScripts(htmlPath, outPath) {
  const html = readFileSync(htmlPath, "utf8");
  const lineCount = html.split("\n").length;
  const lines = Array.from({ length: lineCount }, () => "");
  let match;
  let count = 0;

  while ((match = SCRIPT_RE.exec(html))) {
    const attrs = match[1] || "";
    if (/\bsrc\s*=/.test(attrs)) continue;
    if (/\btype\s*=\s*["'](?!text\/javascript|module|application\/javascript)/i.test(attrs) && /\btype\s*=/.test(attrs)) {
      continue;
    }
    const body = match[2];
    const start = html.slice(0, match.index + match[0].indexOf(">") + 1).split("\n").length - 1;
    const bodyLines = body.split("\n");
    for (let i = 0; i < bodyLines.length; i += 1) {
      const idx = start + i;
      if (idx >= lines.length) lines.length = idx + 1;
      lines[idx] = bodyLines[i];
    }
    count += 1;
  }

  if (!count) {
    throw new Error(`No inline scripts found in ${htmlPath}`);
  }

  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, `${lines.join("\n")}\n`);
  return { count, outPath };
}
