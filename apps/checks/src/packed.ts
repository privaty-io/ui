// The packages as a project gets them: packed as a publish packs them, installed with their
// peers into an application that stands outside the workspace, type-checked there against the
// published types, built, started, and opened in the three browsers. Inside the workspace a
// package is its source, so nothing else shows a file the tarball lacks, an entry point that
// leads nowhere, or styles that are not found from `node_modules`.
// The application is `consumer`, beside `src`. It takes the newest of its other dependencies
// that the release age allows, as a new project does.
// usage: node src/packed.ts [chromium firefox webkit]
// `PACKED_KEEP=1` leaves the folder where it is, and says where.
import { rmSync } from "node:fs";
import { chromium, firefox, webkit } from "playwright";
import { inTurn } from "./in-turn.ts";
import { failure, install, makeRoom, pack, serve } from "./packed/app.ts";
import { looked, served } from "./packed/look.ts";
import { Tally } from "./tally.ts";

const engines = { chromium, firefox, webkit };
type Engine = keyof typeof engines;
const isEngine = (name: string): name is Engine => name in engines;
const asked = process.argv.slice(2).filter((name) => isEngine(name));
const names: Engine[] = asked.length > 0 ? asked : ["chromium", "firefox", "webkit"];

const port = Number(process.env.PACKED_PORT ?? 4175);
const base = `http://127.0.0.1:${String(port)}`;
const tally = new Tally();
const room = makeRoom();

/** The application with the tarballs in it, type-checked and built, or nothing. */
function built(): string | undefined {
  const { failed: unpacked, tarballs } = pack(room);
  tally.check("the six packages pack", unpacked === undefined && tarballs.length === 6, unpacked);
  if (tarballs.length !== 6) return undefined;
  const { app, failed: uninstalled } = install(room, tarballs);
  tally.check(
    "they install into an application of their own",
    uninstalled === undefined,
    uninstalled,
  );
  if (uninstalled !== undefined) return undefined;
  const untyped = failure("pnpm", ["check"], app);
  tally.check(
    "the application type-checks against the published types",
    untyped === undefined,
    untyped,
  );
  const unbuilt = failure("pnpm", ["build"], app);
  tally.check("the application builds", unbuilt === undefined, unbuilt);
  return unbuilt === undefined ? app : undefined;
}

const app = built();
if (app !== undefined) {
  const { server, up } = await serve(app, port);
  tally.check("the built application answers", up);
  if (up) {
    await served(tally, base);
    await inTurn(names, async (name) => {
      const browser = await engines[name].launch();
      await looked(tally, name, browser, base).catch((error: unknown) => {
        tally.check(`${name}: the page could be gone through`, false, String(error).slice(0, 600));
      });
      await browser.close();
    });
  }
  server.kill();
}
if (process.env.PACKED_KEEP === "1") tally.note("kept", room);
else rmSync(room, { recursive: true, force: true });
tally.end();
