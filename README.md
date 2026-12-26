# VeilPay. Confidential invoices for BNB Chain.

BNB Chain Privacy Hackathon, Zama confidential finance track. Confidential invoice settlement on BNB Smart Chain testnet, chain 97: commit on BNB, encrypt the amount with Zama FHE, reveal only the verdict, grant the auditor bounded access.

Prove the invoice was paid. Keep the deal private.

VeilPay is a private invoice payment proof build with selective disclosure, built for the BNB Chain Privacy Hackathon confidential finance direction. A business commits to an invoice before payment, then shares a proof packet shaped for each audience. The public sees that a payment happened. A lender sees payment behaviour and an amount band. The counterparty sees the agreed terms. A named auditor sees the full record. Exact amount, memo, tax ID and wallet hint stay veiled unless the preset reveals them.

## Status

Working in this build: salted invoice commitment, four audience disclosure presets, amount band statements, weighted privacy score, leakage warnings, tamper evident proof packets, verification, and the proof desk tools (disclosure optimiser, lender scorecard, bounded access grants, milestone releases, leakage heatmap, receipt card and vault). Sample invoices show the flow end to end. Roadmap: partner track stack, BNB Chain anchoring, wallet connection and the HackQuest submission pack.

## Event facts used

- BNB Chain Privacy Hackathon, online, 15 Dec 2026 to 15 Jan 2027, submissions close 15 Jan 2027 at 23:59 UTC.
- $65,000 in base prizes across nine partner tracks, including Zama confidential onchain finance, NEAR Intents confidential intents, Hinkal and Privacy Pools private payments.
- Submission needs codebase, app website, an X post and a video pitch on HackQuest.
- Sources checked 23 Dec 2026: BNB Chain blog announcement and track summaries. See RESEARCH.md.

## Run it

Open index.html through any static server, for example:

    python3 -m http.server 8080

Then visit http://localhost:8080. No build step, no dependencies, no keys.

## Test it

    npm test

23 tests plus nav checks cover validation, commitment determinism and salt sensitivity, payment states, amount bands, audience disclosure, privacy scoring, statement truth, packet verification, tamper failure, commitment mismatch, leakage warnings, the packet roadmap note, and every proof desk tool.

## How the flow runs

1. Pick or edit a sample invoice and commit with a private salt.
2. Record a payment. Part payment and late payment show honestly in the statements.
3. Switch audiences and watch fields appear or stay veiled, with a weighted privacy score.
4. Copy or download the proof packet JSON.
5. Tamper with a copy and watch verification fail. Verify the honest packet, then verify again with the private invoice to check the commitment.

## Files

- index.html, styles.css: page and design system, cream and navy fintech theme with a dark mode switch, 3D rings and tilt card.
- core.js: pure disclosure logic, no DOM. desk-core.js: proof desk logic.
- app.js: studio, audience comparison and verification UI. plus.js: proof desk UI.
- veil-nav.css, veil-nav.js: shrinking navigation bar, mobile panel, theme switch.
- tests/: core, desk and nav automated tests.
- RESEARCH.md, WRITEUP.md, DEMO-SCRIPT.md, IDEAS.md, LESSONS.md, CHANGELOG.md.

## Next step to a real entry

Choose the partner track first, because the cryptography differs. Zama expects FHE on BNB Smart Chain testnet. Hinkal and Privacy Pools expect private payment flows. The disclosure model maps to each route. Next release steps: partner track stack, commitment anchored on testnet, and bounded, revocable auditor viewing permission with an access log.
