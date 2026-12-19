import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const IGNORE_DIRS = new Set(['.git', 'node_modules', 'dist', '.next', '.turbo', 'coverage']);

function collectFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(full));
    } else if (/\.(md|mdc|json|yml|yaml|ts|tsx|mjs|svg)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

const files = collectFiles(ROOT);
const forbidden = ['prooflayer'];
const violations = [];

for (const file of files) {
  if (path.resolve(file) === path.resolve(import.meta.filename)) continue;
  const text = fs.readFileSync(file, 'utf8').toLowerCase();
  for (const term of forbidden) {
    if (text.includes(term)) {
      violations.push(`${path.relative(ROOT, file)} contains forbidden legacy term "${term}"`);
    }
  }
}

if (violations.length > 0) {
  console.error('Docs consistency check FAILED:');
  for (const v of violations) console.error(`  - ${v}`);
  process.exit(1);
}

console.log(`Docs consistency check PASSED (${files.length} files scanned, 0 legacy brand references).`);
