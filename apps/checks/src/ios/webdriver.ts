import { request } from "node:http";
import { isRecord } from "../json.ts";

// One WebDriver call: JSON over HTTP, and the `value` of the answer. No client library.

function valueOf(text: string, status: number, what: string): unknown {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(`${what}: ${String(status)} ${text.slice(0, 300)}`);
  }
  const value = isRecord(parsed) ? parsed.value : undefined;
  if (status < 400) return value;
  const message = isRecord(value) && typeof value.message === "string" ? value.message : text;
  throw new Error(`${what}: ${message.slice(0, 600)}`);
}

// `fetch` gives up after five minutes without an answer, and the first session of a run
// builds the agent Appium puts on the phone, which can take longer.
export function send(url: string, method: string, body?: unknown): Promise<unknown> {
  const payload = body === undefined ? undefined : JSON.stringify(body);
  return new Promise((resolve, reject) => {
    const headers = { "content-type": "application/json" };
    const sent = request(url, { method, headers }, (response) => {
      let text = "";
      response.setEncoding("utf8");
      response.on("data", (chunk: string) => {
        text += chunk;
      });
      response.on("end", () => {
        try {
          resolve(valueOf(text, response.statusCode ?? 500, `${method} ${url}`));
        } catch (error) {
          reject(error instanceof Error ? error : new Error(String(error)));
        }
      });
    });
    sent.on("error", reject);
    sent.end(payload);
  });
}
