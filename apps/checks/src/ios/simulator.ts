// Boots the iPhone a check runs on: a plain iPhone of the newest iOS the machine has, and
// tells the steps after it which one it is.
// usage: node src/ios/simulator.ts
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { at, isRecord, textAt } from "../json.ts";

const simctl = (...args: string[]): string =>
  execFileSync("xcrun", ["simctl", ...args], { encoding: "utf8" });

/** `com.apple.CoreSimulator.SimRuntime.iOS-26-5` as `[26, 5]`. */
const versionOf = (runtime: string): number[] =>
  (runtime.split("iOS-").at(1) ?? "").split("-").map(Number);

function newer(a: string, b: string): number {
  const [left, right] = [versionOf(a), versionOf(b)];
  const first = left.map((part, index) => part - (right.at(index) ?? 0)).find((part) => part !== 0);
  return first ?? left.length - right.length;
}

interface Phone {
  name: string;
  udid: string;
  booted: boolean;
}

const listing: unknown = JSON.parse(simctl("list", "devices", "available", "-j"));
const devices = at(listing, "devices");

function phones(runtime: string): Phone[] {
  const listed = at(devices, runtime);
  return (Array.isArray(listed) ? listed : []).flatMap((device: unknown) => {
    const [name, udid] = [textAt(device, "name"), textAt(device, "udid")];
    if (name === undefined || udid === undefined || !name.startsWith("iPhone")) return [];
    return [{ name, udid, booted: textAt(device, "state") === "Booted" }];
  });
}

const runtime = Object.keys(isRecord(devices) ? devices : {})
  .filter((key) => key.includes("SimRuntime.iOS-") && phones(key).length > 0)
  .toSorted(newer)
  .at(-1);
if (runtime === undefined) throw new Error("No iPhone simulator is available.");

// The one without a suffix: neither the largest screen nor the smallest.
const all = phones(runtime);
const phone = all.find((device) => /^iPhone \d+$/u.test(device.name)) ?? all.at(0);
if (phone === undefined) throw new Error("No iPhone simulator is available.");
const version = versionOf(runtime).join(".");
console.log(`${phone.name}, iOS ${version}, ${phone.udid}`);

if (!phone.booted) simctl("boot", phone.udid);
// With its window: Appium shuts a phone that has none down and boots it again, and on a
// machine under load that second boot has not come to an end.
const xcode = execFileSync("xcode-select", ["-p"], { encoding: "utf8" }).trim();
const app = `${xcode}/Applications/Simulator.app`;
execFileSync("open", ["-a", app, "--args", "-CurrentDeviceUDID", phone.udid]);
simctl("bootstatus", phone.udid, "-b");

if (process.env.GITHUB_ENV !== undefined) {
  appendFileSync(
    process.env.GITHUB_ENV,
    `IOS_UDID=${phone.udid}\nIOS_NAME=${phone.name}\nIOS_VERSION=${version}\n`,
  );
}
