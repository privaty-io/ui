// What a check has to say, where it can be read without the run's files: on GitHub a notice
// stands on the run's page, and a terminal prints the line.
// As a script it says the end of the files it is given, in three notices each or as many as
// asked for: node src/report.ts [--parts=9] <file>…
import { existsSync, readFileSync } from "node:fs";
import { basename } from "node:path";

// The run's page shows about this much of a notice, and a step may leave ten of them.
const shown = 1800;

// A workflow command is one line.
function escaped(text: string): string {
  return text.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");
}

export function notice(title: string, text: string): void {
  if (process.env.GITHUB_ACTIONS === "true") {
    const name = escaped(title).replaceAll(",", "%2C");
    console.log(`::notice title=${name}::${escaped(text)}`);
  } else console.log(`${title}: ${text}`);
}

// Progress bars and the session bus say nothing about what went wrong.
function worthReading(line: string): boolean {
  return line.trim() !== "" && !/■|% of \d|dbus-daemon\[/u.test(line);
}

/** The end of a file as notices, the last part last. */
export function tail(file: string, parts = 3): void {
  if (!existsSync(file)) {
    notice(basename(file), "(no such file)");
    return;
  }
  const lines = readFileSync(file, "utf8").split(/\r?\n|\r/u);
  const text = lines.filter((line) => worthReading(line)).join("\n");
  const end = text.slice(-shown * parts);
  const count = Math.max(Math.ceil(end.length / shown), 1);
  for (let part = 0; part < count; part += 1) {
    const title =
      count === 1 ? basename(file) : `${basename(file)} ${String(part + 1)}/${String(count)}`;
    const piece = end.slice(part * shown, (part + 1) * shown);
    notice(title, piece === "" ? "(empty)" : piece);
  }
}

if (process.argv[1] === import.meta.filename) {
  let parts = 3;
  for (const given of process.argv.slice(2)) {
    if (given.startsWith("--parts=")) parts = Number(given.slice("--parts=".length));
    else tail(given, parts);
  }
}
