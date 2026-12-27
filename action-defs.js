// Shared action definitions for the page (site-actions.js) and the bridge
// (bridge/bridge-actions.js). Same names, same schemas, same pure checks,
// so the network instructions fit both routes. All three are reads: they
// measure what they are given and change nothing.
import { auditContrast, auditStructure, auditTargets } from "./checks.js";

const textElement = {
  type: "object",
  additionalProperties: false,
  required: ["name", "foreground", "background"],
  properties: {
    name: { type: "string", description: "Element name, for example Destructive button." },
    foreground: { type: "string", description: "Text color as #rrggbb." },
    background: { type: "string", description: "Background color as #rrggbb." },
    fontSizePx: { type: "number", description: "Font size in px, default 16." },
    bold: { type: "boolean", description: "True if the text is bold." },
  },
};

export function auditActionDefinitions(extra = {}) {
  return [
    {
      name: "audit_contrast",
      description:
        "Measure WCAG 2.2 AA contrast ratios for text elements with #rrggbb foreground and background colors. Returns findings with measured ratios, the required ratio, and a fix. With no elements, audits the built-in Dreamvalian fixture. Changes nothing.",
      effect: "read",
      ...extra,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          elements: { type: "array", items: textElement, maxItems: 200 },
        },
      },
      execute: (args) => auditContrast(args ?? {}),
    },
    {
      name: "audit_targets",
      description:
        "Measure tap target sizes against the 44px minimum. Give elements with name, widthPx and heightPx. Returns findings with measured sizes and a fix. With no elements, audits the built-in Dreamvalian fixture. Changes nothing.",
      effect: "read",
      ...extra,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          elements: {
            type: "array",
            maxItems: 200,
            items: {
              type: "object",
              additionalProperties: false,
              required: ["name", "widthPx", "heightPx"],
              properties: {
                name: { type: "string" },
                widthPx: { type: "number" },
                heightPx: { type: "number" },
              },
            },
          },
          minPx: { type: "number", description: "Minimum size in px, default 44." },
        },
      },
      execute: (args) => auditTargets(args ?? {}),
    },
    {
      name: "audit_structure",
      description:
        "Check heading order, image alt text, and input labels. Give headings as level numbers in order, images with name and alt (omit alt if missing), inputs with name and label (omit label if missing). Returns findings with the standard and a fix. With no arguments, audits the built-in Dreamvalian fixture. Changes nothing.",
      effect: "read",
      ...extra,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          headings: { type: "array", items: { type: "integer" }, maxItems: 200 },
          images: {
            type: "array",
            maxItems: 200,
            items: {
              type: "object",
              additionalProperties: false,
              required: ["name"],
              properties: {
                name: { type: "string" },
                alt: { type: "string", description: "Alt text, omit the field if the image has no alt attribute. Empty string means decorative." },
              },
            },
          },
          inputs: {
            type: "array",
            maxItems: 200,
            items: {
              type: "object",
              additionalProperties: false,
              required: ["name"],
              properties: {
                name: { type: "string" },
                label: { type: "string", description: "Label text, omit the field if the input has no label." },
              },
            },
          },
        },
      },
      execute: (args) => auditStructure(args ?? {}),
    },
  ];
}
