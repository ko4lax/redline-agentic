import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  auditAll,
  auditContrast,
  checkAltText,
  checkHeadings,
  checkLabels,
  checkTapTargets,
  contrastRatio,
} from "../checks.js";
import { registerActions as registerPage } from "../site-actions.js";
import { registerActions as registerBridge } from "../bridge/bridge-actions.js";
import { ActionRegistry } from "../runtime/actions.js";

const near = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 0.05, `${actual} not near ${expected}`);

test("contrast ratios match the hand-measured Dreamvalian review", () => {
  near(contrastRatio("#0a5c7a", "#ff0000"), 1.86);
  near(contrastRatio("#ffffff", "#0fa9e3"), 2.69);
  near(contrastRatio("#0a5c7a", "#ffd700"), 5.3);
  near(contrastRatio("#a9dcf5", "#2b5a73"), 5.06);
  near(contrastRatio("#000000", "#ffffff"), 21);
});

test("fixture audit flags exactly the two known failures", () => {
  const fixture = JSON.parse(
    readFileSync(new URL("../fixtures/dreamvalian-buttons.json", import.meta.url), "utf8"),
  );
  const result = auditAll({
    elements: fixture.text,
  });
  // auditAll with only text elements still runs fixture targets/structure,
  // which pass, so findings are the two contrast failures.
  assert.equal(result.ok, true);
  assert.equal(result.findings.length, 2);
  assert.deepEqual(
    result.findings.map((f) => f.element).sort(),
    ["Destructive button", "Secondary button"],
  );
  assert.ok(result.findings.some((f) => f.measured.startsWith("1.86:1")));
  assert.ok(result.findings.some((f) => f.measured.startsWith("2.69:1")));
});

test("one audit call with no arguments returns 1.86:1 and 2.69:1", () => {
  const result = auditContrast({});
  assert.equal(result.findings.length, 2);
  assert.ok(result.findings.every((f) => f.severity === "critical"));
});

test("tap targets, headings, alt text, labels", () => {
  assert.equal(checkTapTargets([{ name: "ok", widthPx: 160, heightPx: 44 }]).length, 0);
  assert.equal(checkTapTargets([{ name: "small", widthPx: 32, heightPx: 32 }]).length, 1);
  assert.equal(checkHeadings([1, 2, 3, 2]).length, 0);
  assert.equal(checkHeadings([1, 3]).length, 1);
  assert.equal(checkAltText([{ name: "hero", alt: null }, { name: "deco", alt: "" }]).length, 1);
  assert.equal(checkLabels([{ name: "email", label: null }, { name: "name", label: "Name" }]).length, 1);
});

test("bad colors are refused, not guessed", () => {
  const result = auditContrast({
    elements: [{ name: "x", foreground: "red", background: "#ffffff" }],
  });
  assert.equal(result.ok, false);
  assert.match(result.reason, /#rrggbb/);
});

function collect(register) {
  const defs = [];
  register({ register: (d) => defs.push(d) });
  return defs;
}

test("page actions: three reads, fixture proof through the action", () => {
  const defs = collect(registerPage);
  assert.deepEqual(
    defs.map((d) => d.name),
    ["audit_contrast", "audit_targets", "audit_structure"],
  );
  assert.ok(defs.every((d) => d.effect === "read"));
  const result = defs[0].execute({});
  assert.ok(result.findings.some((f) => f.measured.startsWith("1.86:1")));
  assert.ok(result.findings.some((f) => f.measured.startsWith("2.69:1")));
});

test("bridge actions: same reads shared with every caller origin", () => {
  const defs = collect(registerBridge);
  assert.deepEqual(
    defs.map((d) => d.name),
    ["audit_contrast", "audit_targets", "audit_structure"],
  );
  for (const d of defs) {
    assert.equal(d.effect, "read");
    assert.equal(d.availability, "bridge");
    assert.deepEqual(d.callerOrigins, ["*"]);
  }
  const result = defs[0].execute({
    elements: [{ name: "Peer button", foreground: "#ffffff", background: "#0fa9e3" }],
  });
  assert.equal(result.findings.length, 1);
  assert.ok(result.findings[0].measured.startsWith("2.69:1"));
});

test("all actions register in the real runtime registry", () => {
  // Regression: audit_structure used type ["string", "null"], which
  // checkSchema rejects, so bridge and assistant boot both died live.
  for (const register of [registerPage, registerBridge]) {
    const registry = new ActionRegistry();
    const scope = { base: "https://redline.example", network: "redline" };
    register({ register: (d) => registry.register(scope, d) });
    assert.equal(registry.catalog(scope).length, 3);
  }
});
