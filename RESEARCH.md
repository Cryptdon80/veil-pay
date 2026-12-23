# Research notes, 23 Dec 2026

## Event

- BNB Chain Privacy Hackathon runs online from 15 Dec 2026 to 15 Jan 2027. Submissions close 15 Jan 2027 at 23:59 UTC. Judging ends 22 Jan 2027.
- $65,000 in base prizes across nine partner tracks. Five tracks carry $10,000 each: NEAR Intents confidential intents, Zama confidential onchain finance with FHE on BNB Smart Chain testnet, Shielded Labs and NoirWallet bringing ZEC to BNB Chain, AnomaPay privacy usability, and Nym mixnet routing. Flap and Four.meme carry $5,000 each. Privacy Pools and Hinkal carry $2,500 each for private payments, swaps, yield and flows such as payroll, merchant checkout and treasury tools.
- Entry needs registration on HackQuest, then codebase, app website, an X post introducing the product and a video pitch.
- Source: BNB Chain blog, Introducing the BNB Chain Privacy Hackathon With $65,000 in Base Prizes, 15 Dec 2026. Track summaries cross checked against BSC News and Blockchain News coverage the same week.

## Problem research

- Public chain B2B payments expose invoice amounts and business relationships to competitors. Privacy guides for invoice systems converge on the same pattern: invoice as a hashed commitment off chain, proof that payment logic holds, selective disclosure for auditors and compliance.
- Confidential document research makes the same point from the credential side: anchor a commitment, reveal chosen fields per use, prove constraints such as an amount range over hidden fields, and let the verifier see only the verdict.
- Auditable privacy research stresses the tension judges will probe: hidden sender, receiver and amount, with a designated auditor able to verify compliance. VeilPay answers with bounded auditor disclosure instead of total secrecy or total exposure.

## Winner standard applied

- One metaphor everywhere: the veil. Fields are shown or veiled, audiences lift different parts of it.
- Mechanism in the headline: prove paid, keep the deal private, amount band instead of exact amount.
- Seeded demo that proves itself in ten seconds: committed, paid, lender view loaded, packet ready to verify.
- Failure path on screen: tamper button, late payment statement, part paid state.
- Honesty as a feature: simulator label on the page, in every packet and in the README.
- Premium dark finance UI, dotted grid, proof pill, tilted stat cards, 3D rings and tilt, hamburger to X menu with word links and small arrows, modern SVG icons, no em dash anywhere.

## Risks and open questions

- Which partner track gives a solo builder the best odds before 15 Jan 2027. Zama FHE is the closest confidential finance fit but the heaviest integration. Hinkal and Privacy Pools are smaller pools with private payment flows closer to this model.
- Eligibility, payout route and any KYC at prize claim stage must be confirmed on HackQuest before heavy integration work.
- Real cryptography must replace the demo hash. Nothing in this prototype should be presented as a zero knowledge proof or FHE.
