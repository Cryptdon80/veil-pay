# Writeup draft, not submitted

## VeilPay: prove the invoice was paid, keep the deal private

Public blockchains make every supplier payment public research for competitors. Amounts, margins and relationships sit in the open forever. But total secrecy breaks the other side of business: lenders, auditors and counterparties still need proof.

VeilPay commits to an invoice before payment, then discloses by audience. The public packet proves a payment happened in a stated amount band. The lender packet proves paid in full and on time, building a payment behaviour record without handing over the book. The counterparty sees the agreed terms. A named auditor sees the full record for a bounded check. A weighted privacy score and leakage warnings show the cost of every field revealed, and tampering with a packet fails verification.

This prototype is a local simulator of the disclosure model, with a deterministic demo hash and no chain claim. The roadmap to a real entry replaces the demo hash with the chosen partner track stack, anchors the commitment on BNB Smart Chain testnet, and adds expiring auditor viewing permission with an access log.

Demo flow: commit a sample invoice, record payment, switch from public to auditor and watch the veil lift field by field, export the packet, tamper with it, watch verification fail.
