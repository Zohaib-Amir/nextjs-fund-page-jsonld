import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { checkPage } from "./check-page";

// Usage:
//   npm run check:jsonld                      check the existing `next build` output in .next
//   npm run check:jsonld -- --fixture drift   build with data/funds.drift.json into .next/drift, then check it

const args = process.argv.slice(2);
const fixture = args.includes("--fixture") ? args[args.indexOf("--fixture") + 1] : undefined;
const distDir = fixture ? `.next/${fixture}` : ".next";

if (fixture) {
  console.log(`Building with FUND_FIXTURE=${fixture} into ${distDir} ...`);
  const nextBin = createRequire(import.meta.url).resolve("next/dist/bin/next");
  const build = spawnSync(process.execPath, [nextBin, "build"], {
    env: { ...process.env, FUND_FIXTURE: fixture, NEXT_DIST_DIR: distDir },
    encoding: "utf8",
  });
  if (build.status !== 0) {
    process.stdout.write(build.stdout ?? "");
    process.stderr.write(build.stderr ?? "");
    process.exit(build.status ?? 1);
  }
}

const manifestPath = path.join(distDir, "prerender-manifest.json");
if (!existsSync(manifestPath)) {
  console.error(`${manifestPath} not found. Run \`npm run build\` first.`);
  process.exit(1);
}

// Framework routes such as /_not-found and /_global-error are skipped.
const routes = Object.keys(JSON.parse(readFileSync(manifestPath, "utf8")).routes)
  .filter((route) => !route.startsWith("/_"))
  .sort();

const yesNo = (value: boolean | null) => (value === null ? "-" : value ? "ok" : "FAIL");
const rows = [["route", "types", "parses", "required", "matches h1/canonical"]];
const failures: string[] = [];

for (const route of routes) {
  const file = path.join(distDir, "server", "app", `${route === "/" ? "/index" : route}.html`);
  if (!existsSync(file)) continue; // route handlers (e.g. sitemap.xml) have no HTML page
  const report = checkPage(readFileSync(file, "utf8"));
  const types = [...new Set(report.types)].join(", ") || "none";
  rows.push([route, types, yesNo(report.parses), yesNo(report.required), yesNo(report.matches)]);
  failures.push(...report.problems.map((problem) => `${route}: ${problem}`));
}
if (rows.length === 1) failures.push(`no prerendered HTML pages found in ${distDir}`);

const widths = rows[0].map((_, col) => Math.max(...rows.map((row) => row[col].length)));
for (const row of rows) console.log(row.map((cell, col) => cell.padEnd(widths[col])).join("  ").trimEnd());

if (failures.length > 0) {
  console.error(`\n${failures.length} problem(s) in ${distDir}:`);
  for (const failure of failures) console.error(`  ${failure}`);
  process.exit(1);
}
console.log(`\nAll ${rows.length - 1} prerendered routes in ${distDir} passed.`);
