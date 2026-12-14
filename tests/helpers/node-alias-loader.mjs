// Test-only ESM resolver: production modules import via the "@/…" path
// alias (tsconfig paths), which plain `node --test` cannot resolve.
// Registers extensionless alias targets (…/catalog → …/catalog.ts) for
// the modules under test; everything else falls through to Node.
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function candidateFile(base) {
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.js`,
    `${base}.mjs`,
    `${base}.json`,
    path.join(base, "index.ts"),
    path.join(base, "index.js"),
  ];
  for (const candidate of candidates) {
    try {
      if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
    } catch {
      // keep looking through the candidates
    }
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const file = candidateFile(path.join(ROOT, specifier.slice(2)));
    if (file) return { url: pathToFileURL(file).href, shortCircuit: true };
  }
  if (
    (specifier.startsWith("./") || specifier.startsWith("../")) &&
    context.parentURL?.startsWith("file:")
  ) {
    try {
      return await nextResolve(specifier, context);
    } catch (error) {
      const parentPath = fileURLToPath(context.parentURL.split("?")[0]);
      const file = candidateFile(path.resolve(path.dirname(parentPath), specifier));
      if (file) return { url: pathToFileURL(file).href, shortCircuit: true };
      throw error;
    }
  }
  return nextResolve(specifier, context);
}
