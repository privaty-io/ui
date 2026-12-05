// What a check has to say, where it can be read without the run's files: on GitHub a notice
// stands on the run's page, and a terminal prints the line.
// As a script it says the end of the files it is given: node report.mjs <file>…
import { existsSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";

// A workflow command is one line.
const escaped = (text) =>
  text.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");

export function notice(title, text) {
  if (process.env.GITHUB_ACTIONS === "true") {
    console.log(
      `::notice title=${escaped(title).replaceAll(",", "%2C")}::${escaped(text.slice(0, 6000))}`,
    );
  } else console.log(`${title}: ${text}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const file of process.argv.slice(2)) {
    const text = existsSync(file) ? readFileSync(file, "utf8").slice(-3500) : "(no such file)";
    notice(basename(file), text.trim() === "" ? "(empty)" : text);
  }
}
