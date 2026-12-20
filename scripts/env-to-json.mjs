import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Converts a .env file into a JSON object ready for Railway Raw Variables import.
 * Usage:
 *   node scripts/env-to-json.mjs                -> writes railway-env.json (gitignored)
 *   node scripts/env-to-json.mjs .env out.json  -> custom input/output paths
 */
const inputFile = resolve(process.cwd(), process.argv[2] ?? '.env');
const outputFile = process.argv[3] ? resolve(process.cwd(), process.argv[3]) : null;

if (!existsSync(inputFile)) {
  console.error(`Input env file not found: ${inputFile}`);
  process.exit(1);
}

const result = {};
const lines = readFileSync(inputFile, 'utf8').split(/\r?\n/);

for (const line of lines) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const eq = trimmed.indexOf('=');
  if (eq === -1) continue;
  const key = trimmed.slice(0, eq).trim();
  let val = trimmed.slice(eq + 1).trim();
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1);
  }
  result[key] = val;
}

const json = JSON.stringify(result, null, 2);

if (outputFile) {
  writeFileSync(outputFile, json + '\n', 'utf8');
  console.log(`Wrote ${Object.keys(result).length} keys to ${outputFile} (do NOT commit this file).`);
} else {
  console.log(json);
}
