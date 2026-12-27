# Peer demo: another site calls Redline

Built 2026-12-26, deployed https://redline-peer-demo.vercel.app/?autorun=1&redline=https://redline-agentic.vercel.app/

`index.html` is a standalone page on its own origin. It loads Redline's
`bridge/action-bridge.html` in a hidden frame, runs the same
`nsdeploy-actions-v1` handshake the runtime uses, asks for the catalog,
then executes `audit_contrast` and `audit_targets` on its own elements.
It carries no copy of the check code and needs no model or key. That
proves the bridge shared reads work for a caller that is not Redline,
which is the peer story the submission video needs.

## Run the pair locally

Two origins on one machine, different host names so they count as
cross-origin:

```shell
node ../reference/skills/agentify-website/scripts/serve_site.mjs ../redline-agentic --port 8092 --open-as 127.0.0.1
python3 -m http.server 8093 --bind 127.0.0.1 --directory .
```

Open `http://localhost:8093/?autorun=1`. Expected: catalog lists
`audit_contrast, audit_targets, audit_structure`, then two findings,
Peer button at 2.69:1 and Close icon at 32x32px under the 44px minimum.
The Redline URL field takes the deployed URL later, or pass
`?redline=https://.../`.

## Verified 2026-12-26, and what is not

- `node --test bridge-client.test.mjs`: pass. Client handshake, catalog,
  and both executes return the real measured findings (2.69:1, 32x32px)
  against a fake frame speaking the bridge protocol with the real
  bridge action definitions behind it.
- `check_partner.mjs http://127.0.0.1:8092/redline --origin http://localhost:8093`:
  OK, can be called from that origin, all public files 200.
- Redline tests still 7 pass, 0 fail.
- Not verified: live cross-origin frame load in a real browser. The VM
  browser rejects localhost origins, so this closes at deploy time with
  the check above, or in Koala's Chrome with the pair served locally.

## Deploy shape, ready for Koala's go

- `../redline-agentic/vercel.json` now carries the hosting headers from
  the reference bundle guide: CORS `*` on the public manifest files,
  sandbox-worker CSP, and no frame blocking on `bridge/`.
- Deploy Redline as its own Vercel project, then run
  `check_partner.mjs https://<host>/redline --origin https://<peer-host>`
  and open this page with `?redline=https://<host>/`.
- Peer page can ship as a second static project or a subpath page on a
  different host. Same host would not prove cross-origin.
