#!/usr/bin/env node
/**
 * nihongo-quest validate <pack.json> [--quest]
 *
 * Validates a question pack (default) or quest pack (--quest) JSON file.
 * Prints every problem found and exits non-zero when invalid, so it can
 * gate AI generated or hand written content in CI.
 */

import { readFileSync } from "node:fs";

import { validateQuestionPack, validateQuestPack } from "./schema.js";

function main(argv: string[]): number {
  const [command, file, ...rest] = argv;
  if (command !== "validate" || !file) {
    console.error("Usage: nihongo-quest validate <pack.json> [--quest]");
    return 2;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    console.error(
      `Cannot read ${file}: ${error instanceof Error ? error.message : String(error)}`,
    );
    return 2;
  }
  const result = rest.includes("--quest")
    ? validateQuestPack(parsed)
    : validateQuestionPack(parsed);
  if (!result.valid) {
    console.error(`${file} is invalid, ${result.errors.length} problem(s):`);
    for (const error of result.errors) console.error(`  - ${error}`);
    return 1;
  }
  const pack = result.value as { id: string; title: string };
  console.log(`${file} is valid: ${pack.id} (${pack.title})`);
  return 0;
}

process.exitCode = main(process.argv.slice(2));
