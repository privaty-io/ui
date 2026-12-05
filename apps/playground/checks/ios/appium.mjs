// The WebDriver calls a check needs, against an Appium server that drives Safari in the iOS
// Simulator. No client library: the protocol is JSON over HTTP.
//
// Safari is two things to Appium. The page is the web context, where a script runs. The
// phone is the native context, where a touch is a real one and the keyboard can be found.
import { writeFileSync } from "node:fs";
import { request } from "node:http";

const ELEMENT = "element-6066-11e4-a52e-4f735466cecf";

// `fetch` gives up after five minutes without an answer, and the first session builds the
// agent Appium installs on the phone, which can take longer.
function send(server, method, path, body) {
  const payload = body === undefined ? undefined : JSON.stringify(body);
  return new Promise((resolve, reject) => {
    const sent = request(
      `${server}${path}`,
      { method, headers: { "content-type": "application/json" } },
      (response) => {
        let text = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => (text += chunk));
        response.on("end", () => {
          let value;
          try {
            ({ value } = JSON.parse(text));
          } catch {
            reject(new Error(`${method} ${path}: ${response.statusCode} ${text.slice(0, 300)}`));
            return;
          }
          if ((response.statusCode ?? 500) >= 400) {
            reject(new Error(`${method} ${path}: ${value?.message ?? text.slice(0, 300)}`));
          } else resolve(value);
        });
      },
    );
    sent.on("error", reject);
    sent.end(payload);
  });
}

/** Opens Safari on the simulator `udid` at `url`, and gives the calls of that session. */
export async function openSafari(server, udid, url) {
  const created = await send(server, "POST", "/session", {
    capabilities: {
      alwaysMatch: {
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
      },
    },
  });
  const call = (method, path, body) =>
    send(server, method, `/session/${created.sessionId}${path}`, body);
  return sessionOf(call, created.capabilities);
}

function sessionOf(call, capabilities) {
  let current = "";
  const enter = async (wanted) => {
    if (current === wanted) return;
    const contexts = await call("GET", "/contexts");
    const name = contexts.find((context) => String(context.id ?? context).startsWith(wanted));
    if (name === undefined)
      throw new Error(`No ${wanted} context among ${JSON.stringify(contexts)}`);
    await call("POST", "/context", { name: name.id ?? name });
    current = wanted;
  };
  return {
    capabilities,
    /** Runs a function body in the page. */
    async page(script, ...args) {
      await enter("WEBVIEW");
      return call("POST", "/execute/sync", { script, args });
    },
    /** The frames of what the phone has on screen of a kind and a name, in points. */
    async frames(type, label) {
      await enter("NATIVE_APP");
      const named = label === undefined ? "" : ` AND label == ${JSON.stringify(label)}`;
      const found = await call("POST", "/elements", {
        using: "-ios predicate string",
        value: `type == "XCUIElementType${type}"${named}`,
      });
      return Promise.all(found.map((entry) => call("GET", `/element/${entry[ELEMENT]}/rect`)));
    },
    /** A finger down and up at a point of the screen. */
    async tap(x, y) {
      await enter("NATIVE_APP");
      await call("POST", "/execute/sync", { script: "mobile: tap", args: [{ x, y }] });
    },
    /** The whole screen, the keyboard and Safari's bars included. */
    async screenshot(file) {
      await enter("NATIVE_APP");
      writeFileSync(file, Buffer.from(await call("GET", "/screenshot"), "base64"));
    },
    /** What the phone has on screen, as the tree assistive technology is given. */
    async source(file) {
      await enter("NATIVE_APP");
      writeFileSync(file, await call("GET", "/source"));
    },
    close: () => call("DELETE", ""),
  };
}

export const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
