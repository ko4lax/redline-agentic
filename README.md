# Redline Agentic

An accessibility auditor other agents can call. Measured WCAG findings,
no API key, no server.

Live: https://redline-agentic.vercel.app
Peer demo, a second origin auditing itself through Redline's bridge:
https://redline-peer-demo.vercel.app

Checks are deterministic code. The agent layer routes and explains, and
runs on the visitor's own model key. The three checks are declarative
website_* actions, shared with peer sites through the bridge. The model
never measures anything, so the numbers are exact, not estimates.

## Network

- Front agent: auditor, delegates to specialists
- contrast: website_audit_contrast, WCAG 2.2 AA ratios
- targets: website_audit_targets, 44px minimum
- structure: website_audit_structure, heading order, alt text, labels
- Bridge shared reads: same three actions, callerOrigins "*", they only
  measure what the caller sends or the public fixture

Invalid input is refused with an error, never guessed.

## Run the tests

```shell
node --test "tests/*.test.mjs"
```

8 tests. The fixture flags exactly 1.86:1 and 2.69:1, pinned to hand
measurement.

## Files

- checks.js: pure deterministic checks, fixture included
- action-defs.js: shared action definitions for page and bridge
- site-actions.js, bridge/bridge-actions.js: registration, reads only
- redline.hocon: network source, redline.network.json is generated, never hand edit
- agent-manifest.json: network description for discovery
- peer-demo/: standalone page that loads the bridge cross-origin and audits itself
- fixtures/dreamvalian-buttons.json: hand-measured fixture, 1.86:1 and 2.69:1
- runtime/: third-party browser runtime, see Credits

## Credits and disclosure

Built solo in December 2026: deterministic checks 22 Dec, agent network,
bridge, and peer demo 26 Dec. Entered in the Zyrelyx Global AI Hackathon
and the Cognizant Open Agentic Web Challenge.

The browser runtime in runtime/ is copied untouched from
cognizant-ai-labs/agentic-web at commit 3655714, Apache License 2.0, see
runtime/LICENSE.txt. Everything else is MIT, see LICENSE.
