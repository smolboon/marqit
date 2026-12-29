#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function collectTestFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectTestFiles(full, out);
    } else if (entry.isFile() && entry.name.endsWith(".e2e.test.mjs")) {
      out.push(full);
    }
  }
  return out;
}

const USAGE =
  "Usage: node tests/e2e/run-e2e.mjs [--smoke] [--tier=1|2|3|4] [--tier 1|2|3|4] [--all] [--test-name-pattern=<pat>] [--test-concurrency=<n>] [--test-only] [--help]";

const PASSTHROUGH_VALUE_FLAGS = new Set([
  "--test-name-pattern",
  "--test-concurrency",
  "--test-reporter",
  "--test-timeout",
]);

function parseArgs(argv) {
  const opts = {
    smoke: false,
    tiers: [],
    all: false,
    passthrough: [],
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--smoke") {
      opts.smoke = true;
    } else if (arg === "--all") {
      opts.all = true;
    } else if (arg.startsWith("--tier=")) {
      opts.tiers.push(arg.slice("--tier=".length));
    } else if (arg === "--tier") {
      if (i + 1 >= argv.length || argv[i + 1].startsWith("-")) {
        console.error("Missing value for --tier. Expected 1, 2, 3, or 4.");
        console.error(USAGE);
        process.exit(2);
      }
      opts.tiers.push(argv[++i]);
    } else if (arg === "--help" || arg === "-h") {
      console.log(USAGE);
      process.exit(0);
    } else if (arg === "--test-only") {
      opts.passthrough.push(arg);
    } else if (PASSTHROUGH_VALUE_FLAGS.has(arg)) {
      if (i + 1 >= argv.length || argv[i + 1].startsWith("-")) {
        console.error(`Missing value for ${arg}.`);
        console.error(USAGE);
        process.exit(2);
      }
      opts.passthrough.push(arg, argv[++i]);
    } else if (Array.from(PASSTHROUGH_VALUE_FLAGS).some((flag) => arg.startsWith(`${flag}=`))) {
      opts.passthrough.push(arg);
    } else {
      console.error(`Unknown CLI flag or argument '${arg}'.`);
      console.error(USAGE);
      process.exit(2);
    }
  }
  if (!opts.smoke && opts.tiers.length === 0 && !opts.all) {
    opts.all = true;
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const selected = new Set();

if (opts.all) {
  for (const file of collectTestFiles(__dirname)) {
    selected.add(file);
  }
} else {
  if (opts.smoke) {
    const smokeFile = path.join(__dirname, "smoke.e2e.test.mjs");
    if (fs.existsSync(smokeFile)) selected.add(smokeFile);
  }
  for (const tier of opts.tiers) {
    if (!["1", "2", "3", "4"].includes(tier)) {
      console.error(`Invalid --tier value '${tier}'. Expected 1, 2, 3, or 4.`);
      process.exit(2);
    }
    const tierDir = path.join(__dirname, `tier${tier}`);
    for (const file of collectTestFiles(tierDir)) {
      selected.add(file);
    }
  }
}

const files = Array.from(selected);
if (files.length === 0) {
  console.error("No matching .e2e.test.mjs files found for the requested selection.");
  process.exit(1);
}

console.log(`Running ${files.length} E2E test file(s):`);
for (const f of files) {
  console.log(`  - ${path.relative(process.cwd(), f)}`);
}

const result = spawnSync(process.execPath, ["--test", ...opts.passthrough, ...files], {
  stdio: "inherit",
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}
process.exit(result.status ?? 1);
