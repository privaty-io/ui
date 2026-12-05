// The phone's screen as a film, for the length of a check: where a screenshot shows a state,
// the film shows how it came about.
import { spawn } from "node:child_process";

/**
 * Starts filming the simulator `udid` into `file`, and gives the function that stops it. The
 * recorder writes its file when it is interrupted, and is given ten seconds to do so.
 *
 * It is started once Safari is open, never before: Appium may shut a phone down and boot it
 * again as it opens one, and a phone that is being filmed does not come back from that.
 */
export function film(udid: string, file: string): () => Promise<void> {
  const recorder = spawn("xcrun", ["simctl", "io", udid, "recordVideo", "--force", file], {
    stdio: "ignore",
  });
  const ended = new Promise<void>((resolve) => {
    recorder.once("exit", () => {
      resolve();
    });
    recorder.once("error", () => {
      resolve();
    });
  });
  return async () => {
    recorder.kill("SIGINT");
    const late = setTimeout(() => {
      recorder.kill("SIGKILL");
    }, 10_000);
    await ended;
    clearTimeout(late);
  };
}
