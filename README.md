# VeilPay

Prove the invoice was paid. Keep the deal private.

VeilPay is a private invoice payment proof prototype with selective disclosure, built for the BNB Chain Privacy Hackathon confidential finance direction. A business commits to an invoice before payment, then shares a proof packet shaped for each audience. The public sees that a payment happened. A lender sees payment behaviour and an amount band. The counterparty sees the agreed terms. A named auditor sees the full record. Exact amount, memo, tax ID and wallet hint stay veiled unless the preset reveals them.

## Honest status

This is a local simulator. There is no BNB Chain transaction, no wallet connection, no zero knowledge proof and no FHE in this build. The commitment and packet hashes are deterministic demo hashes that show the disclosure model and tamper behaviour. Sample invoices are invented. Registration, track choice and submission on HackQuest have not been done.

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

    node tests/core.test.mjs

16 tests cover validation, commitment determinism and salt sensitivity, payment states, amount bands, audience disclosure, privacy scoring, statement truth, packet verification, tamper failure, commitment mismatch, leakage warnings and the honesty label.

## How the demo flows

1. Pick or edit a sample invoice and commit with a private salt.
2. Record a payment. Part payment and late payment show honestly in the statements.
3. Switch audiences and watch fields appear or stay veiled, with a weighted privacy score.
4. Copy or download the proof packet JSON.
5. Tamper with a copy and watch verification fail. Verify the honest packet, then verify again with the private invoice to check the commitment.

## Files

- index.html, styles.css: page and design system, dark finance theme, hamburger to X menu.
- core.js: pure disclosure logic, no DOM.
- app.js: studio, audience comparison and verification UI.
- sleek-3d.css, sleek-3d.js: 3D rings, pointer tilt, floating depth.
- motion.css, motion.js: scroll reveal and hero motion, reduced motion safe.
- tests/core.test.mjs: automated tests.
- screenshots: laptop and mobile captures.
- RESEARCH.md, WRITEUP.md, DEMO-SCRIPT.md, IDEAS.md, LESSONS.md, CHANGELOG.md.

## Next step to a real entry

Choose the partner track first, because the cryptography differs. Zama expects FHE on BNB Smart Chain testnet. Hinkal and Privacy Pools expect private payment flows. The disclosure model transfers, the demo hash does not. Replace it with the track stack, anchor the commitment on testnet, and add bounded, revocable auditor viewing permission with an access log.
