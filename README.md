# CreditBridge

CreditBridge is a browser-local FinTech capstone. It uses synthetic identities, documents and records to illustrate how newcomers might organize international financial history for Canada.

## Preview and test

```sh
npm ci
npm run dev
npm run build
npm test
```

Open `http://127.0.0.1:5173`. Use `npm.cmd` in PowerShell when the script shim is blocked. Playwright starts a local Vite server. Set `$env:CREDITBRIDGE_BROWSER_CHANNEL = 'msedge'` to use an installed Edge browser. Build output is static. See the host SPA fallback in `vercel.json`.

After building, set `CREDITBRIDGE_TEST_PREVIEW=1` to run Playwright against the built site. Screenshots and traces are written under `test-results/`.

## Journey

Get Started creates or resumes the single local profile. Enter a synthetic name and edit the prefilled example email if needed. Confirm the financial origin in Credit, verify a prepared demonstration identity, and authorize retrieval. Retrieve and review the sample ledger, generate an illustrative estimate, then generate and open the Credit Passport. Passport contains a bound booklet, a comprehensive PDF, an archive of previous issues, and scoped local report access. Profile holds identity edits, consent, data export, sign-out and reset.

The store uses `creditbridge-journey-v2`. Reset clears it. The old prototype and previous React demo workspaces use separate keys. Demonstration methods require no identifier or bank credentials. Prior single-document results require a new financial authorization. Completed prior connections retain their records and issued Passport. The demo runs locally in the browser.

## Data and interpretation

- India's five detailed source records feed the same ledger across Home, Credit, issues and exports. Fields the source did not supply are explicitly identified in [PROJECT_SPEC.md](PROJECT_SPEC.md#approved-data-reconciliation). The unchanged scoring formula yields 695 for the default India ledger. The source's 768 / 900 is a separate illustrative reference.
- An issued booklet freezes the holder, verification, ledger and estimate. Changes invalidate dependent live results and revoke affected local permissions. Regeneration keeps past issues available for reading and export.
- Sharing stores a named recipient, scope, consent state, expiry and revocation locally. Active full permissions allow local preview and PDF download of the financial report. Summary scope shows identity and assessment. Recipients receive no email or external access.
- The three-beat public story uses a single procedural Canvas stage with scroll-controlled geometry and a closing call to action within two screen lengths. App interactions use Motion, SVG, CSS, and a Canvas paper-fold mesh. PDF generation loads on demand.

[Redesign and motion record](DESIGN_DIRECTIONS.md#burgundy--paper-workspace-redesign) · [Session handoff](SESSION_HANDOFF.md) · [Permanent project instructions](AGENTS.md) · [Functional specification](PROJECT_SPEC.md) · [Implementation and motion handoff](DEVELOPMENT_HANDOFF.md)