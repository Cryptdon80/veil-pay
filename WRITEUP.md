# VeilPay. Confidential invoices for BNB Chain.

BNB Chain Privacy Hackathon, Zama confidential finance track. Confidential invoice settlement on BNB Smart Chain testnet, chain 97: commit on BNB, encrypt the amount with Zama FHE, reveal only the verdict, grant the auditor bounded access.

## VeilPay: prove the invoice was paid, keep the deal private

Public blockchains make every supplier payment public research for competitors. Amounts, margins and relationships sit in the open forever. But total secrecy breaks the other side of business: lenders, auditors and counterparties still need proof.

VeilPay commits to an invoice before payment, then discloses by audience. The public packet proves a payment happened in a stated amount band. The lender packet proves paid in full and on time, building a payment behaviour record without handing over the book. The counterparty sees the agreed terms. A named auditor sees the full record for a bounded check. A weighted privacy score and leakage warnings show the cost of every field revealed, and tampering with a packet fails verification.

Proof and roadmap: the disclosure model, commitment, packets, verification and proof desk run in the live build today. The roadmap upgrades the commitment layer with the chosen partner track stack, anchors the commitment on BNB Smart Chain testnet, and adds expiring auditor viewing permission with an access log.

Flow: commit a sample invoice, record payment, switch from public to auditor and watch the veil lift field by field, export the packet, tamper with it, watch verification fail.

Signature mechanism, Packet Passport: each packet is stamped with its audience door, exact field set and expiry sealed into a digest. The four doors matrix shows every field against public, lender, counterparty and auditor. The union check prices what one reader learns by holding two or more audience packets at once, in privacy points, before anything is sent. Verify runs integrity, audience fit, field set digest, expiry and door match, and tampering fails closed.


Signature mechanism, disclosure optimiser: choose an audience and a purpose, for example lender plus prove one invoice is settled, or counterparty plus confirm receipt. The optimiser recommends the minimum field set that purpose needs, shows the privacy score before and after trimming the audience preset, names every dropped field with its leakage heat, and runs a union leak check against another door the same reader might also hold. If a purpose needs fields outside the chosen door, the optimiser refuses to widen quietly and names the narrowest door that covers it. One tap issues the minimum set as a Packet Passport packet, stamped with the trimmed field set, and verification passes on the trimmed packet and fails if a dropped field is added back. Demo: counterparty, confirm receipt. The preset reveals six fields including the exact amount. The optimiser keeps invoice ID, payee and currency, drops payer, exact amount and due date, and the privacy score rises before anything is sent.
