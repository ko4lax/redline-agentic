// Redline page. The human UI and the agent actions call the same methods
// on App.page, which wrap the pure checks in checks.js.
import {
  DREAMVALIAN_FIXTURE,
  auditAll,
  auditContrast,
  auditStructure,
  auditTargets,
} from "./checks.js";

export class App {
  static page = {
    getState() {
      return {
        fixture: DREAMVALIAN_FIXTURE,
        checks: ["contrast", "tap-target", "heading-order", "alt-text", "input-label"],
        standards: "WCAG 2.2 AA contrast, 44px tap targets, heading order, alt text, input labels",
      };
    },
    auditContrast: (args) => auditContrast(args),
    auditTargets: (args) => auditTargets(args),
    auditStructure: (args) => auditStructure(args),
    auditAll: (args) => auditAll(args),
  };
}

// Human UI wiring. Guarded so Node tests and the bridge frame can import
// this module without a page.
if (typeof document !== "undefined") {
  const render = (result) => {
    const list = document.querySelector("#findings");
    const summary = document.querySelector("#summary");
    if (!list || !summary) return;
    list.replaceChildren();
    if (!result.ok) {
      summary.textContent = result.reason;
      return;
    }
    summary.textContent =
      result.findings.length === 0
        ? `Checked ${result.checked} elements. No findings.`
        : `Checked ${result.checked} elements. ${result.findings.length} finding${result.findings.length === 1 ? "" : "s"}.`;
    for (const f of result.findings) {
      const li = document.createElement("li");
      const title = document.createElement("strong");
      title.textContent = `${f.element}: ${f.measured}`;
      const detail = document.createElement("span");
      detail.textContent = ` ${f.standard}. Fix: ${f.fix}.`;
      li.append(title, detail);
      list.append(li);
    }
  };

  document.querySelector("#run-fixture")?.addEventListener("click", () => {
    render(App.page.auditAll({}));
  });
  document.querySelector("#run-custom")?.addEventListener("click", () => {
    const fg = document.querySelector("#fg")?.value ?? "#ffffff";
    const bg = document.querySelector("#bg")?.value ?? "#0fa9e3";
    render(
      App.page.auditContrast({
        elements: [{ name: "Your text", foreground: fg, background: bg }],
      }),
    );
  });
  render(App.page.auditAll({}));
}
