import test from "node:test";
import assert from "node:assert/strict";
import { SAMPLE_INVOICES, createRecord, markPaid } from "../core.js";
import { computeVerdict, bandFor, createAuditorDesk, lenderScorecard, passportUnionGate, tamperFails, ZAMA_BSC_TESTNET, proofPack } from "../verdict-core.js";

const inv = (o) => ({ invoiceId: "VP-1", amount: 4850, paidAmount: 4850, dueDate: "2026-12-20", paidOn: "2026-12-18", ...o });
test("full pay on time verdict", () => { const v = computeVerdict(inv()); assert.equal(v.paidInFull, true); assert.equal(v.onTime, true); assert.equal(v.status, "Paid"); });
test("part pay verdict false", () => { const v = computeVerdict(inv({ paidAmount: 400 })); assert.equal(v.paidInFull, false); assert.equal(v.status, "PartPaid"); });
test("late full pay verdict", () => { const v = computeVerdict(inv({ paidOn: "2026-12-25" })); assert.equal(v.status, "Late"); assert.equal(v.onTime, false); });
test("overpay does not leak excess, band from invoice amount", () => { const v = computeVerdict(inv({ paidAmount: 99999 })); assert.equal(v.bandLabel, "1,000 to 9,999"); assert.equal(JSON.stringify(v).includes("99999"), false); });
test("band boundaries", () => { assert.equal(bandFor(99).index, 0); assert.equal(bandFor(100).index, 1); assert.equal(bandFor(1000).index, 2); assert.equal(bandFor(100000).index, 4); });
test("auditor grant expiry revoke fail closed with log", () => {
  const d = createAuditorDesk(); d.grant("VP-1", "aud", "2026-12-26", 14);
  assert.equal(d.canDecrypt("VP-1", "aud", "2027-01-05"), true);
  assert.equal(d.canDecrypt("VP-1", "aud", "2027-01-20"), false);
  d.revoke("VP-1", "aud", "2027-01-06");
  assert.equal(d.canDecrypt("VP-1", "aud", "2027-01-07"), false);
  assert.equal(d.canDecrypt("VP-1", "lender", "2027-01-05"), false);
  assert.ok(d.log.length >= 5);
});
test("lender scorecard from verdicts only", () => {
  const s = lenderScorecard([inv(), inv({ invoiceId: "VP-2", paidAmount: 10 }), inv({ invoiceId: "VP-3" })]);
  assert.equal(s.paidInFull, 2); assert.equal(JSON.stringify(s).includes("4850"), false);
});
test("passport union gate and tamper fail", () => {
  const record = markPaid(createRecord(SAMPLE_INVOICES[0], "veil-salt-keep-private", "2026-12-26"), SAMPLE_INVOICES[0].amount, "2026-12-26");
  assert.equal(passportUnionGate(record, ["public", "lender"]).safeToSend, true);
  const t = tamperFails(record); assert.equal(t.cleanVerifies, true); assert.equal(t.tamperedVerifies, false);
});
test("official Zama BSC addresses pinned", () => {
  assert.equal(ZAMA_BSC_TESTNET.chainId, 97);
  assert.equal(ZAMA_BSC_TESTNET.cUSDCMock, "0xbD875FBC6048461f703691793049Da082CeF9e78");
  assert.equal(ZAMA_BSC_TESTNET.relayerUrl, "https://relayer.testnet.zama.org");
  assert.ok(proofPack().length >= 8);
});
