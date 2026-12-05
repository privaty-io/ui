// Boots the iPhone a check runs on: a plain iPhone of the newest iOS the machine has, and
// tells the steps after it which one it is.
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";

const simctl = (...args) => execFileSync("xcrun", ["simctl", ...args], { encoding: "utf8" });

/** `com.apple.CoreSimulator.SimRuntime.iOS-26-5` as `[26, 5]`. */
const versionOf = (runtime) => (runtime.split("iOS-")[1] ?? "").split("-").map(Number);

function newer(a, b) {
  const [left, right] = [versionOf(a), versionOf(b)];
  for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
    const difference = (left.at(index) ?? 0) - (right.at(index) ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

const { devices } = JSON.parse(simctl("list", "devices", "available", "-j"));
const phones = (runtime) => devices[runtime].filter((device) => device.name.startsWith("iPhone"));
const runtime = Object.keys(devices)
  .filter((key) => key.includes("SimRuntime.iOS-") && phones(key).length > 0)
  .toSorted(newer)
  .at(-1);
if (runtime === undefined) throw new Error("No iPhone simulator is available.");

// The one without a suffix: neither the largest screen nor the smallest.
const phone =
  phones(runtime).find((device) => /^iPhone \d+$/u.test(device.name)) ?? phones(runtime)[0];
const version = versionOf(runtime).join(".");
console.log(`${phone.name}, iOS ${version}, ${phone.udid}`);

if (phone.state !== "Booted") simctl("boot", phone.udid);
simctl("bootstatus", phone.udid, "-b");

if (process.env.GITHUB_ENV !== undefined) {
  appendFileSync(
    process.env.GITHUB_ENV,
    `IOS_UDID=${phone.udid}\nIOS_NAME=${phone.name}\nIOS_VERSION=${version}\n`,
  );
}
