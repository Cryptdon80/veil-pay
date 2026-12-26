// Veil Verdict model. Mirrors VeilPayInvoice.sol logic exactly so the
// browser studio, tests and contract agree on every verdict rule.
// Amounts stay inside this module boundary in the studio; the contract
// path carries them as euint64 handles on BNB Smart Chain testnet.
import { demoHash } from "./core.js";
import { issuePassport, verifyPassport, unionCheck } from "./elite-core.js";

export const BANDS = [
  { index: 0, label: "Under 100", min: 0, max: 100 },
  { index: 1, label: "100 to 999", min: 100, max: 1000 },
  { index: 2, label: "1,000 to 9,999", min: 1000, max: 10000 },
  { index: 3, label: "10,000 to 99,999", min: 10000, max: 100000 },
  { index: 4, label: "100,000 plus", min: 100000, max: Infinity },
];
export function bandFor(amount) {
  const a = Number(amount) || 0;
  return BANDS.find((b) => a >= b.min && a < b.max) || BANDS[BANDS.length - 1];
}

// Encrypted verdict computation, modelled: paid in full, on time, band.
// Only these three values ever open. Exact amounts never leave.
export function computeVerdict(invoice) {
  const amount = Number(invoice.amount) || 0;
  const paid = Number(invoice.paidAmount) || 0;
  const paidInFull = paid >= amount && amount > 0;
  const onTime = Boolean(invoice.paidOn && invoice.dueDate && invoice.paidOn <= invoice.dueDate);
  const band = bandFor(amount);
  const status = !invoice.paidOn ? "Committed" : paidInFull ? (onTime ? "Paid" : "Late") : "PartPaid";
  return {
    invoiceId: invoice.invoiceId,
    paidInFull, onTime, bandIndex: band.index, bandLabel: band.label, status,
    handleDigest: demoHash(["verdict", invoice.invoiceId, paidInFull, onTime, band.index].join("|")),
  };
}

// Auditor ACL with expiry, access log and revoke. A grant is a bounded
// window on one invoice. Revoke and expiry both fail closed.
export function createAuditorDesk() {
  const grants = new Map(); const log = [];
  return {
    log,
    grant(invoiceId, auditor, issuedOn, days) {
      const exp = new Date(issuedOn + "T00:00:00Z"); exp.setUTCDate(exp.getUTCDate() + days);
      const g = { invoiceId, auditor, issuedOn, expiresOn: exp.toISOString().slice(0, 10), revoked: false };
      grants.set(invoiceId + "|" + auditor, g);
      log.push({ event: "grant", invoiceId, auditor, on: issuedOn, expiresOn: g.expiresOn });
      return g;
    },
    revoke(invoiceId, auditor, on) {
      const g = grants.get(invoiceId + "|" + auditor);
      if (g) g.revoked = true;
      log.push({ event: "revoke", invoiceId, auditor, on });
      return Boolean(g);
    },
    canDecrypt(invoiceId, auditor, today) {
      const g = grants.get(invoiceId + "|" + auditor);
      const ok = Boolean(g && !g.revoked && today <= g.expiresOn);
      log.push({ event: ok ? "decrypt-ok" : "decrypt-denied", invoiceId, auditor, on: today });
      return ok;
    },
  };
}

// Lender scorecard from revealed verdicts only. No exact amounts enter.
export function lenderScorecard(invoices) {
  const verdicts = invoices.map(computeVerdict);
  const settled = verdicts.filter((v) => v.status !== "Committed");
  let streak = 0;
  for (const v of [...settled].reverse()) { if (v.paidInFull && v.onTime) streak++; else break; }
  return {
    invoices: verdicts.length,
    paidInFull: verdicts.filter((v) => v.paidInFull).length,
    onTime: verdicts.filter((v) => v.onTime).length,
    onTimeStreak: streak,
    bands: verdicts.map((v) => v.bandLabel),
    verdicts,
  };
}

// Packet Passport union check, re-exported as the verdict safety gate:
// price what one reader learns holding several doors at once.
export function passportUnionGate(record, doors) {
  const u = unionCheck(record, doors);
  return { ...u, safeToSend: u.dangerous.length === 0 };
}
export function tamperFails(record, door = "lender") {
  const packet = issuePassport(record, door);
  const clean = verifyPassport(packet).ok;
  const tampered = JSON.parse(JSON.stringify(packet));
  tampered.amountBand = "100,000 plus";
  return { cleanVerifies: clean, tamperedVerifies: verifyPassport(tampered).ok };
}

export const ZAMA_BSC_TESTNET = {
  chainId: 97, chainName: "BNB Smart Chain Testnet",
  relayerUrl: "https://relayer.testnet.zama.org",
  acl: "0x9Adac873Ae2f737AF011f0778305Cff0B220ac36",
  fhevmExecutor: "0x24f6bBCd97E2FE90E43cb9C32B89A9828d8Ece08",
  inputVerifier: "0xDd378841F0125656b97818d9d371e1027Df4c424",
  kmsVerifier: "0x1F7CAD0c05fDED5F988683AdfDB4F242b310cdcB",
  protocolConfig: "0xC320dd3d4e15D8E4c20dff42fE09Aa936A88b3ED",
  registry: "0x84c5B9669b1BA109D31096c64AFEF1473Ac4Db43",
  cUSDCMock: "0xbD875FBC6048461f703691793049Da082CeF9e78",
  USDCMock: "0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc",
  faucet: "https://www.bnbchain.org/en/testnet-faucet",
  explorer: "https://testnet.bscscan.com",
};
export function proofPack() {
  return [
    { label: "Track", value: "Zama Confidential Onchain Finance, BNB Privacy Hackathon" },
    { label: "Chain", value: "BNB Smart Chain Testnet, chain 97" },
    { label: "Relayer", value: ZAMA_BSC_TESTNET.relayerUrl },
    { label: "ACL", value: ZAMA_BSC_TESTNET.acl },
    { label: "KMS verifier", value: ZAMA_BSC_TESTNET.kmsVerifier },
    { label: "Confidential token", value: "cUSDCMock ERC-7984 " + ZAMA_BSC_TESTNET.cUSDCMock },
    { label: "Contract", value: "VeilPayInvoice.sol in contracts, deploy script ready, testnet proof hashes land here after the owner wallet signature" },
    { label: "Roadmap", value: "Deploy on chain 97, commit and pay the seeded invoice, reveal the verdict through the KMS, publish every hash in this pack" },
  ];
}
