import { writeFileSync } from "node:fs";
import { isRecord, numberAt, textAt } from "../json.ts";
import { send } from "./webdriver.ts";

// Safari in the iOS Simulator, through an Appium server. Safari is two things to Appium. The
// page is the web context, where a script runs. The phone is the native context, where a
// touch is a real one and the keyboard can be found.

const ELEMENT = "element-6066-11e4-a52e-4f735466cecf";

/** Where something stands on the screen, in points. */
export interface Frame {
  x: number;
  y: number;
  width: number;
  height: number;
}

function frameOf(value: unknown): Frame {
  const [x, y, width, height] = ["x", "y", "width", "height"].map((key) => numberAt(value, key));
  return { x: x ?? 0, y: y ?? 0, width: width ?? 0, height: height ?? 0 };
}

const capabilities = (udid: string, url: string): Record<string, unknown> => ({
  platformName: "iOS",
  browserName: "Safari",
  "appium:automationName": "XCUITest",
  "appium:udid": udid,
  "appium:safariInitialUrl": url,
  "appium:newCommandTimeout": 300,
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
  static async open(server: string, udid: string, url: string): Promise<Safari> {
    const created = await send(`${server}/session`, "POST", {
      capabilities: { alwaysMatch: capabilities(udid, url) },
    });
    const id = textAt(created, "sessionId");
    if (id === undefined) throw new Error(`No session: ${JSON.stringify(created).slice(0, 300)}`);
    return new Safari(`${server}/session/${id}`);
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

  /** The frames of what the phone has on screen of a kind and, if given, a name. */
  async frames(type: string, label?: string): Promise<Frame[]> {
    await this.#enter("NATIVE_APP");
    const named = label === undefined ? "" : ` AND label == ${JSON.stringify(label)}`;
    const found = await this.#call("POST", "/elements", {
      using: "-ios predicate string",
      value: `type == "XCUIElementType${type}"${named}`,
    });
    const ids = (Array.isArray(found) ? found : []).flatMap((entry: unknown) => {
      const id = isRecord(entry) ? entry[ELEMENT] : undefined;
      return typeof id === "string" ? [id] : [];
    });
    const rects = await Promise.all(ids.map((id) => this.#call("GET", `/element/${id}/rect`)));
    return rects.map((rect) => frameOf(rect));
  }

  /** A finger down and up at a point of the screen. */
  async tap(x: number, y: number): Promise<void> {
    await this.#enter("NATIVE_APP");
    await this.#call("POST", "/execute/sync", { script: "mobile: tap", args: [{ x, y }] });
  }

  /** The whole screen, the keyboard and Safari's bars included. */
  async screenshot(file: string): Promise<void> {
    await this.#enter("NATIVE_APP");
    const picture = await this.#call("GET", "/screenshot");
    if (typeof picture === "string") writeFileSync(file, Buffer.from(picture, "base64"));
  }

  /** What the phone has on screen, as the tree assistive technology is given. */
  async source(file: string): Promise<void> {
    await this.#enter("NATIVE_APP");
    const tree = await this.#call("GET", "/source");
    if (typeof tree === "string") writeFileSync(file, tree);
  }

  async close(): Promise<void> {
    await this.#call("DELETE", "");
  }
}
