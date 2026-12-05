// Puts files into the summary of a step on GitHub, whole: a log as text and a picture as
// base64, each folded away. A notice holds a few lines, and a summary a megabyte.
// usage: node src/summary.ts <file>…
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { basename } from "node:path";

// A step's summary ends at a megabyte, and the end of a log is the part that says why.
const most = 150_000;

function escaped(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function block(file: string): string {
  const name = basename(file);
  if (!existsSync(file)) return `<details><summary>${name}</summary>(no such file)</details>\n\n`;
  const picture = /\.(?:jpe?g|png)$/u.test(name);
  const body = picture
    ? (
        readFileSync(file)
          .toString("base64")
          .match(/.{1,120}/gu) ?? []
      ).join("\n")
    : escaped(readFileSync(file, "utf8").slice(-most));
  const kind = picture ? "picture" : "file";
  return `<details><summary>${name}</summary>\n<pre>${kind} ${name}\n${body}\nend ${name}</pre>\n</details>\n\n`;
}

const text = process.argv
  .slice(2)
  .map((file) => block(file))
  .join("");
const summary = process.env.GITHUB_STEP_SUMMARY;
if (summary === undefined)
  console.log(`${String(text.length)} characters, and no summary for them`);
else appendFileSync(summary, text);
