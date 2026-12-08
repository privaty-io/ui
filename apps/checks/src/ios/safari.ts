import { writeFileSync } from "node:fs";
import { pause } from "../in-turn.ts";
import { isRecord, numberAt, textAt } from "../json.ts";
import { notice } from "../report.ts";
import { send } from "./webdriver.ts";

// Safari in the iOS Simulator, through an Appium server. Safari is two things to Appium. The
// page is the web context, where a script runs. The phone is the native context, where a
// touch is a real one and the keyboard can be found.

function ignore(): void {
  // A session that cannot be closed is left to the next one.
}

const ELEMENT = "element-6066-11e4-a52e-4f735466cecf";

/** Where something stands on the screen, in points. */
export interface Frame {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

function frameOf(value: unknown): Frame {
  const [x, y, width, height] = ["x", "y", "width", "height"].map((key) => numberAt(value, key));
  return { x: x ?? 0, y: y ?? 0, width: width ?? 0, height: height ?? 0 };
}

/**
 * What to look for on the screen: a kind of thing (`Button`, `Keyboard`), a name, both, or a
 * predicate of the phone's own (`label CONTAINS "web dialog"`).
 */
export interface What {
  type?: string;
  label?: string;
  where?: string;
}

function predicate({ type, label, where }: What): string {
  const parts = [
    type === undefined ? undefined : `type == "XCUIElementType${type}"`,
    label === undefined ? undefined : `label == ${JSON.stringify(label)}`,
    where,
  ];
  return parts.filter((part) => part !== undefined).join(" AND ");
}

const capabilities = (udid: string, url: string): Record<string, unknown> => ({
  platformName: "iOS",
  browserName: "Safari",
  "appium:automationName": "XCUITest",
  "appium:udid": udid,
  "appium:safariInitialUrl": url,
  "appium:newCommandTimeout": 300,
  // For a phone Appium boots again by itself. The check's own is booted with its window, and
  // is left as it is.
  "appium:simulatorStartupTimeout": 300_000,
  "appium:wdaLaunchTimeout": 900_000,
  "appium:wdaConnectionTimeout": 900_000,
  "appium:webviewConnectTimeout": 60_000,
  "appium:connectHardwareKeyboard": false,
  "appium:forceSimulatorSoftwareKeyboardPresence": true,
});

export class Safari {
  readonly #session: string;
  #context = "";

  private constructor(session: string) {
    this.#session = session;
  }

  /** Opens Safari on the simulator `udid` at `url`. */
  static async open(server: string, udid: string, url: string, tries = 2): Promise<Safari> {
    const asked = { capabilities: { alwaysMatch: capabilities(udid, url) } };
    try {
      const created = await send(`${server}/session`, "POST", asked);
      const id = textAt(created, "sessionId");
      if (id === undefined) throw new Error(`No session: ${JSON.stringify(created).slice(0, 300)}`);
      const safari = new Safari(`${server}/session/${id}`);
      await pause(3000);
      await safari.#arrived(new URL(url).origin).catch(async (error: unknown) => {
        await safari.close().catch(ignore);
        throw error;
      });
      return safari;
    } catch (error) {
      // Appium now and then finds no page in a Safari it has only just started ("none of
      // them had pages"), or leaves it on its start page, where no script is answered.
      // Safari is up by the second time.
      if (tries <= 1) throw error;
      notice("Safari was opened twice", String(error).slice(0, 400));
      await pause(5000);
      return Safari.open(server, udid, url, tries - 1);
    }
  }

  // The page that was asked for is there once it says where it is.
  async #arrived(start: string, limit = 20_000, waited = 0): Promise<void> {
    const at = await this.page("return location.href;");
    if (typeof at === "string" && at.startsWith(start)) return;
    if (waited >= limit) throw new Error(`Safari stands at ${String(at)}`);
    await pause(1000);
    await this.#arrived(start, limit, waited + 1000);
  }

  #call(method: string, path: string, body?: unknown): Promise<unknown> {
    return send(`${this.#session}${path}`, method, body);
  }

  async #enter(wanted: "NATIVE_APP" | "WEBVIEW"): Promise<void> {
    if (this.#context === wanted) return;
    const contexts = await this.#call("GET", "/contexts");
    const names = (Array.isArray(contexts) ? contexts : []).map((context: unknown) =>
      typeof context === "string" ? context : (textAt(context, "id") ?? ""),
    );
    const name = names.find((entry) => entry.startsWith(wanted));
    if (name === undefined) throw new Error(`No ${wanted} context among ${names.join(", ")}`);
    await this.#call("POST", "/context", { name });
    this.#context = wanted;
  }

  /** Runs a function body in the page, and gives what it returns. */
  async page(script: string): Promise<unknown> {
    await this.#enter("WEBVIEW");
    return this.#call("POST", "/execute/sync", { script, args: [] });
  }

  async #ids(what: What): Promise<string[]> {
    await this.#enter("NATIVE_APP");
    const found = await this.#call("POST", "/elements", {
      using: "-ios predicate string",
      value: predicate(what),
    });
    return (Array.isArray(found) ? found : []).flatMap((entry: unknown) => {
      const id = isRecord(entry) ? entry[ELEMENT] : undefined;
      return typeof id === "string" ? [id] : [];
    });
  }

  /** The frames of what the phone has on screen of a kind, a name, or both. */
  async frames(what: What): Promise<Frame[]> {
    const ids = await this.#ids(what);
    const rects = await Promise.all(ids.map((id) => this.#call("GET", `/element/${id}/rect`)));
    return rects.map((rect) => frameOf(rect));
  }

  /** A press on the thing itself, where the phone would press it. False where there is none. */
  async press(what: What): Promise<boolean> {
    const id = (await this.#ids(what)).at(-1);
    if (id !== undefined) await this.#call("POST", `/element/${id}/click`, {});
    return id !== undefined;
  }

  /** A finger down and up at a point of the screen. */
  async tap(x: number, y: number): Promise<void> {
    await this.#enter("NATIVE_APP");
    await this.#call("POST", "/execute/sync", { script: "mobile: tap", args: [{ x, y }] });
  }

  #finger(actions: readonly unknown[]): Promise<unknown> {
    const finger = { type: "pointer", id: "finger", parameters: { pointerType: "touch" }, actions };
    return this.#call("POST", "/actions", { actions: [finger] });
  }

  /** The same finger as a row of pointer actions, which is another road into the phone. */
  async touch(x: number, y: number): Promise<void> {
    await this.#enter("NATIVE_APP");
    await this.#finger([
      { type: "pointerMove", duration: 0, x: Math.round(x), y: Math.round(y) },
      { type: "pointerDown", button: 0 },
      { type: "pause", duration: 90 },
      { type: "pointerUp", button: 0 },
    ]);
  }

  /** A finger put down at one point of the screen, moved to another, and lifted. */
  async slide(from: Point, to: Point): Promise<void> {
    await this.#enter("NATIVE_APP");
    const at = (point: Point, duration: number): unknown => ({
      type: "pointerMove",
      duration,
      x: Math.round(point.x),
      y: Math.round(point.y),
    });
    await this.#finger([
      at(from, 0),
      { type: "pointerDown", button: 0 },
      { type: "pause", duration: 120 },
      at(to, 500),
      { type: "pause", duration: 120 },
      { type: "pointerUp", button: 0 },
    ]);
  }

  /** A finger put down at `from`, moved up or down the screen to `to`, and lifted. */
  drag(x: number, from: number, to: number): Promise<void> {
    return this.slide({ x, y: from }, { x, y: to });
  }

  /** Loads a page afresh. The page's context is found again after it. */
  /**
   * Goes to a page, and waits until Safari stands there. Once the call came back with the
   * page before still there, three seconds later too: the scripts of the next step then ran
   * in the wrong page. Safari is sent a second time when that happens.
   */
  async go(url: string, tries = 2): Promise<void> {
    await this.#enter("WEBVIEW");
    await this.#call("POST", "/url", { url });
    this.#context = "";
    try {
      await this.#arrived(url, 10_000);
    } catch (error) {
      if (tries <= 1) throw error;
      notice("Safari was sent to a page twice", `${url}: ${String(error).slice(0, 300)}`);
      await this.go(url, tries - 1);
    }
  }

  /** The whole screen, the keyboard and Safari's bars included. */
  async screenshot(file: string): Promise<void> {
    await this.#enter("NATIVE_APP");
    const picture = await this.#call("GET", "/screenshot");
    if (typeof picture === "string") writeFileSync(file, Buffer.from(picture, "base64"));
  }

  /** What the phone has on screen, as the tree assistive technology is given. */
  async source(file?: string): Promise<string> {
    await this.#enter("NATIVE_APP");
    const tree = await this.#call("GET", "/source");
    const text = typeof tree === "string" ? tree : "";
    if (file !== undefined) writeFileSync(file, text);
    return text;
  }

  async close(): Promise<void> {
    await this.#call("DELETE", "");
  }
}
