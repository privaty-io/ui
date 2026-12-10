// The application the packed packages are installed into: `consumer`, copied out of the
// repository, so that nothing of the workspace is found from it and it gets the packages as
// a project gets them from npm.
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { pause } from "../in-turn.ts";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const consumer = fileURLToPath(new URL("../../consumer/", import.meta.url));

// What an install and a build leave behind, where the application was tried in its place.
const left = /node_modules|\.svelte-kit|build$/u;

/** A folder outside the repository for the tarballs and the application. */
export function makeRoom(): string {
  return mkdtempSync(join(tmpdir(), "privaty-packed-"));
}

/** Runs a command and gives the end of what it printed where it failed. */
export function failure(command: string, parameters: string[], cwd: string): string | undefined {
  const done = spawnSync(command, parameters, { cwd, encoding: "utf8" });
  if (done.status === 0) return undefined;
  return `${done.stdout}${done.stderr}${done.error?.message ?? ""}`.trim().slice(-1500);
}

/** Packs every package of the family as a publish does, and gives the tarballs. */
export function pack(room: string): { failed?: string; tarballs: string[] } {
  const packed = join(room, "packed");
  const failed = failure(
    "pnpm",
    ["--filter", "./packages/*", "pack", "--pack-destination", packed],
    root,
  );
  if (failed !== undefined) return { failed, tarballs: [] };
  const tarballs = readdirSync(packed)
    .filter((name) => name.endsWith(".tgz"))
    .map((name) => join(packed, name));
  return { tarballs };
}

/** Copies the application beside the tarballs and installs them into it, with their peers. */
export function install(room: string, tarballs: string[]): { app: string; failed?: string } {
  const app = join(room, "app");
  cpSync(consumer, app, { recursive: true, filter: (source) => !left.test(source) });
  return { app, failed: failure("pnpm", ["add", "--save-dev", ...tarballs], app) };
}

async function answers(address: string, tries: number): Promise<boolean> {
  const answered = await fetch(address).then(
    (response) => response.ok,
    () => false,
  );
  if (answered) return true;
  if (tries <= 0) return false;
  await pause(250);
  return answers(address, tries - 1);
}

/** Starts the built application, and says whether it came to answer. */
export async function serve(
  app: string,
  port: number,
): Promise<{ server: ChildProcess; up: boolean }> {
  const origin = `http://127.0.0.1:${String(port)}`;
  const server = spawn("node", ["build"], {
    cwd: app,
    env: { ...process.env, PORT: String(port), HOST: "127.0.0.1", ORIGIN: origin },
    stdio: "ignore",
  });
  return { server, up: await answers(origin, 80) };
}
