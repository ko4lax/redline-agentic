// Handshake test: fake bridge frame speaking nsdeploy-actions-v1 exactly
// as runtime/action-transport.js serveActionBridge does, backed by the
// real bridge action definitions. Proves the peer client logic; the live
// cross-origin frame load still needs a real browser or deployed hosts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { connectBridge } from "./bridge-client.js";
import { registerActions } from "../redline-agentic/bridge/bridge-actions.js";

const defs = [];
registerActions({ register: (d) => defs.push(d) });

function fakeBrowser() {
  const listeners = new Set();
  const win = {
    addEventListener: (type, fn) => listeners.add(fn),
    removeEventListener: (type, fn) => listeners.delete(fn),
  };
  const frame = {
    contentWindow: null,
    remove() {},
  };
  // Bridge side: announces ready, accepts connect, serves catalog/execute.
  frame.contentWindow = {
    postMessage(message, _origin, ports) {
      assert.equal(message.protocol, "nsdeploy-actions-v1");
      assert.equal(message.type, "connect");
      const port = ports[0];
      port.onmessage = async ({ data }) => {
        try {
          if (data.type === "catalog") {
            port.postMessage({ id: data.id, ok: true, value: defs.map(({ name, effect, availability }) => ({ name, effect, availability })) });
            return;
          }
          const entry = defs.find((d) => d.name === data.name);
          if (!entry) throw new Error("Action is not exposed to this caller.");
          const value = await entry.execute(data.args, { requestId: data.requestId });
          port.postMessage({ id: data.id, ok: true, value });
        } catch (error) {
          port.postMessage({ id: data.id, ok: false, error: String(error.message || error) });
        }
      };
    },
  };
  const doc = {
    createElement: () => frame,
    body: {
      append() {
        // Bridge announces ready once loaded.
        queueMicrotask(() => {
          for (const fn of listeners) {
            fn({
              source: frame.contentWindow,
              origin: "http://127.0.0.1:8092",
              data: { protocol: "nsdeploy-actions-v1", type: "ready" },
            });
          }
        });
      },
    },
  };
  return { doc, win };
}

test("peer client: catalog then measured findings over the port", async () => {
  const { doc, win } = fakeBrowser();
  const client = await connectBridge("http://127.0.0.1:8092/bridge/action-bridge.html", { document: doc, window: win });
  const catalog = await client.request("catalog");
  assert.deepEqual(catalog.map((a) => a.name), ["audit_contrast", "audit_targets", "audit_structure"]);
  const contrast = await client.request("execute", {
    name: "audit_contrast",
    requestId: "test-contrast",
    args: { elements: [{ name: "Peer button", foreground: "#ffffff", background: "#0fa9e3" }] },
  });
  assert.equal(contrast.findings.length, 1);
  assert.ok(contrast.findings[0].measured.startsWith("2.69:1"));
  const targets = await client.request("execute", {
    name: "audit_targets",
    requestId: "test-targets",
    args: { elements: [{ name: "Close icon", widthPx: 32, heightPx: 32 }] },
  });
  assert.equal(targets.findings.length, 1);
  assert.equal(targets.findings[0].measured, "32x32px");
  client.close();
});
