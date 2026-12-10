// Cuts a release: every package at one version, a commit and a tag. The gates run before
// anything is written, so that a tag never points at a commit the publish workflow refuses.
// Publishing is that workflow's (.github/workflows/publish.yml), once the tag is pushed:
//
//   pnpm release 1.0.0-alpha.1
//   git push --follow-tags
//
// `--skip-gates` leaves the gates out, for a tree that has just passed them.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import process from "node:process";

const gates = ["fmt:check", "lint", "check", "test", "build"];
const versioned = /^\d+\.\d+\.\d+(?:-[0-9a-z]+(?:\.[0-9a-z]+)*)?$/u;
// The version of a manifest, as the formatter writes it. Written back in place: a manifest
// that is parsed and written again is no longer formatted as the gate wants it.
const versionLine = /^ {2}"version": "[^"]*",$/mu;

function git(...args: string[]): string {
  return execFileSync("git", args, { encoding: "utf8" }).trim();
}

/** What stands in the way of a release of `version`, if anything does. */
function obstacle(version: string | undefined): string | undefined {
  if (version === undefined || !versioned.test(version)) {
    return "Usage: pnpm release <version> [--skip-gates], as in pnpm release 1.0.0-alpha.1";
  }
  if (git("status", "--porcelain") !== "") return "The working tree is not clean.";
  const branch = git("rev-parse", "--abbrev-ref", "HEAD");
  if (branch !== "main") return `On ${branch}: a release is cut from main.`;
  if (git("tag", "--list", `v${version}`) !== "") return `The tag v${version} exists already.`;
  return undefined;
}

function runGates(): void {
  for (const gate of gates) {
    console.log(`\n> pnpm ${gate}`);
    execFileSync("pnpm", [gate], { stdio: "inherit" });
  }
}

/** Writes the version into every package, and says which manifests it changed. */
function setVersions(version: string): string[] {
  const manifests = readdirSync("packages").map((name) => `packages/${name}/package.json`);
  return manifests.filter((manifest) => {
    const before = readFileSync(manifest, "utf8");
    if (!versionLine.test(before)) throw new Error(`${manifest} has no version line.`);
    const after = before.replace(versionLine, `  "version": "${version}",`);
    if (after !== before) writeFileSync(manifest, after);
    return after !== before;
  });
}

function release(version: string, skipGates: boolean): void {
  if (skipGates) console.log("The gates are skipped.");
  else runGates();
  const changed = setVersions(version);
  // Manifests that were at the version already leave nothing to commit; the tag is wanted
  // either way.
  if (changed.length > 0) {
    git("add", ...changed);
    git("commit", "-m", `project: release ${version}`);
  }
  git("tag", "-a", `v${version}`, "-m", `v${version}`);
  console.log(`\nTagged v${version}. Look it over, then publish with: git push --follow-tags`);
}

const given = process.argv.slice(2);
const version = given.find((argument) => !argument.startsWith("--"));
const problem = obstacle(version);
if (version === undefined || problem !== undefined) {
  console.error(problem);
  process.exitCode = 1;
} else {
  release(version, given.includes("--skip-gates"));
}
