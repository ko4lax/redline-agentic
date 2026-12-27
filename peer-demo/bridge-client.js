// Minimal bridge client, same handshake the runtime uses: wait for the
// bridge frame to announce ready, hand it a MessageChannel port, then
// send catalog and execute requests over that port.
// Protocol: nsdeploy-actions-v1, see redline-agentic/runtime/action-transport.js.
const protocol = "nsdeploy-actions-v1";

export function connectBridge(bridgeUrl, { document: doc = document, window: win = window } = {}) {
  return new Promise((resolve, reject) => {
    const origin = new URL(bridgeUrl).origin;
    const frame = doc.createElement("iframe");
    frame.hidden = true;
    frame.title = "Redline action bridge";
    frame.sandbox = "allow-scripts allow-same-origin";
    const pending = new Map();
    let seq = 0;
    let port = null;
    const timer = setTimeout(() => {
      cleanup();
      frame.remove();
      reject(new Error("Bridge did not answer in 10 seconds. Is Redline served at that URL?"));
    }, 10000);
    function cleanup() {
      clearTimeout(timer);
      win.removeEventListener("message", receive);
    }
    function receive(event) {
      if (event.source !== frame.contentWindow || event.origin !== origin) return;
      if (event.data?.protocol !== protocol || event.data?.type !== "ready") return;
      const channel = new MessageChannel();
      port = channel.port1;
      port.onmessage = ({ data }) => {
        const entry = pending.get(data?.id);
        if (!entry) return;
        pending.delete(data.id);
        data.ok ? entry.resolve(data.value) : entry.reject(new Error(data.error));
      };
      frame.contentWindow.postMessage({ protocol, type: "connect" }, origin, [channel.port2]);
      cleanup();
      resolve({
        request(type, payload = {}) {
          const id = ++seq;
          return new Promise((res, rej) => {
            pending.set(id, { resolve: res, reject: rej });
            port.postMessage({ ...payload, id, type });
          });
        },
        close() { port.close(); frame.remove(); },
      });
    }
    win.addEventListener("message", receive);
    frame.src = bridgeUrl;
    doc.body.append(frame);
  });
}
