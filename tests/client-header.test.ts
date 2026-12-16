import { afterEach, describe, expect, it, vi } from "vitest";
import { createZenrowsTools } from "../src/index.js";

const url = "https://example.com/";
const options = { toolCallId: "1", messages: [], context: {} };

/** Stubs fetch and returns the requests the tools send to Zenrows. */
function captureRequests(body: string, contentType: string): Request[] {
  const sent: Request[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      sent.push(new Request(input, init));
      return new Response(body, { status: 200, headers: { "Content-Type": contentType } });
    }),
  );
  return sent;
}

describe("X-ZenRows-Client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ["scrapeUrl", "# Title", "text/plain"],
    ["extractData", JSON.stringify({ title: "Lamp" }), "application/json"],
    ["takeScreenshot", "PNG", "image/png"],
  ] as const)(
    "%s sends X-ZenRows-Client: vercel without custom_headers",
    async (name, body, type) => {
      const sent = captureRequests(body, type);
      const tools = createZenrowsTools({ apiKey: "test-key" });

      await tools[name].execute?.({ url }, options);

      expect(sent).toHaveLength(1);
      const [request] = sent;
      expect(request?.headers.get("X-ZenRows-Client")).toBe("vercel");
      expect(new URL(request?.url ?? "").searchParams.has("custom_headers")).toBe(false);
    },
  );
});
