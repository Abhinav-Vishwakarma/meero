import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const WORKSPACE_ROOTS = ['packages', 'apps'];

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function listWorkspacePackages() {
  const pkgs = [];
  for (const dir of WORKSPACE_ROOTS) {
    const absDir = path.join(ROOT, dir);
    if (!fs.existsSync(absDir)) continue;
    for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const pkgJsonPath = path.join(absDir, entry.name, 'package.json');
      if (fs.existsSync(pkgJsonPath)) {
        pkgs.push({
          dir: path.join(absDir, entry.name),
          relDir: path.join(dir, entry.name),
          manifest: readJson(pkgJsonPath),
        });
      }
    }
  }
  return pkgs;
}

function detectCycles(graph) {
  const visited = new Set();
  const stack = new Set();
  const cycles = [];

  function dfs(node, trail) {
    if (stack.has(node)) {
      cycles.push([...trail, node]);
      return;
    }
    if (visited.has(node)) return;
    visited.add(node);
    stack.add(node);
    for (const next of graph.get(node) ?? []) {
      dfs(next, [...trail, node]);
    }
    stack.delete(node);
  }

  for (const node of graph.keys()) {
    dfs(node, []);
  }
  return cycles;
}

function collectSourceFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;
      results.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

const packages = listWorkspacePackages();
const internalNames = new Set(packages.map((p) => p.manifest.name));
const graph = new Map();
const errors = [];

for (const pkg of packages) {
  const name = pkg.manifest.name;
  const allDeps = {
    ...pkg.manifest.dependencies,
    ...pkg.manifest.devDependencies,
    ...pkg.manifest.peerDependencies,
  };
  const internalDeps = Object.keys(allDeps).filter((d) => internalNames.has(d));
  graph.set(name, internalDeps);

  // Rule: @meero/contracts and @meero/config must have zero internal workspace deps
  if ((name === '@meero/contracts' || name === '@meero/config') && internalDeps.length > 0) {
    errors.push(`${name} must not depend on internal workspace packages: ${internalDeps.join(', ')}`);
  }

  // Rule: @meero/contracts may only depend on zod at runtime
  if (name === '@meero/contracts') {
    const runtimeDeps = Object.keys(pkg.manifest.dependencies ?? {});
    const illegal = runtimeDeps.filter((d) => d !== 'zod');
    if (illegal.length > 0) {
      errors.push(`@meero/contracts runtime dependencies must be zod only; found: ${illegal.join(', ')}`);
    }
  }

  // Rule: forbid deep imports into another package's src/**
  const srcFiles = collectSourceFiles(path.join(pkg.dir, 'src'));
  for (const file of srcFiles) {
    const content = fs.readFileSync(file, 'utf8');
    if (/from\s+['"]@meero\/[^'"]+\/src\//.test(content) || /from\s+['"][^'"]*packages\/[^'"]+\/src\//.test(content)) {
      errors.push(`Deep internal import detected in ${path.relative(ROOT, file)}`);
    }
  }
}

const cycles = detectCycles(graph);
for (const cycle of cycles) {
  errors.push(`Circular workspace dependency detected: ${cycle.join(' -> ')}`);
}

if (errors.length > 0) {
  console.error('Boundary check FAILED:');
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(`Boundary check PASSED (${packages.length} workspace packages verified, 0 cycles).`);
