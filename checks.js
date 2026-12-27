// Redline deterministic checks, ported from the Nebius build
// (workspace/hackathons/nebius-2027/redline/src/checks.ts). Pure functions,
// no model, no network. Every finding carries a measured value and the
// standard it violates, so a report cannot invent a problem.

export const DREAMVALIAN_FIXTURE = {
  source:
    "Dreamvalian's Place UI Kit, Figma review 2026-12-21. Hand measured: Destructive 1.86:1, Secondary 2.69:1, Primary 5.3:1, Disabled 5.06:1. Buttons 160x44.",
  text: [
    { name: "Primary button", foreground: "#0a5c7a", background: "#ffd700" },
    { name: "Secondary button", foreground: "#ffffff", background: "#0fa9e3" },
    { name: "Destructive button", foreground: "#0a5c7a", background: "#ff0000" },
    { name: "Disabled button", foreground: "#a9dcf5", background: "#2b5a73" },
  ],
  targets: [
    { name: "Primary button", widthPx: 160, heightPx: 44 },
    { name: "Secondary button", widthPx: 160, heightPx: 44 },
    { name: "Destructive button", widthPx: 160, heightPx: 44 },
    { name: "Disabled button", widthPx: 160, heightPx: 44 },
  ],
  headings: [1, 2],
  images: [],
  inputs: [],
};

function luminance(hex) {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4),
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(foreground, background) {
  const [light, dark] = [luminance(foreground), luminance(background)].sort(
    (a, b) => b - a,
  );
  return (light + 0.05) / (dark + 0.05);
}

const HEX = /^#[0-9a-fA-F]{6}$/;

// WCAG 2.2 AA: 4.5:1 normal text, 3:1 large text (24px+, or 18.66px+ bold).
export function checkContrast(elements = []) {
  const findings = [];
  for (const el of elements) {
    if (!HEX.test(el.foreground ?? "") || !HEX.test(el.background ?? "")) {
      return {
        ok: false,
        reason: `Element "${el.name ?? "unnamed"}" needs foreground and background as #rrggbb hex colors.`,
        field: "elements",
      };
    }
    const ratio = contrastRatio(el.foreground, el.background);
    const large =
      (el.fontSizePx ?? 16) >= 24 || (!!el.bold && (el.fontSizePx ?? 16) >= 18.66);
    const required = large ? 3 : 4.5;
    if (ratio < required) {
      findings.push({
        check: "contrast",
        severity: ratio < 3 ? "critical" : "major",
        element: el.name,
        measured: `${ratio.toFixed(2)}:1 (${el.foreground} on ${el.background})`,
        standard: `WCAG 2.2 AA requires ${required}:1 for ${large ? "large" : "normal"} text`,
        fix: `Darken the background or lighten the text until the pair reaches ${required}:1`,
      });
    }
  }
  return findings;
}

// 44px minimum touch target (Apple HIG, Material is 48dp).
export function checkTapTargets(elements = [], minPx = 44) {
  return elements
    .filter((el) => el.widthPx < minPx || el.heightPx < minPx)
    .map((el) => ({
      check: "tap-target",
      severity: "major",
      element: el.name,
      measured: `${el.widthPx}x${el.heightPx}px`,
      standard: `Touch targets should be at least ${minPx}x${minPx}px`,
      fix: `Grow the hit area to ${minPx}px in both dimensions, padding counts`,
    }));
}

export function checkHeadings(levels = []) {
  const findings = [];
  for (let i = 1; i < levels.length; i++) {
    if (levels[i] > levels[i - 1] + 1) {
      findings.push({
        check: "heading-order",
        severity: "minor",
        element: `heading ${i + 1}`,
        measured: `h${levels[i - 1]} followed by h${levels[i]}`,
        standard: "Heading levels should increase by one at a time",
        fix: `Change the h${levels[i]} to h${levels[i - 1] + 1} or add the missing level`,
      });
    }
  }
  return findings;
}

export function checkAltText(images = []) {
  return images
    .filter((img) => img.alt === null || img.alt === undefined)
    .map((img) => ({
      check: "alt-text",
      severity: "major",
      element: img.name,
      measured: "no alt attribute",
      standard: "WCAG 2.2 1.1.1: non-text content needs a text alternative",
      fix: 'Add alt text describing the image, or alt="" if purely decorative',
    }));
}

export function checkLabels(inputs = []) {
  return inputs
    .filter((input) => !input.label)
    .map((input) => ({
      check: "input-label",
      severity: "critical",
      element: input.name,
      measured: "no associated label",
      standard: "WCAG 2.2 1.3.1 and 4.1.2: inputs need a programmatic label",
      fix: "Add a visible label element linked with for/id, placeholder alone does not count",
    }));
}

// The three website_* action bodies. Each returns {ok, findings, checked}
// or {ok: false, reason, field} on refused input. No state changes.

export function auditContrast(args = {}) {
  const elements = args.elements ?? DREAMVALIAN_FIXTURE.text;
  const result = checkContrast(elements);
  if (!Array.isArray(result)) return result;
  return { ok: true, check: "contrast", checked: elements.length, findings: result };
}

export function auditTargets(args = {}) {
  const elements = args.elements ?? DREAMVALIAN_FIXTURE.targets;
  return {
    ok: true,
    check: "tap-target",
    checked: elements.length,
    findings: checkTapTargets(elements, args.minPx ?? 44),
  };
}

export function auditStructure(args = {}) {
  const headings = args.headings ?? DREAMVALIAN_FIXTURE.headings;
  const images = args.images ?? DREAMVALIAN_FIXTURE.images;
  const inputs = args.inputs ?? DREAMVALIAN_FIXTURE.inputs;
  return {
    ok: true,
    check: "structure",
    checked: headings.length + images.length + inputs.length,
    findings: [
      ...checkHeadings(headings),
      ...checkAltText(images),
      ...checkLabels(inputs),
    ],
  };
}

export function auditAll(args = {}) {
  const parts = [auditContrast(args), auditTargets(args), auditStructure(args)];
  const refused = parts.find((p) => !p.ok);
  if (refused) return refused;
  return {
    ok: true,
    checked: parts.reduce((n, p) => n + p.checked, 0),
    findings: parts.flatMap((p) => p.findings),
  };
}
